import {mobileOrders} from './mobile-orders.js';
import {matchOrder,emphasize,orderFilters,groupName} from './order-filter.js';
import {STATUS,ACTIVE,WORKING,STAGE_OPTIONS,TRANSITIONS,total,paid,isClosed,dueFor} from './shared.js';
import {e,btn,empty,icon,dueView,today} from './ui-utils.js';
const deskIcon=name=>icon(name,'desk-icon');

const withoutRepair=o=>['cancelled','lost'].includes(o.status);
let columnStorage='remobile.orders.columns.v3';
const previousLayouts=[
  ['remobile.orders.columns.v3',{}],
  ['remobile.orders.columns.v2',{number:112,status:106,date:128,master:86,kind:74,deviceType:112,device:118,fault:124,customer:134,amount:94}],
  ['remobile.orders.columns',{number:76,status:110,date:94,master:88,kind:86,deviceType:104,device:125,fault:134,customer:120,amount:94}],
];
const columns=[
  ['number','Заказ',104,82],['status','Статус',156,120],['date','Дата приёма',154,122],['master','Мастер',104,66,2],
  ['kind','Тип заказа',94,68],['deviceType','Тип устройства',126,88],['device','Устройство',150,98,3],
  ['fault','Неисправность',178,105,4],['customer','Клиент',164,119,3],['amount','Сумма, ₽',152,111],
];
const cellClasses={date:'desk-order-date',fault:'fault-cell',customer:'client-cell',master:'desk-order-master',amount:'money'};
const deskDate=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
const deadlineDate=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeZone:'Europe/Moscow'});
const deskMoney=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const dash='<span class="desk-empty-value">—</span>';

function formatDate(value){
  if(!value||!Number.isFinite(Date.parse(value)))return dash;
  const [date,time]=deskDate.format(new Date(value)).split(', ');
  return `<time datetime="${e(value)}"><span>${e(date)}</span> <span class="desk-order-time">${e(time)}</span></time>`;
}
const formatAmount=kopecks=>deskMoney.format(kopecks/100).replace(/[\u00a0\u202f]/g,' ');

function deadline(o){
  if(!o.dueAt||o.deletedAt||isClosed(o))return '';
  const date=new Date(o.dueAt);
  if(!Number.isFinite(date.getTime()))return '';
  return `<small class="order-cell-meta order-deadline">${o.dueAt<=today()?dueView(o):"Срок"} <time datetime="${e(o.dueAt)}">${deadlineDate.format(date)}</time></small>`;
}

export const activeOrderDue=(s,o)=>ACTIVE.includes(o.status)&&o.priceConfirmed!==false?Math.max(0,dueFor(s,o)):0;

function normalizeColumns(input={}){
  return Object.fromEntries(columns.map(([key,,width,compact])=>{
    const preference=input?.[key];
    const chosen=Number(preference?.width);
    const rank=Number(preference?.rank);
    return [key,{rank:Number.isInteger(rank)&&rank>=0&&rank<columns.length?rank:columns.findIndex(item=>item[0]===key),
      group:preference?.group!==false,detail:preference?.detail!==false,shown:key==='number'||preference?.shown!==false,width:Number.isFinite(chosen)?Math.min(420,Math.max(compact,Math.round(chosen))):width}];
  }));
}

export function loadOrderColumns(key=''){
  columnStorage='remobile.orders.columns.v4.'+key;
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
      ||filter==='waiting'&&o.status==='waiting'||filter==='due'&&activeOrderDue(s,o)>0
      ||filter==='ready'&&o.status==='ready'||filter==='issued'&&o.status==='issued'
      ||filter==='cancelled'&&withoutRepair(o)||filter==='active'&&ACTIVE.includes(o.status)||filter==='closed'&&isClosed(o);
    return matchesStatus&&(!u.master||o.master===u.master)&&(!u.location||o.location===u.location)
      &&matchOrder(o,u);
  });
}

export const stageButton=o=>`<button class="stage-trigger stage-${STATUS[o.status].tone}" type="button" data-action="status-menu" data-id="${e(o.id)}" aria-label="Статус заказа ${e(o.number)}: ${e(STATUS[o.status].label)}" aria-haspopup="menu" aria-expanded="false"><span>${e(STATUS[o.status].label)}</span>${deskIcon('down')}</button>`;

