// Synthetic full refresh and command replay. No external files or running CRM.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {emptyState} from '../server/domain.mjs';
import {validateBatch} from '../server/legacy-import.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {archiveDetail} from '../public/remobile/legacy-ui.js';
import {orderDetail} from '../public/remobile/order-card.js';
import {balance,paid,total} from '../public/remobile/shared.js';
import {cutover} from './live-cutover.mjs';
import {refresh} from './live-refresh.mjs';

const digest=value=>createHash('sha256').update(JSON.stringify(value,(_,v)=>
  v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)).digest('hex');
const stamp='2026-12-01T10:00:00+03:00';
function record(number,paidKopeks,sourcePayment){
  const id='ls-orders-'+digest(['orders','а',number]);
  const data={id,number,location:'А',createdAt:stamp,customer:'Учебный клиент',phone:'',status:'lost',legacy:true,
    parts:[],notes:[],workLines:[],agreedKopeks:0,laborKopeks:0,priceConfirmed:true,paymentDeferred:false,paidKopeks,
    ...(paidKopeks?{archivedUnallocatedPayment:true}:{}),
    sourceFields:{'Локация':'А','Номер заказа':number,'Имя':'Учебный клиент','Статус':'Слился',
      'Сумма заказа':'0,00','Оплачено по заказу':sourcePayment}};
  return {id,data,externalId:number,location:'А',sortAt:stamp,searchText:number};
}
function section(...rows){
  const records=rows.sort((a,b)=>a.id<b.id?-1:1);
  return {kind:'orders',expected:records.length,records,runId:'ls-orders-'+digest(records)};
}
const pack=set=>Buffer.from(JSON.stringify({format:'remobile-livesklad-v1',datasets:[set]}));
const old=record('0007',0,'0'),first=record('0008',123405,'1\u202f234,05 ₽'),second=record('0009',90,'0.9 руб.');
const batch=section(first,second);
assert.throws(()=>validateBatch(batch,true),/полного архива/);
assert.throws(()=>validateBatch(batch,false,true),/полного архива/);
assert.throws(()=>validateBatch(batch,true,'true'),/полного архива/);
assert.equal(validateBatch(batch,true,true),batch);
const db=openDatabase(':memory:'),sqlite=db.sqlite;
try{
  const initial=emptyState();
  initial.transactions=[{id:'opening',kind:'opening',direction:'in',account:'cash',amount:200000}];
  sqlite.prepare("INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES('real',0,?,?)").run(JSON.stringify(initial),stamp);
  await assert.rejects(cutover(sqlite,pack(batch)),/полного архива/);
  const base=pack(section(old));
  assert.equal((await cutover(sqlite,base,{...await cutover(sqlite,base),apply:true})).status,'applied');
  for(const change of [
    {archivedUnallocatedPayment:false},{archivedUnallocatedPayment:1},{archivedUnallocatedPayment:undefined},
    {status:'issued'},{status:'cancelled'},{status:'repair'},{legacy:false},{agreedKopeks:1},{laborKopeks:1},
    {paidKopeks:0},{paidKopeks:123404},{paidKopeks:-1},{paymentDeferred:true},{refundedAfterIssue:1},
    {workLines:[{quantity:1,price:0}]},{parts:[{quantity:1,saleKopeks:0}]},
    ...[{'Статус':'Выдан'},{'Сумма заказа':''},{'Сумма заказа':'0,01'},{'Сумма заказа':'0.000'},
      {'Оплачено по заказу':'1234,04'},{'Оплачено по заказу':'1234,050'},{'Оплачено по заказу':'123405e-2'}]
      .map(fields=>({sourceFields:{...first.data.sourceFields,...fields}})),
  ]){
    const invalid=section(old,{...first,data:{...first.data,...change}});
    assert.throws(()=>refresh(sqlite,pack(invalid)),/штатную проверку/);
  }
  const bytes=pack(section(old,first,second)),preview=refresh(sqlite,bytes);
  assert.equal(preview.status,'preview');
  assert.equal(preview.sections[0].inserted,2);
  const {unallocatedPayments,unallocatedKopeks,advances,issuedDebts}=preview.sections[0].after;
  assert.deepEqual([unallocatedPayments,unallocatedKopeks,advances,issuedDebts],[2,123495,0,0]);
  const applied=refresh(sqlite,bytes,{...preview,apply:true});
  assert.equal(applied.status,'applied');
  assert.equal(refresh(sqlite,bytes).status,'unchanged');
  assert.equal((await loadWorkspace(db,'real','active')).state.orders.length,0);
  const {state,revision}=await loadWorkspace(db,'real');
  assert.equal(revision,applied.revision);
  assert.equal(state.orders.length,3);
  for(const row of [first,second]){
    const archived=state.orders.find(o=>o.id===row.id);
    assert.equal(archived.number,row.externalId);
    assert.deepEqual([total(archived),paid(state,row.id)],[0,row.data.paidKopeks]);
    for(const html of [orderDetail(state,archived),orderDetail(state,archived,'info'),archiveDetail(row.data)]){
      assert.match(html,/до сверки документов/);
      assert.doesNotMatch(html,/data-action="order-refund"/);
    }
  }
  const send=(rev,type,payload)=>mutateWorkspace(db,'real',{revision:rev,requestId:randomUUID(),
    command:{type,payload:{orderId:first.id,...payload}}},'Учебный сотрудник');
  const refund=rev=>send(rev,'order.refund',{account:'cash',amount:1,archivedUnallocatedPayment:false});
  await assert.rejects(refund(revision),/до сверки документов/);
  const noted=await send(revision,'order.note',{text:'Сверка с историей кассы'});
  const copy=noted.state.orders.find(o=>o.id===first.id);
  assert.equal(copy.importedPaidKopeks,first.data.paidKopeks);
  assert.doesNotMatch(orderDetail(noted.state,copy),/data-action="order-refund"/);
  await assert.rejects(refund(noted.revision),/до сверки документов/);
  const after=await loadWorkspace(db,'real');
  assert.equal(after.revision,revision+1);
  assert.deepEqual(after.state.transactions,initial.transactions);
  assert.equal(balance(after.state,'cash'),200000);
  assert.equal(refresh(sqlite,bytes).status,'unchanged');
  console.log('Held payments OK: offline-only validation, exact source amounts, stable IDs, replay, notices and refund protection.');
}finally{db.close();}
