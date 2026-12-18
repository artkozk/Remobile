"""Convert reviewed LiveSklad exports locally. Never connect to a CRM or print row values."""
from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import dataclass, field
import hashlib
import json
import os
from datetime import datetime, date, timedelta, timezone
from decimal import Decimal
from pathlib import Path
import re
import sys
import unicodedata
import warnings
import zipfile

from openpyxl import DEFUSEDXML, load_workbook

MOSCOW = timezone(timedelta(hours=3))
SECTIONS = {
    'orders': ('Заказы', 'Номер заказа|Статус|Имя|Дата создания|Сумма заказа|Оплачено по заказу',
               'Локация|Телефон|Тип устройства|Марка|Модель|Серийный номер / IMEI|Неисправность|Мастер|'
               'Дата выдачи|Крайний срок|Дата готовности|Тип заказа|Источник рекламы заказа|Цвет|'
               'Комплектация|Внешний вид|Выполненные работы|Установленные запчасти|Ориентировочная цена'),
    'transactions': ('Транзакции', 'Дата|Сумма|Статья', 'Локация|Касса|Номер|Форма оплаты|Получатель|Примечание'),
    'stock': ('Остатки', 'Код|Наименование|Остаток|Закупочная',
              'Локация|Склад|Артикул|Ремонтная|Розничная|Поставщик|Модель|Неснижаемый остаток|Полная группа'),
}
STAGES = {
    'новый': 'new', 'диагностика': 'diagnostics', 'на диагностике': 'diagnostics',
    'на согласовании': 'approval', 'ждет запчасть': 'waiting', 'ожидает запчасть': 'waiting',
    'в работе': 'repair', 'на ремонте': 'repair', 'готов': 'ready', 'готов к выдаче': 'ready',
    'выдан': 'issued', 'без ремонта': 'cancelled', 'слился': 'lost',
}
CODES = {'Серийный номер / IMEI', 'Телефон', 'Номер заказа', 'Номер', 'Код', 'Артикул'}
# Review-only columns are deliberately outside SECTIONS. Neither a timestamp
# nor a mistake in one of these columns may change the archive or its runId.
CHANGE_DATES = ('Дата изменения', 'Дата последнего изменения', 'Дата обновления')
ACTIVE = {'new', 'diagnostics', 'approval', 'waiting', 'repair', 'ready'}


class Invalid(Exception):
    pass


