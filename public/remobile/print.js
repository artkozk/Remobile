import {e} from './ui-utils.js';
import {rub,total,paid,dueFor,orderWorkItems} from './shared.js';
import {reportDay} from './report-data.js';
import {amountInWords,code128Bars,printAmount} from './print-values.js';

export const printTitles={intake:'Квитанция о приёме',act:'Акт выполненных работ',warranty:'Гарантийный талон',settlement:'Расчёт по заказу',refusal:'Отказной лист',package:'Комплект к выдаче'};
const russianDate=value=>{const day=reportDay(value);return day?day.split('-').reverse().join('.'):'Дата не заполнена';};
const sampleText=mode=>mode==='demo'?'Учебный документ. Данные вымышлены. ':'';
const amountRow=(label,value)=>`<p><b>${label}:</b> ${rub(value)}</p>`;

function orderLines(o){
  const detail=(o.parts||[]).filter(p=>o.status==='issued'?p.status==='consumed':!['pending','released','needs-stock'].includes(p.status));
  return [...orderWorkItems(o),...detail.map(p=>({name:p.name,code:p.sku,warranty:p.warranty||'',quantity:p.quantity,price:p.saleKopeks}))];
}

const moneyCell=kopecks=>printAmount(kopecks/100);
function itemsTable(o,lines){
  const tally=lines.length?lines.reduce((sum,line)=>sum+line.quantity*line.price,0):total(o);
  const difference=tally-total(o);
  return `<table class="receipt-table"><thead><tr><th scope="col">№</th><th scope="col">Код</th><th scope="col">Наименование товаров и услуг</th><th scope="col">Гар-тия</th><th scope="col">Кол-во</th><th scope="col">Цена</th><th scope="col">Сумма</th></tr></thead>
    <tbody>${lines.map((l,i)=>`<tr><td>${i+1}</td><td>${e(l.code||'—')}</td><td>${e(l.name)}</td><td>${e(l.warranty||'—')}</td><td>${l.quantity} шт.</td><td>${moneyCell(l.price)}</td><td>${moneyCell(l.price*l.quantity)}</td></tr>`).join('')||'<tr><td colspan="7">Позиции отсутствуют</td></tr>'}</tbody>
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
const defaultWarrantyTerms=['Гарантийный ремонт распространяется на неисправности, возникшие в результате произведённого ремонта.','Гарантия устанавливается на каждый товар или услугу отдельно.','Гарантия на установленные товары и услуги указана в таблице.','Устройство проверено в пределах выполненных работ.'];
const printTerms=(configured,fallback)=>configured?`<div class="receipt-terms">${e(configured)}</div>`:`<ol class="receipt-terms">${fallback.map(term=>`<li>${term}</li>`).join('')}</ol>`;

function documentHtml(s,o,kind,mode){
  const st=s.settings;
  const intake=kind==='intake',act=kind==='act',warranty=kind==='warranty';
  const day=intake?o.createdAt:kind==='refusal'?o.returnedAt:o.issuedAt;
  const draft=!intake&&!day&&!o.legacy;
  const title=intake?'Квитанция':act?'Акт выполненных работ (оказанных услуг)':printTitles[kind];
  const heading=`<h2>${title}${act?'<br>':' '}№ ${e(o.number)} от ${russianDate(o.createdAt)}</h2>`;
  const logo='<div class="receipt-logo"><b>RE</b>MOBILE</div>';
  const address=[st.city,st.address].filter(Boolean).join(', ');
  const company=act?`<div><b>${e(st.name)}</b><br>${e(address)}<br>Тел. ${e(st.phone)}</div>`:
    `<div class="receipt-contacts"><p><b>Исполнитель:</b> <span>${e(st.name)}</span></p><p><b>Адрес:</b> <span>${e(address)}</span></p><p><b>Телефон:</b> <span>${e(st.phone)}</span></p></div>`;
  const identification=[o.device,o.color,o.serial&&'('+o.serial+')'].filter(Boolean).map(e).join(' ');
  const client=`<div class="receipt-client">${intake?orderBarcode(o.number):''}<p><b>Заказчик:</b> <span>${e(o.customer)}</span></p><p><b>Телефон:</b> <span>${e(o.phone)}</span></p>${intake?'':`<p><b>Марка/модель:</b> <span>${identification}</span></p>${o.kit?'<p><b>Комплектация:</b> '+e(o.kit)+'</p>':''}`}</div>`;
  const head=`${warranty?heading:''}<header class="receipt-head">${act?logo+company:company+logo}</header>${warranty?'':heading}${client}`;
  const advance=s.transactions.filter(t=>t.kind==='payment'&&t.orderId===o.id&&t.at===o.createdAt).reduce((n,t)=>n+t.amount,0);
  const intakeDetails=`<p><b>Марка/модель:</b> ${identification}</p><p><b>Комплектация:</b> ${e(o.kit||'')}</p><p><b>Внешний вид:</b> ${e(o.appearance||o.condition||'')}</p><p><b>Причина ремонта со слов заказчика:</b> ${e(o.fault||'')}</p>
    ${amountRow('Предоплата',o.legacy||o.importSource?o.importedPaidKopeks??paid(s,o.id):advance)}
    <p><b>Ориентировочная стоимость ремонта:</b> ${o.priceConfirmed===false?'Согласуем после диагностики':rub(total(o))}</p><p><b>Ориентировочная дата готовности:</b> ${o.dueAt?russianDate(o.dueAt):''}</p><p><b>Примечание:</b> ${e(o.comment||'')}</p>${printTerms(st.intakeTerms,defaultIntakeTerms)}`;
  const lines=orderLines(o);
  const table=intake?'':itemsTable(o,lines);
  const acts=`${table}<div class="receipt-statement"><p>Всего наименований ${lines.length}, на сумму ${moneyCell(total(o))} руб.</p><p><b>${amountInWords(total(o)/100)}</b></p><p>Вышеперечисленные услуги выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам оказания услуг не имеет.</p></div>`;
  const warranties=`${table}${st.warrantyText?`<p><b>Срок гарантии:</b> ${e(st.warrantyText)}</p>`:''}${printTerms(st.warrantyTerms,defaultWarrantyTerms)}`;
  const refusal=kind==='refusal'?`${table}${o.returnReason?`<p class="receipt-statement"><b>Причина возврата:</b> ${e(o.returnReason)}</p>`:''}${settlement(s,o)}`:'';
  const body=kind==='settlement'?table+settlement(s,o):({intake:intakeDetails,act:acts,warranty:warranties,refusal})[kind];
  return `<article class="receipt order-print order-print-${kind}">${head}${body}${!intake&&(day||draft)?`<p class="receipt-date">${kind==='refusal'?'Дата возврата':'Дата выдачи'}: ${russianDate(day)}${draft?' · Предварительный экземпляр':''}</p>`:''}
    <div class="signatures"><span>Исполнитель: __________________${intake?'':' / '+e(o.master||'________')+' /'}</span><span>__________________ / ${e(o.customer)} /${intake||warranty?'<small>С условиями гарантии ознакомлен и согласен</small>':''}</span></div>
    ${mode==='demo'?'<p class="print-muted">'+sampleText(mode)+'</p>':''}</article>`;
}

export const issuePrintKinds=['act','warranty','settlement'];
export function printMarkup(s,o,kind='intake',mode='real',selected){
  if(!o||!Object.hasOwn(printTitles,kind))return '';
  const kinds=kind==='package'?issuePrintKinds.filter(value=>!selected||selected.includes(value)):[kind];
  return kinds.map(item=>{
    const record=o.documents?.[item==='intake'||item==='refusal'?item:'issue'];
    return record?documentHtml({orders:[record.order],settings:record.settings,transactions:record.transactions},record.order,item,mode)
      :documentHtml(s,o,item,mode);
  }).join('');
}
export function printDocument(s,o,kind='intake',mode='real',selected){
  const html=printMarkup(s,o,kind,mode,selected);
  if(!html)return;
  document.getElementById('print-area').innerHTML=html;
  window.print();
}
