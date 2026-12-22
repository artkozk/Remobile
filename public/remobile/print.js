import {e} from './ui-utils.js';
import {rub,total,paid,dueFor,orderWorkItems} from './shared.js';
import {reportDay} from './report-data.js';
import {amountInWords,code128Bars,printAmount,validCustomerId,cabinetAddress} from './print-values.js';

export const printTitles={intake:'Квитанция о приёме',act:'Акт выполненных работ',warranty:'Гарантийный талон',settlement:'Расчёт по заказу',refusal:'Отказной лист',package:'Комплект к выдаче'};
const russianDate=value=>{const day=reportDay(value);return day?day.split('-').reverse().join('.'):'Дата не заполнена';};
const sampleText=mode=>mode==='demo'?'Учебный документ. Данные вымышлены. ':'';
const amountRow=(label,value)=>`<p><b>${label}:</b> ${rub(value)}</p>`;

// Shared by service documents and retail receipts. The letters in the black
// tile are cut out so printing without background graphics keeps them legible.
export const receiptLogo=`<svg class="receipt-logo" role="img" aria-label="Remobile" viewBox="0 0 492 74" fill="#000" fill-rule="evenodd">
  <path d="M0 0H133V74H0Z
    M13 14H55Q67 14 67 26V33Q67 41 60 43Q67 44 67 52V60H54V53Q54 48 49 48H26V60H13Z
    M26 25V37H49Q54 37 54 32V30Q54 25 49 25Z
    M71 14H120V25H84V32H118V42H84V49H120V60H71Z"/>
  <path d="M148 61V13H173L186 45L200 13H224V61H211V24L192 61H180L161 24V61Z"/>
  <path d="M231 32Q231 13 249 13H276Q294 13 294 32V42Q294 61 276 61H249Q231 61 231 42Z
    M244 33V41Q244 50 253 50H272Q281 50 281 41V33Q281 24 272 24H253Q244 24 244 33Z"/>
  <path d="M301 13H344Q357 13 357 25Q357 34 351 36Q358 38 358 48Q358 61 344 61H301Z
    M314 23V32H339Q344 32 344 27Q344 23 339 23Z
    M314 41V50H340Q345 50 345 45Q345 41 340 41Z"/>
  <path d="M364 13H378V61H364Z M386 13H400V50H434V61H386Z
    M439 13H492V24H453V31H490V42H453V50H492V61H439Z"/>
</svg>`;

function orderLines(o){
  const detail=(o.parts||[]).filter(p=>o.status==='issued'?p.status==='consumed':!['pending','released','needs-stock'].includes(p.status));
  const works=orderWorkItems(o);
  // The imported aggregate has no public line breakdown. Never print raw archive notes.
  if((o.legacy||o.importSource==='LiveSklad')&&works[0]?.name==='Стоимость по архиву'&&o.workName===works[0].name)
    works[0]={...works[0],name:'Ремонт'};
  return [...works,...detail.map(p=>({name:p.name,code:p.sku,warranty:p.warranty||'',quantity:p.quantity,price:p.saleKopeks}))];
}

const moneyCell=kopecks=>printAmount(kopecks/100);
function itemsTable(o,lines){
  const tally=lines.length?lines.reduce((sum,line)=>sum+line.quantity*line.price,0):total(o);
  const difference=tally-total(o);
  return `<table class="receipt-table"><thead><tr><th scope="col">№</th><th scope="col">Код</th><th scope="col">Наименование товаров и услуг</th><th scope="col">Гарантия</th><th scope="col">Кол-во</th><th scope="col">Цена, ₽</th><th scope="col">Сумма, ₽</th></tr></thead>
    <tbody>${lines.map((l,i)=>`<tr><td>${i+1}</td><td>${e(l.code||'—')}</td><td>${e(l.name)}</td><td>${e(l.warranty||'—')}</td><td>${e(l.quantity)} шт.</td><td>${moneyCell(l.price)}</td><td>${moneyCell(l.price*l.quantity)}</td></tr>`).join('')||'<tr><td colspan="7">Позиции отсутствуют</td></tr>'}</tbody>
    <tbody class="receipt-totals"><tr><td colspan="4"></td><th colspan="2">Сумма чека</th><td>${moneyCell(tally)}</td></tr>
    <tr><td colspan="4"></td><th colspan="2">${difference<0?'Корректировка':'Скидка'}</th><td>${moneyCell(Math.abs(difference))}</td></tr>
    <tr><td colspan="4"></td><th colspan="2">Итого</th><td><b>${moneyCell(total(o))}</b></td></tr></tbody></table>`;
}

