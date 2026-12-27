import {applySale,SalesError} from './sales.mjs';
import {workMaterialPlan,confirmedWorkTariff} from '../public/remobile/work-materials.js';
import {workMaterial,rub} from '../public/remobile/shared.js';
import {reversalLines} from '../public/remobile/finance-reversal.js';
import {blockedPart,roundRepairQuote} from '../public/remobile/pricing.js';
import {intakeOperation,componentMatches,matchesServiceModel} from '../public/remobile/service-components.js';
import {adaptiveScore} from '../public/remobile/adaptive-search.js';
import { fitsModel, STATUS, ACTIVE, TRANSITIONS, SERVICE_TYPES, partService, partsAmount, addedWorkAmount, hasMainWork, unpricedMainWork, total, paid, dueFor, balance, available, purchaseTotal, purchasePaid, isClosed, canEditOrder, canEditOrderPrice, norm, parseCSV, hasUnallocatedArchivePayment, unallocatedPaymentNotice } from '../public/remobile/shared.js';
import {applyPayroll,preparePayrollPayment,PayrollError} from './payroll.mjs';
import {applyOpeningBalance,LaunchError} from './launch.mjs';
export class DomainError extends Error { constructor(message,code='validation'){super(message);this.code=code;} }
const fail=m=>{throw new DomainError(m);};
const id=p=>`${p}_${crypto.randomUUID()}`;
const text=(v,label,max=200,required=true)=>{if(typeof v!=='string'||v.length>max||required&&!v.trim())fail(`Проверьте поле «${label}».`);return v.trim();};
function dueDate(value){
  const due=text(value??'','срок',10,false);
  if(due&&(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due))fail('Проверьте дату готовности.');
  return due;
}
const amount=(v,label,zero=false)=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<(zero?0:1)||n>10000000000)fail(`Проверьте сумму «${label}».`);return n;};
const quantity=v=>{const n=Number(v);if(!Number.isInteger(n)||n<1||n>10000)fail('Количество должно быть целым числом от 1 до 10 000.');return n;};
const account=a=>{if(!['cash','bank'].includes(a))fail('Выберите кассу.');return a;};
const find=(rows,key,label)=>rows.find(r=>r.id===key)||fail(`${label} не найден. Обновите страницу.`);
function event(s,entityId,message,actor,now){s.activity.unshift({id:id('ev'),entityId,message,actor,at:now});}
function transaction(s,{direction,kind,amount:value,account:cashbox,...rest},now){const n=amount(value,'операция');account(cashbox);if(direction==='out'&&balance(s,cashbox)<n)fail('В выбранной кассе недостаточно денег. Сначала внесите средства или выберите другую кассу.');s.transactions.unshift({id:id('tx'),direction,kind,amount:n,account:cashbox,at:now,...rest});}
function movement(s,p,delta,kind,reason,now,orderId){s.movements.unshift({id:id('mv'),stockId:p.id,name:p.name,sku:p.sku,delta,kind,reason,cost:p.unitCost,at:now,orderId:orderId||null});}
function checkRepairParts(o){
  if(o.parts.some(line=>line.status==='pending'))fail('Детали ещё не поступили. Сначала примите закупку.');
  if(o.parts.some(line=>line.status==='needs-stock'))fail('Восстановите резерв деталей или удалите недоступную позицию.');
}
function finishRepair(s,o,now){
  checkRepairParts(o);
  for(const line of o.parts.filter(line=>line.status==='reserved')){
    const part=find(s.stock,line.stockId,'Деталь');
    if(part.quantity<line.quantity)fail('Недостаточно остатка для установки.');
    part.quantity-=line.quantity;
    line.status='consumed';
    movement(s,part,-line.quantity,'installation',`Установка в заказ #${o.number}`,now,o.id);
  }
  o.readyAt||=now;
}
function addDraftPurchase(s,order,line,now){
  let purchase=s.purchases.find(item=>item.supplier===line.supplier&&item.status==='draft');
  if(!purchase){
    purchase={id:id('purchase'),number:s.nextPurchase++,supplier:line.supplier,status:'draft',reference:'',eta:'',createdAt:now,lines:[]};
    s.purchases.unshift(purchase);
  }
  purchase.lines.push({id:id('pl'),orderId:order.id,lineId:line.id,name:line.name,sku:line.sku,quantity:line.quantity,received:0,unitCost:line.unitCost});
  line.purchaseId=purchase.id;
}
function rememberDocument(s,o,kind){
  const fields=['id','number','customer','phone','device','serial','color','kit','appearance','condition','fault','comment','master','status',
    'createdAt','issuedAt','returnedAt','returnReason','dueAt','legacy','importSource','importedPaidKopeks','refundedAfterIssue',
    'laborKopeks','agreedKopeks','pricingMode','priceConfirmed','serviceId','workName','workCode','warranty','parts','workLines'];
  const order=Object.fromEntries(fields.filter(key=>o[key]!==undefined).map(key=>[key,o[key]]));
  const settings=Object.fromEntries(['name','city','address','phone','intakeTerms','warrantyText','warrantyTerms'].map(key=>[key,s.settings[key]]));
  const transactions=s.transactions.filter(t=>t.orderId===o.id&&['payment','refund'].includes(t.kind));
  (o.documents??={})[kind]=structuredClone({order,settings,transactions});
}
function setOrderTotal(o,full,{confirmed=true,fromWork=false}={}){
  if(full<partsAmount(o)+addedWorkAmount(o))fail('Стоимость ремонта ниже суммы добавленных работ и запчастей.');
  o.agreedKopeks=confirmed?full:null;
  o.laborKopeks=full-partsAmount(o);
  o.pricingMode='included';
  o.priceConfirmed=confirmed;
  if(confirmed&&fromWork)o.priceFromWork=true;
  else delete o.priceFromWork;
}
function setDiagnosticFee(o,kept){
  o.laborKopeks=kept;o.agreedKopeks=kept;o.workName=kept?'Диагностика':'';
}
const workWarranty='1 месяц';
function allocateMaterial(order,part,sourceLine,payload,full){
  const plan=workMaterialPlan(order,part,sourceLine.saleKopeks);
  if(!plan&&!payload.workLineId)return null;
  if(!plan||!payload.workLineId)fail('Уточните в карточке заказа, входит ли деталь в цену работы.');
  const actual=payload.source==='stock'?part.saleKopeks??part.unitCost:part.price;
  if(actual!==sourceLine.saleKopeks||payload.expectedPriceKopeks!==actual)fail('Цена детали изменилась. Выберите предложение заново.');
  if(payload.workLineId==='separate'){
    const price=full-total(order);
    if(order.workLines.length>=30)fail('В заказ можно добавить до 30 работ.');
    if(!Number.isSafeInteger(full)||price<actual||!Number.isSafeInteger(price))fail('Проверьте цену отдельной услуги и детали.');
    const {name,operationId,component}=plan.separate;
    const separate={id:id('work'),name,operationId,component,price,quantity:1,warranty:workWarranty,materialId:sourceLine.id};
    order.workLines.push(separate);
    return separate;
  }
  const choice=plan.choices.find(item=>item.line.id===payload.workLineId);
  if(!choice)fail('Деталь не соответствует выбранной работе.');
  if(choice.reason)fail(choice.reason);
  if(full!==total(order))fail('Включение детали в работу не должно менять итог заказа. Обновите предложения.');
  choice.line.materialId=sourceLine.id;
  return choice.line;
}
// The first main repair can be assigned at intake, on edit or with the
// first part. An empty warranty on a pre-existing repair stays empty.
function applyNewWorkWarranty(order,hadMain=false){
  if(!hadMain&&order.warranty==null&&hasMainWork(order))order.warranty=workWarranty;
}
function setMainWork(order,payload){
  if(payload.serviceId===undefined&&payload.workName===undefined)return;
  const service=payload.serviceId;
  if(typeof service!=='string'||service&&!Object.hasOwn(SERVICE_TYPES,service))fail('Неизвестный вид замены.');
  if(payload.workName!==undefined){
    if(service!=='other')fail('Уточнить название можно только для другой работы.');
    const name=text(payload.workName,'название работы',300);
    if(/[\p{Cc}]/u.test(name))fail('Проверьте название работы.');
    order.workName=name;
  }else if(service!==(order.serviceId||'')){
    order.workName=SERVICE_TYPES[service]||'';
  }
  order.serviceId=service;
}
const partWorkName=parts=>[...new Set(parts.map(part=>SERVICE_TYPES[part.serviceId]||SERVICE_TYPES.other))].join('; ');
function updateIntakeFields(order,payload){
  for(const [key,label,max] of [['orderType','тип заказа',40],['deviceType','тип устройства',60],['brand','марка',100],['deviceModel','модель',150],['color','цвет',60],['kit','комплектация',300],['appearance','внешний вид',400],['comment','комментарий',1000],['advertisingSource','рекламный источник',80],['inn','ИНН',20],['unlockCode','пароль устройства',80]]){
    if(payload[key]!==undefined)order[key]=text(payload[key],label,max,false);
  }
}
export function emptyState(){return {version:1,nextOrder:1001,nextPurchase:1,orders:[],catalog:[],stock:[],purchases:[],transactions:[],movements:[],activity:[],requestIds:[],settings:{name:'Remobile',city:'Липецк',address:'',phone:'',employees:['Артемий','Данил'],defaultLabor:150000}};}
function attachOrderPart(original,orderId,selection,actor,now){
  let state=original,partId=selection.partId;
  if(selection.source==='receive'){
    const part={...selection.stock,sku:selection.stock?.sku||'RM-'+crypto.randomUUID().slice(0,8).toUpperCase(),payNow:false};
    const receipt=executeCommand(state,{type:'stock.receive',payload:part},actor,now);
    state=receipt.state;
    partId=receipt.resultId;
  }else if(!['stock','catalog'].includes(selection.source))fail('Выберите способ добавления запчасти.');
  return executeCommand(state,{type:'order.addPart',payload:{
    orderId,partId,source:selection.source==='receive'?'stock':selection.source,serviceId:selection.serviceId,
    component:selection.component,saleKopeks:selection.saleKopeks,repairTotalKopeks:selection.repairTotalKopeks,
    workLineId:selection.workLineId,expectedPriceKopeks:selection.expectedPriceKopeks,
    keepUnconfirmed:selection.repairTotalKopeks===undefined,
  }},actor,now);
}
export function executeCommand(original,command,actor='Сотрудник',now=new Date().toISOString()){
  if(!command||typeof command!=='object'||Array.isArray(command))fail('Команда не распознана.');
  const {type,payload:p={}}=command; if(!p||typeof p!=='object'||Array.isArray(p))fail('Некорректные данные.');
  if(type==='order.intakeWithPart'){
    if(!p.selection||typeof p.selection!=='object')fail('Выберите запчасть.');
    if(!p.order||typeof p.order!=='object')fail('Укажите данные заказа.');
    const stock=p.selection.source==='stock'?find(original.stock,p.selection.partId,'Деталь')
      :p.selection.source==='catalog'?find(original.catalog,p.selection.partId,'Предложение'):p.selection.stock;
    if(!stock)fail('Укажите данные запчасти.');
    const price=amount(p.selection.saleKopeks??stock.saleKopeks??stock.price,'цена детали',true);
    // A compatible part can be reserved before a service has an agreed tariff.
    // Preserve explicit amounts (including zero) and the existing module estimate.
    const defer=p.selection.keepUnconfirmed===true&&p.order.pricingMode==='included';
    const repairTotalKopeks=p.selection.repairTotalKopeks??p.order.repairTotalKopeks??
      (defer?undefined:roundRepairQuote(Math.max(price+original.settings.defaultLabor,amount(p.order.deposit??0,'предоплата',true))));
    const intake=executeCommand(original,{type:'order.create',payload:{...p.order,repairTotalKopeks}},actor,now);
    const attached=attachOrderPart(intake.state,intake.resultId,{...p.selection,repairTotalKopeks},actor,now);
    return {state:attached.state,resultId:intake.resultId};
  }
  if(type==='order.editWithPart'){
    if(!p.order||typeof p.order!=='object'||!p.selection)fail('Выберите запчасть.');
    const revised=executeCommand(original,{type:'order.edit',payload:p.order},actor,now);
    return attachOrderPart(revised.state,p.order.orderId,p.selection,actor,now);
  }
  if(type==='order.receivePart')return attachOrderPart(original,p.orderId,{...p,source:'receive'},actor,now);
  const s=structuredClone(original); let resultId=null;
  const order=()=>{const o=find(s.orders,p.orderId,'Заказ');if(isClosed(o))fail('Заказ закрыт. Изменение недоступно.');return o;};
  if(type==='order.create'){
    const due=dueDate(p.dueAt);
    const deposit=amount(p.deposit??0,'предоплата',true);
    const included=p.pricingMode==='included',repairPrice=included&&p.repairTotalKopeks!=null?amount(p.repairTotalKopeks,'стоимость ремонта',true):null;
    const o={id:id('order'),number:s.nextOrder++,customer:text(p.customer,'клиент',120),phone:text(p.phone||'','телефон',80,false),device:text(p.device||'','устройство',150,false),serial:text(p.serial||'','IMEI / серийный номер',100,false),fault:text(p.fault||'','неисправность',1000,false),condition:text(p.condition||'','внешний вид и комплект',1000,false),master:text(p.master||'Не назначен','мастер',100),dueAt:due,urgent:!!p.urgent,status:'new',laborKopeks:included?(repairPrice??0):amount(p.laborKopeks??s.settings.defaultLabor,'работы',true),agreedKopeks:repairPrice,pricingMode:included?'included':'legacy',priceConfirmed:!included||repairPrice!==null,serviceId:'',workName:'',parts:[],notes:[],createdAt:now,updatedAt:now};
    setMainWork(o,p);
    applyNewWorkWarranty(o);
    updateIntakeFields(o,p);
    s.orders.unshift(o);resultId=o.id;event(s,o.id,'Устройство принято в ремонт',actor,now);
    if(deposit>0){if(o.priceConfirmed&&deposit>total(o))fail('Предоплата превышает стоимость заказа.');transaction(s,{direction:'in',kind:'payment',amount:deposit,account:p.account||'cash',orderId:o.id,category:'Оплата ремонта',description:`Предоплата по заказу #${o.number}`},now);event(s,o.id,'Принята предоплата',actor,now);}
    rememberDocument(s,o,'intake');
  }else if(type==='order.edit'){
    const o=find(s.orders,p.orderId,'Заказ');
    if(!canEditOrder(o))fail('Заказ закрыт. Изменение недоступно.');
    const hadMain=hasMainWork(o);
    if(typeof p.device==='string'&&p.device.trim()!==o.device&&!isClosed(o)){
      for(const line of o.parts){
        if(!['pending','reserved'].includes(line.status))continue;
        const part=s.stock.find(item=>item.id===line.stockId)||s.catalog.find(item=>item.id===line.offerId)||line;
        if(matchesServiceModel(p.device,part)===false&&matchesServiceModel(o.device,part)===true){
          fail('В заказе осталась деталь для прежней модели. Проверьте её в «Запчастях» перед сменой устройства.');
        }
      }
    }
    const changesPrice=p.laborKopeks!==undefined||p.agreedKopeks!==undefined||p.repairTotalKopeks!==undefined;
    if(changesPrice&&!canEditOrderPrice(o))fail('Стоимость возвращённого заказа определяется проведённой оплатой.');
    for(const [key,label,max] of [['customer','клиент',120],['device','устройство',150],['fault','неисправность',1000],['master','мастер',100]])if(p[key]!==undefined){
      const required=key==='master'||key==='customer'&&Boolean(o.customer||!o.importSource);
      o[key]=text(p[key],label,max,required);
    }
    for(const key of ['phone','serial','condition'])if(p[key]!==undefined)o[key]=text(p[key],key,1000,false);
    updateIntakeFields(o,p);
    if(p.urgent!==undefined)o.urgent=Boolean(p.urgent);
    if(p.dueAt!==undefined)o.dueAt=dueDate(p.dueAt);
    if(p.laborKopeks!==undefined)o.laborKopeks=amount(p.laborKopeks,'работы',true);
    if(p.agreedKopeks!==undefined)o.agreedKopeks=p.agreedKopeks===null?null:amount(p.agreedKopeks,'согласованная цена',true);
    if(p.repairTotalKopeks!==undefined)setOrderTotal(o,amount(p.repairTotalKopeks,'стоимость ремонта',true));
    setMainWork(o,p);
    applyNewWorkWarranty(o,hadMain);
    if(changesPrice&&dueFor(s,o)<0)fail('Цена ниже уже внесённой оплаты.');
    if(changesPrice&&o.status==='issued')o.paymentDeferred=dueFor(s,o)>0;
    o.updatedAt=now;event(s,o.id,changesPrice?'Обновлены данные и стоимость ремонта':'Обновлены данные заказа',actor,now);
  }else if(type==='order.workSave'||type==='order.workRemove'){
    const o=order(),lines=o.workLines??=[],old=p.lineId?find(lines,p.lineId,'Работа'):null;
    if(type==='order.workSave'&&(p.price==null||String(p.price).trim()===''))fail('Укажите цену работы.');
    const next=type==='order.workSave'?{
      ...old,
      id:old?.id||id('work'),name:text(p.name,'название работы',300),quantity:quantity(p.quantity),
      price:amount(p.price,'цена за единицу',true),warranty:text(p.warranty??(old?old.warranty??'':workWarranty),'гарантия',80,false),
    }:null;
    if(next&&next.name!==old?.name){
      // The service selector uses this same key before normalization. Resolve
      // the component on the server and never send a raw work name to vendors.
      next.operationId=Object.keys(SERVICE_TYPES).find(key=>SERVICE_TYPES[key]===next.name)||'named:'+next.name;
      next.component=intakeOperation(next.operationId).component;
    }
    const material=workMaterial(o,old);
    if(material){
      if(!next||next.name!==old.name||next.quantity!==1)fail('Сначала снимите связанную деталь в заказе.');
      if(next.price<material.saleKopeks)fail('Цена услуги ниже стоимости включённой детали.');
    }
    if(next){
      if(p.siteTariff===true){
        const tariff=confirmedWorkTariff(o,next);
        if(!tariff)fail('Тариф изменился. Проверьте стоимость работы.');
        next.tariffModel=tariff.model;
      }else if(p.siteTariff===false||next.price!==old?.price||next.name!==old?.name)delete next.tariffModel;
    }
    if(!old&&(!next||lines.length>=30))fail('В заказ можно добавить до 30 работ.');
    // A priced extra is only a subtotal when the primary repair has no price.
    // On a blank intake the first job can establish the price. Remember that
    // origin so removing the last job does not silently agree to free service.
    const fromWork=o.priceFromWork===true||o.priceConfirmed===false&&!hasMainWork(o);
    const lastRemoved=fromWork&&!next&&lines.length===1&&!hasMainWork(o)&&!partsAmount(o);
    const confirmed=!unpricedMainWork(o)&&!lastRemoved;
    const full=total(o)+(next?next.price*next.quantity:0)-(old?old.price*old.quantity:0);
    if((confirmed||o.priceConfirmed!==false)&&full<paid(s,o.id))fail('Итог ниже внесённой оплаты.');
    o.workLines=old?lines.flatMap(line=>line.id===old.id?(next?[next]:[]):[line]):[...lines,next];
    setOrderTotal(o,amount(full,'стоимость ремонта',true),{confirmed,fromWork});
    o.updatedAt=now;
    event(s,o.id,`${next?old?'Изменена работа':'Добавлена работа':'Удалена работа'}: ${next?.name||old.name}`,actor,now);
  }else if(type==='order.payroll'){
    const o=find(s.orders,p.orderId,'Заказ');try{o.payroll=applyPayroll(o,p,now,s.transactions);}catch(error){if(error instanceof PayrollError)fail(error.message);throw error;}o.updatedAt=now;event(s,o.id,'Согласованы работы и начисления сотрудникам',actor,now);
  }else if(type==='payroll.pay'){
    let payment;try{payment=preparePayrollPayment(s,p);}catch(error){if(error instanceof PayrollError)fail(error.message);throw error;}
    transaction(s,{direction:'out',kind:'salary',amount:payment.amount,account:p.account,employee:payment.employee,payrollAllocations:payment.payrollAllocations,category:'Зарплата',description:`Выплата зарплаты: ${payment.employee} · ${payment.payrollAllocations.length} работ`},now);
    resultId=s.transactions[0].id;event(s,'payroll',`Учтена выплата сотруднику ${payment.employee} по ${payment.payrollAllocations.length} работам`,actor,now);
  }else if(type==='order.note'){
    const o=find(s.orders,p.orderId,'Заказ');const note=text(p.text,'комментарий',2000);o.notes.unshift({id:id('note'),text:note,at:now,actor});event(s,o.id,`Комментарий: ${note}`,actor,now);
  }else if(type==='order.status'){
    const o=order(),next=p.status;
    const transitions=TRANSITIONS;
    if(!STATUS[next]||!transitions[o.status]?.includes(next))fail('Этот переход статуса недоступен.');
    if(['cancelled','lost'].includes(next)){if(paid(s,o.id)>0)fail('Сначала верните предоплату в карточке заказа.');if(o.parts.some(l=>l.status==='consumed'||l.status==='pending'))fail('Сначала завершите или отмените закупку. Установленные детали не позволяют отменить ремонт.');o.parts.forEach(l=>{if(['reserved','needs-stock'].includes(l.status))l.status='released';});}
    if(o.status==='ready'&&o.parts.some(line=>line.status==='consumed'))fail('Исправьте прежнее списание через карточку заказа.');
    if(next==='ready'){checkRepairParts(o);o.readyAt=now;}
    else if(o.status==='ready')o.readyAt=null;
    o.status=next;o.updatedAt=now;event(s,o.id,`Статус: ${STATUS[next].label}`,actor,now);
  }else if(type==='order.reopen'){
    const o=order(),installed=o.parts.filter(line=>line.status==='consumed');
    if(o.status!=='ready'||!installed.length||typeof p.rollbackStock!=='boolean')fail('Этот заказ уже в работе или не требует исправления.');
    if(p.rollbackStock)for(const line of installed){
      const part=find(s.stock,line.stockId,'Деталь');
      part.quantity+=line.quantity;
      line.status='reserved';
      movement(s,part,line.quantity,'installation-reversal',`Исправление списания по заказу #${o.number}`,now,o.id);
    }
    o.status='repair';o.readyAt=null;o.updatedAt=now;
    event(s,o.id,p.rollbackStock?'Заказ возвращён в работу, списание деталей отменено':'Заказ возвращён в работу, установленные детали сохранены',actor,now);
  }else if(type==='order.returnUnrepaired'){
    const o=order();
    const reason=text(p.reason??'','причина возврата',300,false);
    if(o.parts.some(line=>line.status==='pending'))fail('Сначала завершите или отмените закупку.');
    if(o.parts.some(line=>line.status==='consumed'))fail('В заказе есть установленные запчасти. Проверьте ремонт перед возвратом без ремонта.');
    const already=paid(s,o.id), refund=amount(p.amount??0,'возврат',true);
    if(refund>already)fail('Возврат превышает оплаченную сумму.');
    if(refund)transaction(s,{direction:'out',kind:'refund',amount:refund,account:p.account,orderId:o.id,category:'Возврат клиенту',description:reason||`Возврат по заказу #${o.number}`},now);
    for(const line of o.parts.filter(line=>['reserved','needs-stock'].includes(line.status)))line.status='released';
    o.returnedAt=now;o.cancelledAt=now;o.updatedAt=now;o.returnReason=reason;o.status='cancelled';
    o.payrollLines=[];o.workLines=[];setDiagnosticFee(o,already-refund);o.priceConfirmed=true;o.serviceId='';
    rememberDocument(s,o,'refusal');
    event(s,o.id,reason?`Возвращён без ремонта: ${reason}`:'Устройство возвращено без ремонта',actor,now);
  }else if(type==='order.payment'||type==='order.issue'||type==='order.refund'){
    const o=type==='order.issue'?order():find(s.orders,p.orderId,'Заказ');
    if(type==='order.payment'&&isClosed(o)&&!(o.status==='issued'&&o.paymentDeferred&&dueFor(s,o)>0))fail('Заказ закрыт.');
    const isRefund=type==='order.refund',collectInCash=type==='order.issue'&&p.collectInCash===true;
    if(isRefund&&hasUnallocatedArchivePayment(o))fail(unallocatedPaymentNotice);
    if(type==='order.issue'){
      if(o.priceConfirmed===false&&p.finalTotalKopeks===undefined)fail('Укажите итоговую стоимость в карточке заказа перед выдачей.');
      const price=p.finalTotalKopeks===undefined?total(o):amount(p.finalTotalKopeks,'стоимость ремонта',true);
      if(price<paid(s,o.id))fail('Стоимость ремонта ниже уже внесённой оплаты.');
      if(price!==total(o)||o.priceConfirmed===false)setOrderTotal(o,price);
      finishRepair(s,o,now);
    }
    const payments=collectInCash?[{account:'cash',amount:Math.max(0,dueFor(s,o))}]
      :!isRefund&&Array.isArray(p.payments)?p.payments:[{account:p.account||'cash',amount:p.amount??0}];
    if(payments.length>2||new Set(payments.map(line=>line.account)).size!==payments.length)fail('Проверьте разделение оплаты по кассам.');
    for(const line of payments){account(line.account);amount(line.amount,'оплата',true);}
    const value=payments.reduce((sum,line)=>sum+line.amount,0);
    const reason=isRefund?text(p.reason??'','причина возврата',300,false):'';
    if(value>0){const v=amount(value,isRefund?'возврат':'оплата');if(isRefund?v>paid(s,o.id):o.priceConfirmed!==false&&v>dueFor(s,o))fail(isRefund?'Возврат превышает оплаченную сумму.':'Оплата превышает остаток по заказу.');for(const line of payments.filter(x=>x.amount>0))transaction(s,{direction:isRefund?'out':'in',kind:isRefund?'refund':'payment',amount:line.amount,account:line.account,orderId:o.id,category:isRefund?'Возврат клиенту':'Оплата ремонта',description:reason||`${isRefund?'Возврат по заказу':'Оплата заказа'} #${o.number}`},now);event(s,o.id,isRefund?(reason?`Возвращена оплата: ${reason}`:'Оплата возвращена клиенту'):'Принята оплата',actor,now);}
    else if(type!=='order.issue')fail('Введите сумму операции.');
    if(isRefund&&o.status==='issued')o.refundedAfterIssue=(o.refundedAfterIssue||0)+value;
    // Keep the original refusal document. Later refunds reduce the retained diagnostic fee.
    else if(isRefund&&o.status==='cancelled'&&o.returnedAt)setDiagnosticFee(o,paid(s,o.id));
    if(type==='order.issue'){
      const debt=dueFor(s,o);
      if(debt>0&&p.paymentDeferred!==true)fail('Учтите оплату или подтвердите выдачу с остатком к оплате.');
      if(debt<0)fail('Перед выдачей проверьте переплату по заказу.');
      o.status='issued';o.issuedAt=now;o.paymentDeferred=debt>0;
      rememberDocument(s,o,'issue');
      event(s,o.id,debt>0?'Устройство выдано, остаток к оплате сохранён':'Устройство выдано клиенту, заказ оплачен',actor,now);
    }else if(type==='order.payment'&&o.status==='issued'&&dueFor(s,o)===0)o.paymentDeferred=false;
    o.updatedAt=now;
  }else if(type==='order.addPart'){
    const o=order();if(o.status==='ready')fail('Ремонт уже завершён.');if(o.parts.length>=30)fail('В заказе уже 30 деталей.');let l;
    const hadMain=hasMainWork(o);
    // The intake picker supplies the component it searched for. Recheck
    // the actual row, including a refreshed supplier item, before reserving.
    if((p.component||p.workLineId)&&['stock','catalog'].includes(p.source)){
      const part=find(p.source==='stock'?s.stock:s.catalog,p.partId,'Деталь');
      if(p.component&&!componentMatches(part,p.component))fail('Деталь не соответствует выбранной работе. Обновите предложения.');
      const matches=matchesServiceModel(o.device,part)??
        (fitsModel(part,o.device)||Boolean(o.device&&adaptiveScore(o.device,part.model||part.name,{protectModel:true})));
      if(!matches)fail('Деталь не подходит к устройству. Проверьте модель и выберите запчасть заново.');
    }
    const included=p.repairTotalKopeks!==undefined||o.pricingMode==='included';
    const full=included?amount(p.repairTotalKopeks??total(o),'стоимость ремонта целиком',true):null;
    if(p.source==='stock'){
      const part=find(s.stock,p.partId,'Деталь');if(blockedPart(part,o.device))fail('Этот тип дисплея для iPhone сервис не устанавливает. Выберите Hard OLED, Soft OLED или оригинал.');if(available(s,part)<1)fail('Деталь уже зарезервирована в другом заказе.');
      l={id:id('line'),name:part.name,sku:part.sku,quantity:1,unitCost:part.unitCost,saleKopeks:amount(p.saleKopeks??part.saleKopeks,'цена детали',true),stockId:part.id,status:'reserved',supplier:part.supplier||'Свой склад'};
    }else if(p.source==='catalog'){
      const offer=find(s.catalog,p.partId,'Предложение');if(blockedPart(offer,o.device))fail('Этот тип дисплея для iPhone сервис не устанавливает. Выберите Hard OLED, Soft OLED или оригинал.');if(offer.stock===0||offer.stock===null&&!(offer.source==='public-live'&&offer.availability==='in_stock'))fail('Наличие детали не подтверждено. Проверьте у поставщика.');
      l={id:id('line'),name:offer.name,sku:offer.sku,quantity:1,unitCost:offer.price,saleKopeks:amount(p.saleKopeks??offer.price,'цена детали',true),stockId:null,status:'pending',supplier:offer.supplier,offerId:offer.id};
      addDraftPurchase(s,o,l,now);
    }else fail('Выберите источник детали.');
    const selected=(p.source==='stock'?s.stock:s.catalog).find(part=>part.id===p.partId);l.serviceId=SERVICE_TYPES[p.serviceId]?p.serviceId:partService(selected);
    // A named main repair owns its label. Each new part still keeps its own
    // service ID and its price is included once by the normal calculation.
    const linked=allocateMaterial(o,selected,l,p,full);
    const mainParts=o.parts.filter(part=>!(o.workLines||[]).some(work=>work.materialId===part.id));
    const named=o.serviceId==='other'&&o.workName&&o.workName!==SERVICE_TYPES.other&&o.workName!==partWorkName(mainParts);
    o.parts.push(l);
    if(!named&&!linked){o.workName=partWorkName([...mainParts,l]);o.serviceId=l.serviceId;}
    applyNewWorkWarranty(o,hadMain);
    if(p.keepUnconfirmed&&o.priceConfirmed===false&&p.repairTotalKopeks===undefined){
      o.agreedKopeks=null;
    }else if(included){if(full<paid(s,o.id))fail('Итог ниже внесённой оплаты.');setOrderTotal(o,full);}
    if(o.status!=='repair')event(s,o.id,'Заказ перешёл в работу',actor,now);
    o.status='repair';o.updatedAt=now;
    if(linked)event(s,o.id,`${p.workLineId==='separate'?'Отдельная услуга':'Деталь включена в работу'} «${linked.name}». Деталь ${rub(l.saleKopeks)}, работа ${rub(linked.price-l.saleKopeks)}, итог заказа ${rub(total(o))}.`,actor,now);
    event(s,o.id,p.source==='stock'?`Зарезервировано: ${l.name}`:`Подготовлена закупка: ${l.name}. Поставщику не отправлена.`,actor,now);
  }else if(type==='order.delete'){
    const o=order();
    if(paid(s,o.id)>0)fail('Перед удалением оформите возврат оплаты.');
    if(o.parts.some(line=>line.status==='consumed'))fail('В заказе есть установленные детали. Сначала уточните их учёт.');
    for(const line of o.parts.filter(item=>item.status==='pending'&&item.purchaseId)){
      const purchase=find(s.purchases,line.purchaseId,'Закупка');
      if(purchase.status!=='draft')fail('Сначала завершите или отмените подтверждённую закупку.');
      purchase.lines=purchase.lines.filter(item=>item.lineId!==line.id);
      if(!purchase.lines.length)purchase.status='cancelled';
    }
    s.orders=s.orders.filter(item=>item.id!==o.id);
    (s.deletedOrders??=[]).unshift({...o,deletedAt:now});
    event(s,o.id,'Заказ перемещён в удалённые',actor,now);
  }else if(type==='order.restore'){
    const o=find(s.deletedOrders||[],p.orderId,'Удалённый заказ');
    const restored={...o,deletedAt:null,updatedAt:now},missing=[];
    s.orders.unshift(restored);
    // Restore reservations one at a time so two lines cannot claim the last unit.
    const reserves=restored.parts.filter(line=>line.status==='reserved');
    for(const line of reserves)line.status='needs-stock';
    for(const line of reserves){
      const part=s.stock.find(item=>item.id===line.stockId);
      if(part&&available(s,part)>=line.quantity)line.status='reserved';
      else missing.push(line.name);
    }
    for(const line of restored.parts.filter(part=>part.status==='pending'))addDraftPurchase(s,restored,line,now);
    if(missing.length&&restored.status==='ready'){restored.status='repair';restored.readyAt=null;}
    s.deletedOrders=s.deletedOrders.filter(item=>item.id!==o.id);
    event(s,o.id,missing.length?`Заказ восстановлен. Резерв нужно проверить: ${missing.join(', ')}`:'Заказ восстановлен из удалённых',actor,now);
  }else if(type==='order.reserveRestoredPart'){
    const o=order(),line=find(o.parts,p.lineId,'Деталь');
    if(line.status!=='needs-stock')fail('Этот резерв уже проверен.');
    const part=find(s.stock,line.stockId,'Деталь на складе');
    if(available(s,part)<line.quantity)fail('Деталь всё ещё занята. Выберите другую запчасть или дождитесь поступления.');
    line.status='reserved';o.updatedAt=now;
    event(s,o.id,`Резерв восстановлен: ${line.name}`,actor,now);
  }else if(type==='order.receiveSelectedPart'){
    const o=order(),line=find(o.parts,p.lineId,'Деталь');
    if(line.status!=='pending'||!line.purchaseId)fail('Эта деталь уже учтена на складе.');
    let purchase=find(s.purchases,line.purchaseId,'Закупка');
    const purchaseLine=purchase.lines.find(item=>item.lineId===line.id);
    if(!purchaseLine)fail('Строка закупки не найдена.');
    if(purchase.status==='draft'&&purchase.lines.length>1){
      purchase.lines=purchase.lines.filter(item=>item.id!==purchaseLine.id);
      purchase={...purchase,id:id('purchase'),number:s.nextPurchase++,lines:[purchaseLine]};
      s.purchases.unshift(purchase);
      line.purchaseId=purchase.id;
    }
    if(purchase.status==='draft'){
      purchase.status='ordered';purchase.confirmedAt=now;purchase.reference='Получение отмечено в заказе';
    }
    return executeCommand(s,{type:'purchase.receive',payload:{purchaseId:purchase.id,lines:[
      {id:purchaseLine.id,quantity:purchaseLine.quantity-purchaseLine.received,unitCost:p.unitCost},
    ]}},actor,now);
  }else if(type==='order.removePart'){
    const o=order(),line=find(o.parts,p.lineId,'Строка');if(line.status==='consumed')fail('Установленную деталь удалить нельзя.');
    const linked=o.workLines?.find(work=>work.materialId===line.id);
    if(linked){
      delete linked.materialId;
      event(s,o.id,`Деталь снята с работы «${linked.name}». Цена услуги ${rub(linked.price)}, итог заказа не изменён.`,actor,now);
    }
    if(line.purchaseId&&line.status==='pending'){const b=find(s.purchases,line.purchaseId,'Закупка');if(b.status!=='draft')fail('Закупка уже подтверждена. Удаление недоступно.');b.lines=b.lines.filter(l=>l.lineId!==line.id);if(!b.lines.length)b.status='cancelled';}
    o.parts=o.parts.filter(l=>l.id!==line.id);if(o.pricingMode==='included')o.laborKopeks=total(o)-partsAmount(o);if(o.priceConfirmed!==false&&total(o)<paid(s,o.id))fail('Сначала верните лишнюю оплату.');event(s,o.id,'Деталь удалена, резерв освобождён',actor,now);
  }else if(type==='sale.create'||type==='sale.refund'){
    try{resultId=applySale(s,type,p,{actor,now});}catch(error){if(error instanceof SalesError)throw new DomainError(error.message,error.code);throw error;}event(s,resultId,type==='sale.create'?'Проведена продажа товаров и услуг':'Проведён возврат продажи',actor,now);
  }else if(type==='purchase.confirm'){
    const b=find(s.purchases,p.purchaseId,'Закупка');if(b.status!=='draft'||!b.lines.length)fail('Подтверждение недоступно.');b.reference=text(p.reference,'номер заказа у поставщика',120);b.eta=text(p.eta||'','дата поставки',30,false);if(b.eta&&!/^\d{4}-\d{2}-\d{2}$/.test(b.eta))fail('Проверьте дату поставки.');b.status='ordered';b.confirmedAt=now;event(s,b.id,'Сотрудник подтвердил оформление у поставщика вручную',actor,now);
  }else if(type==='purchase.receive'){
    const b=find(s.purchases,p.purchaseId,'Закупка');if(!['ordered','partial'].includes(b.status))fail('Сначала подтвердите заказ у поставщика.');let count=0;
    for(const receipt of p.lines||[]){const l=find(b.lines,receipt.id,'Строка закупки');const q=Number(receipt.quantity||0);if(q===0)continue;quantity(q);if(q>l.quantity-l.received)fail('Количество превышает ожидаемое поступление.');const cost=amount(receipt.unitCost??l.unitCost,'фактическая закупка',true);if(l.received&&cost!==l.unitCost)fail('Для частичной партии сохраняется цена первого поступления.');l.unitCost=cost;
      const part={id:id('stock'),name:l.name,sku:l.sku,model:find(s.orders,l.orderId,'Заказ').device,category:'Запчасть',supplier:b.supplier,quantity:q,unitCost:cost,saleKopeks:cost,location:'Основной склад',minStock:1};s.stock.unshift(part);movement(s,part,q,'receipt',`Поступление по закупке З-${b.number}`,now,l.orderId);l.received+=q;
      const o=find(s.orders,l.orderId,'Заказ'),ol=find(o.parts,l.lineId,'Деталь');ol.stockId=part.id;ol.unitCost=cost;ol.status='reserved';
      if(o.status==='waiting'&&!o.parts.some(item=>item.status==='pending'))o.status='repair';
      o.updatedAt=now;event(s,o.id,`Поступила и зарезервирована деталь: ${l.name}`,actor,now);count++;
    }if(!count)fail('Укажите количество хотя бы одной полученной детали.');b.status=b.lines.every(l=>l.received===l.quantity)?'received':'partial';event(s,b.id,b.status==='received'?'Закупка полностью поступила':'Частичное поступление',actor,now);
  }else if(type==='purchase.pay'){
    const b=find(s.purchases,p.purchaseId,'Закупка');if(!['ordered','partial','received'].includes(b.status))fail('Закупка не подтверждена.');const v=amount(p.amount,'оплата поставщику');if(v>purchaseTotal(b)-purchasePaid(s,b.id))fail('Сумма превышает задолженность поставщику.');transaction(s,{direction:'out',kind:'purchase',amount:v,account:p.account,purchaseId:b.id,category:'Закупка запчастей',description:`${b.supplier} · З-${b.number}`},now);event(s,b.id,'Учтена оплата поставщику',actor,now);
  }else if(type==='stock.receive'){
    const part={id:id('stock'),name:text(p.name,'название детали',200),sku:text(p.sku,'артикул',100),model:text(p.model||'','совместимые модели',200,false),supplier:text(p.supplier||'Ручное поступление','поставщик',100),category:text(p.category||'Запчасть','категория',100),quantity:quantity(p.quantity),unitCost:amount(p.unitCost,'закупочная цена',true),saleKopeks:amount(p.saleKopeks??p.unitCost,'цена для клиента',true),location:text(p.location||'Основной склад','расположение',100),minStock:quantity(p.minStock||1)};
    s.stock.unshift(part);movement(s,part,part.quantity,'receipt','Ручное поступление',now);if(p.payNow&&part.unitCost>0)transaction(s,{direction:'out',kind:'purchase',amount:part.unitCost*part.quantity,account:p.account||'cash',category:'Закупка запчастей',description:`Поступление: ${part.name}`},now);resultId=part.id;event(s,part.id,'Деталь принята на склад',actor,now);
  }else if(type==='stock.writeoff'){
    const part=find(s.stock,p.stockId,'Деталь'),q=quantity(p.quantity);if(q>available(s,part))fail('Можно списать только свободный остаток.');const reason=text(p.reason,'причина списания',300);part.quantity-=q;movement(s,part,-q,'writeoff',reason,now);event(s,part.id,`Списание: ${reason}`,actor,now);
  }else if(type==='finance.opening'){
    try{Object.assign(s,applyOpeningBalance(s,p,now,actor));}catch(error){if(error instanceof LaunchError)throw new DomainError(error.message,error.code);throw error;}
  }else if(type==='finance.expense'||type==='finance.contribution'){
    const expense=type==='finance.expense';transaction(s,{direction:expense?'out':'in',kind:expense?'expense':'contribution',amount:amount(p.amount,'сумма'),account:account(p.account),category:text(p.category||(expense?'Прочие расходы':'Внесение владельца'),'статья',100),description:text(p.description,'назначение',300)},now);event(s,'finance',expense?'Учтён расход':'Внесены средства в кассу',actor,now);
  }else if(type==='finance.transfer'){
    const from=account(p.from),to=account(p.to);if(from===to)fail('Выберите разные кассы.');const n=amount(p.amount,'перевод');const transferId=id('transfer');transaction(s,{direction:'out',kind:'transfer',amount:n,account:from,transferId,category:'Перевод',description:'Перевод между кассами'},now);transaction(s,{direction:'in',kind:'transfer',amount:n,account:to,transferId,category:'Перевод',description:'Перевод между кассами'},now);
  }else if(type==='finance.reverse'){
    const selected=find(s.transactions,p.transactionId,'Операция');
    const reason=text(p.reason,'причина сторно',240);
    const lines=reversalLines(s.transactions,selected);
    if(!lines.length)fail('Операция уже сторнирована, связана с другим документом или не прошла сверку.');
    const transferId=selected.kind==='transfer'?id('transfer'):undefined;
    for(const original of lines){
      transaction(s,{direction:original.direction==='out'?'in':'out',kind:transferId?'transfer':'correction',originalKind:original.kind,amount:original.amount,account:original.account,transferId,category:original.category,description:`Сторно: ${reason}`,reversesId:original.id},now);
      original.reversedAt=now;
    }
    event(s,'finance',`Сторнирована операция: ${reason}`,actor,now);
  }else if(type==='catalog.import'){
    const rows=Array.isArray(p.rows)?p.rows:parseCSV(text(p.csv,'CSV',500000));if(!rows.length||rows.length>500)fail('За один раз можно загрузить от 1 до 500 позиций.');
    const seen=new Set();const offers=rows.map((r,i)=>{const supplier=text(r.supplier,'поставщик',100),sku=text(r.sku,'артикул',100);const key=`${norm(supplier)}:${sku}`;if(seen.has(key))fail(`Строка ${i+2}: повторный артикул.`);seen.add(key);const price=Number(String(r.price).replace(',','.'));const stock=Number(r.stock);if(!Number.isFinite(price)||price<0||!String(r.price).trim())fail(`Строка ${i+2}: проверьте цену.`);if(!Number.isInteger(stock)||stock<0||!String(r.stock).trim())fail(`Строка ${i+2}: укажите точный остаток из прайса.`);let updatedAt=null;if(r.updated_at){if(!Number.isFinite(Date.parse(r.updated_at))||Date.parse(r.updated_at)>Date.parse(now)+60000)fail(`Строка ${i+2}: проверьте дату прайса.`);updatedAt=new Date(r.updated_at).toISOString();}
      return {id:`offer_${key}`,supplier,sku,name:text(r.name,'название',300),model:text(r.model||'','модель',200,false),quality:text(r.quality||'Не указано','качество',100),price:amount(Math.round(price*100),'цена',true),stock,updatedAt,importedAt:now,source:'manual',priceScope:text(r.price_scope||'Не подтверждена','ценовая группа',100)};});
    for(const offer of offers){const old=s.catalog.findIndex(r=>r.id===offer.id);if(old>=0){const previous=s.catalog[old];if(previous.updatedAt&&(!offer.updatedAt||offer.updatedAt<previous.updatedAt))fail(`Более старый прайс не может заменить цену ${offer.sku}.`);s.catalog[old]=offer;}else s.catalog.push(offer);}event(s,'catalog',`Загружен прайс: ${offers.length} позиций. Это импорт, без подключения к поставщику.`,actor,now);
  }else if(type==='settings.save'){
    s.settings={...s.settings,warrantyText:text(p.warrantyText??s.settings.warrantyText??'','срок гарантии',200,false),warrantyTerms:text(p.warrantyTerms??s.settings.warrantyTerms??'','условия гарантии',4000,false),intakeTerms:text(p.intakeTerms??s.settings.intakeTerms??'','условия приёма',4000,false),name:text(p.name,'название',100),city:text(p.city,'город',100),address:text(p.address||'','адрес',300,false),phone:text(p.phone||'','телефон',40,false),defaultLabor:amount(p.defaultLabor,'работы по умолчанию',true),employees:text(p.employees,'мастера',500).split(',').map(v=>v.trim()).filter(Boolean).slice(0,20)};event(s,'settings','Настройки сервиса сохранены',actor,now);
  }else fail('Неизвестное действие.');
  if(s.orders.length>5000||s.catalog.length>10000||s.transactions.length>20000)fail('Достигнут лимит первой версии. Экспортируйте данные и обратитесь к разработчику.');
  return {state:s,resultId};
}

