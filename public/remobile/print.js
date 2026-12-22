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
  const works=orderWorkItems(o,detail);
  // The imported aggregate has no public line breakdown. Never print raw archive notes.
  if((o.legacy||o.importSource==='LiveSklad')&&works[0]?.name==='Стоимость по архиву'&&o.workName===works[0].name)
    works[0]={...works[0],name:'Ремонт'};
  return [...works,...detail.map(p=>({name:p.name,code:p.sku,warranty:p.warranty||'',quantity:p.quantity,price:p.saleKopeks}))];
}

const moneyCell=kopecks=>printAmount(kopecks/100);
function itemsTable(o,lines){
  const tally=lines.length?lines.reduce((sum,line)=>sum+line.quantity*line.price,0):total(o);
  const difference=tally-total(o);
  // The workshop form is optimised for short codes and four-digit prices.
  // Allocate extra space only when long values would split a numeric cell.
  const classes=['receipt-table'];
  if(lines.some(l=>String(l.code||'').length>4))classes.push('receipt-with-codes');
  if(lines.length>9)classes.push('receipt-many-lines');
  if(lines.some(l=>l.quantity>9))classes.push('receipt-many-units');
  if(lines.some(l=>String(l.warranty||'').length>7))classes.push('receipt-long-term');
  if([tally,total(o),difference,...lines.flatMap(l=>[l.price,l.quantity*l.price])].some(n=>Math.abs(n)>=1000000))
    classes.push('receipt-large-amount');
  return `<table class="${classes.join(' ')}"><thead><tr><th scope="col">№</th><th scope="col">Код</th><th scope="col">Наименование товаров и услуг</th><th scope="col" aria-label="Гарантия">Гар-тия</th><th scope="col">Кол-во</th><th scope="col">Цена</th><th scope="col">Сумма</th></tr></thead>
    <tbody>${lines.map((l,i)=>`<tr><td>${i+1}</td><td>${e(l.code||'—')}</td><td>${e(l.name)}</td><td>${e(l.warranty||'—')}</td><td>${e(l.quantity)} шт.</td><td>${moneyCell(l.price)}</td><td>${moneyCell(l.price*l.quantity)}</td></tr>`).join('')||'<tr><td colspan="7">Позиции отсутствуют</td></tr>'}</tbody>
    <tbody class="receipt-totals"><tr><td colspan="4"></td><th colspan="2">Сумма чека</th><td>${moneyCell(tally)}</td></tr>
    <tr><td colspan="4"></td><th colspan="2">${difference<0?'Корректировка':'Скидка'}</th><td>${moneyCell(Math.abs(difference))}</td></tr>
    <tr><td colspan="4"></td><th colspan="2">Итого</th><td><b>${moneyCell(total(o))}</b></td></tr></tbody></table>`;
}

function settlement(s,o){
  const entries=s.transactions.filter(t=>t.orderId===o.id&&['payment','refund'].includes(t.kind));
  const cashMethods=[['cash','Наличные'],['bank','Счёт / карта']];
  const imported=o.legacy?o.paidKopeks:o.importedPaidKopeks;
  const breakdown=cashMethods.map(([key,label])=>{
    const sum=kind=>entries.filter(t=>t.account===key&&t.kind===kind).reduce((n,t)=>n+t.amount,0);
    const received=sum('payment'),returned=sum('refund');
    return (received?amountRow('Получено · '+label,received):'')+(returned?amountRow('Возвращено · '+label,returned):'');
  }).join('');
  const due=dueFor(s,o),after=o.refundedAfterIssue||0;
  return `<section class="receipt-settlement">${imported?amountRow('Оплачено до переноса',imported):''}${breakdown}
    ${amountRow(entries.some(t=>t.kind==='refund')?'Оплачено за вычетом возвратов':'Оплачено',paid(s,o.id))}
    ${after?amountRow('Стоимость после возврата по выданному заказу',total(o)-after):''}
    ${due<0?amountRow('Переплата',-due):amountRow('Остаток к оплате',due)}</section>`;
}

function intakeAmounts(s,o){
  if(o.legacy||o.importSource){
    const estimate=o.intakeEstimate;
    // Unknown advance and an actual zero are different. The final payment in
    // a historic cash register does not establish the advance at reception.
    const value=e(estimate??'');
    return '<p><b>Предоплата:</b> </p><p><b>Ориентировочная стоимость ремонта:</b> '+value+'</p>';
  }
  const advance=s.transactions.filter(t=>t.kind==='payment'&&t.orderId===o.id&&t.at===o.createdAt).reduce((n,t)=>n+t.amount,0);
  const estimate=o.priceConfirmed===false?'<span class="receipt-screen-hint">Согласуем после диагностики</span>':moneyCell(total(o));
  return '<p><b>Предоплата:</b> '+moneyCell(advance)+'</p><p><b>Ориентировочная стоимость ремонта:</b> '+estimate+'</p>';
}

