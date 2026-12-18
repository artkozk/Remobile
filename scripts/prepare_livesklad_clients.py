"""Offline LiveSklad counterparties -> the Remobile clients CSV, never a CRM write."""
import argparse
import csv
import hashlib
import io
import os
from pathlib import Path
import re
import sys
import tempfile
import unicodedata
import warnings
import zipfile

HERE = Path(__file__).resolve().parent
HEADINGS = {'name': 'Имя', 'phone': 'Телефон', 'id': 'Внешний ID',
            'buyer': 'Покупатель', 'supplier': 'Поставщик'}
LIMITS = {'id': 200, 'name': 120, 'phone': 80}


class Problem(Exception):
    """Fixed diagnostics only. Never include a path, header or cell value."""


def dependencies():
    # The portable Windows kit uses isolated Python (-I -S). Reuse its hashes.
    sys.path.insert(0, str(HERE))
    if (HERE / 'wheels').is_dir():
        from livesklad_drop import wheels
        for filename, digest in wheels.items():
            path = HERE / 'wheels' / filename
            if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
                raise Problem('Проверка комплекта не прошла. Распакуйте архив заново.')
            sys.path.insert(0, str(path))
    try:
        from prepare_livesklad import DEFUSEDXML, SheetCheck, load_workbook
    except ImportError:
        raise Problem('Нужны зависимости из requirements-livesklad.txt или полный комплект Windows.') from None
    if not DEFUSEDXML:
        raise Problem('Для обработки XLSX необходим defusedxml.')
    return load_workbook, SheetCheck


def fold(text):
    return ' '.join(unicodedata.normalize('NFKC', text).lower().replace('ё', 'е').split())


def columns(cells, args):
    titles = {}
    if not cells or len(cells) > 250:
        raise Problem('Проверьте заголовки первой строки. Допустимо до 250 столбцов.')
    for index, cell in enumerate(cells):
        if cell.value is None:
            continue
        if not isinstance(cell.value, str) or cell.data_type in ('e', 'f'):
            raise Problem('Нужны текстовые заголовки в первой строке без формул и ошибок.')
        title = fold(cell.value)
        if not title:
            continue
        if title in titles:
            raise Problem(f'Повтор заголовка в столбцах {titles[title]+1} и {index+1}.')
        titles[title] = index
    result = {}
    for key in (*HEADINGS, 'role'):
        custom = getattr(args, key + '_column')
        default = HEADINGS.get(key, '')
        title = fold(default if custom is None else custom)
        if title in titles:
            if titles[title] in result.values():
                raise Problem('Нельзя назначать один столбец нескольким полям.')
            result[key] = titles[title]
        elif custom is not None or key == 'name':
            raise Problem(f'Не найден заголовок. Проверьте параметр --{key}-column.')
        # In particular, do not bypass an explicit supplier flag by renaming it.
        if key in ('buyer', 'supplier') and fold(default) in titles and title != fold(default):
            raise Problem('Есть несколько обозначений роли. Сверьте колонки покупателей и поставщиков.')
    if not ('phone' in result or 'id' in result):
        raise Problem('Нужен телефон или внешний ID. Задайте --phone-column либо --id-column.')
    flags = 'buyer' in result or 'supplier' in result
    if args.clients_only and (flags or 'role' in result):
        raise Problem('Есть колонки ролей. Уберите --clients-only и проверьте роли.')
    if 'role' in result and flags:
        raise Problem('Неоднозначная схема ролей. Проверьте таблицу с признаками покупателя и поставщика.')
    if not args.clients_only and 'role' not in result and 'buyer' not in result:
        raise Problem('Не подтверждена роль покупателя. Проверьте --buyer-column или --role-column.')
    return result


def read_value(cell, key):
    value = cell.value
    if value is None:
        return ''
    if cell.data_type in ('e', 'f'):
        raise Problem('Формула или ошибка в используемой ячейке.')
    if isinstance(value, str):
        return value.strip()
    if key in ('buyer', 'supplier') and value in (True, False):
        return '1' if value else '0'
    if key in ('id', 'phone') and type(value) in (int, float) and 0 <= value < 10**15 and int(value) == value:
        mask = cell.number_format
        if mask in ('General', '@'):
            return str(int(value))
        if re.fullmatch('0{1,80}', mask or ''):
            return str(int(value)).zfill(len(mask))
    raise Problem('Неоднозначное значение или формат. Сверьте с оригиналом и укажите текстом.')