export function demoState(now=new Date().toISOString()){
  let s=emptyState();const ago=(days,hours=0)=>new Date(Date.parse(now)-days*86400000-hours*3600000).toISOString();
  const cmd=(type,payload,at=now)=>{const r=executeCommand(s,{type,payload},'Демо · Артём',at);s=r.state;return r.resultId;};
  cmd('finance.contribution',{amount:3500000,account:'cash',description:'Учебный начальный остаток'} ,ago(6));cmd('finance.contribution',{amount:5000000,account:'bank',description:'Учебный начальный остаток'},ago(6));
  const parts=[['Дисплей iPhone 13 · Soft OLED','D-IP13-SO','iPhone 13',460000,650000,3],['Аккумулятор iPhone 11 · усиленный','B-IP11-01','iPhone 11',110000,180000,4],['Разъём зарядки Samsung A52','C-SA52-01','Samsung Galaxy A52',65000,120000,2],['Дисплей Samsung A54 · Service Pack','D-SA54-SP','Samsung Galaxy A54',720000,890000,1]];
  for(const [name,sku,model,unitCost,saleKopeks,q]of parts)cmd('stock.receive',{name,sku,model,unitCost,saleKopeks,quantity:q,supplier:'Учебное поступление'},ago(4));
  cmd('catalog.import',{rows:[{supplier:'Smart-48 · демо',sku:'DEMO-IP13-OLED',name:'Дисплей iPhone 13 · Soft OLED',model:'iPhone 13',quality:'Soft OLED · копия',price:'4390',stock:'8',updated_at:ago(0,2),price_scope:'Учебные цены'},{supplier:'Либерти · демо',sku:'DEMO-IP13-SOFT',name:'Дисплей iPhone 13 · Soft OLED',model:'iPhone 13',quality:'Soft OLED · копия',price:'4650',stock:'3',updated_at:ago(0,3),price_scope:'Учебные цены'},{supplier:'Smart-48 · демо',sku:'DEMO-S23-BAT',name:'Аккумулятор Samsung Galaxy S23',model:'Samsung Galaxy S23',quality:'Качество не подтверждено',price:'1890',stock:'5',updated_at:ago(0,2),price_scope:'Учебные цены'},{supplier:'Либерти · демо',sku:'DEMO-PIXEL7',name:'Дисплей Google Pixel 7 · OLED',model:'Google Pixel 7',quality:'OLED · копия',price:'6800',stock:'2',updated_at:ago(0,3),price_scope:'Учебные цены'}]},ago(0,1));
  const samples=[['Анна Смирнова','Apple iPhone 13','Разбит дисплей, сенсор работает','repair',290000,0],['Михаил Волков','Samsung Galaxy S23','Быстро разряжается, замена АКБ','waiting',150000,0],['Елена Петрова','Apple iPhone 11','Выключается на холоде','ready',150000,100000],['Дмитрий Соколов','Xiaomi Redmi Note 12','Не заряжается после падения','diagnostics',150000,0],['Ольга Морозова','Google Pixel 7','Полосы на экране','approval',250000,0],['Сергей Кузнецов','Samsung Galaxy A52','Не работает разъём зарядки','repair',180000,0],['Мария Иванова','Apple iPhone 14 Pro','Не включается после воды','new',200000,0],['Алексей Орлов','Apple iPhone 12','Замена аккумулятора','issued',300000,300000]];
  for(let i=0;i<samples.length;i++){const [customer,device,fault,status,laborKopeks,deposit]=samples[i];const oId=cmd('order.create',{customer,phone:`+7 (000) 000-00-${String(i+1).padStart(2,'0')}`,device,fault,laborKopeks,master:i%2?'Андрей':'Артём',dueAt:new Date(Date.parse(now)+(i%3-1)*86400000).toISOString().slice(0,10),condition:'Учебное устройство. Следы использования.',urgent:i===0,deposit,account:'cash'},ago(2,i));
    if(i===0||i===2||i===5){const part=s.stock.find(p=>p.model===(i===0?'iPhone 13':i===2?'iPhone 11':'Samsung Galaxy A52'));cmd('order.addPart',{orderId:oId,source:'stock',partId:part.id},ago(1));}
    if(status==='waiting'){cmd('order.addPart',{orderId:oId,source:'catalog',partId:s.catalog.find(p=>p.sku==='DEMO-S23-BAT').id},ago(1));cmd('order.status',{orderId:oId,status:'waiting'},ago(1));const b=s.purchases.find(b=>b.lines.some(l=>l.orderId===oId));cmd('purchase.confirm',{purchaseId:b.id,reference:'ДЕМО-4821',eta:new Date(Date.parse(now)+86400000).toISOString().slice(0,10)},ago(1));}
    else if(['ready','issued'].includes(status)){if(s.orders.find(o=>o.id===oId).status!=='repair')cmd('order.status',{orderId:oId,status:'repair'},ago(1));cmd('order.status',{orderId:oId,status:'ready'},ago(0,4));if(status==='issued')cmd('order.issue',{orderId:oId,amount:total(s.orders.find(o=>o.id===oId))-deposit,account:'cash'},ago(0,2));}
    else if(status!=='new'&&s.orders.find(o=>o.id===oId).status!==status){if(status==='approval')cmd('order.status',{orderId:oId,status:'diagnostics'},ago(1));cmd('order.status',{orderId:oId,status},ago(1));}
  }
  cmd('finance.expense',{amount:1500000,account:'bank',category:'Аренда',description:'Аренда мастерской · учебный расход'},ago(2));cmd('finance.expense',{amount:45000,account:'cash',category:'Курьер',description:'Доставка запчастей · учебный расход'},ago(0,3));
  s.transactions.sort((a,b)=>b.at.localeCompare(a.at));s.activity.sort((a,b)=>b.at.localeCompare(a.at));s.movements.sort((a,b)=>b.at.localeCompare(a.at));
  return s;
}