function orderBarcode(number){
  const barcode=code128Bars(String(number));
  if(!barcode)return '';
  const bars=barcode.bars.map(({x,width})=>`<rect x="${x}" width="${width}" height="38" fill="#000"/>`).join('');
  return `<svg class="receipt-barcode" role="img" aria-label="Штрихкод заказа ${e(number)}" viewBox="0 0 ${barcode.width} 38" preserveAspectRatio="none" shape-rendering="crispEdges">${bars}</svg>`;
}
// The owner requested verbatim copies, including the original word
// «наличий» and the blank fee. Never infer a fee or change a saved text.
export const paperTerms={
  warranty:`1. Гарантийный ремонт распространяется только на неисправности, возникшие в результате произведённого ремонта.
2. Гарантия устанавливается на каждый товар или услугу отдельно.
3. Гарантийный ремонт не распространяется на аксессуары поставляемые с оборудованием.
4. Сервисный центр может отказать в гарантийном ремонте в следующих случаях:
    • использования оборудования вместе с аксессуарами, не одобренных предприятием изготовителя;
    • повреждений вызванных нарушением условий эксплуатации и хранения;
    • несанкционированного вмешательства;
    • наличия механических, химических или тепловых воздействий;
    • стихийными бедствиями, водой;
5. Данные услуги по желанию клиента могут быть выполнены за отдельную плату
6. Устройство (изделия) проверено во всех режимах.`,
  intake:`1. Технический центр не несёт ответственности за возможную потерю данных в памяти устройства, связанную с заменой плат, установкой программного обеспечения, заменой носителя информации.
2. Заказчик принимает на себя риск возможной полной или частичной утраты работоспособности устройства в процессе ремонта (тепловой обработки), в случае грубых нарушений пользователем условий эксплуатации, наличий следов попадания токопроводящей жидкости (коррозии), либо механических повреждений.
3. На восстановленные после попадания жидкости на устройство гарантия не распространяется и не продлевается.
4. Срок бесплатного хранения устройства составляет 30 дней с момента приёма его в ремонт. В случае, если по истечении указанного срока клиентом не заявлено требование о выдаче устройства, оно принимается на ответственное хранение. Стоимость услуг по ответственному хранению составляет ___ руб в сутки. Максимальный срок ответственного хранения составляет 30 дней. В случае, если в течение указанного срока Клиент не требует возврата устройства (либо с Клиентом не представляется возможным связаться по указанному в квитанции телефону), устройство утилизируется без компенсации его стоимости клиенту.
5. В случае отказа заказчика от ремонта устройства стоимость диагностики неисправности платная.
6. В случае утери квитанции, устройство выдаётся по предъявлению паспорта на имя заказчика.`
};
const printTerms=(configured,kind)=>`<div class="receipt-terms">${e(configured?.trim()?configured:paperTerms[kind])}</div>`;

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
  return {...settings,name:'Remobile - Проспект победы',city:'г. Липецк',address:'проспект Победы, 106А',phone:'+7 (909) 224-40-40'};
}

