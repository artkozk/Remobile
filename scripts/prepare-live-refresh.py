"""Reconcile two full order exports before preparing an offline LiveSklad refresh."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import runpy
import sys
from typing import NamedTuple
import unicodedata
import warnings

from prepare_livesklad import (
    Invalid, SECTIONS, SheetCheck, check_sheet, date_lines, digest, key, money, prepare, save, stringify, totals,
)

# The earlier CLI has a hyphen in its filename. Load only that trusted sibling,
# without invoking its main() or duplicating the rules for a held payment.
remainder = runpy.run_path(str(Path(__file__).resolve().with_name('live-orders-remainder.py')))
Stop = remainder['Stop']
Once = remainder['Once']


class Held(NamedTuple):
    fingerprint: str
    line: int
    paid: int
    size: int


class Arguments(argparse.ArgumentParser):
    def error(self, message):
        self.exit(2, 'Проверьте --orders с --previous, --hold-lost-deposits для прежней книги, '
                  '--transactions, --stock и --output.\n')


def inspect_orders(path, label, dates=None, preserved=None):
    """Validate all rows, retaining only fingerprints and counters for holds."""
    remainder['check_path'](path, label)
    held, seen, folded = {}, set(), set()

    def examine(line, row):
        # A held row must not hide a duplicate in the portion being imported.
        pair = (row.get('Локация', ''), row.get('Номер заказа', ''))
        identity = tuple(map(key, pair))
        canonical = tuple(key(unicodedata.normalize('NFKC', s)) for s in pair)
        if identity in seen or canonical in folded:
            raise Stop(label + ' — повтор номера и локации, включая отложенные заказы.')
        seen.add(identity)
        folded.add(canonical)
        if (key(row.get('Статус', '')) != 'слился' or money(row, 'Сумма заказа') != 0
                or money(row, 'Оплачено по заказу') == 0):
            return row
        paid, size = remainder['held_payment'](row)
        held[identity] = Held(digest(row), line, paid, size)
        if preserved is not None:
            record = remainder['held_archive_record'](row)
            record['data']['archivedUnallocatedPayment'] = True
            if len(stringify(record).encode()) > 49000:
                raise Stop('Архивная строка превышает ограничение размера записи.')
            preserved.append(record)
        return None

    check = SheetCheck()
    rows = check_sheet('orders', path, check, dates, open_advances=True, order_review=examine)
    if check.counts or check.rows != len(rows) + len(held):
        raise Stop(label + ' — проверьте ошибки вне допустимого карантина. ' + ' '.join(check.describe()))
    if not rows:
        raise Stop(label + ' — нет проверенных заказов для полной сверки.')
    rows.sort(key=lambda r: r['id'])
    # Keep the same whole-sheet size guard as live-orders-remainder, including holds.
    section = dict(kind='orders', expected=len(rows), records=rows, runId='ls-orders-' + digest(rows))
    size = len(stringify(dict(format='remobile-livesklad-v1',
                              datasets=[dict(section, expected=check.rows)])).encode())
    if size + sum(item.size + 1 for item in held.values()) > 40_000_000:
        raise Stop(label + ' — полная книга превышает допустимый объём архива.')
    return section, held


def reconcile(orders, previous, requested, dates, archive_held=False):
    approved = set() if requested is None else remainder['selected_lines'](requested)
    old, held = inspect_orders(previous, 'Предыдущая книга')
    if {item.line for item in held.values()} != approved:
        raise Stop('Согласованные строки не совпадают с карантином предыдущей полной книги. '
                   'Сверьте исходную книгу с отчётом переноса.')
    fingerprints = {r['id']: digest(r) for r in old['records']}
    del old
    preserved = [] if archive_held else None
    latest, pending = inspect_orders(orders, 'Новая книга', dates, preserved)
    changed = {k for k in held.keys() & pending.keys() if held[k].fingerprint != pending[k].fingerprint}
    missing, extra = held.keys() - pending.keys(), pending.keys() - held.keys()
    if changed or missing or extra:
        lines = ', '.join(map(str, sorted(pending[k].line for k in changed | extra)[:8]))
        raise Stop(f'Внимание, изменился карантин. Пропало или исправлено — {len(missing)}, '
                   f'отличается — {len(changed)}, новых — {len(extra)}. '
                   + (f'Строки новой книги (до 8) — {lines}. ' if lines else '')
                   + 'Требуется отдельная сверка. Пакет не создан.')
    current = {r['id']: digest(r) for r in latest['records']}
    absent = len(fingerprints.keys() - current.keys())
    if absent:
        raise Stop(f'В новом полном срезе отсутствуют прежние заказы — {absent}. Проверьте период и филиалы.')
    same = sum(current[k] == v for k, v in fingerprints.items())
    report = dict(previous=len(fingerprints) + len(held), full=len(current) + len(pending),
                  validated=len(current), unchanged=same, changed=len(fingerprints) - same,
                  added=len(current) - len(fingerprints), held=len(pending),
                  heldLines=sorted(item.line for item in pending.values()),
                  previousHeldLines=sorted(approved), heldPaidKopeks=sum(item.paid for item in pending.values()))
    if archive_held:
        rows = sorted([*latest['records'], *preserved], key=lambda r: r['id'])
        latest.update(records=rows, expected=len(rows), runId='ls-orders-' + digest(rows))
        report.update(archived=len(preserved), validated=len(rows), added=report['added'] + len(preserved))
    return latest, report


def prepare_refresh(*, orders=None, previous=None, hold_lost_deposits=None, transactions=None, stock=None,
                    archive_held=False):
    if archive_held and not (orders and previous and hold_lost_deposits):
        raise Stop('Для сохранения архивных платежей нужны две книги заказов и ранее отложенные строки.')
    if not any((orders, transactions, stock)):
        raise Stop('Нужна хотя бы одна полная книга.')
    if bool(orders) != bool(previous) or (not orders and hold_lost_deposits is not None):
        raise Stop('Для сверки заказов нужны обе полные книги. Карантин задаётся только для прежней.')
    report, datasets, dates = dict(status='preview', partial=False), [], {}
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        if orders:
            dates['orders'] = {}
            section, report['orders'] = reconcile(orders, previous, hold_lost_deposits, dates['orders'], archive_held)
            datasets.append(section)
            if report['orders']['held'] and not archive_held:
                report.update(partial=True, warning='Удержанные заказы и их оплаты исключены из раздела заказов.')
        others = {k: v for k, v in (('transactions', transactions), ('stock', stock)) if v}
        if others:
            for kind, path in others.items():
                remainder['check_path'](path, SECTIONS[kind][0])
            notes = [] if transactions else None
            body = prepare(others, review_dates=dates, history_notes=notes)
            datasets.extend(json.loads(body)['datasets'])
            if notes:
                # The remaining notes include every repeated row number. Keep
                # this overview compact even for large transaction histories.
                report['multiplicity'] = notes[:2]
    content = stringify(dict(format='remobile-livesklad-v1', datasets=datasets)).encode()
    if len(content) > 40_000_000:
        raise Stop('Архив превышает 40 МБ. Сверьте полные разделы по отдельности.')
    report['sections'] = []
    for section in datasets:
        kind = section['kind']
        rows = [r['data'] for r in section['records']]
        report['sections'].append(dict(kind=kind, expected=len(rows), runId=section['runId'],
                                       totals=list(totals(kind, rows)),
                                       dates=list(date_lines(kind, rows, dates[kind]))))
    report['sha256'] = hashlib.sha256(content).hexdigest()
    return content, report


def main():
    parser = Arguments(description='Подготовка полного среза Лайвсклада без подключения к CRM.',
                       allow_abbrev=False)
    for field in [*SECTIONS, 'previous', 'output']:
        parser.add_argument('--' + field, type=Path, action=Once)
    parser.add_argument('--hold-lost-deposits', type=remainder['parse_lines'], action=Once, metavar='N,M',
                        help='Согласованные номера строк только ПРЕДЫДУЩЕЙ полной книги заказов.')
    parser.add_argument('--archive-held', action='store_true',
                        help='Включить неизменные отложенные строки в архив без новых проводок.')
    args = vars(parser.parse_args())
    target = args.pop('output')
    try:
        if target is not None:
            if (not target.is_absolute() or target.suffix.lower() != '.json' or target.exists()
                    or target.is_symlink() or target.parent.is_symlink() or not target.parent.is_dir()):
                raise Stop('Укажите абсолютный путь к новому JSON в отдельном закрытом каталоге.')
            if os.name == 'posix':
                folder = target.parent.stat()
                if folder.st_uid != os.getuid() or folder.st_mode & 0o077:
                    raise Stop('Для результата нужен личный закрытый каталог без доступа группы и остальных.')
        content, report = prepare_refresh(**args)
        if target:
            save(content, target)
            report['status'] = 'saved'
        print(stringify(report))
        return 0
    except Stop as exc:
        print(stringify(dict(status='rejected', error=str(exc))), file=sys.stderr)
    except Invalid:
        print(stringify(dict(status='rejected', error='Проверьте книги штатным конвертером, '
                             'место сохранения и размер пакета.')), file=sys.stderr)
    except Exception:
        print(stringify(dict(status='error', error='Проверьте формат XLSX, доступ и свободное место. '
                             'Не используйте результат без подтверждения saved.')), file=sys.stderr)
    return 1


if __name__ == '__main__':
    sys.exit(main())
