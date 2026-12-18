import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {emptyState} from '../server/domain.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {readLegacyTransactions} from '../server/legacy.mjs';
import {balance,dueFor,paid} from '../public/remobile/shared.js';
import {cutover,parseCutoverArgs,safeFailure} from './live-cutover.mjs';

// No real files, network connections, login or process environment. The paths
// below are checked by the argument parser only and never opened.
const db=openDatabase(':memory:'),sqlite=db.sqlite;
const secret=randomUUID();
const stamp='2026-12-01T10:00:00+03:00';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function section(kind,rows){
  const records=rows.map((entry,i)=>{
    const id='ls-'+kind+'-'+digest(String(i));
    return {id,externalId:String(i),location:'',sortAt:kind==='stock'?'':stamp,searchText:secret,
      data:{id,location:'',sourceFields:{internal:secret},...entry}};
  });
  return {kind,expected:records.length,runId:'ls-'+kind+'-'+digest(JSON.stringify(records)),records};
}
const baseOrder={customer:secret,device:'Synthetic',legacy:true,createdAt:stamp,priceConfirmed:true,
  laborKopeks:650025,agreedKopeks:650025,parts:[],notes:[],sourceFields:{'Оплачено по заказу':secret}};
const sets=[
  section('orders',[
    {...baseOrder,number:'01234',status:'ready',paidKopeks:150000},
    {...baseOrder,number:'1235',status:'issued',issuedAt:stamp,paidKopeks:600000},
    {...baseOrder,number:'1236',status:'diagnostics',priceConfirmed:false,agreedKopeks:null,laborKopeks:0,paidKopeks:0,sourceFields:{}},
  ]),
  section('stock',[{sku:'0001',name:secret,quantity:3,unitCost:120060,saleKopeks:150000}]),
  section('transactions',Array.from({length:24},(_,i)=>({category:secret,at:stamp,signedKopeks:i===0?150000:-20035,
    description:'т'.repeat(12000)}))),
];
const pack=datasets=>Buffer.from(JSON.stringify({format:'remobile-livesklad-v1',datasets}));
const bytes=pack(sets);
const args=['--db',resolve('placeholder.sqlite'),'--archive',resolve('placeholder.json')];
const summary=()=>sqlite.prepare("SELECT revision,data FROM remobile_workspaces WHERE id='real'").get();
const rows=()=>sqlite.prepare('SELECT count(*) n FROM remobile_legacy').get().n;
async function reject(input,options,match){
  const before=summary(),n=rows();
  await assert.rejects(cutover(sqlite,input,options),error=>{
    const report=safeFailure(error);
    assert.ok(!JSON.stringify(report).includes(secret));
    if(match)assert.match(report.error,match);
    return true;
  });
  assert.deepEqual(summary(),before);
  assert.equal(rows(),n);
}
try{
  assert.ok(bytes.length>480000);
  assert.equal(parseCutoverArgs(args).apply,false);
  for(const extra of [['--apply'],['--revision','0'],['--apply','--revision','7'],['--apply','--apply'],['--other']]){
    assert.throws(()=>parseCutoverArgs([...args,...extra]));
  }
  await reject(bytes,{},/существующая/);
  const state=emptyState();
  state.transactions.push({id:'starting-payment',kind:'payment',direction:'in',account:'cash',amount:12345});
  state.stock.push({id:'earlier',sku:'0041',name:'Existing',quantity:1,unitCost:4200});
  sqlite.prepare("INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES ('real',7,?,?)").run(JSON.stringify(state),stamp);
  const pristine=summary();
  sqlite.exec('PRAGMA query_only=ON');
  const preview=await cutover(sqlite,bytes);
  sqlite.exec('PRAGMA query_only=OFF');
  assert.equal(preview.status,'preview');
  assert.deepEqual(summary(),pristine);
  assert.equal(rows(),0);
  assert.equal(preview.revision,7);
  assert.equal(preview.sha256,digest(bytes));
  assert.ok(!JSON.stringify(preview).includes(secret));
  assert.deepEqual(preview.sections.map(s=>s.inserted),[3,1,24]);
  assert.equal(preview.sections[0].missingPayments,1);
  assert.equal(preview.sections[0].advanceKopeks,150000);
  assert.equal(preview.sections[0].issuedDebtKopeks,50025);
  assert.equal(preview.sections[1].costKopeks,'360180');
  const options=parseCutoverArgs([...args,'--apply','--sha256',preview.sha256,'--revision','7']);
  await reject(bytes,{...options,revision:6},/Ревизия/);
  await reject(bytes,{...options,sha256:'0'.repeat(64)},/сумма/);
  await reject(Buffer.from(secret),{},/JSON/);
  const overpaid=structuredClone(sets);
  overpaid[0].records[0].data.paidKopeks=900000;
  await reject(pack(overpaid),{},/оплат/);
  const duplicate=structuredClone(sets);
  duplicate[1].records[0].data.sku='0041';
  await reject(pack(duplicate),{},/складе/);
  // A failure in a later section must roll back even the earlier rows.
  sqlite.exec("CREATE TEMP TRIGGER fail_stock BEFORE INSERT ON remobile_legacy WHEN NEW.kind='stock' BEGIN SELECT RAISE(ABORT,'"+secret+"'); END");
  await reject(bytes,options);
  sqlite.exec('DROP TRIGGER fail_stock');
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM remobile_imports').get().n,0);
  const applied=await cutover(sqlite,bytes,options);
  assert.equal(applied.status,'applied');
  assert.equal(applied.revision,8);
  assert.equal(rows(),28);
  assert.ok(Object.values(applied.checks).every(Boolean));
  assert.ok(!JSON.stringify(applied).includes(secret));
  const saved=summary(),loaded=(await loadWorkspace(db,'real')).state;
  assert.equal(loaded.orders.length,3);
  assert.equal(loaded.nextOrder,1237);
  assert.equal(loaded.stock.length,2);
  assert.equal(loaded.stock[1].quantity,3);
  assert.equal(loaded.transactions.length,1);
  assert.equal(balance(loaded,'cash'),12345);
  assert.equal(balance(loaded,'bank'),0);
  const active=loaded.orders.find(o=>o.number==='01234');
  assert.equal(paid(loaded,active.id),150000);
  assert.equal(dueFor(loaded,active),500025);
  assert.equal((await readLegacyTransactions(db)).length,24);
  for(const opts of [{},options]){
    const replay=await cutover(sqlite,bytes,opts);
    assert.equal(replay.status,'unchanged');
    assert.deepEqual(replay.sections.map(s=>s.duplicates),[3,1,24]);
    assert.deepEqual(summary(),saved);
  }
  const changed=structuredClone(sets);
  changed[2].records[0].data.signedKopeks++;
  await reject(pack(changed),{},/отличается/);
  // Simulate a competing revision change just after the importer's own update.
  // The committed result must never look like a rejection that could be retried.
  sqlite.exec(`CREATE TEMP TRIGGER extra_change AFTER UPDATE ON remobile_workspaces
    WHEN NEW.revision=9 BEGIN UPDATE remobile_workspaces SET revision=10 WHERE id='real'; END`);
  const extra=section('transactions',[{category:secret,at:stamp,signedKopeks:-1}]);
  extra.records[0].id=extra.records[0].data.id='ls-transactions-'+digest('extra');
  const more=pack([sets[0],sets[1],extra]);
  const review=await cutover(sqlite,more,{apply:true,revision:8,sha256:digest(more)});
  assert.equal(review.status,'applied-needs-review');
  assert.equal(review.committed,true);
  assert.equal(rows(),29);
  assert.equal(summary().revision,10);
  assert.equal((await cutover(sqlite,more)).status,'unchanged');
  assert.equal(JSON.parse(summary().data).stock.length,2);
  assert.equal(balance((await loadWorkspace(db,'real')).state,'cash'),12345);
  console.log('Cutover OK: in-memory multi-chunk preview, revision/hash, rollback, protected payments, stock and replay.');
}finally{db.close();}