def flag(value):
    normalized = fold(value)
    if normalized in ('да', '1', 'true', 'истина'):
        return True
    if normalized in ('нет', '0', 'false', 'ложь'):
        return False
    raise Problem('Не заполнен или не распознан признак роли.')


def role_of(values):
    if 'role' in values:
        role = fold(values['role'])
        if role in ('покупатель', 'клиент'):
            return 'buyer'
        if role == 'поставщик':
            return 'supplier'
        raise Problem('Неизвестная или составная роль. Сверьте источник.')
    if 'buyer' not in values:
        return 'buyer'  # --clients-only, already checked in columns()
    buyer = flag(values['buyer'])
    supplier = flag(values.get('supplier', 'нет'))
    if buyer:
        return 'both' if supplier else 'buyer'
    if supplier:
        return 'supplier'
    raise Problem('Роль покупателя или поставщика не подтверждена.')


def phone_key(value):
    if not value:
        return ''
    digits = re.sub('[^0-9]', '', value)
    if not re.fullmatch(r'\+?[0-9 ()-]+', value) or not 7 <= len(digits) <= 15:
        raise Problem('Проверьте телефон. Нужен один номер от 7 до 15 цифр.')
    if len(digits) == 10:
        return '7' + digits
    return '7' + digits[1:] if len(digits) == 11 and digits.startswith('8') else digits


def escaped(value, key):
    # Reversible with unescapeCell in server/transfer-rows.mjs. CSV quoting
    # alone does not stop spreadsheets from treating input as a formula.
    implicit = r'^(?:0[0-9]|[0-9]{11,}$|[0-9]+[.,][0-9]+|[0-9]+(?:[.,][0-9]+)?[eE][+-]?[0-9]+$|[0-9]{1,4}[-/][0-9]{1,2}|true$|false$)'
    if value.startswith(tuple("'=+-@＝＋－＠")) or (key != 'name' and re.match(implicit, value, re.I)):
        return "'" + value
    return value


def convert(args):
    load_workbook, SheetCheck = dependencies()
    path = args.clients
    if path.suffix.lower() != '.xlsx' or path.stat().st_size > 40_000_000:
        raise Problem('Нужен файл XLSX до 40 МБ.')
    with zipfile.ZipFile(path) as book:
        if len(book.infolist()) > 3000 or sum(i.file_size for i in book.infolist()) > 220_000_000:
            raise Problem('Книга слишком велика после распаковки.')
    check, ids, phones = SheetCheck(), {}, {}
    suppliers = dual = added = no_phone = no_id = numeric = ignored = 0
    output = io.StringIO(newline='')
    writer = csv.writer(output, delimiter=';', quoting=csv.QUOTE_ALL, lineterminator='\r\n')
    writer.writerow([HEADINGS[key] for key in LIMITS])
    wb = load_workbook(path, read_only=True, keep_links=False, data_only=False)
    try:
        if len(wb.worksheets) != 1:
            raise Problem('Сохраните один лист с контрагентами в отдельной книге.')
        sheet = wb.worksheets[0]
        sheet.reset_dimensions()
        rows = sheet.iter_rows()
        headers = next(rows, ())
        mapping = columns(headers, args)
        ignored = sum(bool(c.value) for c in headers) - len(mapping)
        for n, cells in enumerate(rows, 2):
            if n > 30001 or len(cells) > 250:
                raise Problem('Допустимо до 30 000 строк и 250 столбцов.')
            if not any(c.value is not None and str(c.value).strip() for c in cells):
                continue
            check.rows += 1
            try:
                def field(key):
                    i = mapping.get(key)
                    return read_value(cells[i], key) if i is not None and i < len(cells) else ''
                role = role_of({k: field(k) for k in mapping if k in ('buyer', 'supplier', 'role')})
                if role == 'supplier':
                    suppliers += 1
                    continue
                dual += role == 'both'
                values = {k: field(k) for k in LIMITS}
                if not values['name'] or not (values['phone'] or values['id']):
                    raise Problem('Нужны имя и телефон либо имя и внешний ID.')
                for key, text in values.items():
                    if len(text.encode('utf-16-le')) // 2 > LIMITS[key]:
                        raise Problem('Превышена длина поля «' + HEADINGS[key] + '».')
                    if re.search(r'[\x00-\x1f\x7f\ufeff\ufffd]', text):
                        raise Problem('Недопустимый служебный символ.')
                phone, external = phone_key(values['phone']), fold(values['id'])
                duplicate = False
                for index, key, label in ((ids, external, 'внешний ID'), (phones, phone, 'телефон')):
                    if not key:
                        continue
                    first = index.setdefault(key, n)
                    if first != n:
                        check.reject(n, 'Повторяется ' + label + '.', first)
                        duplicate = True
                if duplicate:
                    continue
                numeric += any(i < len(cells) and cells[i].value is not None and cells[i].data_type == 'n'
                               for k, i in mapping.items() if k in ('phone', 'id'))
                no_phone += not phone
                no_id += not external
                writer.writerow([escaped(values[key], key) for key in LIMITS])
                added += 1
            except Problem as exc:
                check.reject(n, str(exc))
    finally:
        wb.close()
    print(f'Строк — {check.rows}. Подготовлено клиентов — {added}. Только поставщики, пропущено — {suppliers}.')
    print(f'Строк с двойной ролью — {dual}. Клиентов без телефона — {no_phone}. Без внешнего ID — {no_id}.')
    print('Проверяемые поля и номера столбцов — ' + ', '.join(
        f'{HEADINGS.get(k, "Роль")} {i+1}' for k, i in mapping.items()) + '.')
    print(f'Неиспользуемых столбцов — {ignored}. Роль подтверждена по ' +
          ('параметру --clients-only.' if args.clients_only else 'данным книги.'))
    if numeric:
        print(f'Строк с числовым телефоном или ID — {numeric}. Проверьте ведущие нули в источнике.')
    if check.counts:
        for line in check.describe():
            print(line)
        raise Problem('Сохранение всего CSV заблокировано до исправления ошибок.')
    if not added:
        raise Problem('Нет клиентов для переноса.')
    content = output.getvalue().encode('utf-8-sig')
    if len(content) > 32*1024*1024:
        raise Problem('CSV превышает 32 МиБ. Разделите исходную книгу.')
    return content


