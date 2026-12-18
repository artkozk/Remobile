"""Offline delta for an explicit buyer directory and a verified order snapshot."""
from collections import defaultdict
import csv
import io
import re
import warnings
import zipfile

from prepare_livesklad import DEFUSEDXML, SheetCheck, check_sheet, key, load_workbook, money, order
from prepare_livesklad_clients import Problem, escaped, fold, phone_key, read_value, role_of


def _check(ok):
    if not ok:
        raise ValueError('Не прошла сверка книг и отложенных строк.')


def _digits(raw):
    return re.sub('[^0-9]', '', raw)


def _phone(raw):
    try:
        return phone_key(raw)
    except Problem:
        return ''


def _orders(path, held):
    observed, seen, original = set(), set(), set()
    retained, deferred = [], []

    def examine(line, row):
        pair = (row.get('Локация', ''), row.get('Номер заказа', ''))
        canonical = tuple(map(fold, pair))
        base = tuple(map(key, pair))
        _check(canonical not in seen and base not in original)
        seen.add(canonical)
        original.add(base)
        if line not in held:
            retained.append((line, row.get('Телефон', ''), fold(row.get('Имя', ''))))
            return row
        _check(key(row.get('Статус', '')) == 'слился' and money(row, 'Сумма заказа') == 0
               and money(row, 'Оплачено по заказу') > 0)
        # Reach the remaining order validation guards on an ephemeral copy.
        # Neither the source row nor any order is ever saved by this module.
        order({**row, 'Оплачено по заказу': '0'}, open_advances=True)
        observed.add(line)
        deferred.append(row.get('Телефон', ''))
        return None

    check = SheetCheck()
    verified = check_sheet('orders', path, check, None, open_advances=True, order_review=examine)
    _check(not check.counts and observed == held and len(verified) == len(retained)
           and len(verified) + len(held) == check.rows)
    return retained, deferred


def _contacts(path):
    _check(path.stat().st_size <= 40_000_000)
    with zipfile.ZipFile(path) as archive:
        _check(len(archive.infolist()) <= 3000 and sum(i.file_size for i in archive.infolist()) <= 220_000_000)
    wb = load_workbook(path, read_only=True, keep_links=False, data_only=False)
    try:
        _check(len(wb.worksheets) == 1)
        sheet = wb.worksheets[0]
        sheet.reset_dimensions()
        rows = sheet.iter_rows()
        heads = [fold(str(c.value or '')) for c in next(rows, [])]
        labels = {'name': 'имя', 'buyer': 'покупатель', 'supplier': 'поставщик', 'phone': 'телефон'}
        _check(len(heads) <= 250 and all(heads.count(label) == 1 for label in labels.values()))
        columns = {field: heads.index(label) for field, label in labels.items()}
        for n, cells in enumerate(rows, 2):
            _check(n <= 30001 and len(cells) <= 250)
            values = {k: read_value(cells[i], k) if i < len(cells) else '' for k, i in columns.items()}
            if not any(values.values()):
                continue
            try:
                role = role_of(values)
            except Problem:
                role = 'unknown'
            yield n, values['name'], values['phone'], role
    finally:
        wb.close()


def _prepare(contacts, orders, held):
    _check(DEFUSEDXML and contacts != orders)
    for path in (contacts, orders):
        _check(path.is_absolute() and path.suffix.lower() == '.xlsx' and not path.is_symlink() and path.is_file())
    _check(isinstance(held, (set, frozenset)) and all(type(n) is int and 2 <= n <= 30001 for n in held))
    retained, deferred = _orders(orders, held)
    rows = list(_contacts(contacts))
    _check(rows)
    existing, directory = defaultdict(set), defaultdict(list)
    fragments = set()
    for pos, items in enumerate((retained, rows)):
        for row in items:
            raw = row[1] if pos == 0 else row[2]
            phone = _phone(raw)
            if not phone:
                # Do not silently join multiple phones. Flag any candidate
                # appearing inside this invalid field, including 8/+7 variants.
                digits = _digits(raw)
                _check(len(digits) <= 1000)
                if len(digits) >= 7:
                    fragments.add(digits)
            elif pos == 0:
                existing[phone].add(row[2])
            else:
                directory[phone].append(row[0])
    def match_key(phone):
        return phone[1:] if len(phone) == 11 and phone[0] == '7' else phone
    candidates = {match_key(p) for p in directory}
    overlaps = set()
    for size in {len(p) for p in candidates}:
        for digits in fragments:
            overlaps.update(digits[i:i+size] for i in range(len(digits)-size+1) if digits[i:i+size] in candidates)
    held_numbers = {_phone(t) for t in deferred}
    lines = {k: [] for k in ('selected', 'supplier', 'both', 'unknown_role', 'missing_phone',
                             'invalid_phone', 'duplicate_phone', 'already_in_orders',
                             'name_conflict', 'compound_overlap', 'invalid_name')}
    from_held = []
    output = io.StringIO(newline='')
    writer = csv.writer(output, delimiter=';', quoting=csv.QUOTE_ALL, lineterminator='\r\n')
    writer.writerow(['Внешний ID', 'Имя', 'Телефон'])
    for n, name, raw, role in rows:
        number = _phone(raw)
        if role != 'buyer':
            reason = 'unknown_role' if role == 'unknown' else role
        elif not raw:
            reason = 'missing_phone'
        elif not number or len(raw) > 80:
            reason = 'invalid_phone'
        elif len(directory[number]) != 1:
            reason = 'duplicate_phone'
        elif number in existing:
            reason = 'already_in_orders' if existing[number] == {fold(name)} else 'name_conflict'
        elif match_key(number) in overlaps:
            reason = 'compound_overlap'
        elif not name or len(name.encode('utf-16-le')) > 240 or re.search(r'[\x00-\x1f\x7f\ufeff\ufffd]', name):
            reason = 'invalid_name'
        else:
            reason = 'selected'
            writer.writerow(['', escaped(name, 'name'), escaped(raw, 'phone')])
            if number in held_numbers:
                from_held.append(n)
        lines[reason].append(n)
    counts = {k: len(v) for k, v in lines.items()}
    _check(sum(counts.values()) == len(rows))
    content = output.getvalue().encode('utf-8-sig')
    _check(len(content) <= 32*1024*1024)
    return content, dict(contacts=len(rows), saved_orders=len(retained), held_lines=sorted(held),
                         selected=counts['selected'], from_held=from_held, counts=counts, lines=lines)


def prepare_delta(contacts, orders, held_lines=frozenset()):
    """Return UTF-8 BOM CSV bytes and a review with counts and physical row numbers only."""
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            return _prepare(contacts, orders, held_lines)
    except Exception:
        raise ValueError('Не прошла сверка книг или отложенных строк. CSV не сформирован.') from None
