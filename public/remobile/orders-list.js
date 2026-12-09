import {adaptiveMatch} from './adaptive-search.js';
import {STATUS,ACTIVE,WORKING,STAGE_OPTIONS,TRANSITIONS,total,paid,isClosed} from './shared.js';
import {e,btn,empty} from './ui-utils.js';
import {deskIcon} from './orders-shell.js';

const withoutRepair=o=>['cancelled','lost'].includes(o.status);
const columnStorage='remobile.orders.columns.v3';
const previousLayouts=[
  ['remobile.orders.columns.v2',{number:112,status:106,date:128,master:86,kind:74,deviceType:112,device:118,fault:124,customer:134,amount:94}],
  ['remobile.orders.columns',{number:76,status:110,date:94,master:88,kind:86,deviceType:104,device:125,fault:134,customer:120,amount:94}],
];
const columns=[
  ['number','Заказ',110],['status','Статус',162],['date','Дата приёма',144],['master','Мастер',122,2],
  ['kind','Тип заказа',90],['deviceType','Тип устройства',112],['device','Устройство',146,3],
  ['fault','Неисправность',168,4],['customer','Клиент',154,3],['amount','Сумма, ₽',154],
];
const columnMin=(key,width)=>['status','date','number','amount'].includes(key)?width:width-24;
const deskDate=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
const deskMoney=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const dash='<span class="desk-empty-value">—</span>';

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
    const layout=previousLayouts.find(([storage])=>localStorage.getItem(storage));
    if(!layout)return normalizeColumns();
    const [storage,defaults]=layout,previous=JSON.parse(localStorage.getItem(storage));
    return normalizeColumns(Object.fromEntries(columns.map(([key])=>{
      const {shown,width}=previous?.[key]||{};
      return [key,{shown,width:width===defaults[key]?undefined:width}];
    })));
  }
  catch{return normalizeColumns();}
}