def save(content, target):
    if target.suffix.lower() != '.csv':
        raise Problem('Выберите новый файл с расширением .csv.')
    if (HERE.parent / 'server/self-host/index.mjs').exists() and target.resolve().is_relative_to(HERE.parent):
        raise Problem('Сохраните клиентские данные вне проекта.')
    # Publish only a complete file. Both operations fail for existing destinations.
    with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as handle:
        temp = Path(handle.name)
        try:
            handle.write(content)
            handle.close()
            if os.name == 'nt':
                os.rename(temp, target)
            else:
                os.link(temp, target)
        except FileExistsError:
            raise Problem('Файл уже существует. Выберите новое имя.') from None
        finally:
            handle.close()
            temp.unlink(missing_ok=True)


class Parser(argparse.ArgumentParser):
    def error(self, message):
        super().error('Проверьте параметры. Справка доступна с --help.')


def main():
    parser = Parser(description='Контрагенты XLSX → Клиенты CSV. По умолчанию только проверка.', allow_abbrev=False)
    parser.add_argument('--clients', type=Path, required=True, help='Книга XLSX с одним листом')
    parser.add_argument('--output', type=Path, help='Новый CSV вне проекта')
    for key, title in HEADINGS.items():
        parser.add_argument('--'+key+'-column', help='Точный заголовок вместо «'+title+'»')
    parser.add_argument('--role-column', help='Столбец с одной явной ролью вместо двух признаков')
    parser.add_argument('--clients-only', action='store_true', help='Подтверждена проверенная выборка только покупателей без столбцов ролей')
    args = parser.parse_args()
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')  # Workbook warnings may quote customer values.
            content = convert(args)
        if args.output:
            save(content, args.output)
            print('CSV сохранён. Проверьте его в предпросмотре Remobile. Данные CRM не изменены.')
        else:
            print('Проверено без записи. Для сохранения укажите --output.')
        return 0
    except Problem as exc:
        print(str(exc), file=sys.stderr)
    except Exception:
        print('Не удалось прочитать книгу или записать файл. Проверьте формат XLSX, путь и права.', file=sys.stderr)
    return 1


if __name__ == '__main__':
    sys.exit(main())