def stringify(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'), sort_keys=True)


def digest(value):
    return hashlib.sha256(stringify(value).encode()).hexdigest()


def key(text):
    return ' '.join(text.casefold().replace('ё', 'е').split())


def cell_text(cell, heading):
    v = cell.value
    if v is None:
        return ''
    if cell.data_type in ('e', 'f') or isinstance(v, bool):
        raise Invalid(f'«{heading}» содержит формулу или ошибку. Сохраните проверенные значения.')
    if isinstance(v, (date, datetime)):
        if heading in CODES:
            raise Invalid(f'«{heading}» сохранился как дата. Восстановите исходное текстовое значение.')
        return v.isoformat()
    if isinstance(v, (int, float)) and heading in CODES:
        if not float(v).is_integer() or not 0 <= v < 10**15:
            raise Invalid(f'Сохраните «{heading}» как текст без округления.')
        mask = cell.number_format or ''
        return str(int(v)).zfill(len(mask) if re.fullmatch('0{1,40}', mask) else 0)
    return str(v).strip()


@dataclass
class ReviewDate:
    latest: str = ''
    known: int = 0
    skipped: int = 0

    def observe(self, cell):
        if cell.value is None:
            return
        try:
            raw = cell_text(cell, 'Дата')
            if raw:
                self.latest = max(self.latest, stamp({'Дата': raw}, 'Дата'))
                self.known += 1
        except (Invalid, ValueError, OverflowError):
            self.skipped += 1


@dataclass
class SheetCheck:
    rows: int = 0
    counts: Counter = field(default_factory=Counter)
    examples: dict = field(default_factory=dict)
    fatal: str = ''

    def reject(self, n, reason, first=None):
        self.counts[reason] += 1
        examples = self.examples.setdefault(reason, [])
        if len(examples) < 8:
            examples.append(str(n) if first is None else f'{n} (первая — {first})')

    def describe(self):
        for reason, count in self.counts.items():
            examples = self.examples[reason]
            remaining = f', ещё {count - len(examples)}' if count > len(examples) else ''
            yield f'  {reason} Ошибок — {count}. Строки ' + ', '.join(examples) + remaining


def sections(path, kind, check, review_dates):
    label, required, optional = SECTIONS[kind]
    if not DEFUSEDXML or path.suffix.lower() != '.xlsx' or path.stat().st_size > 40_000_000:
        raise Invalid(f'{label} — нужен XLSX до 40 МБ и установленный defusedxml.')
    with zipfile.ZipFile(path) as book:
        if len(book.infolist()) > 3000 or sum(i.file_size for i in book.infolist()) > 220_000_000:
            raise Invalid(f'{label} — слишком большая книга после распаковки.')
    book = load_workbook(path, read_only=True, data_only=False, keep_links=False)
    try:
        if len(book.worksheets) != 1:
            raise Invalid(f'{label} — сохраните нужный лист отдельной книгой.')
        ws = book.worksheets[0]
        ws.reset_dimensions()
        rows = ws.iter_rows()
        headers = [str(c.value or '').strip() for c in next(rows, [])]
        fields = required.split('|') + optional.split('|')
        if any(headers.count(name) != 1 for name in required.split('|')):
            raise Invalid(label+' — отсутствует или повторяется заголовок «'+next(
                name for name in required.split('|') if headers.count(name) != 1)+'».')
        if len(headers) > 250 or any(headers.count(name) > 1 for name in fields):
            raise Invalid(f'{label} — проверьте число и уникальность колонок.')
        selected = [(i, name) for i, name in enumerate(headers) if name in fields]
        extra_dates = {}
        if review_dates is not None:
            for name in ('Дата создания', *CHANGE_DATES):
                if name in fields or name not in headers:
                    continue
                if headers.count(name) != 1:
                    review_dates[name] = None
                    continue
                review_dates[name] = extra_dates[headers.index(name)] = ReviewDate()
        for n, cells in enumerate(rows, 2):
            if n > 30001:
                raise Invalid(f'{label} — больше 30 000 строк.')
            if not any(c.value is not None and str(c.value).strip() for c in cells):
                continue
            check.rows += 1
            try:
                row = {name: cell_text(cells[i], name) for i, name in selected if i < len(cells)}
            except Invalid as exc:
                check.reject(n, str(exc))
                continue
            dates = [(field, cells[i]) for i, field in extra_dates.items() if i < len(cells)]
            yield n, {name: value for name, value in row.items() if value}, dates
    finally:
        book.close()


def required(row, name):
    if not row.get(name):
        raise Invalid(f'Заполните «{name}».')
    return row[name]


def money(row, name, signed=False):
    raw = re.sub(r'\s*(?:₽|руб\.?)$', '', required(row, name), flags=re.I)
    if not re.fullmatch(r'[+-]?(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.]\d{1,2})?', raw):
        raise Invalid(f'Проверьте «{name}» в рублях и копейках.')
    amount = int(Decimal(''.join(raw.split()).replace(',', '.')) * 100)
    if abs(amount) > 10_000_000_000 or amount < 0 and not signed:
        raise Invalid(f'Неверный диапазон «{name}».')
    return amount


def count(row, name):
    raw = required(row, name)
    if not re.fullmatch(r'\d{1,8}(?:[.,]0+)?', raw):
        raise Invalid(f'Нужное значение «{name}» — целое число от нуля.')
    return int(Decimal(raw.replace(',', '.')))


def stamp(row, name):
    raw = required(row, name)
    try:
        at = datetime.fromisoformat(raw)
    except ValueError:
        for pattern in ('%d.%m.%Y %H:%M:%S', '%d.%m.%Y %H:%M', '%d.%m.%Y'):
            try:
                at = datetime.strptime(raw, pattern)
                break
            except ValueError:
                continue
        else:
            raise Invalid(f'Проверьте дату «{name}».') from None
    if at.tzinfo is None:
        at = at.replace(tzinfo=MOSCOW)
    return at.astimezone(MOSCOW).isoformat(timespec='seconds')


def order(r, *, open_advances=False):
    number = required(r, 'Номер заказа')
    if len(number) > 60 or number.isdecimal() and int(number) > 999999999:
        raise Invalid('Проверьте номер заказа.')
    status = STAGES.get(key(required(r, 'Статус')))
    if not status:
        raise Invalid('Неизвестный статус. Сверьте его с группами Remobile.')
    created = stamp(r, 'Дата создания')
    end = stamp(r, 'Дата выдачи') if r.get('Дата выдачи') else None
    if end and (end < created or status not in ('issued', 'cancelled', 'lost')):
        raise Invalid('Дата выдачи раньше приёмки или не соответствует статусу.')
    total = money(r, 'Сумма заказа') if r.get('Сумма заказа') else None
    closed = status in ('issued', 'cancelled', 'lost')
    paid = money(r, 'Оплачено по заказу') if closed or r.get('Оплачено по заказу') else 0
    if total is None and closed:
        raise Invalid('Нет итоговой суммы закрытого заказа. Оценка не заменяет сумму заказа.')
    if open_advances and not closed and total == 0 and paid > 0:
        # A deposit while parts are on order is not the final price. Keep the
        # literal zero in sourceFields and require agreement before issue.
        total = None
    if total is not None and paid > total:
        raise Invalid('Оплата больше суммы заказа. Сверьте стоимость и внесённую оплату.')
    model, brand = r.get('Модель', ''), r.get('Марка', '')
    device = model if brand and key(model).startswith(key(brand)) else (brand+' '+model).strip()
    data = dict(number=number, customer=required(r, 'Имя'), phone=r.get('Телефон',''), status=status,
                master=r.get('Мастер','Не назначен'), createdAt=created, updatedAt=end or created,
                device=device or r.get('Тип устройства',''), serial=r.get('Серийный номер / IMEI',''),
                fault=r.get('Неисправность',''), legacy=True, parts=[], notes=[], workLines=[],
                laborKopeks=total or 0, agreedKopeks=total, paidKopeks=paid, priceConfirmed=total is not None,
                pricingMode='included', workName='Стоимость по архиву' if total else '',
                paymentDeferred=status=='issued' and paid < total)
    if end:
        data['issuedAt' if status=='issued' else 'cancelledAt'] = end
    if r.get('Крайний срок'):
        data['dueAt'] = stamp(r, 'Крайний срок')[:10]
    if r.get('Дата готовности'):
        data['readyAt'] = stamp(r, 'Дата готовности')
    return number, created, data, [number, data['customer'], data['phone'], device, data['serial']]


def stock(r):
    code = required(r, 'Код')
    price = 'Ремонтная' if r.get('Ремонтная') else 'Розничная'
    sale = money(r, price)
    data = dict(sku=r.get('Артикул',code), sourceCode=code, name=required(r,'Наименование'),
                quantity=count(r, 'Остаток'), unitCost=money(r, 'Закупочная'), saleKopeks=sale,
                retailKopeks=money(r,'Розничная') if r.get('Розничная') else None,
                supplier=r.get('Поставщик',''), model=r.get('Модель',''), category=r.get('Полная группа','Запчасть'),
                minStock=count(r,'Неснижаемый остаток') if r.get('Неснижаемый остаток') else 0)
    return code, '', data, [code, data['sku'], data['name'], data['model']]


def transaction(r):
    doc, at = r.get('Номер',''), stamp(r, 'Дата')
    data = dict(at=at, document=doc, signedKopeks=money(r,'Сумма',signed=True), category=required(r,'Статья'),
                recipient=r.get('Получатель',''), description=r.get('Примечание',''),
                method=r.get('Форма оплаты',''), cashbox=r.get('Касса',''))
    return doc, at, data, [doc, data['category'], data['recipient'], data['description']]


def check_sheet(kind, path, check, dates, *, history_notes=None, open_advances=False, order_review=None):
    build = {'orders': order, 'stock': stock, 'transactions': transaction}[kind]
    records, seen = [], {}
    entries = [] if kind == 'transactions' and history_notes is not None else None
    for n, row, extra in sections(path, kind, check, dates):
        try:
            # Only the separate reconciliation tool supplies this callback.
            # Rows put on hold never become pending import records.
            if kind == 'orders' and order_review is not None:
                row = order_review(n, row)
                if row is None:
                    continue
            code, sort_at, data, search = build(row, open_advances=open_advances) if kind == 'orders' else build(row)
            location = row.get('Локация', '')
            if kind == 'stock':
                warehouse = row.get('Склад', '')
                location = ' · '.join(dict.fromkeys(x for x in (location, warehouse) if x))
            identity = [kind, key(location), key(code)]
            if kind == 'transactions':
                # A document can have several payments. Ambiguous identical rows need review.
                identity.extend([sort_at, data['signedKopeks'], key(data['cashbox']), key(data['method'])])
            rid = 'ls-'+kind+'-'+digest(identity)
            if rid in seen and entries is None:
                check.reject(n, 'Повтор ключа. Сверьте обе строки.', seen[rid])
                continue
            data.update(id=rid, location=location, sourceFields=row)
            record = dict(id=rid, location=location, externalId=code, sortAt=sort_at,
                          searchText=' '.join(search).lower(), data=data)
            if len(stringify(record).encode()) > 49000:
                raise Invalid('Запись слишком большая. Проверьте длинные поля.')
            records.append(record)
            if entries is not None:
                entries.append((n, record))
            seen[rid] = n
            for field, cell in extra:
                field.observe(cell)
        except Invalid as exc:
            check.reject(n, str(exc))
    if not check.rows:
        raise Invalid(f'{SECTIONS[kind][0]} — в таблице нет данных.')
    if entries is not None and not check.counts:
        try:
            from livesklad_history import preserve_transactions
        except ImportError:
            raise Invalid('Для сохранения кратности операций нужен модуль livesklad_history.py.') from None
        records, notes = preserve_transactions(entries)
        if len(records) != check.rows or len({r['id'] for r in records}) != check.rows:
            raise Invalid('Не совпадает количество транзакций после проверки.')
        history_notes.extend(notes)
    return records


def prepare(files, *, review_dates=None, history_notes=None, open_advances=False):
    groups, checks = {}, {}
    for kind, path in files.items():
        if not path:
            continue
        checks[kind] = check = SheetCheck()
        dates = None if review_dates is None else review_dates.setdefault(kind, {})
        try:
            # Library warnings can contain raw cell values. Only report our own
            # fixed messages, counters and sheet row numbers.
            with warnings.catch_warnings():
                warnings.filterwarnings('ignore', category=UserWarning, module=r'openpyxl(\.|$)')
                groups[kind] = check_sheet(kind, path, check, dates, history_notes=history_notes,
                                           open_advances=open_advances)
        except Invalid as exc:
            check.fatal = str(exc)
        except Exception:
            check.fatal = SECTIONS[kind][0]+' — книга не прочитана. Проверьте формат XLSX и права доступа.'
    if not checks:
        raise Invalid('Укажите хотя бы одну книгу через --orders, --stock или --transactions.')
    # Never construct a partial package, including when a whole sheet failed
    # and is absent from groups. A corrected set has to pass in one run.
    if any(check.fatal or check.counts for check in checks.values()):
        raise Invalid(summary_text(groups, review_dates or {}, checks, preserved=history_notes is not None))
    datasets = []
    for kind, records in groups.items():
        records.sort(key=lambda r:r['id'])
        datasets.append(dict(kind=kind, records=records, expected=len(records), runId='ls-'+kind+'-'+digest(records)))
    content = stringify(dict(format='remobile-livesklad-v1', datasets=datasets)).encode()
    if len(content)>40_000_000:
        raise Invalid('Подготовленный архив больше 40 МБ. Требуется отдельная сверка объёма.')
    return content


def rubles(kopeks):
    whole, fraction = divmod(abs(kopeks), 100)
    sign = '-' if kopeks < 0 else ''
    return f'{sign}{whole:,}'.replace(',', ' ') + f',{fraction:02d} руб.'


def date_text(iso):
    return datetime.fromisoformat(iso).strftime('%d.%m.%Y %H:%M:%S') if iso else 'нет данных'


def date_lines(kind, rows, extra):
    # All archive timestamps were normalised to the same Moscow offset by stamp().
    if kind == 'orders':
        yield 'Дата создания — ' + date_text(max(o['createdAt'] for o in rows))
        for label, fields in [('Дата готовности', ('readyAt',)), ('Дата выдачи', ('issuedAt', 'cancelledAt'))]:
            latest = max(o.get(field, '') for o in rows for field in fields)
            if latest:
                yield label + ' — ' + date_text(latest)
    elif kind == 'transactions':
        yield 'Дата операции (поле «Дата») — ' + date_text(max(t['at'] for t in rows))
    if kind != 'orders' and 'Дата создания' not in extra:
        yield 'Дата создания — нет данных'
    if not any(name in extra for name in CHANGE_DATES):
        yield 'Дата изменения — нет данных'
    for name, field in extra.items():
        if field is None:
            yield name + ' — заголовок повторяется, проверьте вручную'
            continue
        line = name + ' — ' + date_text(field.latest)
        if field.known != len(rows):
            line += f' (заполнено и прочитано {field.known} из {len(rows)})'
        if field.skipped:
            line += f'. Не распознано — {field.skipped}'
        yield line


def totals(kind, rows):
    if kind == 'orders':
        active = [o for o in rows if o['status'] in ACTIVE]
        uncertain = sum(not o['priceConfirmed'] for o in active)
        payments = [o['paidKopeks'] for o in active if 'Оплачено по заказу' in o['sourceFields']]
        missing = len(active) - len(payments)
        yield f'Открыто — {len(active)}, закрыто — {len(rows) - len(active)}'
        yield f'Открытых без согласованной цены — {uncertain}'
        if active and not payments:
            yield 'Авансы в открытых заказах — нет данных об оплате'
        else:
            advances = sum(amount > 0 for amount in payments)
            yield f'Открытых с авансом — {advances}. Уже зачтено — {rubles(sum(payments))}'
        if missing:
            yield f'Пустая оплата в открытых — {missing}. При переносе считается нулём, сверьте.'
    elif kind == 'stock':
        sku = {key(unicodedata.normalize('NFKC', row['sku'])) for row in rows}
        quantity = sum(row['quantity'] for row in rows)
        cost = sum(row['quantity'] * row['unitCost'] for row in rows)
        yield f'Различных артикулов (SKU) — {len(sku)}. Остаток — {quantity} шт.'
        yield 'Стоимость остатка по закупке — ' + rubles(cost)
    elif kind == 'transactions':
        amounts = [row['signedKopeks'] for row in rows]
        income = [amount for amount in amounts if amount > 0]
        expense = [amount for amount in amounts if amount < 0]
        yield f'Приходы — {len(income)} на сумму {rubles(sum(income))}'
        yield f'Расходы — {len(expense)} на сумму {rubles(sum(expense))}'
        yield f'Нулевые операции — {amounts.count(0)}'
        yield 'Обороты могут включать переводы между кассами.'


def summary_text(groups, dates, failed=None, *, preserved=False):
    lines = []
    if failed:
        lines += ['Архив не создан. Исправьте ошибки во всех книгах и повторите проверку.',
                  ('Итоги предварительные. В истории учтены все проверенные строки с их кратностью.'
                   if preserved else 'Итоги предварительные. Учтены только проверенные строки, без повторов.')]
    lines += ['Сверка перед переносом. Последние даты по каждому полю, время московское.',
              'Даты записей не подтверждают время выгрузки. Сверьте его отдельно.']
    for kind, label in [('orders', 'Заказы'), ('stock', 'Остатки'), ('transactions', 'История транзакций')]:
        check = failed.get(kind) if failed else None
        if check and check.fatal:
            lines += [check.fatal, *check.describe(), '  Сверка раздела невозможна.']
            continue
        if kind not in groups:
            lines.append(label + ' — нет книги, раздел не переносится')
            continue
        rows = [r['data'] for r in groups[kind]]
        if check and check.counts:
            lines.append(f'{label} — проверено строк {check.rows}, с ошибками {sum(check.counts.values())}')
            lines.extend(check.describe())
            if not rows:
                lines.append('  Нет строк для предварительного расчёта.')
                continue
            lines.append(f'  В предварительном расчёте строк — {len(rows)} из {check.rows}')
        else:
            lines.append(f'{label} — {len(rows)}')
        lines.extend('  ' + line for line in totals(kind, rows))
        lines.extend('  ' + line for line in date_lines(kind, rows, dates.get(kind, {})))
    lines.append('Архив не задаёт текущий остаток касс. Сверьте каждую кассу отдельно.')
    if failed:
        lines.append('Запись всего архива заблокирована до исправления ошибок.')
    return '\n'.join(lines)


def review(files, *, preserve_transactions=False, open_advances=False):
    """Return unchanged archive bytes and a local summary without any row text."""
    dates = {}
    if preserve_transactions and not files.get('transactions'):
        raise Invalid('Для сохранения кратности операций укажите книгу транзакций.')
    if open_advances and not files.get('orders'):
        raise Invalid('Для проверки открытых авансов укажите книгу заказов.')
    notes = []
    content = prepare(files, review_dates=dates, history_notes=notes if preserve_transactions else None,
                      open_advances=open_advances)
    groups = {g['kind']: g['records'] for g in json.loads(content)['datasets']}
    if open_advances:
        advances = [row['data'] for row in groups['orders'] if not row['data']['priceConfirmed']
                    and row['data']['paidKopeks'] and row['data']['sourceFields'].get('Сумма заказа')]
        notes.append(f'Нулевой итог до согласования при авансе — {len(advances)}. '
                     f'Ранее внесено — {rubles(sum(o["paidKopeks"] for o in advances))}')
    return content, '\n'.join([summary_text(groups, dates), *notes])


def save(content, target):
    # No replacement, including a symlink, and never write an import into the source tree.
    dest = target.resolve()
    here = Path(__file__).resolve().parent
    if (here.parent/'server'/'self-host'/'index.mjs').exists() and dest.is_relative_to(here.parent):
        raise Invalid('Для клиентских данных укажите закрытую папку за пределами проекта.')
    if target.suffix.lower() != '.json':
        raise Invalid('Для пакета укажите расширение .json.')
    try:
        fd = os.open(target, os.O_CREAT | os.O_EXCL | os.O_WRONLY | getattr(os, 'O_BINARY', 0), 0o600)
    except FileExistsError:
        raise Invalid('Файл результата уже существует. Выберите новое имя.') from None
    with os.fdopen(fd, 'wb') as stream:
        stream.write(content)


def main():
    parser = argparse.ArgumentParser(description='Проверка свежей выгрузки Лайвсклада без подключения к CRM.')
    for field in SECTIONS:
        parser.add_argument('--'+field, type=Path, help=SECTIONS[field][0]+' (.xlsx)')
    parser.add_argument('--output', type=Path, help='Новый локальный JSON. По умолчанию только проверка.')
    parser.add_argument('--preserve-transactions', action='store_true',
                        help='Сохранить каждую строку сверенной книги транзакций, включая совпадающие операции.')
    parser.add_argument('--open-advances', action='store_true',
                        help='Для открытого ремонта с авансом и нулём в итоге оставить цену на согласование.')
    args = vars(parser.parse_args())
    target = args.pop('output')
    preserve = args.pop('preserve_transactions')
    advances = args.pop('open_advances')
    try:
        content, summary = review(args, preserve_transactions=preserve, open_advances=advances)
        print(summary)
        print('SHA-256', hashlib.sha256(content).hexdigest())
        if target:
            save(content, target)
            print('Пакет сохранён. До загрузки проверьте сводку. CRM не изменена.')
        else:
            print('Проверено без записи. Для сохранения укажите --output.')
        return 0
    except Invalid as exc:
        print(str(exc), file=sys.stderr)
    except Exception:
        print('Книга не прочитана или файл недоступен. Проверьте права, формат XLSX и свободное место.', file=sys.stderr)
    return 1


if __name__ == '__main__':
    sys.exit(main())
