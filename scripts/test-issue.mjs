import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {mutateWorkspace,loadWorkspace} from '../server/workspace.mjs';
import {exportCSV,prepareRows,addRows} from '../server/transfer-rows.mjs';
import {emptyState} from '../server/domain.mjs';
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
    const csv=exportCSV('orders',current.state).csv;
    const target=emptyState(),at=new Date().toISOString();
    const first=prepareRows('orders',target,csv,at);
    assert.equal(first.summary.errors,0);
    addRows('orders',target,first.added,'qa',at);
    const copy=target.orders.find(o=>o.externalId===pending);
    assert.equal(copy.priceConfirmed,false);
    assert.equal(copy.agreedKopeks,null);
    assert.equal(copy.importedPaidKopeks,deposit);
    assert.equal(target.transactions.length,0);
    assert.equal(prepareRows('orders',target,csv,at).summary.duplicates,current.state.orders.length);
    assert.equal(prepareRows('orders',target,'number;customer;createdAt;total;status\n99;Тест;10.01.2026;Не согласована;issued',at).summary.errors,1);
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
  // An extra service never prices an unquoted primary repair, even when
  // the extra is edited, removed or costs less than the existing advance.
  for(const deposit of [0,50000]){
    const {resultId:id}=await post('order.create',{customer:'Проверка',device:'Sony PlayStation 4',
      pricingMode:'included',serviceId:'other',workName:'Чистка устройства',deposit,account:'cash'});
    const repair=()=>current.state.orders.find(o=>o.id===id);
    const extra={orderId:id,name:'Диагностика',quantity:1,price:35000};
    await post('order.workSave',extra);
    const lineId=repair().workLines[0].id;
    for(const [command,payload,subtotal] of [
      ['order.workSave',{...extra,lineId,quantity:2},70000],
      ['order.workRemove',{orderId:id,lineId},0],
    ]){
      assert.equal(repair().priceConfirmed,false,'Additional work must not confirm an unknown repair price');
      await post(command,payload);
      assert.equal(repair().agreedKopeks,null);
      assert.equal(total(repair()),subtotal);
      await assert.rejects(post('order.issue',{orderId:id,expectedStatus:'new',confirmStage:true,
        expectedDueKopeks:0,paymentMethod:'paid',payments:[]}),/стоимость/);
    }
    assert.equal(repair().priceConfirmed,false);
    await post('order.edit',{orderId:id,repairTotalKopeks:deposit});
    await post('order.issue',{orderId:id,expectedStatus:'new',confirmStage:true,
      expectedDueKopeks:0,paymentMethod:'paid',payments:[]});
    assert.equal(repair().status,'issued');
    assert.equal(current.state.transactions.filter(t=>t.orderId===id).length,deposit?1:0);
  }
  // Removing the only quoted service returns to the previous state. A zero
  // explicitly recorded at intake is different from an absent price.
  for(const price of [undefined,0]){
    const {resultId:id}=await post('order.create',{customer:'Контроль',pricingMode:'included',repairTotalKopeks:price});
    await post('order.workSave',{orderId:id,name:'Диагностика',price:35000,quantity:1});
    const repair=()=>current.state.orders.find(o=>o.id===id);
    assert.equal(repair().priceConfirmed,true);
    await post('order.workRemove',{orderId:id,lineId:repair().workLines[0].id});
    assert.equal(repair().priceConfirmed,price===0);
    assert.equal(repair().agreedKopeks,price??null);
  }
  const {resultId:paidOrder}=await post('order.create',{customer:'Контроль',pricingMode:'included'});
  await post('order.workSave',{orderId:paidOrder,name:'Настройка',price:35000,quantity:1});
  await post('order.payment',{orderId:paidOrder,amount:35000,account:'cash'});
  const paidLine=current.state.orders.find(o=>o.id===paidOrder).workLines[0].id;
  await assert.rejects(post('order.workRemove',{orderId:paidOrder,lineId:paidLine}),/ниже внесённой оплаты/);
  console.log('Выдача · проверены подтверждение, резерв, кассы, повтор, конфликт и учёт отсроченной оплаты.');
}finally{db.close();}
