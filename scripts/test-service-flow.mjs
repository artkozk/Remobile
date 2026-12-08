import assert from 'node:assert/strict';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {deviceInputValues,suggestDevices} from '../public/remobile/device-suggestions.js';
import {serviceOptions} from '../public/remobile/device-types.js';
import {matchingAvailableParts} from '../public/remobile/linked-stock.js';
import {dueFor,paid,total} from '../public/remobile/shared.js';

let state=emptyState();
function apply(type,payload){
  const result=executeCommand(state,{type,payload});
  state=result.state;
  return result.resultId;
}
const order=id=>state.orders.find(row=>row.id===id);
const stock=id=>state.stock.find(row=>row.id===id);
const device='Infinix Note 60';
const baseOrder={customer:'Тестовый клиент',device,deviceType:'Смартфон',brand:'Infinix',deviceModel:'Note 60',appearance:'Потёртости, царапины',pricingMode:'included'};
const battery=apply('stock.receive',{name:'Аккумулятор Infinix Note 60',sku:'AUDIT-BAT',model:device,unitCost:69000,saleKopeks:69000,quantity:1});
apply('stock.receive',{name:'Аккумулятор iPad Air',sku:'AUDIT-TAB',model:'iPad Air',unitCost:80000,saleKopeks:80000,quantity:1});
assert.deepEqual(matchingAvailableParts(state,device,'battery','Смартфон').map(x=>x.part.id),[battery]);
assert.deepEqual(matchingAvailableParts(state,device,'charging','Смартфон'),[]);
assert.deepEqual(matchingAvailableParts(state,device,'battery','Планшет'),[]);
assert(serviceOptions('Геймпад').some(([id])=>id==='joystick'));
assert(!serviceOptions('Геймпад').some(([id])=>id==='display'));
assert(suggestDevices('note 60',null,{type:'Смартфон',brand:'Infinix'}).length);
const phoneSuggestions=suggestDevices('iphon 15 pro');
assert(phoneSuggestions.some(item=>JSON.stringify(item).includes('iPhone 15 Pro')));
assert.equal(new Set(phoneSuggestions.map(item=>JSON.stringify(item).toLowerCase())).size,phoneSuggestions.length);
for(const input of ['sam','Samsung','samsug','samunsung','самсунг']){
  assert.deepEqual(suggestDevices(input,null,{kind:'brand'}),['Samsung']);
}
assert.deepEqual(suggestDevices('s26 ult',null,{type:'Смартфон',brand:'Samsung'}),['Samsung Galaxy S26 Ultra']);
assert.equal(deviceInputValues('samsung s26 ult','').device,'Samsung Galaxy S26 Ultra');
assert.deepEqual(deviceInputValues('samsung s25 ulta','samsung s25 ulta'),{brand:'Samsung',model:'S25 Ultra',device:'Samsung S25 Ultra'});

const repair=apply('order.intakeWithPart',{order:{...baseOrder,serviceId:'battery',deposit:50000,account:'cash'},selection:{source:'stock',partId:battery,serviceId:'battery'}});
assert.equal(order(repair).status,'repair');
assert.equal(order(repair).priceConfirmed,true);
assert.equal(order(repair).appearance,baseOrder.appearance);
assert.equal(total(order(repair)),250000);
assert.equal(dueFor(state,order(repair)),200000);
assert.deepEqual(matchingAvailableParts(state,device,'battery','Смартфон'),[]);
apply('order.issue',{orderId:repair,payments:[{account:'cash',amount:200000}]});
assert.equal(order(repair).status,'issued');
assert.equal(order(repair).parts[0].status,'consumed');
assert.equal(stock(battery).quantity,0);
assert.equal(dueFor(state,order(repair)),0);
apply('order.refund',{orderId:repair,amount:60000,account:'cash'});
assert.equal(paid(state,repair),190000);
assert.equal(order(repair).status,'issued');

const returned=apply('order.create',{...baseOrder,deposit:50000,account:'cash'});
apply('order.returnUnrepaired',{orderId:returned,amount:50000,account:'cash'});
assert.equal(order(returned).status,'cancelled');
assert.equal(order(returned).returnReason,'');
assert.equal(paid(state,returned),0);
const legacy=apply('order.create',baseOrder);
order(legacy).priceConfirmed=false;
apply('order.issue',{orderId:legacy,finalTotalKopeks:0});
assert.equal(order(legacy).status,'issued');
assert.equal(order(legacy).priceConfirmed,true);

const partForEdit=apply('stock.receive',{name:'Аккумулятор Samsung S25 Ultra',sku:'AUDIT-S25-BAT',model:'Samsung S25 Ultra',unitCost:69000,saleKopeks:69000,quantity:1});
const edited=apply('order.create',{...baseOrder});
apply('order.editWithPart',{order:{orderId:edited,device:'Samsung S25 Ultra',serviceId:'battery',repairTotalKopeks:250000},selection:{source:'stock',partId:partForEdit,serviceId:'battery',repairTotalKopeks:250000}});
assert.equal(order(edited).device,'Samsung S25 Ultra');
assert.equal(order(edited).parts[0].stockId,partForEdit);
assert.equal(order(edited).parts[0].status,'reserved');
assert.equal(order(edited).status,'repair');
assert.equal(total(order(edited)),250000);

apply('catalog.import',{rows:[{sku:'AUDIT-SUPPLIER',supplier:'Тестовый поставщик',name:'Аккумулятор Samsung S25 Ultra',model:'Samsung S25 Ultra',price:'690',stock:'2'}]});
const offer=state.catalog.find(p=>p.sku==='AUDIT-SUPPLIER');
const supplierOrder={...baseOrder,brand:'Samsung',deviceModel:'S25 Ultra',device:'Samsung S25 Ultra',serviceId:'battery',repairTotalKopeks:250000};
const received=apply('order.intakeWithPart',{order:supplierOrder,selection:{source:'catalog',partId:offer.id,serviceId:'battery'}});
const other=apply('order.intakeWithPart',{order:supplierOrder,selection:{source:'catalog',partId:offer.id,serviceId:'battery'}});
assert.equal(order(received).status,'repair');
assert.equal(order(received).parts[0].status,'pending');
assert.throws(()=>executeCommand(state,{type:'order.issue',payload:{orderId:received,paymentDeferred:true}}),/не поступили/);
apply('order.receiveSelectedPart',{orderId:received,lineId:order(received).parts[0].id,unitCost:70000});
assert.equal(order(received).parts[0].status,'reserved');
assert.equal(order(received).parts[0].unitCost,70000);
assert.equal(state.purchases.find(p=>p.lines.some(line=>line.orderId===other)).status,'draft');
assert.equal(state.purchases.find(p=>p.lines.some(line=>line.orderId===received)).status,'received');
const receivedPart=order(received).parts[0].stockId;
apply('order.delete',{orderId:received});
assert.equal(order(received),undefined);
assert.equal(stock(receivedPart).quantity,1);
assert.equal(state.deletedOrders[0].id,received);
apply('order.restore',{orderId:received});
assert.equal(order(received).status,'new');
assert.deepEqual(order(received).parts,[]);
console.log('Service flow passed');