function settlement(s,o){
  const entries=s.transactions.filter(t=>t.orderId===o.id&&['payment','refund'].includes(t.kind));
  const cashMethods=[['cash','Наличные'],['bank','Счёт / карта']];
  return `<section class="receipt-settlement">${o.importedPaidKopeks?amountRow('Оплачено до переноса',o.importedPaidKopeks):''}${cashMethods.map(([key,label])=>{
    const items=entries.filter(t=>t.account===key);
    const amount=items.reduce((n,t)=>n+(t.kind==='refund'?-t.amount:t.amount),0);
    return items.length?amountRow(label,amount):'';
  }).join('')}${amountRow('Оплачено',paid(s,o.id))}${amountRow('Остаток к оплате',Math.max(0,dueFor(s,o)))}${dueFor(s,o)<0?amountRow('Переплата',-dueFor(s,o)):''}</section>`;
}

function orderBarcode(number){
  const barcode=code128Bars(String(number));
  if(!barcode)return '';
  const bars=barcode.bars.map(({x,width})=>`<rect x="${x}" width="${width}" height="38" fill="#000"/>`).join('');
  return `<svg class="receipt-barcode" role="img" aria-label="Штрихкод заказа ${e(number)}" viewBox="0 0 ${barcode.width} 38" preserveAspectRatio="none" shape-rendering="crispEdges">${bars}</svg>`;
}
const defaultIntakeTerms=['Технический центр не несёт ответственности за возможную потерю данных в памяти устройства, связанную с заменой плат, установкой программного обеспечения или заменой носителя информации.','Заказчик принимает на себя риск возможной утраты работоспособности устройства после механических повреждений, попадания жидкости и нарушения условий эксплуатации.','Условия диагностики и хранения уточняются при приёме устройства.','При выдаче предъявите квитанцию. При её утере уточните порядок выдачи у исполнителя.'];
const defaultWarrantyTerms=complete=>['Гарантийный ремонт распространяется на неисправности, возникшие в результате произведённого ремонта.','Гарантия устанавливается на каждый товар или услугу отдельно.',...(complete?['Гарантия на установленные товары и услуги указана в таблице.']:[]),'Устройство проверено в пределах выполненных работ.'];
const printTerms=(configured,fallback)=>configured?`<div class="receipt-terms">${e(configured)}</div>`:`<ol class="receipt-terms">${fallback.map(term=>`<li>${term}</li>`).join('')}</ol>`;

function cabinetDetails(mode,options){
  if(mode!=='real'||!validCustomerId(options?.customerId))return '';
  const url=cabinetAddress(options.portalOrigin);
  if(!url)return '';
  return `<section class="receipt-cabinet"><div><b>ID клиента для входа</b> <strong>${options.customerId}</strong></div>
    <div>Личный кабинет <b>${e(url)}</b></div>
    <p>Для первого входа получите одноразовый код у сотрудника сервисного центра.</p></section>`;
}

export function printSettings(settings,mode){
  // Only the stock Lipetsk profile lacks both contacts. Custom branches and
  // complete document snapshots must keep their own identity as a unit.
  if(mode!=='real'||settings.name!=='Remobile'||settings.city!=='Липецк'||settings.address||settings.phone)return settings;
  return {...settings,name:'Remobile — проспект Победы',city:'г. Липецк',address:'проспект Победы, 106А',phone:'+7 (909) 224-40-40'};
}