function documentHtml(s,o,kind,mode,options){
  const st=printSettings(s.settings,mode);
  const intake=kind==='intake',act=kind==='act',warranty=kind==='warranty';
  const day=intake?o.createdAt:kind==='refusal'?o.returnedAt:o.issuedAt;
  const draft=!intake&&!day&&!o.legacy;
  const title=intake?'Квитанция':act?'Акт выполненных работ (оказанных услуг)':printTitles[kind];
  const heading=`<h2>${title}${act?'<br>':' '}№ ${e(o.number)}${day?' от '+russianDate(day):''}</h2>`;
  const address=[st.city,st.address].filter(Boolean).join(st===s.settings?', ':' ');
  const company=act?`<div><b>${e(st.name)}</b><br>${e(address)}<br>Тел. ${e(st.phone)}</div>`:
    `<div class="receipt-contacts"><p><b>Исполнитель:</b> <span>${e(st.name)}</span></p><p><b>Адрес:</b> <span>${e(address)}</span></p><p><b>Телефон:</b> <span>${e(st.phone)}</span></p></div>`;
  const row=(label,value)=>`<p><b>${label}:</b> <span>${e(value||(intake||warranty?'':'—'))}</span></p>`;
  const device=[o.device,o.color].filter(Boolean).join(', ')+(o.serial||intake||warranty?' ('+(o.serial||'')+')':'');
  const client=`<div class="receipt-client">${intake?orderBarcode(o.number):''}
    ${warranty||intake?'':row('Заказ','№ '+o.number+(o.createdAt?' от '+russianDate(o.createdAt):''))}
    ${row('Заказчик',o.customer)}${warranty?'':row('Телефон',o.phone)}
    ${intake?'':row('Марка/модель',device)}
    ${!intake&&o.kit?row('Комплектация',o.kit):''}</div>`;
  const head=`${warranty?heading:''}<header class="receipt-head">${act?receiptLogo+company:company+receiptLogo}</header>${warranty?'':heading}${client}`;
  const intakeDetails=`<div class="receipt-intake-details">${row('Марка/модель',device)}${row('Комплектация',o.kit)}
    <p><b>Внешний вид:</b> ${e(o.appearance||o.condition||'')}</p><p><b>Причина ремонта со слов заказчика:</b> ${e(o.fault||'')}</p>
    ${intakeAmounts(s,o)}
    <p><b>Ориентировочная дата готовности:</b> ${o.dueAt?russianDate(o.dueAt):''}</p><p><b>Примечание:</b> ${e(o.comment||'')}</p></div>${printTerms(st.intakeTerms,'intake')}`;
  const lines=orderLines(o);
  const table=intake?'':'<div class="receipt-lines" tabindex="0" role="region" aria-label="Товары и услуги">'+itemsTable(o,lines)+'</div>';
  const acts=`${table}<div class="receipt-statement"><p>Всего наименований ${lines.length}, на сумму ${moneyCell(total(o))} руб.</p><p><b>${amountInWords(total(o)/100)}</b></p><p>Вышеперечисленные услуги выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам оказания услуг не имеет.</p></div>`;
  const warranties=`${table}${st.warrantyText?`<p><b>Срок гарантии:</b> ${e(st.warrantyText)}</p>`:''}${printTerms(st.warrantyTerms,'warranty')}`;
  const refusal=kind==='refusal'?`${table}${o.returnReason?`<p class="receipt-statement"><b>Причина возврата:</b> ${e(o.returnReason)}</p>`:''}${settlement(s,o)}`:'';
  const body=kind==='settlement'?table+settlement(s,o):({intake:intakeDetails,act:acts,warranty:warranties,refusal})[kind];
  return `<article class="receipt order-print order-print-${kind}">${head}${options?.note?`<p class="receipt-version">${e(options.note)}</p>`:''}${body}${draft?'<p class="receipt-date">Предварительный экземпляр. Дата не заполнена.</p>':''}
    <div class="signatures"><span>Исполнитель: <i></i>${!intake&&o.master?' / '+e(o.master)+' /':''}</span>
      <span><i></i> / ${e(o.customer)} /${intake||warranty?'<small>с условием гарантии ознакомлен и согласен</small>':''}</span></div>
    ${cabinetDetails(mode,options)}
    ${mode==='demo'?'<p class="print-muted">'+sampleText(mode)+'</p>':''}</article>`;
}

export const issuePrintKinds=['act','warranty','settlement'];
const documentRecord=(o,kind)=>o.documents?.[kind==='intake'||kind==='refusal'?kind:'issue'];
export function matchesPrintCustomer(o,kind){
  // An old intake snapshot can belong to a previous customer of this order.
  const copy=documentRecord(o,kind)?.order;
  return !copy||['id','number','createdAt','customer','phone'].every(key=>copy[key]===o[key]);
}

