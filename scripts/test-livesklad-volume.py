"""Exercise the in-memory CRM and optionally a four-workbook SQLite cutover."""
from pathlib import Path
import json
import sqlite3
import sys
from subprocess import DEVNULL, run
from tempfile import TemporaryDirectory
from openpyxl import Workbook
from prepare_livesklad import review, save

here = Path(__file__).resolve().parent


def generate(folder, name, headers, rows):
    book = Workbook(write_only=True)
    sheet = book.create_sheet()
    sheet.append(headers.split('|'))
    for row in rows:
        sheet.append(row)
    path = folder / (name + '.xlsx')
    book.save(path)
    return path


def check_clients_cutover(folder, database, previous_revision):
    """Combine contacts without orders with contacts already known from repairs."""
    path = generate(folder, 'contacts', 'Имя|Телефон|Внешний ID|Покупатель|Поставщик', [
        ['Без ремонта', '+7 000 000-01-17', '00027', 'Да', 'Нет'],
        ['С двойной ролью', '+7 000 000-01-18', '00028', 'Да', 'Да'],
        ['Только поставщик', '+7 000 000-01-19', '00029', 'Нет', 'Да'],
        ['Учебный клиент 3099', '80000000120', '00030', 'Да', 'Нет'],
    ])
    clients = folder / 'clients.csv'
    run([sys.executable, '-B', '-X', 'utf8', str(here / 'prepare_livesklad_clients.py'),
         '--clients', str(path), '--output', str(clients)], check=True, stdout=DEVNULL)
    cmd = ['node', str(here / 'live-clients-cutover.mjs'), '--db', str(database), '--csv', str(clients)]

    def invoke(*args):
        return json.loads(run(cmd + list(args), capture_output=True, check=True).stdout)

    plan = invoke()
    assert plan['status'] == 'preview' and plan['revision'] == previous_revision
    assert plan['count'] == 3 and plan['inserted'] == 2 and plan['duplicates'] == 1
    assert plan['duplicateLines'] == [4] and plan['records'] == 10270
    result = invoke('--apply', '--revision', str(plan['revision']), '--sha256', plan['sha256'],
                    '--archive-sha256', plan['archiveSha256'])
    assert result['status'] == 'applied' and all(result['checks'].values())
    replay = invoke()
    assert replay['status'] == 'unchanged' and replay['duplicates'] == 3
    assert replay['revision'] == previous_revision + 1 and replay['existingClients'] == 2
    assert replay['archiveSha256'] == plan['archiveSha256']
    print('Contacts: 2 new, 1 archived match, 1 supplier excluded, no repeat changes.')


def check_private_cutover(folder, payload):
    """Run the actual file-based import against a brand new throwaway database."""
    snapshot = folder / 'review.json'
    database = folder / 'test.sqlite'
    assert not database.exists()
    save(payload, snapshot)
    init = """
      import {openDatabase} from './server/self-host/database.mjs';
      import {loadWorkspace} from './server/workspace.mjs';
      const db=openDatabase(process.argv[1]);
      try { await loadWorkspace(db,'real'); } finally { db.close(); }
    """
    run(['node', '--input-type=module', '-e', init, str(database)], cwd=here.parent, check=True)
    cmd = ['node', str(here / 'live-cutover.mjs'), '--db', str(database), '--archive', str(snapshot)]

    def invoke(*args):
        response = run(cmd + list(args), capture_output=True, check=True)
        return json.loads(response.stdout)

    plan = invoke()
    assert plan['status'] == 'preview'
    assert sum(r['inserted'] for r in plan['sections']) == 10270
    with sqlite3.connect(database) as db:
        assert db.execute('SELECT COUNT(*) FROM remobile_legacy').fetchone()[0] == 0
    db.close()
    applied = invoke('--apply', '--revision', str(plan['revision']), '--sha256', plan['sha256'])
    assert applied['status'] == 'applied' and all(applied['checks'].values())
    assert applied['revision'] == plan['revision'] + 1
    second = invoke()
    assert second['status'] == 'unchanged'
    assert sum(r['duplicates'] for r in second['sections']) == 10270
    check_clients_cutover(folder, database, applied['revision'])
    with sqlite3.connect(database) as db:
        assert db.execute('PRAGMA integrity_check').fetchone() == ('ok',)
        assert db.execute('SELECT COUNT(*) FROM remobile_legacy').fetchone()[0] == 10270
        data, = db.execute("SELECT data FROM remobile_workspaces WHERE id='real'").fetchone()
        state = json.loads(data)
        assert not state['transactions']
        assert sum(item['quantity'] for item in state['stock']) == 510
    db.close()
    print('Private CLI: preview, checksummed apply, 10270 duplicates, 510 units, no new cash movements.')


with TemporaryDirectory(prefix='remobile-volume-') as tmp:
    folder = Path(tmp)
    orders = generate(folder, 'orders',
        'Номер заказа|Статус|Имя|Дата создания|Сумма заказа|Оплачено по заказу|Телефон|Тип устройства|'
        'Марка|Модель|Серийный номер / IMEI|Неисправность|Мастер|Выполненные работы|Установленные запчасти',
        ([str(10000+i), 'Выдан' if i >= 20 else 'Готов', 'Учебный клиент '+str(i),
          '01.12.2026 10:00', 4500, 4500 if i >= 20 else 1200,
          '+7 000 000-01-20' if i == 3099 else '+7 000 000-00-00',
          'Телефон', 'Учебный', 'Тест 15', f'000000{i:05}', 'Не заряжается', 'Приёмщик',
          'Диагностика, чистка контактов и замена разъёма', 'Разъём для учебного устройства']
         for i in range(3100)))
    stock = generate(folder, 'parts',
        'Код|Артикул|Наименование|Остаток|Закупочная|Ремонтная|Склад',
        ([f'{i:05}', f'КОД-{i}', 'Разъём '+str(i), 3, 900, 1700, 'Основной'] for i in range(170)))
    transactions = generate(folder, 'transactions',
        'Дата|Сумма|Статья|Касса|Номер|Форма оплаты|Примечание',
        (['01.12.2026 10:00', 4500 if i % 2 else -900, 'Тестовая операция', 'Основная',
          f'{i:06}', 'Наличные', 'История операций, без повторного зачисления'] for i in range(7000)))
    payload, summary = review(dict(orders=orders, stock=stock, transactions=transactions))
    assert 'Открытых с авансом — 20' in summary
    run(['node', str(here / 'test-livesklad-volume.mjs')], input=payload, check=True)
    if sys.argv[1:] == ['--private-cli']:
        check_private_cutover(folder, payload)
