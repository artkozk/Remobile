"""Build the exact complement of a verified LiveSklad order batch, offline."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import unicodedata
import warnings

from prepare_livesklad import (
    ACTIVE, Invalid, SheetCheck, check_sheet, digest, key, money, order, review, save, stringify,
)


class Stop(Exception):
    """Only fixed text and counts may leave this process."""


class Arguments(argparse.ArgumentParser):
    def error(self, message):
        # argparse normally echoes arguments, possibly including private paths.
        self.exit(2, 'Проверьте --orders, --previous, --previous-run-id и необязательные '
                  '--hold-lost-deposits и --output.\n')


class Once(argparse.Action):
    def __call__(self, parser, namespace, values, option_string=None):
        if getattr(namespace, self.dest) is not None:
            parser.error('duplicate')
        setattr(namespace, self.dest, values)


def check_path(path, label):
    if not path.is_absolute() or path.suffix.lower() != '.xlsx' or path.is_symlink() or not path.is_file():
        raise Stop(label + ' — нужен абсолютный путь к обычному файлу XLSX.')


def read_orders(path, label):
    check_path(path, label)
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            content, _ = review({'orders': path}, open_advances=True)
    except Invalid:
        raise Stop(label + ' — проверка не пройдена. Сверьте книгу штатным конвертером с --open-advances.') from None
    bundle = json.loads(content)
    dataset, = bundle['datasets']
    rows = dataset['records']
    ids = [row['id'] for row in rows]
    if (bundle['format'] != 'remobile-livesklad-v1' or dataset['kind'] != 'orders'
            or not rows or len(rows) != dataset['expected'] or sorted(set(ids)) != ids
            or dataset['runId'] != 'ls-orders-' + digest(rows)):
        raise Stop(label + ' — нарушена структура проверенной партии заказов.')
    return dataset


def selected_lines(values):
    if (not isinstance(values, (set, frozenset, list, tuple)) or not values
            or any(type(n) is not int or not 2 <= n <= 30001 for n in values)
            or len(set(values)) != len(values)):
        raise Stop('Укажите уникальные номера физических строк данных от 2 до 30001.')
    return set(values)


def parse_lines(value):
    if not re.fullmatch(r'[1-9][0-9]{0,4}(?:,[1-9][0-9]{0,4})*', value):
        raise argparse.ArgumentTypeError('Нужны номера строк через запятую.')
    return [int(n) for n in value.split(',')]


def held_archive_record(row):
    """Keep the original fields and payment for independent offline verification."""
    paid = money(row, 'Оплачено по заказу')
    if (key(row.get('Статус', '')) != 'слился' or money(row, 'Сумма заказа') != 0 or paid <= 0):
        raise Stop('Указанная строка не соответствует условиям карантина. Проверьте номера и исходные поля.')
    # Validate a throwaway copy to reach checks after the price/payment guard,
    # e.g. customer, due date and ready date. Never change the source row.
    code, sort_at, fields, search = order({**row, 'Оплачено по заказу': '0'}, open_advances=True)
    if fields['status'] != 'lost':
        raise Stop('Статус удерживаемой строки не подтверждён.')
    # Match the converter's byte limit using the actual original payment.
    # No held record is appended to the converter's list, even temporarily.
    location = row.get('Локация', '')
    rid = 'ls-orders-' + digest(['orders', key(location), key(code)])
    fields.update(id=rid, location=location, sourceFields=row, paidKopeks=paid)
    return dict(id=rid, location=location, externalId=code, sortAt=sort_at,
                searchText=' '.join(search).lower(), data=fields)


def held_payment(row):
    record = held_archive_record(row)
    paid = record['data']['paidKopeks']
    size = len(stringify(record).encode())
    if size > 49000:
        raise Stop('Удерживаемая строка превышает ограничение размера записи.')
    return paid, size


def read_with_holds(path, requested):
    check_path(path, 'Полная книга')
    held, seen, folded = {}, set(), set()

    def examine(line, row):
        # Check both converter and server keys *before* excluding a row.
        pair = (row.get('Локация', ''), row.get('Номер заказа', ''))
        identity = tuple(key(value) for value in pair)
        canonical = tuple(key(unicodedata.normalize('NFKC', value)) for value in pair)
        if identity in seen or canonical in folded:
            raise Stop('Повтор номера заказа и локации в полной книге, включая карантин.')
        seen.add(identity)
        folded.add(canonical)
        if line not in requested:
            return row
        held[line] = held_payment(row)
        return None

    check = SheetCheck()
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            rows = check_sheet('orders', path, check, None, open_advances=True, order_review=examine)
    except Invalid:
        raise Stop('Полная книга не прошла штатную проверку.') from None
    if check.counts:
        raise Stop(f'Помимо разрешённого карантина обнаружены ошибки — {sum(check.counts.values())}. '
                   'Проверьте полную книгу штатным конвертером.')
    if set(held) != requested or check.rows != len(rows) + len(held):
        raise Stop('Указанные физические строки отсутствуют или нарушен контроль количества.')
    rows.sort(key=lambda row: row['id'])
    if len({row['id'] for row in rows}) != len(rows):
        raise Stop('Повтор ключа в проверенной части книги.')
    # Preserve the normal whole-bundle size guard, including the bytes that
    # would have been consumed by held records and their array separators.
    section = dict(kind='orders', expected=check.rows, records=rows, runId='ls-orders-'+'0'*64)
    size = len(stringify(dict(format='remobile-livesklad-v1', datasets=[section])).encode())
    if size + sum(n+1 for _, n in held.values()) - int(not rows) > 40_000_000:
        raise Stop('Полная книга превышает допустимый объём архива.')
    report = dict(partial=True, held=len(held), heldLines=sorted(held),
                  heldPaidKopeks=sum(paid for paid, _ in held.values()), validated=len(rows),
                  warning='Частичная подготовка. Удержанные заказы и их оплаты остаются только в исходной книге.')
    return dict(records=rows, expected=len(rows)), report


def prepare_remainder(orders, previous, previous_run_id, *, hold_lost_deposits=None):
    if not re.fullmatch('ls-orders-[a-f0-9]{64}', previous_run_id):
        raise Stop('Укажите идентификатор завершённой партии заказов из remobile_imports.')
    old = read_orders(previous, 'Предыдущая книга')
    if previous_run_id != old['runId']:
        raise Stop('Предыдущая книга не соответствует проверенной партии. Запись запрещена.')
    held = {}
    if hold_lost_deposits is None:
        full = read_orders(orders, 'Полная книга')
    else:
        full, held = read_with_holds(orders, selected_lines(hold_lost_deposits))
    indexed = {row['id']: row for row in full['records']}
    missing = changed = 0
    for row in old['records']:
        current = indexed.pop(row['id'], None)
        if current is None:
            missing += 1
        elif stringify(row) != stringify(current):
            # Include sourceFields and every other record field, even when the
            # identity, final total and visible status have not changed.
            changed += 1
    if missing or changed:
        raise Stop(f'Полная книга не подтверждает прежнюю партию. Отсутствует — {missing}, '
                   f'отличается — {changed}. Запись запрещена.')
    # The converter orders all records by ID. Removing the matched keys leaves
    # precisely the same order as conversion of an independent new-only XLSX.
    rows = list(indexed.values())
    if old['expected'] + len(rows) != full['expected']:
        raise Stop('Контроль количества строк не пройден.')
    active = sum(row['data']['status'] in ACTIVE for row in rows)
    stats = dict(full=full['expected'] + held.get('held', 0), previous=old['expected'], matched=old['expected'],
                 additional=len(rows), active=active, closed=len(rows)-active, **held)
    if not rows:
        return None, dict(stats, status='unchanged')
    run = 'ls-orders-' + digest(rows)
    section = dict(kind='orders', expected=len(rows), records=rows, runId=run)
    content = stringify(dict(format='remobile-livesklad-v1', datasets=[section])).encode()
    if len(content) > 40_000_000:
        raise Stop('Превышен допустимый объём архива.')
    return content, dict(stats, status='preview', runId=run, sha256=hashlib.sha256(content).hexdigest())


def main():
    parser = Arguments(description='Отдельный архив дополнительных заказов без подключения к CRM.',
                       allow_abbrev=False)
    parser.add_argument('--orders', required=True, action=Once, type=Path)
    parser.add_argument('--previous', required=True, action=Once, type=Path)
    parser.add_argument('--previous-run-id', required=True, action=Once)
    parser.add_argument('--hold-lost-deposits', action=Once, type=parse_lines, metavar='N,M',
                        help='Удержать только явно сверенные строки «Слился» с нулевым итогом и оплатой.')
    parser.add_argument('--output', action=Once, type=Path)
    args = parser.parse_args()
    try:
        target = args.output
        if target is not None:
            if (not target.is_absolute() or target.suffix.lower() != '.json' or target.exists()
                    or target.is_symlink() or target.parent.is_symlink() or not target.parent.is_dir()):
                raise Stop('Укажите абсолютный путь к новому JSON в отдельном закрытом каталоге.')
            if os.name == 'posix':
                folder = target.parent.stat()
                if folder.st_uid != os.getuid() or folder.st_mode & 0o077:
                    raise Stop('Для результата нужен личный закрытый каталог без доступа группы и остальных.')
        content, report = prepare_remainder(args.orders, args.previous, args.previous_run_id,
                                            hold_lost_deposits=args.hold_lost_deposits)
        if target is not None and content is not None:
            save(content, target)
            report['status'] = 'saved'
        print(stringify(report))
        return 0
    except Stop as exc:
        print(stringify(dict(status='rejected', error=str(exc))), file=sys.stderr)
    except Exception:
        print(stringify(dict(status='error', error='Проверьте книги, доступ и свободное место. '
                             'Не используйте результат без подтверждения saved.')), file=sys.stderr)
    return 1


if __name__ == '__main__':
    sys.exit(main())