// Corrected intake copies use updated identifying fields, never a later final
// price, a replacement deposit or different terms. No saved record is mutated.
const intakeFields=['customer','phone','device','color','serial','kit','appearance','condition','fault','comment','dueAt'];
export function printRevision(s,o,kind){
  const record=documentRecord(o,kind);
  if(!record||!['id','number','createdAt'].every(key=>record.order[key]===o[key]))return null;
  if(kind==='intake'){
    if(!intakeFields.some(key=>(record.order[key]??'')!==(o[key]??'')))return null;
    // Both print actions use this default. Keep the original for a different
    // recipient, a cleared model or an unrelated edit (e.g. serial only).
    const device=String(o.device??'').trim();
    const current=device!==''&&device!==String(record.order.device??'').trim()&&matchesPrintCustomer(o,kind);
    return {current,label:'Уточнённые данные из карточки заказа'};
  }
  if(!['package','settlement','refusal'].includes(kind)||!matchesPrintCustomer(o,kind))return null;
  // A partial response must never turn a known payment into a debt.
  if(!Array.isArray(s.transactions)||!Array.isArray(record.transactions))return null;
  const available=s.transactions.filter(t=>t.orderId===o.id);
  let priorOrder=record.order,priorEntries=record.transactions;
  if(o.reconciledPaymentIds!==undefined){
    // The full snapshot may already include one former local issue payment.
    // Match the frozen receipt exactly. An arbitrary missing payment, refund
    // or a second live copy must never qualify as a reconciled receipt.
    const ids=o.reconciledPaymentIds;
    if(o.importSource!=='LiveSklad'||o.legacy||o.status!=='issued'||priorOrder.status!=='issued'||
      kind==='refusal'||!Array.isArray(ids)||ids.length!==1||typeof ids[0]!=='string'||!ids[0].trim())return null;
    const matches=priorEntries.filter(t=>t.id===ids[0]);
    const entry=matches[0],base=priorOrder.importedPaidKopeks??0;
    if(matches.length!==1||entry.orderId!==o.id||entry.kind!=='payment'||
      !Number.isSafeInteger(entry.amount)||entry.amount<=0||!Number.isSafeInteger(base)||base<0||
      !Number.isSafeInteger(o.importedPaidKopeks)||o.importedPaidKopeks!==base+entry.amount||
      s.transactions.some(t=>t.id===entry.id))return null;
    // Compare like for like so the migration alone offers no correction.
    // The original document still prints its exact breakdown and cash method.
    priorOrder={...priorOrder,importedPaidKopeks:o.importedPaidKopeks};
    priorEntries=priorEntries.filter(t=>t!==entry);
  }
  for(const entry of priorEntries){
    if(entry.orderId!==o.id)return null;
    const index=available.findIndex(t=>t.id===entry.id&&t.kind===entry.kind&&t.amount===entry.amount&&t.account===entry.account);
    if(index===-1)return null;
    available.splice(index,1);
  }
  if(priorOrder!==record.order){
    // A compact response can contain the changed order before its refund.
    const refunded=available.filter(t=>t.kind==='refund').reduce((n,t)=>n+t.amount,priorOrder.refundedAfterIssue??0);
    if(refunded!==(o.refundedAfterIssue??0))return null;
  }
  const previous={orders:[priorOrder],transactions:priorEntries};
  if(settlement(previous,priorOrder)===settlement(s,o)&&total(priorOrder)===total(o))return null;
  return {current:true,label:'Учесть последующие платежи и возвраты'};
}
function printVersion(s,o,item,record,options){
  const revision=printRevision(s,o,item);
  const current=revision&&options?.current;
  let order=record.order,transactions=record.transactions;
  let note='';
  if(current&&item==='intake'){
    order={...order,...Object.fromEntries(intakeFields.map(key=>[key,o[key]]))};
    note='Уточнённая копия. Суммы указаны на момент приёма.';
  }else if(current){
    order=o;
    transactions=s.transactions.filter(t=>t.orderId===o.id&&['payment','refund'].includes(t.kind));
    const last=transactions.map(t=>t.at).filter(Boolean).sort().at(-1);
    note='Расчёт с учётом последующих операций'+(last?' по '+russianDate(last):'');
  }else if(revision&&item!=='intake'&&options.current===false){
    note=item==='refusal'?'Расчёт на момент возврата устройства':'Расчёт на момент выдачи';
  }
  return documentHtml({orders:[order],settings:record.settings,transactions},order,item,
    options.mode,{...(matchesPrintCustomer(o,item)?options:{}),note});
}
export function printMarkup(s,o,kind='intake',mode='real',selected,options){
  if(!o||!Object.hasOwn(printTitles,kind))return '';
  const kinds=kind==='package'?issuePrintKinds.filter(value=>!selected||selected.includes(value)):[kind];
  const html=kinds.map(item=>{
    const record=documentRecord(o,item);
    return record?printVersion(s,o,item,record,{...options,mode})
      :documentHtml(s,o,item,mode,options);
  }).join('');
  return options?.twoCopies?html+html:html;
}
export function printDocument(s,o,kind='intake',mode='real',selected,options){
  printHtml(printMarkup(s,o,kind,mode,selected,options));
}
export function printHtml(html){
  if(!html)return;
  const area=document.getElementById('print-area');
  area.innerHTML=html;
  window.addEventListener('afterprint',()=>area.replaceChildren(),{once:true});
  window.print();
}