export function changeOrderColumns(current,key,change){
  const next=normalizeColumns(key?{...current,[key]:{...current[key],...change}}:undefined);
  try{localStorage.setItem(columnStorage,JSON.stringify(next));}catch{ /* The current tab still keeps its layout. */ }
  return next;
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

export const stageButton=o=>`<button class="stage-trigger stage-${STATUS[o.status].tone}" type="button" data-action="status-menu" data-id="${e(o.id)}" aria-label="Статус заказа ${e(o.number)}: ${e(STATUS[o.status].label)}" aria-haspopup="menu" aria-expanded="false"><span>${e(STATUS[o.status].label)}</span>${deskIcon('down')}</button>`;

export function stageMenu(o){
  const allowed=TRANSITIONS[o.status]||[],current=o.status==='diagnostics'?'new':o.status;
  const choices=STAGE_OPTIONS.map(key=>`<button type="button" role="menuitem" class="stage-menu-item" data-action="choose-status" data-id="${e(o.id)}" data-status="${key}" ${(!allowed.includes(key)||key===current)?'disabled':''}><span class="stage-label stage-${STATUS[key].tone}">${e(STATUS[key].label)}</span>${key===current?deskIcon('check'):''}</button>`).join('');
  const issue=o.status==='ready'?`<div class="stage-menu-divider"></div><button type="button" role="menuitem" class="stage-menu-item" data-action="choose-status" data-id="${e(o.id)}" data-status="issued"><span>Выдать и рассчитать</span>${deskIcon('arrow')}</button>`:'';
  return `<div class="stage-menu-heading">Этап заказа № ${e(o.number)}</div>${choices}${issue}`;
}

function orderRow(s,o,shownColumns,selectedId){
  const phone=String(o.phone||'').split(/[;,/\n]+|\s+(?=\+\d)/u).map(value=>value.trim()).filter(Boolean)
    .map(value=>`<small class="order-cell-meta">${e(value)}</small>`).join('');
  const digits=String(o.phone||'').replace(/\D/g,''),clientKey=digits.length>=7?digits:'order:'+o.id;
  const contact=o.phone&&!o.deletedAt?`<button class="desk-contact-icon" data-action="client" data-key="${e(clientKey)}" aria-label="Открыть клиента заказа ${e(o.number)}" title="Открыть клиента">${deskIcon('person')}</button>`:'';
  const clientLabel=!o.deletedAt&&o.customer?`<button class="order-client desk-client-link" data-action="client" data-key="${e(clientKey)}">${e(o.customer)}</button>`:e(o.customer)||dash;
  const device=o.device===o.deviceType?'':o.device,amountPaid=paid(s,o.id);
  const cell={
    number:`<td><div class="desk-order-number"><button class="order-link" data-action="order" data-id="${e(o.id)}" aria-label="Открыть заказ ${e(o.number)}">${e(o.number)}</button>${o.urgent?'<span class="urgent" aria-label="Срочный" title="Срочный заказ">!</span>':''}${contact}</div></td>`,
    status:`<td>${o.deletedAt?'<span class="stage-label stage-gray">Удалён</span>':isClosed(o)?`<span class="stage-label stage-${STATUS[o.status].tone}">${e(STATUS[o.status].label)}</span>`:stageButton(o)}</td>`,
    date:`<td class="desk-order-date">${formatDate(o.createdAt)||dash}</td>`,kind:`<td>${e(o.orderType)||dash}</td>`,
    deviceType:`<td>${e(o.deviceType)||dash}</td>`,
    device:`<td>${e(device)||dash}</td>`,
    fault:`<td class="fault-cell">${e(o.fault)||dash}</td>`,
    customer:`<td class="client-cell">${clientLabel}${phone}</td>`,
    master:`<td class="desk-order-master">${o.master==='Не назначен'?dash:(e(o.master)||dash)}</td>`,
    amount:`<td class="money ${amountPaid?'has-payment':''}" ${o.priceConfirmed===false&&!amountPaid?'aria-label="Стоимость не указана"':''}>
      ${o.priceConfirmed===false?dash:formatAmount(total(o))}${amountPaid?`<small class="order-cell-meta" title="Оплачено">${formatAmount(amountPaid)}</small>`:''}</td>`,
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
  const totalWeight=shownColumns.reduce((sum,[key,,initial,weight=0])=>sum+(preferences[key].width===initial?weight:0),0);
  const tabs=[
    ['all','Все заказы',0],
    ['ready','Готовые',s.orders.filter(o=>o.status==='ready').length],
    ['issued','Выданные',0],
    ['repair','В работе',s.orders.filter(o=>WORKING.includes(o.status)).length],
    ['cancelled','Без ремонта',0],
  ];
  if(s.deletedOrders?.length)tabs.push(['deleted','Удалённые',s.deletedOrders.length]);
  const archiveStatus=u.archiveReady?'':u.archiveError||'Загружаем историю заказов…';
  const header=`<div class="orders-titlebar">
    <button type="button" class="desk-icon-button desk-mobile-menu" data-action="mobile" aria-label="Открыть меню" aria-controls="orders-navigation" aria-expanded="${Boolean(u.mobile)}">${deskIcon('menu')}</button>
    <h1>Заказы</h1><p class="order-archive-status" role="status">${e(archiveStatus)}</p>${btn('export-orders',deskIcon('export')+'Экспорт','','desk-text-button')}</div>`;
  const toolbar=`<div class="orders-tools">${btn('intake',deskIcon('plus')+'Создать','','desk-control desk-primary')}
    <div class="desk-search">${deskIcon('magnifier')}<input id="main-search" type="search" aria-label="Поиск" value="${e(u.q)}" placeholder="Номер, клиент, модель" autocomplete="off">
      <button type="button" class="desk-icon-button desk-search-clear" data-action="clear-order-search" aria-label="Очистить поле поиска">${deskIcon('close')}</button></div>
    <div class="orders-tabs" data-order-tabs role="tablist" aria-label="Списки заказов">${tabs.map(([key,label,count])=>`<button type="button" role="tab" aria-selected="${filter===key}" data-action="status-filter" data-status="${key}" class="orders-tab ${filter===key?'selected':''}">${label}${count?` <span class="desk-tab-count">${count}</span>`:''}<span class="desk-tab-indicator" aria-hidden="true"></span></button>`).join('')}</div>
    <button type="button" id="orders-filter-toggle" class="desk-text-button desk-filter" data-action="order-filters" aria-expanded="${!!u.showFilters}">${deskIcon('filter')}Фильтры</button></div>`;
  const filters=u.showFilters?`<div class="orders-extra-filters"><label>Мастер <select id="master-filter" aria-label="Фильтр по мастеру"><option value="">Все мастера</option>${s.settings.employees.map(master=>`<option ${u.master===master?'selected':''} value="${e(master)}">${e(master)}</option>`).join('')}</select></label><label>Локация <select id="location-filter" aria-label="Локация заказов"><option value="">Все локации</option>${[...new Set(s.orders.map(o=>o.location).filter(Boolean))].map(location=>`<option value="${e(location)}" ${u.location===location?'selected':''}>${e(location)}</option>`).join('')}</select></label></div>`:'';
  const body=shown.length?`<div class="table-scroll orders-scroll"><table class="orders-table" style="--table-min:${minWidth}px">
    <colgroup>${shownColumns.map(([key,,initial,weight=0])=>{
      const {width}=preferences[key];
      const grow=width===initial&&weight? `calc(${width}px + max(0px, (100cqw - ${minWidth}px) * ${weight/totalWeight}))` : `${width}px`;
      return `<col style="width:${grow}">`;
    }).join('')}</colgroup>
    <thead><tr>${shownColumns.map(([key,title])=>`<th scope="col"${key==='amount'?' class="money"':''}>${title}</th>`).join('')}</tr></thead>
    <tbody>${shown.map(o=>orderRow(s,o,shownColumns,u.selectedOrderId)).join('')}</tbody></table></div>`
    :!u.archiveReady&&(['all','issued','cancelled'].includes(filter)||u.q)
      ?`<div class="panel-body desk-table-notice" aria-busy="${!u.archiveError}">${e(archiveStatus)}${u.archiveError?btn('refresh','Повторить','','desk-control'):''}</div>`
      :empty(u.q||u.master||u.location?'Ничего не найдено':'Заказов в этом списке нет',u.q||u.master||u.location?'Измените поиск или фильтр.':'',u.q?btn('clear-order-search','Очистить поиск','','desk-control'):'');
  const pagination=`<div class="orders-footer"><span>Показано <b>${rows.length?offset+1:0}–${offset+shown.length}</b> из ${rows.length}</span><div>${offset?btn('orders-page','←',`data-offset="${offset-100}"`,'sm'):''}${offset+100<rows.length?btn('orders-page','→',`data-offset="${offset+100}"`,'sm'):''}</div></div>`;
  return `<section class="orders-workspace">${header}${toolbar}${filters}
    <div class="desk-orders-results">${columnMenu(preferences)}<section class="orders-panel">${body}${pagination}</section></div></section>`;
}
