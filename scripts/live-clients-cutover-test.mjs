import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {openDatabase} from '../server/self-host/database.mjs';
import {emptyState} from '../server/domain.mjs';
import {exportCSV} from '../server/transfer-rows.mjs';
import {chunkSize,groupedClients} from '../public/remobile/transfer-data.js';
import {loadWorkspace} from '../server/workspace.mjs';
import {cutover} from './live-cutover.mjs';
import {clientsCutover,parseClientArgs,safeClientFailure} from './live-clients-cutover.mjs';

const db=openDatabase(':memory:'),sqlite=db.sqlite;
const marker=randomUUID(),stamp='2026-12-01T10:00:00+03:00';
const args=['--db',resolve('placeholder.sqlite'),'--csv',resolve('placeholder.csv')];
const csv=rows=>Buffer.from('\uFEFF"Внешний ID";"Имя";"Телефон"\r\n'+rows.join('\r\n')+'\r\n');
const state=()=>sqlite.prepare("SELECT revision,data FROM remobile_workspaces WHERE id='real'").get();
const archiveData=()=>sqlite.prepare('SELECT * FROM remobile_legacy ORDER BY id').all();
const safe=report=>{
  const log=JSON.stringify(report);
  for(const key of [marker,'000 000','700000000','examples','ticket','stack'])assert.equal(log.includes(key),false);
};
async function reject(bytes,options,match,dbHandle=sqlite){
  const before=state();
  await assert.rejects(clientsCutover(dbHandle,bytes,options),error=>{
    const report=safeClientFailure(error);
    safe(report);
    assert.match(report.error,match);
    return true;
  });
  assert.deepEqual(state(),before);
}
try{
  assert.equal(parseClientArgs(args).apply,false);
  for(const extra of [['--apply'],['--revision','0'],['--archive-sha256','0'.repeat(64)],['--apply','--apply'],
    ['--apply','--sha256','0'.repeat(64),'--revision','1'],['--kind','orders']]){
    assert.throws(()=>parseClientArgs([...args,...extra]));
  }
  assert.throws(()=>parseClientArgs([...args.slice(0,-1),resolve('placeholder.json')]));
  const bytes=csv([
    'ls1;'+marker+';8 (000) 000-00-01',      // from an issued archive order
    'ls2;'+marker+';0000000002',              // from a current order
    'ls3;'+marker+';8 000 000 00 03',         // existing contact
    '"\'000004";"'+marker+'";"\'+7 000 000-00-04"',
    'ls5;'+marker+';',                          // contact with no phone
    'ls6;'+marker+';80000000004',             // repeat inside file
  ]);
  await reject(bytes,{},/существующая/);
  const initial=emptyState();
  initial.clients=[{id:'client_old',externalId:'ls3',name:marker,phone:'+7 000 000 00 03'}];
  initial.orders.push({id:'current',customer:marker,number:'2',phone:'+70000000002',status:'new'});
  initial.stock.push({id:'protected',quantity:1,unitCost:3000});
  initial.transactions.push({id:'payment',direction:'in',kind:'payment',amount:12345,account:'cash'});
  sqlite.prepare("INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES ('real',3,?,?)").run(JSON.stringify(initial),stamp);
  const id='closed-live-1';
  const json=Buffer.from(JSON.stringify({format:'remobile-livesklad-v1',datasets:[{
    kind:'orders',expected:1,runId:'ls-orders-synthetic',records:[{id,location:'',sortAt:stamp,
      data:{id,legacy:true,number:'1',customer:marker,phone:'+7 000 000-00-01',status:'issued',createdAt:stamp,
        issuedAt:stamp,priceConfirmed:true,laborKopeks:12300,agreedKopeks:12300,paidKopeks:12300,parts:[],notes:[]}}],
  }]}));
  const checked=await cutover(sqlite,json);
  const saved=await cutover(sqlite,json,{apply:true,revision:3,sha256:checked.sha256});
  assert.equal(saved.status,'applied');
  const pristine=state(),records=archiveData();
  sqlite.exec('PRAGMA query_only=ON');
  const preview=await clientsCutover(sqlite,bytes);
  const large=csv(Array.from({length:9000},(_,i)=>'unique-'+i+';'+marker+' '+marker+' '+marker+';'));
  assert.ok(large.length>chunkSize);
  assert.equal((await clientsCutover(sqlite,large)).inserted,9000);
  sqlite.exec('PRAGMA query_only=OFF');
  safe(preview);
  assert.equal(preview.status,'preview');
  assert.equal(preview.revision,4);
  assert.equal(preview.existingClients,1);
  assert.equal(preview.records,1);
  assert.equal(preview.count,6);
  assert.equal(preview.inserted,2);
  assert.equal(preview.duplicates,4);
  assert.deepEqual(preview.duplicateLines,[2,3,4,7]);
  assert.deepEqual(state(),pristine);
  assert.deepEqual(archiveData(),records);
  const options=parseClientArgs([...args,'--apply','--revision','4','--sha256',preview.sha256,
    '--archive-sha256',preview.archiveSha256]);
  await reject(bytes,{...options,revision:3},/Ревизия/);
  await reject(bytes,{...options,sha256:'0'.repeat(64)},/сумма CSV/);
  await reject(bytes,{...options,archiveSha256:'0'.repeat(64)},/Архив изменился/);
  await reject(Buffer.from('Артикул;Название\n0;'+marker),{},/формат CSV/);
  await reject(Buffer.from([0xff,0xff]),{},/UTF-8/);
  await assert.rejects(clientsCutover(sqlite,csv(['"' +marker])),error=>{
    const report=safeClientFailure(error);
    safe(report);
    assert.deepEqual(report.errorLines,[2]);
    return true;
  });
  const conflicts=csv(['valid;'+marker+';', 'different;Другое имя;80000000001','ls3;'+marker+';80000000009',
    'bad;'+marker+';abc', ';'+marker+';']);
  const rejected=await clientsCutover(sqlite,conflicts);
  safe(rejected);
  assert.equal(rejected.status,'rejected');
  assert.equal(rejected.inserted,1);
  assert.deepEqual(rejected.errorLines,[3,4,5,6]);
  const result=await clientsCutover(sqlite,conflicts,{...options,sha256:rejected.sha256});
  assert.equal(result.status,'rejected');
  assert.deepEqual(state(),pristine);
  // Same archive size, rowids and revision. Simulate a change between the
  // review and write, and a second one just before taking the write lock.
  const tweak=sqlite.prepare('UPDATE remobile_legacy SET search_text=? WHERE id=?');
  tweak.run('changed',id);
  await reject(bytes,options,/Архив изменился/);
  tweak.run(records[0].search_text,id);
  const competing={prepare:sql=>sqlite.prepare(sql),exec(sql){
    if(sql==='BEGIN IMMEDIATE')tweak.run('competing',id);
    return sqlite.exec(sql);
  }};
  await reject(bytes,options,/не подтверждена/,competing);
  tweak.run(records[0].search_text,id);
  sqlite.exec("CREATE TEMP TRIGGER fail_update BEFORE UPDATE ON remobile_workspaces BEGIN SELECT RAISE(ABORT,'"+marker+"'); END");
  await reject(bytes,options,/не подтверждена/);
  sqlite.exec('DROP TRIGGER fail_update');
  const applied=await clientsCutover(sqlite,bytes,options);
  safe(applied);
  assert.equal(applied.status,'applied');
  assert.equal(applied.revision,5);
  assert.ok(Object.values(applied.checks).every(Boolean));
  assert.equal(applied.replayDuplicates,6);
  const snapshot=state(),current=JSON.parse(snapshot.data);
  assert.equal(current.clients.length,3);
  assert.equal(current.clients[0].externalId,'000004');
  assert.equal(current.clients[0].phone,'+7 000 000-00-04');
  assert.equal(current.clients[1].phone,'');
  assert.equal(current.clients[1].externalId,'ls5');
  for(const key of ['orders','stock','transactions'])assert.deepEqual(current[key],initial[key]);
  assert.deepEqual(archiveData(),records);
  const visible=(await loadWorkspace(db,'real')).state;
  assert.equal(visible.orders.length,2);
  assert.equal(groupedClients(visible).length,5);
  for(const [input,params] of [[bytes,{}],[bytes,options],[Buffer.from(exportCSV('clients',visible).csv),{}]]){
    const repeat=await clientsCutover(sqlite,input,params);
    safe(repeat);
    assert.equal(repeat.status,'unchanged');
    assert.equal(repeat.duplicates,repeat.count);
    assert.deepEqual(state(),snapshot);
  }
  sqlite.exec("CREATE TEMP TRIGGER late_change AFTER UPDATE ON remobile_workspaces WHEN NEW.revision=6 BEGIN UPDATE remobile_legacy SET search_text='changed'; END");
  const extra=csv(['new-id;'+marker+';']);
  const extraPreview=await clientsCutover(sqlite,extra);
  const review=await clientsCutover(sqlite,extra,{...options,revision:5,sha256:extraPreview.sha256});
  assert.equal(review.status,'applied-needs-review');
  assert.equal(review.committed,true);
  safe(review);
  assert.equal(state().revision,6);
  console.log('Clients OK: in-memory CSV, real archive hydration, conflicts, archive guard, rollback, protected data and replay.');
}finally{db.close();}
