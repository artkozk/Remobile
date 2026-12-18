"""Convert reviewed LiveSklad exports locally. Never connect to a CRM or print row values."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from datetime import datetime, date, timedelta, timezone
from decimal import Decimal
from pathlib import Path
import re
import sys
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


def sections(path, kind):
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
        for n, cells in enumerate(rows, 2):
            if n > 30001:
                raise Invalid(f'{label} — больше 30 000 строк.')
            if not any(c.value is not None and str(c.value).strip() for c in cells):
                continue
            try:
                row = {name: cell_text(cells[i], name) for i, name in selected if i < len(cells)}
                yield n, {name: value for name, value in row.items() if value}
            except Invalid as exc:
                raise Invalid(f'{label}, строка {n}. {exc}') from None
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


def order(r):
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
    if (total is None and closed) or (total is not None and paid > total):
        raise Invalid('Сверьте стоимость и внесённую оплату. Оценка не заменяет сумму заказа.')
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


def prepare(files):
    datasets = []
    for kind, path in files.items():
        if not path:
            continue
        label = SECTIONS[kind][0]
        build = {'orders': order, 'stock': stock, 'transactions': transaction}[kind]
        records, seen = [], set()
        for n, row in sections(path, kind):
            try:
                code, sort_at, data, search = build(row)
                location = row.get('Локация', '')
                if kind == 'stock':
                    warehouse = row.get('Склад', '')
                    location = ' · '.join(dict.fromkeys(x for x in (location, warehouse) if x))
                identity = [kind, key(location), key(code)]
                if kind == 'transactions':
                    # A document can have several payments. Ambiguous identical rows need review.
                    identity.extend([sort_at, data['signedKopeks'], key(data['cashbox']), key(data['method'])])
                rid = 'ls-'+kind+'-'+digest(identity)
                if rid in seen:
                    raise Invalid('Повтор ключа. Сверьте строки, автоматическое объединение отключено.')
                seen.add(rid)
                data.update(id=rid, location=location, sourceFields=row)
                record = dict(id=rid, location=location, externalId=code, sortAt=sort_at,
                              searchText=' '.join(search).lower(), data=data)
                if len(stringify(record).encode()) > 49000:
                    raise Invalid('Запись слишком большая. Проверьте длинные поля.')
                records.append(record)
            except Invalid as exc:
                raise Invalid(f'{label}, строка {n}. {exc}') from None
        if not records:
            raise Invalid(f'{label} — в таблице нет данных.')
        records.sort(key=lambda r:r['id'])
        datasets.append(dict(kind=kind, records=records, expected=len(records), runId='ls-'+kind+'-'+digest(records)))
    if not datasets:
        raise Invalid('Укажите хотя бы одну книгу через --orders, --stock или --transactions.')
    content = stringify(dict(format='remobile-livesklad-v1', datasets=datasets)).encode()
    if len(content)>40_000_000:
        raise Invalid('Подготовленный архив больше 40 МБ. Требуется отдельная сверка объёма.')
    return content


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
    args = vars(parser.parse_args())
    target = args.pop('output')
    try:
        content = prepare(args)
        for group in json.loads(content)['datasets']:
            print(SECTIONS[group['kind']][0], '—', group['expected'])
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
