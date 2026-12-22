import assert from 'node:assert/strict';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {checkCommand,userSession} from '../server/self-host/access.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {balance} from '../public/remobile/shared.js';
import {financeEntry} from '../public/remobile/report-links.js';
import {transactionDrawer,transactionList} from '../public/remobile/reports.js';
import {frame} from '../public/remobile/forms.js';

const cmd=(type,payload)=>({type,payload});
const undo=(transactionId,reason='Ошибочный ввод')=>cmd('finance.reverse',{transactionId,reason});
const run=(state,command)=>executeCommand(state,command,'Учебный кассир','2026-12-22T00:00:00Z').state;
const snapshot=s=>[balance(s,'cash'),balance(s,'bank')];
const session=role=>userSession({role,scope:'all',name:'Учебный сотрудник'},{masters:()=>[]});
const ui={session:session('owner')};
const card=(s,id,u=ui,legacy=false,type='transaction-detail')=>transactionDrawer(s,u,{type,id,legacy},frame);
const initial=run(emptyState(),cmd('finance.contribution',{account:'bank',amount:250055,description:'Пополнение'}));
const initialId=initial.transactions[0].id;
for(const role of ['owner','admin'])assert.doesNotThrow(()=>checkCommand(session(role),undo(initialId)));
for(const role of ['manager','technician']){
  assert.throws(()=>checkCommand(session(role),undo(initialId)));
  assert.doesNotMatch(card(initial,initialId,{session:session(role)}),/Пополнение|finance-reverse/);
}
assert.throws(()=>run(initial,undo(initialId,'   ')),/причина/);
assert.throws(()=>run(initial,undo(initialId,'x'.repeat(241))),/причина/);
const cancelled=run(initial,undo(initialId));
assert.deepEqual(snapshot(cancelled),[0,0]);
assert.equal(cancelled.transactions.length,2);
assert.equal(cancelled.transactions[0].reversesId,initialId);
assert.match(cancelled.transactions[0].description,/Ошибочный ввод/);
assert.match(card(cancelled,initialId),/Показать сторно и причину/);
for(const t of cancelled.transactions)assert.throws(()=>run(cancelled,undo(t.id)),/сторнирована/);

const transfer=run(initial,cmd('finance.transfer',{from:'bank',to:'cash',amount:122055}));
const pair=transfer.transactions.filter(t=>t.kind==='transfer');
assert.deepEqual(snapshot(transfer),[122055,128000]);
for(const line of pair){
  const result=run(transfer,undo(line.id));
  assert.deepEqual(snapshot(result),snapshot(initial));
  assert.equal(result.transactions.length,transfer.transactions.length+2);
  const reversals=result.transactions.filter(t=>t.reversesId);
  assert.equal(reversals.length,2);
  assert.equal(reversals[0].transferId,reversals[1].transferId);
  assert.notEqual(reversals[0].transferId,line.transferId);
  for(const entry of [...pair,...reversals])assert.throws(()=>run(result,undo(entry.id)),/сторнирована/);
}
for(const patch of [{amount:1},{legacy:true},{kind:'sale'},{account:pair[0].account},{reversedAt:pair[0].at},{orderId:'x'}]){
  const corrupted=structuredClone(transfer);
  Object.assign(corrupted.transactions[1],patch);
  assert.throws(()=>run(corrupted,undo(pair[0].id)),/сверку/);
  assert.doesNotMatch(card(corrupted,pair[0].id),/data-action="finance-reverse"/);
}
const expense=run(transfer,cmd('finance.expense',{account:'cash',amount:100,description:'Расход'}));
assert.throws(()=>run(expense,undo(pair[0].id)),/недостаточно/);
assert.deepEqual(snapshot(expense),[121955,128000]);
const warning=card(expense,pair[0].id,ui,false,'finance-reverse');
assert.match(warning,/не хватает/);
assert.doesNotMatch(warning,/finance-reverse-form/);
const fixed=run(expense,undo(expense.transactions[0].id));
assert.deepEqual(snapshot(fixed),snapshot(transfer));
assert.equal(fixed.transactions.reduce((sum,t)=>sum+(financeEntry(t)?.amount||0),0),0);

// Equal IDs must not leak a live deletion action into the historical view.
const legacy={...initial.transactions[0],legacy:true,description:'Архив <img>'};
const history={...ui,ledger:[legacy],financeSource:'legacy',financeRange:'all'};
for(const markup of [card(initial,initialId,history,true),transactionList(initial,history)]){
  assert.doesNotMatch(markup,/finance-reverse|<img>/);
  assert.match(markup,/archive-record/);
}
assert.throws(()=>run({...initial,transactions:[legacy]},undo(initialId)),/сторнирована/);
for(const [kind,key,action] of [['payment','orderId','order'],['sale','saleId','sale-detail'],['purchase','purchaseId','purchase-detail'],['salary','employee','finance-section'],['opening','','']]){
  const docs=id=>[{id,number:1}];
  const state={...initial,orders:docs('orderId'),sales:docs('saleId'),purchases:docs('purchaseId'),transactions:[{...initial.transactions[0],kind,[key]:key}]};
  assert.throws(()=>run(state,undo(initialId)),/сторнирована/);
  const markup=card(state,initialId);
  assert.doesNotMatch(markup,/finance-reverse/);
  if(action)assert(markup.includes('data-action="'+action+'"'),kind);
}
// Exercise the real optimistic revision and request-id checks without persistent data.
const db=openDatabase(':memory:');
try{
  const read=()=>loadWorkspace(db,'real',false);
  const packet=(revision,command)=>({revision,requestId:crypto.randomUUID(),command});
  const write=(body,role='owner')=>mutateWorkspace(db,'real',body,'Учебный оператор',{compact:true,authorize:command=>checkCommand(session(role),command)});
  await write(packet(0,cmd('finance.contribution',{account:'bank',amount:250055,description:'Пополнение'})));
  await write(packet(1,cmd('finance.transfer',{from:'bank',to:'cash',amount:122055})));
  const before=await read(),[left,right]=before.state.transactions;
  const request=packet(before.revision,undo(left.id));
  await assert.rejects(write(request,'manager'));
  assert.deepEqual(await read(),before);
  await write(request);
  const after=await read();
  assert.deepEqual(snapshot(after.state),[0,250055]);
  assert.equal(after.revision,before.revision+1);
  assert.equal((await write(request)).replayed,true);
  assert.equal((await write(packet(before.revision,undo(right.id)))).conflict,true);
  await assert.rejects(write(packet(after.revision,undo(right.id))),/сторнирована/);
  assert.deepEqual(await read(),after);
}finally{db.close();}
console.log('Transaction reversal OK · cash balances, paired transfers, insufficient funds, SQLite replay, permissions, documents and archive.');