export function stageMenu(o){
  const allowed=TRANSITIONS[o.status]||[],current=o.status==='diagnostics'?'new':o.status;
  const choices=STAGE_OPTIONS.map(key=>`<button type="button" role="menuitem" class="stage-menu-item" data-action="choose-status" data-id="${e(o.id)}" data-status="${key}" ${(!allowed.includes(key)||key===current)?'disabled':''}><span class="stage-label stage-${STATUS[key].tone}">${e(STATUS[key].label)}</span>${key===current?deskIcon('check'):''}</button>`).join('');
  const issue=o.status==='ready'?`<div class="stage-menu-divider"></div><button type="button" role="menuitem" class="stage-menu-item" data-action="choose-status" data-id="${e(o.id)}" data-status="issued"><span>Выдать и рассчитать</span>${deskIcon('arrow')}</button>`:'';
  return `<div class="stage-menu-heading">Этап заказа № ${e(o.number)}</div>${choices}${issue}`;
}

function orderRow(s,o,shownColumns,u,mobile=''){
  const {selectedOrderId:selectedId,orderColumns:preferences,q}=u;
  const highlight=value=>emphasize(value,q);
  const phone=String(o.phone||'').split(/[;,/\n]+|\s+(?=\+\d)/u).map(value=>value.trim()).filter(Boolean)
    .map(value=>`<small class="order-cell-meta">${highlight(value)}</small>`).join('');
  const digits=String(o.phone||'').replace(/\D/g,''),clientKey=digits.length>=7?digits:'order:'+o.id;
  const contact=o.phone&&!o.deletedAt?`<button class="desk-contact-icon" data-action="client" data-key="${e(clientKey)}" aria-label="Открыть клиента заказа ${e(o.number)}" title="Открыть клиента">${deskIcon('person')}</button>`:'';
  const clientLabel=!o.deletedAt&&o.customer?`<button class="order-client desk-client-link" data-action="client" data-key="${e(clientKey)}">${highlight(o.customer)}</button>`:e(o.customer)||dash;
  const device=o.device===o.deviceType?'':o.device,amountPaid=paid(s,o.id);
  const due=dueFor(s,o),confirmed=o.priceConfirmed!==false;
  const balance=!confirmed||o.deletedAt||isClosed(o)||!amountPaid?'':due===0?(preferences?.amount?.detail===false?'Оплачено':''):(due<0?'Переплата ':'К оплате ')+formatAmount(Math.abs(due));
  const cell={
    number:`<div class="desk-order-number"><button class="order-link" data-action="order" data-id="${e(o.id)}" aria-label="Открыть заказ ${e(o.number)}">${highlight(o.number)}</button>${o.urgent?'<span class="urgent" aria-label="Срочный" title="Срочный заказ">!</span>':''}${contact}</div>`,
    status:o.deletedAt?'<span class="stage-label stage-gray">Удалён</span>':isClosed(o)?`<span class="stage-label stage-${STATUS[o.status].tone}">${e(STATUS[o.status].label)}</span>`:stageButton(o),
    date:formatDate(o.createdAt)+deadline(o),
    kind:e(o.orderType)||dash,
    deviceType:e(o.deviceType)||dash,
    device:highlight(device)||dash,
    fault:highlight(o.fault)||dash,
    customer:clientLabel+(preferences?.customer?.detail===false?'':phone),
    master:o.master==='Не назначен'?dash:(highlight(o.master)||dash),
    amount:(o.priceConfirmed===false?dash:formatAmount(total(o)))+
      (amountPaid&&preferences?.amount?.detail!==false?`<small class="order-cell-meta order-paid">${confirmed?'Оплачено':'Аванс'} <span>${formatAmount(amountPaid)}</span></small>`:'')+
      (balance?`<small class="order-cell-meta order-balance">${balance}</small>`:''),
  };
  if(preferences?.kind?.shown&&preferences.kind.group)cell.number+='<small class="order-cell-meta order-nested">'+cell.kind+'</small>';
  if(preferences?.deviceType?.shown&&preferences.deviceType.group&&preferences?.device?.shown){
    cell.device=(device?cell.device:'')+'<small class="order-cell-meta order-nested">'+cell.deviceType+'</small>'+(device?'':'<span class="order-full-placeholder">'+dash+'</span>');
  }
  return `<tr role="row" data-action="order" data-id="${e(o.id)}" class="${o.id===selectedId?'selected':''}" tabindex="0" aria-label="Заказ ${e(o.number)}">
    ${shownColumns.map(([key,label])=>`<td role="cell" data-column="${key}" class="${cellClasses[key]||''}"${key==='amount'&&o.priceConfirmed===false&&!amountPaid?' aria-label="Стоимость не указана"':''}><span class="desk-cell-label" aria-hidden="true">${label}</span><div class="desk-cell-value">${cell[key]}</div></td>`).join('')}${mobile}</tr>`;
}

