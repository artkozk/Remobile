// Receives only generated XLSX data from test-livesklad-volume.py.
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {openDatabase} from '../server/self-host/database.mjs';
import {importBatch,readLegacyTransactions} from '../server/legacy.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {balance,dueFor} from '../public/remobile/shared.js';
import {createCustomerApi} from '../server/portal/customer.mjs';

const bytes=readFileSync(0);
const db=openDatabase(':memory:'),mode='real',context={actor:'Synthetic operator',mode,beforeCommit(){}};
const load=()=>loadWorkspace(db,mode);
const preview=async()=>{
  let result;
  for(let offset=0;offset<bytes.length;offset+=480000){
    const chunk=bytes.subarray(offset,offset+480000);
    result=await importBatch(db,{phase:'preview',offset,ticket:result?.ticket,
      more:offset+chunk.length<bytes.length,chunk:chunk.toString('base64')},context);
  }
  return result;
};
async function checkHistory(orderId){
  const sqlite=new DatabaseSync(':memory:'),origin='http://127.0.0.8:12234';
  try{
    const api=createCustomerApi({db,sqlite,origin});
    const request=(path,body,cookie='')=>new Request(origin+'/api/'+path,{
      method:body?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},
      body:body?JSON.stringify(body):undefined,
    });
    const employee=async(path,body)=>{
      const response=await api.staff(request('portal/'+path,body),{id:'owner',role:'owner',scope:'all'});
      assert.equal(response.status,200);
      return response.json();
    };
    const {archiveDraft,revision}=await employee('order?orderId='+orderId);
    assert.ok(archiveDraft.works.includes('Диагностика')&&archiveDraft.parts.includes('учебного'));
    const archiveSummary={works:'Замена разъёма',parts:'Разъём'};
    const {code}=await employee('invite',{orderId,revision,archiveSummary});
    const account=await api.handle(request('customer/register',{login:'volume-test',password:randomUUID(),consent:true}));
    assert.equal(account.status,200);
    const cookie=account.headers.get('set-cookie').split(';')[0];
    const linked=await api.handle(request('customer/claim',{code},cookie));
    assert.equal(linked.status,200);
    const {devices}=await linked.json();
    assert.equal(devices.length,1);
    assert.equal(devices[0].orders.length,1);
    assert.deepEqual(devices[0].orders[0].archiveSummary,archiveSummary);
    assert.equal(devices[0].orders[0].totalKopeks,450000);
    for(const internal of ['sourceFields',archiveDraft.works,archiveDraft.parts,'Стоимость по архиву','Приёмщик'])
      assert.ok(!JSON.stringify(devices).includes(internal));
  }finally{sqlite.close();}
}
try{
  const fresh=await load(),batch=await preview();
  assert.equal((await load()).revision,fresh.revision);
  assert.equal(batch.summary.reduce((n,r)=>n+r.inserted,0),10270);
  const apply={phase:'apply',ticket:batch.ticket};
  assert.ok((await importBatch(db,apply,context)).completed);
  const {revision,state}=await load();
  assert.equal(revision,fresh.revision+1);
  assert.equal(state.orders.length,3100);
  assert.equal(state.orders.filter(o=>o.status==='ready').length,20);
  assert.equal(dueFor(state,state.orders.find(o=>o.number==='10000')),330000);
  assert.equal(state.stock.length,170);
  assert.equal(state.stock.reduce((n,r)=>n+r.quantity,0),510);
  assert.equal((await readLegacyTransactions(db)).length,7000);
  assert.equal(balance(state,'cash'),0);
  assert.equal(state.transactions.length,0);
  await checkHistory(state.orders.find(o=>o.number==='10025').id);
  await assert.rejects(importBatch(db,apply,context));
  const replay=await preview();
  assert.equal(replay.ticket,undefined);
  assert.equal(replay.summary.reduce((n,r)=>n+r.duplicates,0),10270);
  const after=await load();
  assert.equal(after.revision,revision);
  assert.deepEqual(after.state,state);
  assert.equal((await readLegacyTransactions(db)).length,7000);
  console.log('XLSX volume passed.',bytes.length,'bytes, 3100 orders, 20 advances, 170 items, 7000 transactions. Replay unchanged.');
}finally{db.close();}
