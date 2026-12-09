import {adaptiveMatch} from './adaptive-search.js';
import {STATUS,ACTIVE,WORKING,STAGE_OPTIONS,TRANSITIONS,total,paid,isClosed} from './shared.js';
import {e,btn,empty} from './ui-utils.js';
import {deskIcon} from './orders-shell.js';

const withoutRepair=o=>['cancelled','lost'].includes(o.status);
const columnStorage='remobile.orders.columns.v2';
const previousColumnStorage='remobile.orders.columns';
const previousWidths={
  number:[76,98],status:[110,99],date:[94,110],master:[88,89],kind:[86,88],
  deviceType:[104,110],device:[125,130],fault:[134,145],customer:[120,134],amount:[94,84],
};
const columns=[
  ['number','Заказ',112,136],['status','Статус',106,119],['date','Дата приёма',128],['master','Мастер',86,111],
  ['kind','Тип заказа',74],['deviceType','Тип устройства',112,135],['device','Устройство',118,127],
  ['fault','Неисправность',124,134],['customer','Клиент',134,170],['amount','Сумма, ₽',94],
];
const columnMin=(key,width)=>key==='status'?95:Math.max(62,width-24);
const compactTableWidth=columns.reduce((sum,[,,width])=>sum+width,0);
const referenceTableWidth=1515;
const deskDate=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
const deskMoney=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});

const formatDate=value=>value&&Number.isFinite(Date.parse(value))?deskDate.format(new Date(value)).replace(', ',' · '):'';
const formatAmount=kopecks=>deskMoney.format(kopecks/100);

function normalizeColumns(input={}){
  return Object.fromEntries(columns.map(([key,,width])=>{
    const preference=input?.[key];
    const chosen=Number(preference?.width);
    return [key,{shown:key==='number'||preference?.shown!==false,width:Number.isFinite(chosen)?Math.min(420,Math.max(columnMin(key,width),Math.round(chosen))):width}];
  }));
}

export function loadOrderColumns(){
  try{
    const saved=localStorage.getItem(columnStorage);
    if(saved)return normalizeColumns(JSON.parse(saved));
    const previous=JSON.parse(localStorage.getItem(previousColumnStorage));
    return normalizeColumns(Object.fromEntries(columns.map(([key])=>{
      const {shown,width}=previous?.[key]||{};
      return [key,{shown,width:previousWidths[key].includes(width)?undefined:width}];
    })));
  }
  catch{return normalizeColumns();}
}

export function changeOrderColumns(current,key,change){
  const next=normalizeColumns(key?{...current,[key]:{...current[key],...change}}:undefined);
  try{localStorage.setItem(columnStorage,JSON.stringify(next));}catch{ /* The current tab still keeps its layout. */ }
  return next;
}

function columnWidth([key,,compact,wide],width){
  if(width!==compact)return ` style="width:${width}px"`;
  // The spare space between order details and the device keeps the right-hand fields aligned.
  if(key==='kind')return '';
  if(!wide)return ` style="width:${width}px"`;
  const scale=(wide-compact)/(referenceTableWidth-compactTableWidth);
  const sizes=`clamp(${compact}px,calc(${compact}px + (100cqw - ${compactTableWidth}px) * ${scale}),${wide}px)`;
  const grow={master:.08,device:.32,fault:.40,customer:.20}[key];
  return grow
    ?` style="width:calc(${sizes} + max(0px, (100cqw - ${referenceTableWidth}px) * ${grow}))"`
    :` style="width:${sizes}"`;
}

export function filteredOrders(s,u){
  const filter=u.status||'all',orders=filter==='deleted'?(s.deletedOrders||[]):s.orders;
  return orders.filter(o=>{
    const matchesStatus=['all','deleted'].includes(filter)||filter==='repair'&&WORKING.includes(o.status)
      ||filter==='ready'&&o.status==='ready'||filter==='issued'&&o.status==='issued'
      ||filter==='cancelled'&&withoutRepair(o)||filter==='active'&&ACTIVE.includes(o.status)||filter==='closed'&&isClosed(o);
    return matchesStatus&&(!u.master||o.master===u.master)&&(!u.location||o.location===u.location)
      &&(!u.q||adaptiveMatch(u.q,[o.number,o.customer,o.phone,o.device,o.serial,o.fault].join(' ')));
  });
}

export const stageButton=o=>`<button class="stage-trigger stage-${STATUS[o.status].tone}" type="button" data-action="status-menu" data-id="${e(o.id)}" aria-label="Статус заказа ${e(o.number)}: ${e(STATUS[o.status].label)}" aria-haspopup="menu" aria-expanded="false">${e(STATUS[o.status].label)}${deskIcon('down')}</button>`;

