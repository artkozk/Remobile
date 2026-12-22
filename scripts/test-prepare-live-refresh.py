"""Use synthetic workbooks only. No database, listener, external API or credentials."""
from contextlib import redirect_stderr, redirect_stdout
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
import runpy
import sys
import tempfile
from unittest.mock import patch

from openpyxl import Workbook
from prepare_livesklad import digest, review

CLI = Path(__file__).with_name('prepare-live-refresh.py')
main = runpy.run_path(str(CLI))['main']
PRIVATE = 'НеВыводитьТестовыеДанные'
HEAD = ['Номер заказа', 'Статус', 'Имя', 'Дата создания', 'Сумма заказа', 'Оплачено по заказу',
        'Локация', 'Неисправность', 'Дата изменения']
OPEN = ['0007', 'В работе', PRIVATE, '18.12.2026', 0, '400,01', 'A']
CLOSED = ['0007', 'Выдан', PRIVATE, '10.12.2026', 330, '100,05', 'Б']
FIRST = ['0008', 'Слился', PRIVATE, '10.12.2026', 0, '101,01', 'A', 'Звук', '11.12.2026']
SECOND = ['0009', 'Слился', PRIVATE, '09.12.2026', 0, '8,99', 'Б']
CHANGED = ['0007', 'Готов', *OPEN[2:4], 995, '400,01', 'A']
NEW = ['0010', 'Новый', PRIVATE, '19.12.2026', 0, '300,02', 'Б']
LATEST = [SECOND, CHANGED, [], NEW, CLOSED, [*FIRST[:-1], '19.12.2026']]


def book(path, rows, header=HEAD):
    wb = Workbook()
    try:
        wb.active.append(header)
        for row in rows:
            wb.active.append(row)
        wb.save(path)
    finally:
        wb.close()
    return path


def invoke(*args, expected=0):
    out, err = StringIO(), StringIO()
    with patch.object(sys, 'argv', [str(CLI), *map(str, args)]), redirect_stdout(out), redirect_stderr(err):
        try:
            code = main()
        except SystemExit as exc:
            code = exc.code
    assert code == expected, (code, out.getvalue(), err.getvalue())
    assert PRIVATE not in out.getvalue() + err.getvalue()
    assert bool(out.getvalue()) == (code == 0) and bool(err.getvalue()) == (code != 0)
    if code == 2:
        return
    result = json.loads((err if code else out).getvalue())
    if code:
        assert result['status'] == 'rejected'
    return result


