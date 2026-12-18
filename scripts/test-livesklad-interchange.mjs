// Receive the synthetic workbook conversion exclusively from test-prepare-livesklad.py.
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {openDatabase} from '../server/self-host/database.mjs';
import {importBatch,readLegacyTransactions} from '../server/legacy.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {balance,dueFor,paid} from '../public/remobile/shared.js';

const bytes=readFileSync(0);
const db=openDatabase(':memory:');
const actor='Synthetic operator',mode='real';
const context={actor,mode,beforeCommit:()=>{}};
const load=()=>loadWorkspace(db,mode);
const preview=async()=>{
  let ticket,result;
  for(let offset=0;offset<bytes.length;offset+=1400){
    const chunk=bytes.subarray(offset,offset+1400);
    result=await importBatch(db,{phase:'preview',offset,ticket,more:offset+chunk.length<bytes.length,chunk:chunk.toString('base64')},context);
    ticket=result.ticket;
  }
  return result;
};
try{
  const fresh=await load(),review=await preview();
  assert.deepEqual(await load(),fresh);
  assert.deepEqual(review.summary.map(s=>s.inserted),[2,2,1]);
  await assert.rejects(importBatch(db,{phase:'apply',ticket:review.ticket},{...context,mode:'demo'}));
  await assert.rejects(importBatch(db,{phase:'apply',ticket:review.ticket},{...context,actor:'Different operator'}));
  const apply={phase:'apply',ticket:review.ticket};
  assert.equal((await importBatch(db,apply,context)).completed,true);
  await assert.rejects(importBatch(db,apply,context));
  const imported=await load(),state=imported.state;
  assert.equal(imported.revision,fresh.revision+1);
  assert.equal(state.nextOrder,12561);
  const order=state.orders.find(o=>o.number==='12560');
  assert.equal(order.phone,'+7 000 000-00-00');
  assert.equal(order.serial,'00123000000000001');
  assert.equal(order.deviceModel,'13 Pro Max');
  assert.equal(order.dueAt,'2026-04-04');
  assert.equal(paid(state,order.id),150000);
  assert.equal(dueFor(state,order),500025);
  assert.equal(state.transactions.length,0);
  assert.equal(balance(state,'cash'),0);
  assert.equal(balance(state,'bank'),0);
  assert.equal(state.stock.length,1);
  assert.equal(state.stock[0].quantity,3);
  assert.equal(state.stock[0].unitCost,120060);
  assert.equal(state.stock[0].sourceCode,'00017');
  const history=await readLegacyTransactions(db);
  assert.deepEqual(history.map(t=>t.signedKopeks).sort((a,b)=>a-b),[-20035,150000]);
  const replay=await preview();
  assert(!replay.ticket);
  assert.deepEqual(replay.summary.map(s=>s.duplicates),[2,2,1]);
  assert.deepEqual(await load(),imported);
  const issue={requestId:randomUUID(),revision:imported.revision,command:{type:'order.issue',payload:{
    orderId:order.id,expectedStatus:'ready',expectedDueKopeks:500025,paymentMethod:'split',
    payments:[{account:'cash',amount:200000},{account:'bank',amount:300025}]
  }}};
  const send=packet=>mutateWorkspace(db,mode,packet,actor);
  await send(issue);
  const after=await load();
  const issued=after.state.orders.find(o=>o.id===order.id);
  assert.equal(issued.status,'issued');
  assert.equal(dueFor(after.state,issued),0);
  assert.equal(balance(after.state,'cash'),200000);
  assert.equal(balance(after.state,'bank'),300025);
  assert.equal((await send(issue)).replayed,true);
  assert.equal((await preview()).ticket,undefined);
  assert.deepEqual(await load(),after);
  await send({requestId:randomUUID(),revision:after.revision,command:{type:'order.create',payload:{customer:'Учебный',device:'Устройство',fault:'Экран'}}});
  assert.equal((await load()).state.orders.filter(o=>Number(o.number)===12561).length,1);
  console.log('XLSX → JSON → self-host OK: preview, roles, one revision, history, saleable stock, issue with prior payment, retries and numbering.');
}finally{db.close();}