const ordered=preferences=>[...columns].sort(([a],[b])=>preferences[a].rank-preferences[b].rank);
export function moveOrderColumn(current,key,step){
  const list=ordered(current),index=list.findIndex(([k])=>k===key);
  if(!list[index]||!list[index+step])return current;
  list.splice(index+step,0,...list.splice(index,1));
  return changeOrderColumns(Object.fromEntries(list.map(([k],rank)=>[k,{...current[k],rank}])),key,{});
}

function columnMenu(preferences){
  return `<details class="columns-menu desk-column-menu"><summary class="icon-button ghost desk-icon-button" role="button" title="Настроить столбцы">${deskIcon('settings')}<span class="sr-only">Столбцы</span></summary>
    <div class="columns-editor"><strong>Столбцы на компьютере</strong>${ordered(preferences).map(([key,label,,compact],index)=>{
      const {shown,width}=preferences[key];
      return `<div class="column-setting"><label class="check-line"><input type="checkbox" data-order-column="${key}" ${shown?'checked':''} ${key==='number'?'disabled':''}>${label}</label>
        <input type="number" aria-label="Ширина столбца ${label}, пиксели" data-order-width="${key}" min="${compact}" max="420" value="${width}" ${shown?'':'disabled'}>
        ${[-1,1].map(step=>`<button type="button" class="link-button" aria-label="${label} ${step<0?'выше':'ниже'}" data-action="move-order-column" data-column-key="${key}" data-step="${step}" ${columns[index+step]?'':'disabled'}>${step<0?'↑':'↓'}</button>`).join('')}
        ${['kind','deviceType'].includes(key)?`<label class="check-line column-detail"><input type="checkbox" data-order-group="${key}" ${preferences[key].group?'checked':''}>${key==='kind'?'Под номером':'Под моделью'} в узком окне</label>`:''}
        ${['customer','amount'].includes(key)?`<label class="check-line column-detail"><input type="checkbox" data-order-detail="${key}" ${preferences[key].detail?'checked':''}>${key==='customer'?'Телефон':'Внесено'}</label>`:''}</div>`;
    }).join('')}${btn('reset-order-columns','Вернуть исходные столбцы','','')}</div></details>`;
}