def exercise(folder):
    previous = book(folder/'old.xlsx', [OPEN, FIRST, [], CLOSED, SECOND])
    orders = book(folder/'new.xlsx', LATEST)
    valid = book(folder/'valid.xlsx', [CHANGED, NEW, CLOSED])
    history = ['Дата', 'Сумма', 'Статья', 'Номер']
    entry = ['18.12.2026', '101,01', 'Оплата', '0008']
    ledger = [entry, entry, [*entry[:2], 'Аванс', '0008'], ['19.12.2026', '-0,01', PRIVATE, '0002']]
    transactions = book(folder/'ledger.xlsx', ledger, history)
    parts = ['Код', 'Наименование', 'Остаток', 'Закупочная', 'Ремонтная']
    stock = book(folder/'stock.xlsx', [['003', PRIVATE, 7, '10,03', 90]], parts)
    args = ['--orders', orders, '--previous', previous, '--hold-lost-deposits', '6,3']
    others = ['--stock', stock, '--transactions', transactions]
    target = folder/'checked.json'
    originals = [p.read_bytes() for p in (orders, previous, transactions, stock)]
    preview = invoke(*args, *others)
    assert not target.exists() and preview['partial'] and preview['warning']
    assert 'Полных повторов — 1' in preview['multiplicity'][1]
    assert '19.12.2026' in preview['sections'][0]['dates'][0]
    assert '19.12.2026' in preview['sections'][1]['dates'][0]
    assert preview['orders'] == dict(previous=4, full=5, validated=3, added=1, unchanged=1, changed=1,
                                     held=2, heldLines=[2, 7], previousHeldLines=[3, 6], heldPaidKopeks=11000)
    archived = folder/'archived.json'
    stats = invoke(*args, *others, '--archive-held', '--output', archived)
    complete = json.loads(archived.read_bytes())['datasets'][0]
    assert not stats['partial'] and stats['orders']['validated'] == complete['expected'] == 5
    assert complete['runId'] == 'ls-orders-' + digest(complete['records'])
    kept = [item['data'] for item in complete['records'] if item['data'].get('archivedUnallocatedPayment')]
    assert len(kept) == 2 and sum(o['paidKopeks'] for o in kept) == 11000
    assert all(o['status'] == 'lost' and o['agreedKopeks'] == 0 for o in kept)
    invoke(*args[:4], '--archive-held', expected=1)
    assert invoke(*args, *others, '--output', target) == dict(preview, status='saved')
    expected, _ = review(dict(orders=valid, transactions=transactions, stock=stock),
                         open_advances=True, preserve_transactions=True)
    assert target.read_bytes() == expected and preview['sha256'] == sha256(expected).hexdigest()
    assert originals == [p.read_bytes() for p in (orders, previous, transactions, stock)]
    approved, cash, inventory = json.loads(expected)['datasets']
    for section in (approved, cash, inventory):
        assert section['runId'] == 'ls-' + section['kind'] + '-' + digest(section['records'])
    data = {r['externalId'] + r['location']: r['data'] for r in approved['records']}
    assert set(data) == {'0007A', '0007Б', '0010Б'}
    assert data['0007Б']['paymentDeferred'] and data['0007A']['paidKopeks'] == 40001
    assert data['0010Б']['agreedKopeks'] is None and data['0010Б']['paidKopeks'] == 30002
    assert cash['expected'] == len(set(r['id'] for r in cash['records'])) == 4
    assert sum(r['data']['signedKopeks'] for r in cash['records']) == 30302
    assert inventory['records'][0]['data']['quantity'] == 7
    invoke(*args, *others, '--output', target, expected=1)
    assert target.read_bytes() == expected

    book(orders, reversed(LATEST))
    book(transactions, reversed(ledger), history)
    assert invoke(*args, *others)['sha256'] == preview['sha256']
    assert invoke(*args)['sections'] == preview['sections'][:1]
    assert invoke(*others)['sections'] == preview['sections'][1:]
    assert invoke('--stock', stock)['sections'] == preview['sections'][2:]
    assert invoke('--transactions', transactions)['sections'] == preview['sections'][1:2]
    assert not invoke('--orders', valid, '--previous', valid)['partial']

    blocked = folder/'blocked.json'

    def reject(*flags):
        report = invoke(*flags, '--output', blocked, expected=1)
        assert not blocked.exists()
        return report['error']

    for flags in ([], args[:2], args[:4], [*args[:-1], '2,7'], [*args[:-1], '3,3,6'],
                  ['--previous', previous, *others], ['--orders', orders, '--previous', valid]):
        reject(*flags)
    invoke(*args, '--orders', PRIVATE, expected=2)
    invoke(*args[:-1], PRIVATE, expected=2)
    for rows in [LATEST[:-1], [*LATEST, ['0099', *SECOND[1:]]],
                 [*LATEST[:-1], [*FIRST[:7], 'Экран']], [*LATEST[:-1], [*FIRST[:5], 0, 'A']],
                 [[*SECOND[:5], '9,00', 'Б'], *LATEST[1:-1], [*FIRST[:5], 101, 'A', 'Звук']]]:
        book(orders, rows)
        assert 'карантин' in reject(*args, *others)
    for rows in [LATEST[:4] + LATEST[5:], [*LATEST, SECOND], [*LATEST, ['０００９', *NEW[1:]]],
                 [*LATEST, ['0100', 'Выдан', *SECOND[2:]]], [*LATEST, ['0100', *OPEN[1:4], 100, 101]],
                 [*LATEST[:-1], [*FIRST[:2], None, *FIRST[3:]]]]:
        book(orders, rows)
        reject(*args, *others)
    book(orders, LATEST)
    book(transactions, [entry, [entry[0], '=1+6', PRIVATE]], history)
    reject(*args, *others)
    book(transactions, ledger, history)
    book(stock, [['003', PRIVATE, '=1+6', 10, 90]], parts)
    reject(*args, *others)
    book(previous, [OPEN, SECOND, [], CLOSED, [*FIRST[:5], 1, 'A', 'Звук']])
    assert 'карантин' in reject(*args)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix=PRIVATE) as root:
        exercise(Path(root).resolve())
    print('OK — полный срез, карантин, авансы, кратность истории, остатки, защита от частичной записи.')
