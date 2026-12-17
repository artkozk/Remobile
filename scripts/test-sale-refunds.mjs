import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {balance} from '../public/remobile/shared.js';
import {refundQuote,cumulativeShare} from '../public/remobile/sale-refund.js';

const db=openDatabase(':memory:'),mode='real';
let current=await loadWorkspace(db,mode,false);
const sale=()=>current.state.sales[0];
async function command(type,payload){
  current=await mutateWorkspace(db,mode,{revision:current.revision,requestId:randomUUID(),command:{type,payload}},'Тест');
  assert(!current.conflict);
  return current.resultId;
}
async function reject(payload,message){
  const before=await loadWorkspace(db,mode,false);
  await assert.rejects(command('sale.refund',payload),message);
  assert.deepEqual(await loadWorkspace(db,mode,false),before);
}
function request(index,quantity,expectedAmountKopeks,restock=true){
  return {saleId:sale().id,account:'cash',expectedAmountKopeks,reason:'Проверка возврата',
    lines:[{lineId:sale().lines[index].id,quantity,restock}]};
}
try{
  const stockId=await command('stock.receive',{name:'Стекло',sku:'TEST',quantity:6,unitCost:3200});
  await command('sale.create',{cashKopeks:31002,discountKopeks:1000,lines:[
    {kind:'stock',quantity:3,stockId,unitPriceKopeks:10001},
    {kind:'service',name:'Услуга',quantity:1,unitPriceKopeks:1999},
  ]});
  const first=request(0,1,9688);
  assert.deepEqual(sale().lines.map(line=>line.netKopeks),[29066,1936]);
  assert.equal(current.state.stock[0].quantity,3);
  assert.equal(balance(current.state,'cash'),31002);
  await reject({...first,lines:[]},/количество/);
  await reject(request(0,0,0),/больше нуля/);
  await reject(request(0,-1,0),/больше нуля/);
  await reject(request(0,1.5,0),/целое/);
  await reject(request(0,4,0),/доступного/);
  await reject({...first,lines:[...first.lines,...first.lines]},/повторяется/);
  await reject({...first,reason:'    '},/причину/);
  await reject({...first,reason:'Я'.repeat(301)},/300/);
  await reject({...first,account:'bank'},/недостаточно/);
  await reject({...first,account:'invalid'},/кассу/);
  await reject({...first,expectedAmountKopeks:undefined},/изменилась/);
  await reject({...first,expectedAmountKopeks:9689},/изменилась/);
  const quote=refundQuote(sale(),first);
  assert.deepEqual([quote.grossKopeks,quote.discountKopeks,quote.amountKopeks,quote.error],[10001,313,9688,'']);
  const revision=current.revision,requestId=randomUUID();
  const packet={revision,requestId,command:{type:'sale.refund',payload:first}};
  current=await mutateWorkspace(db,mode,packet,'Тест');
  assert.equal(current.state.stock[0].quantity,4);
  const repeated=await mutateWorkspace(db,mode,packet,'Тест');
  assert.equal(repeated.replayed,true);
  assert.equal(repeated.state.sales[0].refunds.length,1);
  assert.equal((await mutateWorkspace(db,mode,{...packet,requestId:randomUUID()},'Тест')).conflict,true);
  await reject(first,/изменилась/);
  await reject(request(0,3,29066),/доступного/);
  await command('sale.refund',request(0,1,9689,false));
  assert.equal(current.state.stock[0].quantity,4);
  assert.equal(sale().refundedKopeks,19377);
  const last=request(0,1,11625);
  last.lines.push({...request(1,1,1936).lines[0],restock:false});
  assert.equal(refundQuote(sale(),last).amountKopeks,11625);
  await command('sale.refund',last);
  assert.equal(sale().costRestoredKopeks,6400);
  assert.equal(current.state.stock[0].quantity,5);
  assert.equal(current.state.movements.filter(m=>m.kind==='sale_return').length,2);
  assert.equal(balance(current.state,'cash'),0);
  assert.deepEqual(sale().refunds.map(r=>r.amountKopeks),[9688,9689,11625]);
  assert.equal(sale().refundedKopeks,sale().totalKopeks);
  await reject(last,/полностью/);
  await command('sale.create',{cashKopeks:1,discountKopeks:2,lines:[{kind:'glass',stockId,quantity:3,unitPriceKopeks:1}]});
  const zero=request(0,1,0);
  assert.equal(refundQuote(sale(),zero).amountKopeks,0);
  await reject(zero,/равна нулю/);
  await command('sale.refund',request(0,3,1,false));
  assert.equal(current.state.stock[0].quantity,2);
  assert.equal(balance(current.state,'cash'),0);
  assert.equal(cumulativeShare(999999999,2000000001,3000000000),666666666);
  console.log('Sale refunds OK: zero, duplicate, stale and incorrect amounts rejected. Three discounted partial returns close exactly. Cash and stock verified.');
}finally{db.close();}
