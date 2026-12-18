"""Synthetic XLSX and the real Remobile CSV parser. No server, listening port or user files."""
from pathlib import Path
import csv
import json
import shutil
import subprocess
import sys
import tempfile

from openpyxl import Workbook
from livesklad_drop import wheels

HERE = Path(__file__).resolve().parent
SCRIPT = HERE / 'prepare_livesklad_clients.py'
HEAD = ['Имя', 'Телефон', 'Внешний ID', 'Покупатель', 'Поставщик']
NAME = 'Тест, "Два"; Проверка'
PHONE = '+7 (000) 000-00-01'
PRIVATE = 'PRIVATE_MARKER'


def book(path, rows):
    wb = Workbook()
    for row in rows:
        wb.active.append(row)
    for cell in wb.active['C'][1:]:
        if type(cell.value) is int:
            cell.number_format = '000000'
    wb.save(path)
    wb.close()


def run(path, *args, fail=False, script=SCRIPT):
    cmd = [sys.executable, '-B', '-X', 'utf8']
    if script != SCRIPT:
        cmd.extend(['-I', '-S'])
    completed = subprocess.run([*cmd, script, '--clients', path, *args], capture_output=True, encoding='utf-8')
    log = completed.stdout + completed.stderr
    assert all(value not in log for value in (NAME, PHONE, PRIVATE, str(path), 'Traceback')), 'Unexpected diagnostic data'
    assert completed.returncode == int(fail), log
    return log


def parse(data):
    code = """
    import {prepareRows,exportCSV,addRows} from './server/transfer-rows.mjs';
    import {groupedClients} from './public/remobile/transfer-data.js';
    import {readFileSync} from 'node:fs';
    import assert from 'node:assert/strict';
    const csv=readFileSync(0,'utf-8'), now='2026-03-01T12:00:00Z';
    const state={orders:[],activity:[]};
    const plan=prepareRows('clients',state,csv,now);
    assert.equal(plan.summary.errors+plan.summary.duplicates,0);
    addRows('clients',state,plan.added,'test',now);
    assert.ok(groupedClients(state).every(row=>row.orders.length===0));
    assert.equal(prepareRows('clients',state,csv,now).summary.duplicates,plan.added.length);
    assert.equal(prepareRows('clients',state,exportCSV('clients',state).csv,now).summary.duplicates,plan.added.length);
    const conflict={orders:[{id:'one',phone:'80000000001',customer:'Другой клиент'}]};
    assert.equal(prepareRows('clients',conflict,csv,now).summary.errors,1);
    console.log(JSON.stringify(plan.added.map(row=>[row.externalId,row.name,row.phone])));
    """
    parsed = subprocess.run(['node', '--input-type=module', '-e', code], cwd=HERE.parent, input=data, capture_output=True)
    assert parsed.returncode == 0, 'Remobile CSV parser check failed'
    return json.loads(parsed.stdout)


def tests(root):
    path = root / (PRIVATE+'.xlsx')
    result = root / 'clients.csv'
    rows = [HEAD,
            [NAME, PHONE, '00042', True, False],
            [NAME, '', 23, 'да', 'нет'],
            ['@Проверка', '0001234', "'001", 1, 1],
            ['Номер', '1234567', '00000000000000000001', 1, 0],
            [PRIVATE, '0001234', '00042', 'нет', 'да']]
    book(path, rows)
    before = path.read_bytes()
    log = run(path)
    assert 'без записи' in log and 'клиентов — 4' in log and not result.exists()
    assert 'пропущено — 1' in log and 'двойной ролью — 1' in log and 'Внешний ID 3' in log
    run(path, '--output', result)
    raw = result.read_bytes()
    run(path, '--output', result, fail=True)
    assert result.read_bytes() == raw and path.read_bytes() == before
    assert raw.startswith(b'\xef\xbb\xbf') and PRIVATE.encode() not in raw
    cells = list(csv.reader(raw.decode('utf-8-sig').splitlines(), delimiter=';'))
    assert cells[1][2] == "'"+PHONE and cells[3][1] == "'@Проверка" and cells[2][0] == "'000023"
    assert parse(raw) == [['00042', NAME, PHONE], ['000023', NAME, ''],
                          ["'001", '@Проверка', '0001234'], ['00000000000000000001', 'Номер', '1234567']]
    if len(sys.argv) == 3 and sys.argv[1] == '--wheels':
        kit = root / 'kit'
        (kit / 'wheels').mkdir(parents=True)
        for file in [SCRIPT, HERE/'prepare_livesklad.py', HERE/'livesklad_drop.py']:
            shutil.copy(file, kit)
        for file in wheels:
            shutil.copy(Path(sys.argv[2])/file, kit/'wheels')
        target = root/'portable.csv'
        run(path, '--output', target, script=kit/SCRIPT.name)
        assert target.read_bytes() == raw
    target = root/'invalid.csv'
    failures = [HEAD, rows[1], [PRIVATE, '80000000001', '00043', 'да', 'нет'],
                [NAME, '1234567', '00042', 1, 0], [NAME, '', '', 1, 0],
                ['=1+1', '1234567', '', 1, 0], [NAME, '', 10**15, 1, 0],
                [NAME, '1234567', '00044', '', 0], [NAME, '1234567,1234567', '88', 1, 0]]
    book(path, failures)
    log = run(path, '--output', target, fail=True)
    for needle in ('3 (первая — 2)', '4 (первая — 2)', 'Формула', 'признак роли', 'формат', 'телефон'):
        assert needle in log, log
    assert not target.exists()
    book(path, [HEAD+[' телефон '], rows[1]])
    assert 'Повтор заголовка' in run(path, fail=True)
    book(path, [['Название', 'Номер', 'Категория'], [NAME, '000008', 'Клиент'], [PRIVATE, '', 'Поставщик']])
    mapping = ('--name-column', 'Название', '--id-column', 'Номер', '--role-column', 'Категория')
    assert 'клиентов — 1' in run(path, *mapping)
    run(path, *mapping, '--phone-column', 'Номер', fail=True)
    run(path, *mapping, '--clients-only', fail=True)
    run(path, *mapping, '--phone-column', PRIVATE, fail=True)
    book(path, [['Имя', 'Телефон'], [NAME, PHONE]])
    run(path, fail=True)
    assert 'клиентов — 1' in run(path, '--clients-only')
    book(path, [HEAD, rows[-1]])
    run(path, '--clients-only', fail=True)
    run(path, '--output', target, fail=True)
    assert not target.exists()
    path.write_bytes(b'Not a spreadsheet')
    run(path, '--clients-only', '--output', target, fail=True)
    assert not target.exists()
    print('Clients passed: roles, duplicate pairs, explicit mapping, reversible cells, no write on failure, actual CSV parser.')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as working:
        tests(Path(working))
