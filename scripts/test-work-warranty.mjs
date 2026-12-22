import assert from 'node:assert/strict';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {orderWorkItems,total} from '../public/remobile/shared.js';
import {printMarkup} from '../public/remobile/print.js';

const base={customer:'Тестовый клиент',device:'Sony PlayStation 4 Slim',pricingMode:'included'};
const main={serviceId:'other',workName:'Чистка с заменой термопасты',repairTotalKopeks:150000};
const extra={name:'Ремонт блока питания',price:250000,quantity:1};
const warranty='1 месяц';
let state=emptyState();
const order=()=>state.orders[0];
function apply(type,payload,now){
  const result=executeCommand(state,{type,payload},'Проверка',now);
  state=result.state;
  return result.resultId;
}

// Documents contain a calendar duration, not a computed expiry date.
// Neither a short February nor a leap year may turn it into "30 дней".
for(const day of ['2025-01-31','2025-02-28','2024-01-31','2024-02-29','2026-03-31']){
  state=emptyState();
  const now=day+'T12:00:00Z';
  const orderId=apply('order.create',{...base,...main},now);
  assert.equal(order().warranty,warranty);
  assert.equal(order().documents.intake.order.warranty,warranty);
  const intake=structuredClone(order().documents.intake);
  apply('order.workSave',{orderId,...extra},now);
  const lineId=order().workLines[0].id;
  for(let retry=0;retry<2;retry++)apply('order.workSave',{orderId,...extra,lineId},now);
  assert.equal(total(order()),400000);
  assert.deepEqual(orderWorkItems(order()).map(line=>[line.name,line.price,line.warranty]),
    [[main.workName,150000,warranty],[extra.name,250000,warranty]]);
  apply('order.status',{orderId,status:'ready'},now);
  apply('order.issue',{orderId,collectInCash:true},now);
  assert.equal(state.transactions.length,1);
  assert.equal(state.transactions[0].amount,400000);
  assert.deepEqual(order().documents.intake,intake);
  assert.equal(order().documents.issue.order.warranty,warranty);
  assert.equal(order().documents.issue.order.workLines[0].warranty,warranty);
  // A later changed display record must not rewrite issue-time documents.
  order().warranty='Несохранённая копия';
  order().workLines[0].warranty='Несохранённая копия';
  for(const kind of ['act','warranty','settlement']){
    const html=printMarkup(state,order(),kind);
    assert.equal(html.split('<td>1 месяц</td>').length-1,2,day+' '+kind);
    assert.doesNotMatch(html,/Несохранённая копия|<td>30 дней<\/td>/u);
  }
  assert.throws(()=>apply('order.workSave',{orderId,...extra,lineId},now),/Заказ закрыт/);
}

// A fresh main work first selected during edit is covered. Existing jobs,
// including missing or explicitly empty warranty fields, are left untouched.
for(const previous of [undefined,'','45 дней']){
  state=emptyState();
  const orderId=apply('order.create',base);
  assert.equal(order().warranty,undefined);
  apply('order.edit',{orderId,...main});
  assert.equal(order().warranty,warranty);
  if(previous===undefined)delete order().warranty;
  else order().warranty=previous;
  apply('order.edit',{orderId,...main,master:'Другой мастер'});
  assert.equal(order().warranty,previous);
  apply('order.workSave',{...extra,orderId,warranty:previous});
  const lineId=order().workLines[0].id;
  if(previous===undefined)delete order().workLines[0].warranty;
  apply('order.workSave',{...extra,orderId,lineId,quantity:2});
  assert.equal(order().workLines[0].warranty,previous??'');
  assert.equal(total(order()),650000);
  apply('order.workRemove',{orderId,lineId});
  assert.equal(total(order()),150000);
  assert.throws(()=>apply('order.workRemove',{orderId,lineId}),/Работа не найден/);
  assert.equal(total(order()),150000);
  for(const price of [null,'','  '])assert.throws(()=>apply('order.workSave',{...extra,orderId,price}),/цену работы/);
  apply('order.workSave',{...extra,orderId,price:0});
  assert.equal(order().workLines[0].price,0);
  assert.equal(total(order()),150000);
}

state=emptyState();
const orderId=apply('order.create',{customer:base.customer,device:'iPhone 13',pricingMode:'included'});
const partId=apply('stock.receive',{name:'Аккумулятор iPhone 13',sku:'TEST',model:'iPhone 13',unitCost:50000,saleKopeks:50000,quantity:1});
apply('order.addPart',{orderId,source:'stock',serviceId:'battery',partId,repairTotalKopeks:200000});
assert.equal(order().warranty,warranty);
order().parts[0].warranty='14 дней';
apply('order.workSave',{orderId,name:'Замена микрофона',quantity:1,price:100000});
assert.equal(order().workLines[0].component,'microphone');
assert.equal(order().parts[0].warranty,'14 дней');
console.log('Гарантия основной и дополнительной работы, 5 дат выдачи, печатные копии, прежние сроки и детали проверены.');
