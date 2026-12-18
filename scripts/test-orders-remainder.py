"""Synthetic XLSX only. Pass generated archives to Node via stdin, never to a server."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile

from openpyxl import Workbook
from prepare_livesklad import review

HERE = Path(__file__).resolve().parent
HEAD = ['Номер заказа', 'Статус', 'Имя', 'Дата создания', 'Сумма заказа',
        'Оплачено по заказу', 'Локация', 'Ориентировочная цена', 'Дата изменения']
MARKER = 'ТестовоеИмяНеПечатать'
QUEUE = [
    ['00172', 'Ждет запчасть', MARKER, '01.12.2026', 0, '4000,01', 'A', 5000, '02.12.2026'],
    ['00173', 'Готов', MARKER, '02.12.2026', 5500, '1500,02', 'A'],
]
NEW = [
    ['00172', 'Выдан', MARKER, '12.11.2026', 3000, 2500, 'B'],
    ['00174', 'Без ремонта', MARKER, '10.11.2026', 0, 0, 'A'],
    ['01275', 'На согласовании', MARKER, '17.12.2026', None, '0,11', 'A'],
]

# Use the shipped CLI's cutover entry point, which calls the real preview/apply
# handler. No server, listener or named database is opened.
NODE_CHECK = r"""
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openDatabase} from './server/self-host/database.mjs';
import {loadWorkspace} from './server/workspace.mjs';
import {paid,dueFor,balance} from './public/remobile/shared.js';
import {cutover} from './scripts/live-cutover.mjs';

