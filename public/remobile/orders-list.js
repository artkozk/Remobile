import {mobileOrders} from './mobile-orders.js';
import {canManagePortal,feedbackButton} from './portal-staff.js';
import {columns,normalizeColumns,ordered,columnMenu,nestedFields,additionalFields,columnLayout} from './order-columns.js';
export {loadOrderColumns,changeOrderColumns,moveOrderColumn} from './order-columns.js';
import {matchOrder,emphasize,orderFilters,groupName} from './order-filter.js';
import {STATUS,ACTIVE,WORKING,STAGE_OPTIONS,TRANSITIONS,total,paid,isClosed,dueFor} from './shared.js';
import {e,btn,empty,icon,dueView} from './ui-utils.js';
const deskIcon=name=>icon(name,'desk-icon');

const withoutRepair=o=>['cancelled','lost'].includes(o.status);
const cellClasses={date:'desk-order-date',fault:'fault-cell',customer:'client-cell',master:'desk-order-master',amount:'money'};
const deskDate=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
const deskMoney=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2,trailingZeroDisplay:'stripIfInteger'});
const dash='<span class="desk-empty-value">—</span>';

function formatDate(value){
  if(!value||!Number.isFinite(Date.parse(value)))return dash;
  const [date,time]=deskDate.format(new Date(value)).split(', ');
  return `<time datetime="${e(value)}"><span>${e(date)}</span> <span class="desk-order-time">${e(time)}</span></time>`;
}
const formatAmount=kopecks=>deskMoney.format(kopecks/100).replace(/[\u00a0\u202f]/g,' ');

function deadline(o){
  const text=dueView(o);
  return text?`<small class="order-cell-meta order-deadline">${text}</small>`:'';
}

export const activeOrderDue=(s,o)=>ACTIVE.includes(o.status)&&o.priceConfirmed!==false?Math.max(0,dueFor(s,o)):0;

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

function orderRow(s,o,shownColumns,u,mobile='',nested={}){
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
    date:formatDate(o.createdAt),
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
  // The promise belongs to the repair, never to the time of intake. The
  // order number is always visible even when the status column is hidden.
  cell[preferences?.status?.shown===false?'number':'status']+=deadline(o);
  if(preferences?.kind?.shown&&preferences.kind.group)cell.number+='<small class="order-cell-meta order-nested">'+cell.kind+'</small>';
  if(preferences?.deviceType?.shown&&preferences.deviceType.group&&preferences?.device?.shown){
    cell.device=(device?cell.device:'')+'<small class="order-cell-meta order-nested">'+cell.deviceType+'</small>'+(device?'':'<span class="order-full-placeholder">'+dash+'</span>');
  }
  for(const [parent,children] of Object.entries(nested)){
    if(parent==='device'&&!device&&children.includes('deviceType'))cell.device='';
    cell[parent]+=additionalFields(cell,children);
  }
  return `<tr role="row" data-action="order" data-id="${e(o.id)}" class="${o.id===selectedId?'selected':''}" tabindex="0" aria-label="Заказ ${e(o.number)}">
    ${shownColumns.map(([key,label])=>`<td role="cell" data-column="${key}" class="${cellClasses[key]||''}"${key==='amount'&&o.priceConfirmed===false&&!amountPaid?' aria-label="Стоимость не указана"':''}><span class="desk-cell-label" aria-hidden="true">${label}</span><div class="desk-cell-value">${cell[key]}</div></td>`).join('')}${mobile}</tr>`;
}

// Count the same accessible, filtered rows as the list, before pagination.
// Diagnostics uses the same visible stage as a newly accepted device.
function stageTotals(rows){
  const counts=new Map();
  for(const order of rows){
    const key=order.status==='diagnostics'?'new':order.status;
    counts.set(key,(counts.get(key)||0)+1);
  }
  const labels={new:'Новые',repair:'В ремонте',ready:'Готовые',issued:'Выданные'};
  const items=Object.entries(STATUS).filter(([key])=>counts.has(key)).map(([key,{tone,label}])=>
    `<span class="desk-stage-total stage-${tone}">${e(labels[key]||label)} <b>${counts.get(key)}</b></span>`);
  return items.length>1?`<div class="desk-stage-totals" role="group" aria-label="По статусам в этом списке">${items.join('')}</div>`:'';
}