function documentHtml(s,o,kind,mode,options){
  const st=printSettings(s.settings,mode);
  const intake=kind==='intake',act=kind==='act',warranty=kind==='warranty';
  const day=intake?o.createdAt:kind==='refusal'?o.returnedAt:o.issuedAt;
  const draft=!intake&&!day&&!o.legacy;
  const title=act?'Акт выполненных работ (оказанных услуг)':printTitles[kind];
  const heading=`<h2>${title}${act?'<br>':' '}№ ${e(o.number)}${day?' от '+russianDate(day):''}</h2>`;
  const address=[st.city,st.address].filter(Boolean).join(', ');
  const company=act?`<div><b>${e(st.name)}</b><br>${e(address)}<br>Тел. ${e(st.phone)}</div>`:
    `<div class="receipt-contacts"><p><b>Исполнитель:</b> <span>${e(st.name)}</span></p><p><b>Адрес:</b> <span>${e(address)}</span></p><p><b>Телефон:</b> <span>${e(st.phone)}</span></p></div>`;
  const row=(label,value)=>`<p><b>${label}:</b> <span>${e(value||'—')}</span></p>`;
  const client=`<div class="receipt-client">${intake?orderBarcode(o.number):''}
    ${warranty?'':row('Заказ','№ '+o.number+(o.createdAt?' от '+russianDate(o.createdAt):''))}
    ${row('Заказчик',o.customer)}${warranty?'':row('Телефон',o.phone)}
    ${row(warranty?'Марка/модель':'Марка и модель',[o.device,o.color].filter(Boolean).join(', '))}
    ${o.serial||intake?row('Серийный № / IMEI',o.serial):''}
    ${o.kit||intake?row('Комплектация',o.kit):''}</div>`;
  const head=`${warranty?heading:''}<header class="receipt-head">${act?receiptLogo+company:company+receiptLogo}</header>${warranty?'':heading}${client}`;
  const advance=s.transactions.filter(t=>t.kind==='payment'&&t.orderId===o.id&&t.at===o.createdAt).reduce((n,t)=>n+t.amount,0);
  const intakeDetails=`<div class="receipt-intake-details"><p><b>Внешний вид:</b> ${e(o.appearance||o.condition||'—')}</p><p><b>Причина ремонта со слов заказчика:</b> ${e(o.fault||'—')}</p>
    ${amountRow('Предоплата',o.legacy||o.importSource?o.importedPaidKopeks??paid(s,o.id):advance)}
    <p><b>Ориентировочная стоимость ремонта:</b> ${o.priceConfirmed===false?'Согласуем после диагностики':rub(total(o))}</p><p><b>Ориентировочная дата готовности:</b> ${o.dueAt?russianDate(o.dueAt):'—'}</p><p><b>Примечание:</b> ${e(o.comment||'—')}</p></div>${printTerms(st.intakeTerms,defaultIntakeTerms)}`;
  const lines=orderLines(o);
  const table=intake?'':'<div class="receipt-lines" tabindex="0" role="region" aria-label="Товары и услуги">'+itemsTable(o,lines)+'</div>';
  const acts=`${table}<div class="receipt-statement"><p>Всего наименований ${lines.length}, на сумму ${moneyCell(total(o))} руб.</p><p><b>${amountInWords(total(o)/100)}</b></p><p>Вышеперечисленные услуги выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам оказания услуг не имеет.</p></div>`;
  const warrantyTerms=defaultWarrantyTerms(lines.length&&lines.every(line=>line.warranty));
  const warranties=`${table}${st.warrantyText?`<p><b>Срок гарантии:</b> ${e(st.warrantyText)}</p>`:''}${printTerms(st.warrantyTerms,warrantyTerms)}`;
  const refusal=kind==='refusal'?`${table}${o.returnReason?`<p class="receipt-statement"><b>Причина возврата:</b> ${e(o.returnReason)}</p>`:''}${settlement(s,o)}`:'';
  const body=kind==='settlement'?table+settlement(s,o):({intake:intakeDetails,act:acts,warranty:warranties,refusal})[kind];
  return `<article class="receipt order-print order-print-${kind}">${head}${body}${!intake&&((day&&!warranty)||draft)?`<p class="receipt-date">${kind==='refusal'?'Дата возврата':'Дата выдачи'}: ${russianDate(day)}${draft?' · Предварительный экземпляр':''}</p>`:''}
    ${cabinetDetails(mode,options)}
    <div class="signatures"><span>Исполнитель: __________________${intake?'':' / '+e(o.master||'________')+' /'}</span><span>Заказчик: __________________ / ${e(o.customer)} /${intake||warranty?'<small>С условиями гарантии ознакомлен и согласен</small>':''}</span></div>
    ${mode==='demo'?'<p class="print-muted">'+sampleText(mode)+'</p>':''}</article>`;
}

export const issuePrintKinds=['act','warranty','settlement'];
const documentRecord=(o,kind)=>o.documents?.[kind==='intake'||kind==='refusal'?kind:'issue'];
export function matchesPrintCustomer(o,kind){
  // An old intake snapshot can belong to a previous customer of this order.
  const copy=documentRecord(o,kind)?.order;
  return !copy||['id','customer','phone'].every(key=>copy[key]===o[key]);
}
export function printMarkup(s,o,kind='intake',mode='real',selected,options){
  if(!o||!Object.hasOwn(printTitles,kind))return '';
  const kinds=kind==='package'?issuePrintKinds.filter(value=>!selected||selected.includes(value)):[kind];
  const html=kinds.map(item=>{
    const record=documentRecord(o,item);
    return record?documentHtml({orders:[record.order],settings:record.settings,transactions:record.transactions},record.order,item,mode,matchesPrintCustomer(o,item)?options:null)
      :documentHtml(s,o,item,mode,options);
  }).join('');
  return options?.twoCopies?html+html:html;
}
export function printDocument(s,o,kind='intake',mode='real',selected,options){
  const html=printMarkup(s,o,kind,mode,selected,options);
  if(!html)return;
  const area=document.getElementById('print-area');
  area.innerHTML=html;
  window.addEventListener('afterprint',()=>area.replaceChildren(),{once:true});
  window.print();
}
