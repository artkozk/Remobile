import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {emptyState} from '../server/domain.mjs';
import {addRows,exportCSV,prepareRows} from '../server/transfer-rows.mjs';
import {available,balance,dueFor,paid,reserved,total} from '../public/remobile/shared.js';
import {printMarkup} from '../public/remobile/print.js';
import {orderDetail} from '../public/remobile/order-card.js';

// Two independent SQLite handles, one brand-new temporary workshop.
const dir=mkdtempSync(join(tmpdir(),'remobile-first-shift-'));
const path=join(dir,'shift.sqlite'),connections=[];
const connect=()=>{const db=openDatabase(path);connections.push(db);return db;};
const read=db=>loadWorkspace(db,'real',false);
const packet=(revision,type,payload)=>({revision,requestId:randomUUID(),command:{type,payload}});
const send=(db,body)=>mutateWorkspace(db,'real',body,'Учебный оператор',{compact:true});
const amounts=state=>['cash','bank'].map(account=>balance(state,account));
try{
  const a=connect(),b=connect();
  const [first,second]=await Promise.all([read(a),read(b)]);
  assert.deepEqual(first,second);
  assert.deepEqual(first,{revision:0,state:emptyState()});
  const state=async()=> (await read(a)).state;
  async function race(type,payload){
    const {revision}=await read(a);
    const requests=[packet(revision,type,payload),packet(revision,type,payload)];
    const results=await Promise.all([send(a,requests[0]),send(b,requests[1])]);
    assert.equal(results.filter(r=>r.conflict).length,1,type+' must commit exactly once');
    const winner=results.findIndex(r=>!r.conflict);
    const committed=await read(a);
    assert.equal(committed.revision,revision+1);
    assert.equal((await send(b,requests[winner])).replayed,true,type+' retry after lost response');
    assert.equal((await send(a,requests[1-winner])).conflict,true,type+' stale retry');
    assert.deepEqual(await read(b),committed);
    return results[winner].resultId;
  }
  async function blocked(type,payload,pattern){
    const before=await read(a);
    await assert.rejects(send(b,packet(before.revision,type,payload)),pattern);
    assert.deepEqual(await read(a),before,type+' must leave the entire workspace untouched');
  }

  const part={name:'Аккумулятор',sku:'TEST-01',model:'iPhone 11',quantity:2,
    unitCost:90001,saleKopeks:130000,payNow:true,account:'cash'};
  await blocked('stock.receive',part,/недостаточно/);
  await race('finance.opening',{account:'cash',amount:500000});
  await race('finance.opening',{account:'bank',amount:0});
  for(const account of ['cash','bank'])await blocked('finance.opening',{account,amount:1},{code:'already_initialized'});
  assert.equal((await state()).transactions.length,1);
  assert.deepEqual(amounts(await state()),[500000,0]);
  const stockId=await race('stock.receive',part);
  assert.deepEqual(amounts(await state()),[319998,0]);
  const intake=deposit=>({
    order:{customer:'Учебный клиент',device:'iPhone 11',pricingMode:'included',serviceId:'battery',
      repairTotalKopeks:250000,deposit,account:'cash'},
    selection:{partId:stockId,source:'stock',serviceId:'battery'},
  });
  const orderId=await race('order.intakeWithPart',intake(50001));
  const order=(s,id=orderId)=>s.orders.find(o=>o.id===id);
  await race('order.status',{orderId,status:'ready'});
  const ready=await state();
  assert.equal(ready.orders.length,1);
  assert.equal(ready.stock[0].quantity,2);
  assert.equal(reserved(ready,stockId),1);
  assert.equal(available(ready,ready.stock[0]),1);
  assert.equal(dueFor(ready,order(ready)),199999);
  assert.deepEqual(amounts(ready),[369999,0]);
  const issue={orderId,expectedStatus:'ready',expectedDueKopeks:199999,paymentMethod:'split',
    payments:[{account:'cash',amount:100000},{account:'bank',amount:99999}]};
  await blocked('order.issue',{...issue,expectedDueKopeks:200000},/подтвердите/);
  await race('order.issue',issue);
  await blocked('order.issue',issue,/закрыт/);
  const issued=await state();
  assert.equal(order(issued).status,'issued');
  assert.equal(dueFor(issued,order(issued)),0);
  assert.equal(issued.transactions.filter(t=>t.orderId===orderId).length,3);
  assert.equal(issued.movements.filter(m=>m.kind==='installation').length,1);
  assert.deepEqual(amounts(issued),[469999,99999]);
  await race('order.refund',{orderId,account:'bank',amount:15001,reason:'Проверка расчёта'});
  const afterIssue=await state();
  assert.deepEqual(amounts(afterIssue),[469999,84998]);
  assert.equal(dueFor(afterIssue,order(afterIssue)),0);
  assert.equal(paid(afterIssue,orderId),234999);
  assert.deepEqual(order(afterIssue).documents,order(issued).documents);

  const other=await race('order.intakeWithPart',intake(70000));
  const stock=async()=>{const s=await state();return [s.stock[0].quantity,reserved(s,stockId),available(s,s.stock[0])];};
  assert.deepEqual(await stock(),[1,1,0]);
  await blocked('order.intakeWithPart',intake(10000),/зарезервирована/);
  await race('order.returnUnrepaired',{orderId:other,amount:50000,account:'cash',reason:'Оставили оплату диагностики'});
  const closed=await state(),returned=order(closed,other);
  assert.deepEqual(await stock(),[1,0,1]);
  assert.equal(returned.status,'cancelled');
  assert.equal(total(returned),20000);
  assert.equal(dueFor(closed,returned),0);
  assert.deepEqual(amounts(closed),[489999,84998]);
  assert.equal(returned.documents.refusal.order.agreedKopeks,20000);
  assert.equal(returned.documents.refusal.order.workName,'Диагностика');
  assert.deepEqual(returned.documents.refusal.transactions.map(t=>[t.kind,t.amount]),[['refund',50000],['payment',70000]]);
  const refusal=printMarkup(closed,returned,'refusal');
  assert.match(refusal,/Оставили оплату диагностики/);
  const refund=amount=>({orderId:other,account:'cash',amount,reason:'Скидка на диагностику'});
  await blocked('order.refund',refund(20001),/превышает/);
  for(const [amount,left] of [[12765,7235],[7235,0]]){
    await race('order.refund',refund(amount));
    const s=await state(),o=order(s,other);
    assert.equal(paid(s,other),left);
    assert.equal(dueFor(s,o),0,'A refund must not create debt on a returned device');
    assert.equal(total(o),left);
    assert.equal(o.laborKopeks,left);
    assert.equal(o.workName,left?'Диагностика':'');
    assert.equal(o.returnedAt,returned.returnedAt);
    assert.equal(o.status,'cancelled');
    assert.deepEqual(s.transactions.slice(-closed.transactions.length),closed.transactions);
    assert.doesNotMatch(orderDetail(s,o),/class="order-amount-due"/);
    assert.deepEqual(amounts(s),[469999+left,84998]);
    assert.deepEqual(s.movements,closed.movements);
    assert.deepEqual(o.documents,returned.documents);
    assert.equal(printMarkup(s,o,'refusal'),refusal);
    const target=emptyState(),at=new Date().toISOString();
    const rows=prepareRows('orders',target,exportCSV('orders',s).csv,at);
    assert.equal(rows.summary.errors,0);
    addRows('orders',target,rows.added,'Тест',at);
    const copy=target.orders.find(row=>row.externalId===other);
    assert.equal(copy.status,'cancelled');
    assert.equal(dueFor(target,copy),0);
    assert.equal(total(copy),left);
  }
  await blocked('order.refund',refund(1),/превышает/);
  assert.deepEqual((await state()).transactions.filter(t=>t.orderId===other).map(t=>t.amount),[7235,12765,50000,70000]);

  await race('sale.create',{cashKopeks:20001,lines:[{kind:'stock',stockId,quantity:1,unitPriceKopeks:20001}]});
  const sold=await state(),sale=sold.sales[0];
  assert.deepEqual(await stock(),[0,0,0]);
  assert.deepEqual(amounts(sold),[490000,84998]);
  const undo={saleId:sale.id,account:'cash',expectedAmountKopeks:20001,reason:'Возврат товара',
    lines:[{lineId:sale.lines[0].id,quantity:1,restock:true}]};
  await race('sale.refund',undo);
  await blocked('sale.refund',undo,/полностью/);
  const final=await read(a);
  assert.deepEqual(await stock(),[1,0,1]);
  assert.deepEqual(amounts(final.state),[469999,84998]);
  assert.equal(final.state.movements.filter(m=>m.stockId===stockId).reduce((sum,m)=>sum+m.delta,0),1);
  assert.equal(final.state.movements.filter(m=>m.kind==='sale_return').length,1);
  for(const db of connections.splice(0))db.close();
  assert.deepEqual(await read(connect()),final);
  console.log('First shift verified: concurrent tabs, retries, payments, refunds, CSV, documents and SQLite reopen.');
}finally{
  for(const db of connections)db.close();
  rmSync(dir,{recursive:true,force:true});
}
