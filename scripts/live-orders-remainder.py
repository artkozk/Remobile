"""Build the exact complement of a verified LiveSklad order batch, offline."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import warnings

from prepare_livesklad import ACTIVE, Invalid, digest, review, save, stringify


class Stop(Exception):
    """Only fixed text and counts may leave this process."""


class Arguments(argparse.ArgumentParser):
    def error(self, message):
        # argparse normally echoes arguments, possibly including private paths.
        self.exit(2, 'Проверьте параметры --orders, --previous, --previous-run-id и необязательный --output.\n')


class Once(argparse.Action):
    def __call__(self, parser, namespace, values, option_string=None):
        if getattr(namespace, self.dest) is not None:
            parser.error('duplicate')
        setattr(namespace, self.dest, values)


def read_orders(path, label):
    if not path.is_absolute() or path.suffix.lower() != '.xlsx' or path.is_symlink() or not path.is_file():
        raise Stop(label + ' — нужен абсолютный путь к обычному файлу XLSX.')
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


def prepare_remainder(orders, previous, previous_run_id):
    if not re.fullmatch('ls-orders-[a-f0-9]{64}', previous_run_id):
        raise Stop('Укажите идентификатор завершённой партии заказов из remobile_imports.')
    old = read_orders(previous, 'Предыдущая книга')
    if previous_run_id != old['runId']:
        raise Stop('Предыдущая книга не соответствует проверенной партии. Запись запрещена.')
    full = read_orders(orders, 'Полная книга')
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
    stats = dict(full=full['expected'], previous=old['expected'], matched=old['expected'],
                 additional=len(rows), active=active, closed=len(rows)-active)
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
        content, report = prepare_remainder(args.orders, args.previous, args.previous_run_id)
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