const [queue,extra,full]=JSON.parse(readFileSync(0,'utf8')).map(s=>Buffer.from(s,'utf8'));
const db=openDatabase(':memory:'),sqlite=db.sqlite;
const load=()=>loadWorkspace(db,'real');
const apply=async(bytes,count)=>{
  const preview=await cutover(sqlite,bytes);
  assert.equal(preview.status,'preview');
  assert.equal(preview.sections[0].inserted,count);
  const options={apply:true,revision:preview.revision,sha256:preview.sha256};
  const result=await cutover(sqlite,bytes,options);
  assert.equal(result.status,'applied');
  assert.ok(Object.values(result.checks).every(Boolean));
  return options;
};
try{
  const fresh=await load();
  await apply(queue,2);
  const first=JSON.parse(queue).datasets[0];
  const saved=sqlite.prepare("SELECT id,expected,completed FROM remobile_imports WHERE kind='orders'").get();
  assert.equal(saved.id,first.runId);
  assert.equal(saved.expected,first.expected);
  assert.equal(saved.completed,1);
  const previous=await load();
  assert.equal(previous.revision,fresh.revision+1);
  await assert.rejects(cutover(sqlite,full));
  assert.deepEqual(await load(),previous);
  const options=await apply(extra,3);
  const after=await load();
  assert.equal(after.revision,previous.revision+1);
  assert.equal(after.state.orders.length,5);
  assert.equal(after.state.nextOrder,1276);
  const original=after.state.orders.find(o=>o.number==='00172'&&o.location==='A');
  assert.equal(original.priceConfirmed,false);
  assert.equal(original.agreedKopeks,null);
  assert.equal(paid(after.state,original.id),400001);
  const issued=after.state.orders.find(o=>o.number==='00172'&&o.location==='B');
  assert.equal(dueFor(after.state,issued),50000);
  assert.equal(after.state.transactions.length,0);
  assert.equal(balance(after.state,'cash'),0);
  assert.equal(balance(after.state,'bank'),0);
  const actual=sqlite.prepare('SELECT id,data,external_id,location,search_text,sort_at FROM remobile_legacy ORDER BY id').all();
  assert.deepEqual(actual.map(r=>({id:r.id,data:JSON.parse(r.data),externalId:r.external_id,location:r.location,
    searchText:r.search_text,sortAt:r.sort_at})),JSON.parse(full).datasets[0].records);
  for(const [bytes,params] of [[extra,{}],[extra,options],[queue,{}]]){
    const repeat=await cutover(sqlite,bytes,params);
    assert.equal(repeat.status,'unchanged');
    assert.equal(repeat.sections[0].duplicates,repeat.sections[0].count);
    assert.deepEqual(await load(),after);
  }
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM remobile_imports WHERE completed=1").get().n,2);
}finally{db.close();}
"""


def book(path, rows):
    wb = Workbook()
    try:
        wb.active.append(HEAD)
        for row in rows:
            wb.active.append(row)
        wb.save(path)
    finally:
        wb.close()
    return path


def archive(path):
    return review({'orders': path}, open_advances=True)[0]


def check_quarantine(root, previous, full, run_id, cli, remainder):
    module = runpy.run_path(str(HERE/'live-orders-remainder.py'))
    first = ['02101', 'Слился', MARKER, '01.11.2026', '0,00', '123,45', 'A']
    second = ['02102', 'Слился', MARKER, '01.11.2026', 0, '6,78', 'A']
    # Physical lines 3 and 6. An empty line is neither a record nor a hold.
    sample = [QUEUE[0], first, [], QUEUE[1], second, *NEW]
    book(full, sample)
    original = full.read_bytes()
    target = root/'checked-only.json'
    flags = ['--hold-lost-deposits', '3,6']
    for bad in ([], ['--hold-lost-deposits'], ['--hold-lost-deposits', '3,3,6'],
                ['--hold-lost-deposits', '3,6,'], [*flags, *flags]):
        cli(*bad, '--output', target, ok=False)
        assert not target.exists()
    preview = cli(*flags)
    assert preview['partial'] and preview['held'] == 2 and preview['heldLines'] == [3, 6]
    assert preview['heldPaidKopeks'] == 13023
    assert preview['full'] == 7 and preview['validated'] == 5
    assert preview['matched'] == 2 and preview['additional'] == 3
    saved = cli(*flags, '--output', target)
    assert saved == dict(preview, status='saved')
    assert target.read_bytes() == remainder and full.read_bytes() == original

    def prepare(lines, key=run_id):
        return module['prepare_remainder'](full, previous, key, hold_lost_deposits=lines)

    def blocked(lines, key=run_id):
        try:
            prepare(lines, key)
        except module['Stop'] as exc:
            assert MARKER not in str(exc)
            return
        raise AssertionError('Expected rejected quarantine')

    assert prepare({6, 3}) == (remainder, preview)
    for bad in (None, set(), True, ['3', '6'], [3, 6, 6], {1, 3, 6}, {3}, {6}, {3, 4, 6},
                {2, 3, 6}, {3, 6, 30001}, {3, 6, 30002}):
        blocked(bad)
    blocked({3, 6}, 'ls-orders-'+'0'*64)
    for column, value in [(0, None), (1, 'Выдан'), (1, 'Без ремонта'), (1, 'Новый'), (2, None),
                          (3, 'не дата'), (4, None), (4, 1), (5, 0), (5, -1), (5, '=1+2'),
                          (0, QUEUE[0][0]), (0, second[0]), (0, '０２１０２')]:
        row = first.copy()
        row[column] = value
        book(full, [QUEUE[0], row, *sample[2:]])
        blocked({3, 6})
    for extra in ([*first], [*first[:4], 0, 0, 'A'], [*NEW[0][:4], 0, 200, 'C']):
        book(full, [*sample, extra])
        blocked({3, 6})
    changed = QUEUE[0].copy()
    changed[7] = 5500
    book(full, [changed, *sample[1:]])
    blocked({3, 6})
    book(full, [[], *sample[1:]])
    blocked({3, 6})
    book(full, sample[:5])
    content, held_only = prepare({3, 6})
    assert content is None and held_only['partial'] and held_only['status'] == 'unchanged'

    # Exercise high physical row numbers in a generated, non-empty full sheet.
    large = [*QUEUE, *[[str(20000+i), 'Выдан', MARKER, '01.11.2026', 0, 0, 'B'] for i in range(3103)]]
    large[2711-2], large[3027-2] = first, second
    book(full, large)
    content, report = prepare({2711, 3027})
    assert report['full'] == 3105 and report['validated'] == 3103 and report['additional'] == 3101
    assert report['heldLines'] == [2711, 3027] and report['heldPaidKopeks'] == 13023
    records = json.loads(content)['datasets'][0]['records']
    assert len(records) == 3101 and all(r['data']['status'] == 'issued' for r in records)


def check(root):
    previous = book(root/'queue.xlsx', QUEUE)
    full = book(root/'full.xlsx', [NEW[0], QUEUE[1], NEW[1], QUEUE[0], NEW[2]])
    output = root/'new-only.json'
    first = archive(previous)
    complete = archive(full)
    run_id = json.loads(first)['datasets'][0]['runId']

    def cli(*flags, run=run_id, ok=True, source=full):
        cmd = [sys.executable, '-B', '-X', 'utf8', str(HERE/'live-orders-remainder.py'),
               '--orders', str(source), '--previous', str(previous)]
        if run is not None:
            cmd.extend(['--previous-run-id', run])
        result = subprocess.run([*cmd, *map(str, flags)], capture_output=True, encoding='utf8', timeout=30)
        for value in (MARKER, str(root), '4000,01', '00172', 'Traceback'):
            assert value not in result.stdout + result.stderr
        if not ok:
            assert result.returncode != 0 and not result.stdout
            return
        assert result.returncode == 0 and not result.stderr
        return json.loads(result.stdout)

    preview = cli()
    assert preview['status'] == 'preview' and not output.exists()
    assert preview['full'] == 5 and preview['matched'] == preview['previous'] == 2
    assert preview['additional'] == 3 and preview['active'] == 1 and preview['closed'] == 2
    saved = cli('--output', output)
    assert saved == dict(preview, status='saved')
    remainder = output.read_bytes()
    assert remainder == archive(book(root/'separate.xlsx', NEW))
    assert hashlib.sha256(remainder).hexdigest() == preview['sha256']
    assert json.loads(remainder)['datasets'][0]['runId'] == preview['runId']
    cli('--output', output, ok=False)
    assert output.read_bytes() == remainder
    node = subprocess.run(['node', '--input-type=module', '-e', NODE_CHECK], cwd=HERE.parent,
                          input=json.dumps([s.decode() for s in (first, remainder, complete)]).encode(),
                          capture_output=True, timeout=30)
    assert node.returncode == 0, 'Synthetic Node archive check failed'
    target = root/'next.json'

    def blocked(**kwargs):
        cli('--output', target, ok=False, **kwargs)
        assert not target.exists()

    blocked(run=None)
    blocked(run='ls-orders-'+'0'*64)
    blocked(run=MARKER)
    blocked(source=Path('relative.xlsx'))
    book(full, [*NEW, *QUEUE, NEW[0]])
    blocked()
    book(full, [*NEW, QUEUE[1]])
    blocked()
    for column, changed in [(1, 'Новый'), (5, 4000), (6, 'C'), (7, 5100)]:
        row = QUEUE[0].copy()
        row[column] = changed
        book(full, [*NEW, row, QUEUE[1]])
        blocked()
    book(full, [*QUEUE, [*NEW[0][:4], 0, 2500, 'B']])
    blocked()
    book(full, [*NEW, *QUEUE])
    book(previous, QUEUE[:1])
    blocked()
    book(previous, list(reversed(QUEUE)))
    assert cli() == preview
    # Change a review-only column. It is intentionally outside the archive.
    book(full, [[*QUEUE[0][:-1], '18.12.2026'], QUEUE[1], *reversed(NEW)])
    assert cli('--output', target) == saved and target.read_bytes() == remainder
    book(full, QUEUE)
    empty = root/'empty.json'
    same = cli('--output', empty)
    assert same['status'] == 'unchanged' and same['additional'] == 0 and not empty.exists()
    check_quarantine(root, previous, full, run_id, cli, remainder)
    print('Orders remainder OK. Synthetic XLSX, exact subset, matched run, real SQLite import, replay, unchanged payments.')
    print('Explicit quarantine OK. 3105 synthetic source rows, 2 held, 3103 validated. Other discrepancies rejected.')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as test_folder:
        check(Path(test_folder))
