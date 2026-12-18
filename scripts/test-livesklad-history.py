"""All source rows are invented. The actual archive importer runs in SQLite memory only."""
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import subprocess

from livesklad_history import preserve_transactions


def encode(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()


def row(amount, category, recipient):
    at = '2026-01-03T11:23:00+03:00'
    identity = ['transactions', '', '001', at, amount, 'cash', 'cash']
    rid = 'ls-transactions-' + sha256(encode(identity)).hexdigest()
    data = dict(id=rid, at=at, signedKopeks=amount, document='001', cashbox='cash', method='cash',
                location='', category=category, recipient=recipient, description='PRIVATE_NOTE',
                sourceFields={'Получатель': recipient, 'Статья': category, 'Примечание': 'PRIVATE_NOTE'})
    return dict(id=rid, data=data, externalId='001', sortAt=at, location='', searchText=recipient.lower())


def bundle(records):
    dataset = dict(kind='transactions', expected=len(records), records=records,
                   runId='ls-transactions-' + sha256(encode(records)).hexdigest())
    return dict(format='remobile-livesklad-v1', datasets=[dataset])


def main():
    first = row(10001, 'PRIVATE_A', 'PRIVATE_PERSON')
    second = row(10001, 'PRIVATE_B', 'PRIVATE_PERSON')
    third = row(10001, 'PRIVATE_A', 'PRIVATE_OTHER')
    debit = row(-1743, 'PRIVATE_C', 'PRIVATE_SHOP')
    entries = [(n, deepcopy(first)) for n in range(2, 8)] + [(8, second), (9, third), (10, debit)]
    original = deepcopy(entries)
    records, summary = preserve_transactions(entries)
    assert original == entries
    assert len(records) == len({r['id'] for r in records}) == 9
    assert all(r['id'] == r['data']['id'] for r in records)
    assert sum(r['id'] == first['id'] for r in records) == 1
    assert debit in records and preserve_transactions([(10, debit)])[0] == [debit]
    assert sorted(encode(r['data']['sourceFields']) for r in records) == sorted(
        encode(r['data']['sourceFields']) for _, r in entries)
    log = '\n'.join(summary)
    for expected in ('повторов — 5', 'отличиями — 2', '2, 3, 4, 5, 6, 7', '800,08', '17,43', '782,65'):
        assert expected in log
    assert 'PRIVATE' not in log and first['id'] not in log
    changed_order, _ = preserve_transactions(list(enumerate((r for _, r in reversed(entries)), 88)))
    assert encode(bundle(changed_order)) == encode(bundle(records))
    reduced, _ = preserve_transactions(entries[1:])
    assert {r['id'] for r in reduced} < {r['id'] for r in records}
    # The full apply path rechecks the preview ticket and workspace revision.
    code = """
    import assert from 'node:assert/strict';
    import {readFileSync} from 'node:fs';
    import {openDatabase} from './server/self-host/database.mjs';
    import {importBatch,readLegacyTransactions} from './server/legacy.mjs';
    import {loadWorkspace} from './server/workspace.mjs';
    import {balance} from './public/remobile/shared.js';
    const [main,reordered,subset,legacy]=JSON.parse(readFileSync(0,'utf8'));
    const db=openDatabase(':memory:');
    const context={mode:'real',actor:'Synthetic',beforeCommit:()=>{}};
    const preview=b=>importBatch(db,{phase:'preview',offset:0,more:false,
      chunk:Buffer.from(JSON.stringify(b)).toString('base64')},context);
    const load=()=>loadWorkspace(db,'real');
    try{
      const before=await load(), plan=await preview(main);
      assert.deepEqual(await load(),before);
      assert.equal(plan.summary[0].inserted,9);
      const apply={phase:'apply',ticket:plan.ticket};
      await importBatch(db,apply,context);
      await assert.rejects(importBatch(db,apply,context));
      const after=await load(), history=await readLegacyTransactions(db);
      assert.equal(after.revision,before.revision+1);
      assert.equal(history.length,9);
      assert.equal(history.reduce((sum,t)=>sum+t.signedKopeks,0),78265);
      assert.deepEqual(after.state.transactions,before.state.transactions);
      for(const box of ['cash','bank'])assert.equal(balance(after.state,box),balance(before.state,box));
      for(const batch of [main,reordered]){
        const again=await preview(batch);
        assert.equal(again.summary[0].inserted,0);
        assert.equal(again.summary[0].duplicates,9);
        assert.ok(!again.ticket);
      }
      for(const batch of [subset,legacy])await assert.rejects(preview(batch),/другом архиве/);
      assert.deepEqual(await load(),after);
      assert.deepEqual(await readLegacyTransactions(db),history);
    }finally{db.sqlite.close();}
    """
    payload = [bundle(records), bundle(changed_order), bundle(reduced), bundle([first])]
    subprocess.run(['node', '--input-type=module', '-e', code], cwd=Path(__file__).resolve().parents[1],
                   input=encode(payload), check=True)
    print('History passed: 9 rows, 2 variants, 5 exact repeats, stable IDs, unchanged cash, replay and overlaps.')


if __name__ == '__main__':
    main()