export function stageMenu(o){
  const allowed=TRANSITIONS[o.status]||[],current=o.status==='diagnostics'?'new':o.status;
  const choices=STAGE_OPTIONS.map(key=>`<button type="button" role="menuitem" class="stage-menu-item" data-action="choose-status" data-id="${e(o.id)}" data-status="${key}" ${(!allowed.includes(key)||key===current)?'disabled':''}><span class="stage-label stage-${STATUS[key].tone}">${e(STATUS[key].label)}</span>${key===current?deskIcon('check'):''}</button>`).join('');
  const issue=o.status==='ready'?`<div class="stage-menu-divider"></div><button type="button" role="menuitem" class="stage-menu-item" data-action="choose-status" data-id="${e(o.id)}" data-status="issued"><span>Выдать и рассчитать</span>${deskIcon('arrow')}</button>`:'';
  return `<div class="stage-menu-heading">Этап заказа № ${e(o.number)}</div>${choices}${issue}`;
}

function orderRow(s,o,shownColumns,selectedId){
  const phone=o.phone?`<small class="order-cell-meta">${e(o.phone)}</small>`:'';
  const digits=String(o.phone||'').replace(/\D/g,''),clientKey=digits.length>=7?digits:'order:'+o.id;
  const contact=o.phone&&!o.deletedAt?`<button class="desk-contact-icon" data-action="client" data-key="${e(clientKey)}" aria-label="Открыть клиента заказа ${e(o.number)}" title="Открыть клиента">${deskIcon('person')}</button>`:'';
  const clientLabel=!o.deletedAt&&o.customer?`<button class="order-client desk-client-link" data-action="client" data-key="${e(clientKey)}" title="${e(o.customer)}">${e(o.customer)}</button>`:`<span class="order-client">${e(o.customer)}</span>`;
  const device=o.device===o.deviceType?'':o.device,amountPaid=paid(s,o.id);
  const cell={
    number:`<td><div class="desk-order-number"><button class="order-link" data-action="order" data-id="${e(o.id)}" aria-label="Открыть заказ ${e(o.number)}">${e(o.number)}</button>${o.urgent?'<span class="urgent" aria-label="Срочный" title="Срочный заказ">!</span>':''}${contact}</div></td>`,
    status:`<td>${o.deletedAt?'<span class="stage-label stage-gray">Удалён</span>':isClosed(o)?`<span class="stage-label stage-${STATUS[o.status].tone}">${e(STATUS[o.status].label)}</span>`:stageButton(o)}</td>`,
    date:`<td class="desk-order-date">${formatDate(o.createdAt)}</td>`,kind:`<td title="${e(o.orderType)}">${e(o.orderType)}</td>`,
    deviceType:`<td title="${e(o.deviceType)}">${e(o.deviceType)}</td>`,
    device:`<td><span class="order-device" title="${e(device)}">${e(device)}</span></td>`,
    fault:`<td class="fault-cell"><span class="order-fault" title="${e(o.fault)}">${e(o.fault)}</span></td>`,
    customer:`<td class="client-cell">${clientLabel}${phone}</td>`,
    master:`<td class="desk-order-master"><span title="${e(o.master)}">${o.master==='Не назначен'?'':e(o.master)}</span></td>`,
    amount:`<td class="money ${amountPaid?'has-payment':''}" ${o.priceConfirmed===false&&!amountPaid?'aria-label="Стоимость не указана"':''}>
      ${o.priceConfirmed===false?'':formatAmount(total(o))}${amountPaid?`<small class="order-cell-meta" title="Оплачено">${formatAmount(amountPaid)}</small>`:''}</td>`,
  };
  return `<tr data-action="order" data-id="${e(o.id)}" class="${o.id===selectedId?'selected':''}" tabindex="0" aria-label="Заказ ${e(o.number)}">
    ${shownColumns.map(([key])=>cell[key]).join('')}</tr>`;
}

function columnMenu(preferences){
  return `<details class="columns-menu desk-column-menu"><summary class="desk-icon-button" role="button" title="Настроить столбцы">${deskIcon('settings')}<span class="sr-only">Столбцы</span></summary>
    <div class="columns-editor"><strong>Столбцы</strong>${columns.map(([key,label,initial])=>{
      const {shown,width}=preferences[key];
      return `<div class="column-setting"><label class="check-line"><input type="checkbox" data-order-column="${key}" ${shown?'checked':''} ${key==='number'?'disabled':''}>${label}</label>
        <input type="number" aria-label="Ширина столбца ${label}, пиксели" data-order-width="${key}" min="${columnMin(key,initial)}" max="420" value="${width}" ${shown?'':'disabled'}></div>`;
    }).join('')}${btn('reset-order-columns','Сбросить ширину и видимость','','desk-control')}</div></details>`;
}