export function ordersView(s,u){
  const baseRows=filteredOrders(s,{...u,status:'all'});
  const rows=u.status==='deleted'?filteredOrders(s,u):filteredOrders({...s,orders:baseRows},{status:u.status}),offset=Math.min(Number(u.orderOffset||0),Math.max(0,Math.ceil(rows.length/100)-1)*100);
  const shown=rows.slice(offset,offset+100),filter=u.status==='active'?'repair':u.status;
  const summaries=mobileOrders(s,u,shown);
  const preferences=columnLayout(u.orderColumns||normalizeColumns());
  const nested=nestedFields(preferences);
  const shownColumns=ordered(preferences).filter(([key])=>preferences[key].shown&&!preferences[key].parent);
  const preferredWidth=shownColumns.reduce((sum,[key])=>sum+preferences[key].width,0);
  const compactWidth=shownColumns.reduce((sum,[,,,compact])=>sum+compact,0);
  const totalWeight=shownColumns.reduce((sum,[key,,initial,,weight=0])=>sum+(preferences[key].width===initial?weight:0),0);
  // A formatted intake timestamp has a bounded width. Give only its spare
  // space to the model, and leave manually resized or grouped columns alone.
  const dateColumn=shownColumns.find(([key])=>key==='date');
  const deviceColumn=shownColumns.find(([key])=>key==='device');
  const shareSpace=dateColumn&&deviceColumn&&preferences.date.width===dateColumn[2]&&preferences.device.width===deviceColumn[2];
  const available='100cqw - var(--column-rail, 0px)';
  const fitWidth=flexible=>`clamp(0px, (${available} - ${compactWidth}px) * ${flexible/(preferredWidth-compactWidth)}, ${flexible}px)`;
  const spare=shareSpace?`var(--grouped-date-space, min(14px, ${fitWidth(dateColumn[2]-dateColumn[3])}))`:'';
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
    <h1>Заказы</h1><p class="order-archive-status" role="status">${e(archiveStatus)}</p>${canManagePortal(u.session,u.mode)?feedbackButton():''}${btn('export-orders',deskIcon('export')+'Экспорт','','ghost')}</div>`;
  const toolbar=`<div class="orders-tools">${btn('intake',deskIcon('plus')+'Создать','',u.showFilters&&u.presetEditor?'':'primary')}
    <div class="search-field desk-search"${u.lookup?' data-lookup="true"':''}>${deskIcon('search')}<input id="main-search" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-label="Поиск" value="${e(u.q)}" placeholder="Поиск..." title="Номер, клиент, телефон, устройство, серийный номер, работа или деталь" autocomplete="off">
      <button type="button" class="icon-button ghost desk-icon-button desk-search-clear" data-action="clear-order-search" aria-label="Очистить поле поиска">${deskIcon('close')}</button></div>
    <div class="orders-tabs" data-order-tabs role="tablist" aria-label="Списки заказов">${tabs.map(([key,label,count])=>`<button type="button" role="tab" aria-selected="${filter===key}" data-action="status-filter" ${key==='repair'?'title="'+groupName+'"':''} data-status="${key}" class="orders-tab ${filter===key?'selected':''}"><span class="orders-tab-name" data-name="${e(label)}">${label}</span>${['ready','repair','deleted'].includes(key)?` <span class="desk-tab-count">${count}</span>`:''}<span class="desk-tab-indicator" aria-hidden="true"></span></button>`).join('')}</div>
    <button type="button" id="orders-filter-toggle" class="btn ghost desk-filter" data-action="order-filters" aria-expanded="${!!u.showFilters}">${deskIcon('filter')}Фильтры${[u.stage,u.master,u.location,u.overdue].filter(Boolean).length?' · '+[u.stage,u.master,u.location,u.overdue].filter(Boolean).length:''}</button>
    ${columnMenu(preferences)}</div>`;
  const filters=orderFilters(s,u);
  const tablet=columns.every(([key],i)=>shownColumns[i]?.[0]===key)&&preferences.kind.group&&preferences.deviceType.group;
  const body=shown.length?`<div class="table-scroll orders-scroll"><table class="orders-table${tablet?' tablet-queue':''}${preferences.kind.group?' group-kind':''}${preferences.deviceType.group&&preferences.device.shown?' group-device':''}" role="table">
    <colgroup>${shownColumns.map(([key,,initial,compact,weight=0])=>{
      const {width}=preferences[key];
      const flexible=width-compact;
      // Use available space for preferred widths first, then distribute extra space to long fields.
      const fit=flexible?' + '+fitWidth(flexible):'';
      const adjust=spare&&key==='device'?' + '+spare:spare&&key==='date'?' - '+spare:'';
      const grow=width===initial&&weight?` + max(0px, (${available} - ${preferredWidth}px) * ${weight/totalWeight})`:'';
      const rail=key===shownColumns.at(-1)[0]?' + var(--column-rail, 0px)':'';
      return `<col data-heading="${key}" style="width:calc(${compact}px${fit}${adjust}${grow}${rail})">`;
    }).join('')}</colgroup>
    <thead role="rowgroup"><tr role="row">${shownColumns.map(([key,title])=>`<th role="columnheader" data-heading="${key}" scope="col"${key==='amount'?' class="money"':''}>${title}</th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${shown.map((o,i)=>orderRow(s,o,shownColumns,u,summaries[i],nested)).join('')}</tbody></table></div>`
    :!u.archiveReady&&(['all','issued','cancelled'].includes(filter)||u.q)
      ?`<div class="panel-body desk-table-notice" aria-busy="${!u.archiveError}">${e(archiveStatus)}${u.archiveError?btn('refresh','Повторить','',''):''}</div>`
      :empty(u.q||u.master||u.location||u.stage||u.overdue?'Ничего не найдено':'Заказов в этом списке нет',u.q||u.master||u.location||u.stage||u.overdue?'Измените поиск или фильтр.':'',u.q?btn('clear-order-search','Очистить поиск','',''):'');
  const summary=rows.length>100?`Показано <b>${offset+1}–${offset+shown.length}</b> из ${rows.length}`:`Всего заказов <b>${rows.length}</b>`;
  const pagination=`<div class="orders-footer"><span>${summary}</span>${filter==='deleted'?'':stageTotals(rows)}<div class="orders-pages">${offset?btn('orders-page','←',`data-offset="${offset-100}" aria-label="Предыдущие заказы"`,'sm'):''}${offset+100<rows.length?btn('orders-page','→',`data-offset="${offset+100}" aria-label="Следующие заказы"`,'sm'):''}</div></div>`;
  return `<section class="orders-workspace">${header}<div class="orders-controls">${toolbar}${filters}</div>
    <div class="desk-orders-results"><section class="orders-panel">${body}${pagination}</section></div></section>`;
}
