import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {mutateWorkspace,loadWorkspace} from '../server/workspace.mjs';
import {printMarkup} from '../public/remobile/print.js';
import {dueFor,total} from '../public/remobile/shared.js';

const db=openDatabase(':memory:');
try{
  let current=await loadWorkspace(db,'real',false);
  const post=async(type,payload,requestId=randomUUID(),revision=current.revision)=>{
    const data=await mutateWorkspace(db,'real',{requestId,revision,command:{type,payload}},'qa');
    if(!data.conflict)current=data;
    return data;
  };
  const stock=await post('stock.receive',{name:'Аккумулятор Infinix Note 60',sku:'TEST',model:'Infinix Note 60',unitCost:69000,saleKopeks:69000,quantity:1});
  const {resultId:orderId}=await post('order.intakeWithPart',{
    order:{customer:'Тест',device:'Infinix Note 60',serviceId:'battery',pricingMode:'included',deposit:50001,account:'cash'},
    selection:{source:'stock',partId:stock.resultId,serviceId:'battery'}
  });
  await post('order.status',{orderId,status:'approval'});
  const before=await loadWorkspace(db,'real',false);
  const due=dueFor(before.state,before.state.orders[0]);
  assert.equal(due,199999);
  const payload={orderId,expectedStatus:'approval',expectedDueKopeks:due,confirmStage:true,paymentMethod:'split',
    payments:[{account:'cash',amount:100000},{account:'bank',amount:99999}]};
  for(const change of [
    {confirmStage:false},{expectedStatus:'ready'},{expectedDueKopeks:due+1},{collectInCash:true},
    {paymentMethod:'bank'},{finalTotalKopeks:50001},{payments:[]},{payments:'cash'},
    {payments:[null]},{payments:[{account:'bank',amount:0},{account:'cash',amount:due}]},
    {payments:[{account:'cash',amount:100000},{account:'cash',amount:99999}]},
    {paymentMethod:'cash',payments:[{account:'cash',amount:due-1}]},
    {paymentMethod:'bank',payments:[{account:'bank',amount:due+1}]},
    {paymentDeferred:true,paymentMethod:'deferred',payments:[]},
  ]){
    await assert.rejects(post('order.issue',{...payload,...change}),error=>error.code==='validation');
  }
  await assert.rejects(post('order.issue',{orderId,collectInCash:true}),/подтвердите/);
  assert.deepEqual(await loadWorkspace(db,'real',false),before);
  await post('order.note',{orderId,text:'Повторная проверка'});
  assert.equal((await post('order.issue',payload,randomUUID(),before.revision)).conflict,true);
  assert.equal(current.state.stock[0].quantity,1);
  assert.equal(current.state.transactions.length,1);
  const requestId=randomUUID();
  await post('order.issue',payload,requestId);
  assert.equal((await post('order.issue',payload,requestId)).replayed,true);
  await assert.rejects(post('order.issue',payload),/закрыт/);
  assert.equal(current.state.orders[0].parts[0].status,'consumed');
  assert.equal(current.state.stock[0].quantity,0);
  assert.equal(current.state.transactions.length,3);
  assert.equal(dueFor(current.state,current.state.orders[0]),0);
  const next=await post('order.create',{customer:'Тест',device:'Планшет',repairTotalKopeks:12300,pricingMode:'included'});
  const second=next.resultId;
  await post('order.status',{orderId:second,status:'ready'});
  const issue={orderId:second,expectedStatus:'ready',expectedDueKopeks:12300,payments:[],paymentMethod:'deferred',paymentDeferred:true,expectedDebtKopeks:12300};
  await post('order.issue',issue);
  assert.equal(current.state.orders.find(o=>o.id===second).paymentDeferred,true);
  await post('order.payment',{orderId:second,account:'bank',amount:12300});
  assert.equal(current.state.orders.find(o=>o.id===second).paymentDeferred,false);
  for(const deposit of [0,50000]){
    const intake=await post('order.create',{customer:'Тест цены',device:'Планшет',pricingMode:'included',deposit});
    const pending=intake.resultId;
    const unpriced=()=>current.state.orders.find(o=>o.id===pending);
    assert.equal(unpriced().priceConfirmed,false);
    assert.equal(total(unpriced()),0);
    const original=printMarkup(current.state,unpriced(),'intake');
    assert.match(original,/Согласуем после диагностики/);
    await post('order.status',{orderId:pending,status:'ready'});
    const close={orderId:pending,expectedStatus:'ready',expectedDueKopeks:0,paymentMethod:'paid',payments:[]};
    await assert.rejects(post('order.issue',close),/стоимость/);
    if(deposit){
      await assert.rejects(post('order.edit',{orderId:pending,repairTotalKopeks:0}),/ниже уже внесённой/);
      await post('order.workSave',{orderId:pending,name:'Диагностика',price:50000,quantity:1});
    }else{
      await post('order.edit',{orderId:pending,repairTotalKopeks:0});
    }
    assert.equal(unpriced().priceConfirmed,true);
    assert.equal(total(unpriced()),deposit);
    await post('order.issue',close);
    assert.equal(unpriced().status,'issued');
    assert.equal(current.state.transactions.filter(t=>t.orderId===pending).length,deposit?1:0);
    assert.equal(printMarkup(current.state,unpriced(),'intake'),original);
  }
  console.log('Выдача · проверены подтверждение, резерв, кассы, повтор, конфликт и учёт отсроченной оплаты.');
}finally{db.close();}