export function ordersView(s,u){
  const rows=filteredOrders(s,u),offset=Math.min(Number(u.orderOffset||0),Math.max(0,Math.ceil(rows.length/100)-1)*100);
  const shown=rows.slice(offset,offset+100),filter=u.status==='active'?'repair':u.status;
  const preferences=u.orderColumns||normalizeColumns();
  const shownColumns=columns.filter(([key])=>preferences[key].shown);
  const minWidth=shownColumns.reduce((sum,[key])=>sum+preferences[key].width,0);
  const tabs=[
    ['all','Все заказы',0],
    ['ready','Готовые',s.orders.filter(o=>o.status==='ready').length],
    ['issued','Выданные',0],
    ['repair','В работе',s.orders.filter(o=>WORKING.includes(o.status)).length],
    ['cancelled','Без ремонта',0],
  ];
  if(s.deletedOrders?.length)tabs.push(['deleted','Удалённые',s.deletedOrders.length]);
  const archiveStatus=u.archiveReady?'':u.archiveError||'Загружаем историю заказов…';
  const header=`<div class="orders-titlebar"><h1>Заказы</h1><p class="order-archive-status" role="status">${e(archiveStatus)}</p>${btn('export-orders',deskIcon('export')+'Экспорт','','desk-text-button')}</div>`;
  const toolbar=`<div class="orders-tools">${btn('intake',deskIcon('plus')+'Создать','','desk-control desk-primary')}
    <div class="desk-search">${deskIcon('magnifier')}<input id="main-search" aria-label="Поиск" value="${e(u.q)}" placeholder="Поиск…" autocomplete="off"></div>
    <div class="orders-tabs" data-order-tabs role="tablist" aria-label="Списки заказов">${tabs.map(([key,label,count])=>`<button type="button" role="tab" aria-selected="${filter===key}" data-action="status-filter" data-status="${key}" class="orders-tab ${filter===key?'selected':''}">${label}${count?` <span>${count}</span>`:''}</button>`).join('')}</div>
    <button type="button" class="desk-text-button desk-filter" data-action="order-filters" aria-expanded="${!!u.showFilters}">${deskIcon('filter')}Фильтры</button></div>`;
  const filters=u.showFilters?`<div class="orders-extra-filters"><label>Мастер <select id="master-filter" aria-label="Фильтр по мастеру"><option value="">Все мастера</option>${s.settings.employees.map(master=>`<option ${u.master===master?'selected':''} value="${e(master)}">${e(master)}</option>`).join('')}</select></label><label>Локация <select id="location-filter" aria-label="Локация заказов"><option value="">Все локации</option>${[...new Set(s.orders.map(o=>o.location).filter(Boolean))].map(location=>`<option value="${e(location)}" ${u.location===location?'selected':''}>${e(location)}</option>`).join('')}</select></label></div>`:'';
  const body=shown.length?`<div class="table-scroll orders-scroll"><table class="orders-table" style="--table-min:${minWidth}px">
    <colgroup>${shownColumns.map(column=>`<col${columnWidth(column,preferences[column[0]].width)}>`).join('')}</colgroup>
    <thead><tr>${shownColumns.map(([key,title])=>`<th scope="col"${key==='amount'?' class="money"':''}>${title}</th>`).join('')}</tr></thead>
    <tbody>${shown.map(o=>orderRow(s,o,shownColumns,u.selectedOrderId)).join('')}</tbody></table></div>`
    :!u.archiveReady&&(['all','issued','cancelled'].includes(filter)||u.q)
      ?`<div class="panel-body" aria-busy="${!u.archiveError}">${e(archiveStatus)}</div>`
      :empty(u.q||u.master||u.location?'Ничего не найдено':'Заказов в этом списке нет',u.q||u.master||u.location?'Измените поиск или фильтр.':'');
  const pagination=`<div class="orders-footer"><span>Показано <b>${rows.length?offset+1:0}–${offset+shown.length}</b> из ${rows.length}</span><div>${offset?btn('orders-page','←',`data-offset="${offset-100}"`,'sm'):''}${offset+100<rows.length?btn('orders-page','→',`data-offset="${offset+100}"`,'sm'):''}</div></div>`;
  return `<section class="orders-workspace">${header}${toolbar}${filters}
    <div class="desk-orders-results">${columnMenu(preferences)}<section class="orders-panel">${body}${pagination}</section></div></section>`;
}