export function ordersView(s,u){
  const baseRows=filteredOrders(s,{...u,status:'all'});
  const rows=u.status==='deleted'?filteredOrders(s,u):filteredOrders({...s,orders:baseRows},{status:u.status}),offset=Math.min(Number(u.orderOffset||0),Math.max(0,Math.ceil(rows.length/100)-1)*100);
  const shown=rows.slice(offset,offset+100),filter=u.status==='active'?'repair':u.status;
  const summaries=mobileOrders(s,u,shown);
  const preferences=u.orderColumns||normalizeColumns();
  const shownColumns=ordered(preferences).filter(([key])=>preferences[key].shown);
  const preferredWidth=shownColumns.reduce((sum,[key])=>sum+preferences[key].width,0);
  const compactWidth=shownColumns.reduce((sum,[,,,compact])=>sum+compact,0);
  const totalWeight=shownColumns.reduce((sum,[key,,initial,,weight=0])=>sum+(preferences[key].width===initial?weight:0),0);
  const tabs=[
    ['all','Все заказы',0],
    ['ready','Готовые',baseRows.filter(o=>o.status==='ready').length],
    ['issued','Выданные',0],
    ['repair','В работе',baseRows.filter(o=>WORKING.includes(o.status)).length],
    ['cancelled','Без ремонта',0],
  ];
  if(filter==='waiting')tabs.push(['waiting','Ожидают запчасти',0]);
  if(filter==='due')tabs.push(['due','К получению',0]);
  if(s.deletedOrders?.length)tabs.push(['deleted','Удалённые',s.deletedOrders.length]);
  const archiveStatus=u.archiveReady?'':u.archiveError||'Загружаем историю заказов…';
  const header=`<div class="orders-titlebar">
    <h1>Заказы</h1><p class="order-archive-status" role="status">${e(archiveStatus)}</p>${btn('export-orders',deskIcon('export')+'Экспорт','','ghost')}</div>`;
  const toolbar=`<div class="orders-tools">${btn('intake',deskIcon('plus')+'Создать','','primary')}
    <div class="search-field desk-search">${deskIcon('search')}<input id="main-search" type="search" aria-label="Поиск" value="${e(u.q)}" placeholder="Номер, клиент, модель" autocomplete="off">
      <button type="button" class="icon-button ghost desk-icon-button desk-search-clear" data-action="clear-order-search" aria-label="Очистить поле поиска">${deskIcon('close')}</button></div>
    <div class="orders-tabs" data-order-tabs role="tablist" aria-label="Списки заказов">${tabs.map(([key,label,count])=>`<button type="button" role="tab" aria-selected="${filter===key}" data-action="status-filter" ${key==='repair'?'title="'+groupName+'"':''} data-status="${key}" class="orders-tab ${filter===key?'selected':''}">${label}${['ready','repair','deleted'].includes(key)?` <span class="desk-tab-count">${count}</span>`:''}<span class="desk-tab-indicator" aria-hidden="true"></span></button>`).join('')}</div>
    <button type="button" id="orders-filter-toggle" class="btn ghost desk-filter" data-action="order-filters" aria-expanded="${!!u.showFilters}">${deskIcon('filter')}Фильтры${[u.stage,u.master,u.location,u.overdue].filter(Boolean).length?' · '+[u.stage,u.master,u.location,u.overdue].filter(Boolean).length:''}</button>
    ${columnMenu(preferences)}</div>`;
  const filters=orderFilters(s,u);
  const tablet=columns.every(([key],i)=>shownColumns[i]?.[0]===key)&&preferences.kind.group&&preferences.deviceType.group;
  const body=shown.length?`<div class="table-scroll orders-scroll"><table class="orders-table${tablet?' tablet-queue':''}${preferences.kind.group?' group-kind':''}${preferences.deviceType.group&&preferences.device.shown?' group-device':''}" role="table">
    <colgroup>${shownColumns.map(([key,,initial,compact,weight=0])=>{
      const {width}=preferences[key];
      const flexible=width-compact;
      // Use available space for preferred widths first, then distribute extra space to long fields.
      const fit=flexible?` + clamp(0px, (100cqw - ${compactWidth}px) * ${flexible/(preferredWidth-compactWidth)}, ${flexible}px)`:'';
      const grow=width===initial&&weight?` + max(0px, (100cqw - ${preferredWidth}px) * ${weight/totalWeight})`:'';
      return `<col data-heading="${key}" style="width:calc(${compact}px${fit}${grow})">`;
    }).join('')}</colgroup>
    <thead role="rowgroup"><tr role="row">${shownColumns.map(([key,title])=>`<th role="columnheader" data-heading="${key}" scope="col"${key==='amount'?' class="money"':''}>${title}</th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${shown.map((o,i)=>orderRow(s,o,shownColumns,u,summaries[i])).join('')}</tbody></table></div>`
    :!u.archiveReady&&(['all','issued','cancelled'].includes(filter)||u.q)
      ?`<div class="panel-body desk-table-notice" aria-busy="${!u.archiveError}">${e(archiveStatus)}${u.archiveError?btn('refresh','Повторить','',''):''}</div>`
      :empty(u.q||u.master||u.location||u.stage||u.overdue?'Ничего не найдено':'Заказов в этом списке нет',u.q||u.master||u.location||u.stage||u.overdue?'Измените поиск или фильтр.':'',u.q?btn('clear-order-search','Очистить поиск','',''):'');
  const pagination=`<div class="orders-footer"><span>Показано <b>${rows.length?offset+1:0}–${offset+shown.length}</b> из ${rows.length}</span><div>${offset?btn('orders-page','←',`data-offset="${offset-100}"`,'sm'):''}${offset+100<rows.length?btn('orders-page','→',`data-offset="${offset+100}"`,'sm'):''}</div></div>`;
  return `<section class="orders-workspace">${header}${toolbar}${filters}
    <div class="desk-orders-results"><section class="orders-panel">${body}${pagination}</section></div></section>`;
}
