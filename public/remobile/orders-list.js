import {adaptiveMatch} from './adaptive-search.js';
import {STATUS,ACTIVE,WORKING,STAGE_OPTIONS,TRANSITIONS,total,paid,isClosed,rub} from './shared.js';
import {e,icon,btn,date,empty} from './ui-utils.js';

const withoutRepair=o=>['cancelled','lost'].includes(o.status);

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

export const stageButton=o=>`<button class="stage-trigger stage-${STATUS[o.status].tone}" type="button" data-action="status-menu" data-id="${e(o.id)}" aria-label="Статус заказа ${e(o.number)}: ${e(STATUS[o.status].label)}" aria-haspopup="menu" aria-expanded="false">${e(STATUS[o.status].label)}${icon('down','sm')}</button>`;

export function stageMenu(o){
  const allowed=TRANSITIONS[o.status]||[],current=o.status==='diagnostics'?'new':o.status;
  const choices=STAGE_OPTIONS.map(key=>`<button type="button" role="menuitem" class="stage-menu-item" data-action="choose-status" data-id="${e(o.id)}" data-status="${key}" ${(!allowed.includes(key)||key===current)?'disabled':''}><span class="stage-label stage-${STATUS[key].tone}">${e(STATUS[key].label)}</span>${key===current?icon('check','sm'):''}</button>`).join('');
  const issue=o.status==='ready'?`<div class="stage-menu-divider"></div><button type="button" role="menuitem" class="stage-menu-item" data-action="choose-status" data-id="${e(o.id)}" data-status="issued"><span>Выдать и рассчитать</span>${icon('arrow','sm')}</button>`:'';
  return `<div class="stage-menu-heading">Этап заказа № ${e(o.number)}</div>${choices}${issue}`;
}

function orderRow(s,o){
  const phone=o.phone?`<small class="order-cell-meta">${e(o.phone)}</small>`:'';
  const device=o.device===o.deviceType?'':o.device,amountPaid=paid(s,o.id);
  return `<tr data-action="order" data-id="${e(o.id)}" tabindex="0" aria-label="Заказ ${e(o.number)}">
    <td><button class="order-link" data-action="order" data-id="${e(o.id)}" aria-label="Открыть заказ ${e(o.number)}">${e(o.number)}</button>${o.urgent?'<span class="urgent" aria-label="Срочный">⚡</span>':''}</td>
    <td>${o.deletedAt?'<span class="stage-label stage-gray">Удалён</span>':isClosed(o)?`<span class="stage-label stage-${STATUS[o.status].tone}">${e(STATUS[o.status].label)}</span>`:stageButton(o)}</td>
    <td class="orders-date">${date(o.createdAt,true)}</td>
    <td>${e(o.orderType||'—')}</td>
    <td>${e(o.deviceType||'—')}</td>
    <td><span class="order-device" title="${e(device)}">${e(device||'—')}</span></td>
    <td><span class="order-fault" title="${e(o.fault)}">${e(o.fault||'—')}</span></td>
    <td><span class="order-client">${e(o.customer)}</span>${phone}</td>
    <td><span class="order-master">${e(o.master||'—')}</span></td>
    <td class="money">${o.priceConfirmed===false?'—':rub(total(o))}${amountPaid?`<small class="order-cell-meta">Оплачено ${rub(amountPaid)}</small>`:''}</td></tr>`;
}

export function ordersView(s,u){
  const rows=filteredOrders(s,u),offset=Math.min(Number(u.orderOffset||0),Math.max(0,Math.ceil(rows.length/100)-1)*100);
  const shown=rows.slice(offset,offset+100),filter=u.status==='active'?'repair':u.status;
  const tabs=[
    ['all','Все заказы',0],
    ['ready','Готовые',s.orders.filter(o=>o.status==='ready').length],
    ['issued','Выданные',0],
    ['repair','В работе',s.orders.filter(o=>WORKING.includes(o.status)).length],
    ['cancelled','Без ремонта',0],
  ];
  if(s.deletedOrders?.length)tabs.push(['deleted','Удалённые',s.deletedOrders.length]);
  const archiveStatus=u.archiveReady?'':u.archiveError||'Загружаем историю заказов…';
  const header=`<div class="orders-titlebar"><h1>Заказы</h1><p class="order-archive-status small muted" role="status">${e(archiveStatus)}</p>${btn('export-orders',icon('export')+'Экспорт','','sm ghost')}</div>`;
  const toolbar=`<div class="orders-tools">${btn('intake',icon('plus')+'Создать','','primary sm')}
    <div class="search-field">${icon('search')}<input id="main-search" aria-label="Поиск" value="${e(u.q)}" placeholder="Поиск…" autocomplete="off"></div>
    <div class="orders-tabs" role="tablist" aria-label="Списки заказов">${tabs.map(([key,label,count])=>`<button type="button" role="tab" aria-selected="${filter===key}" data-action="status-filter" data-status="${key}" class="orders-tab ${filter===key?'selected':''}">${label}${count?` <span>${count}</span>`:''}</button>`).join('')}</div>
    <button type="button" class="btn ghost sm ${u.showFilters?'filter-selected':''}" data-action="order-filters" aria-expanded="${!!u.showFilters}">${icon('settings')}Фильтры</button></div>`;
  const filters=u.showFilters?`<div class="orders-extra-filters"><label>Мастер <select id="master-filter" aria-label="Фильтр по мастеру"><option value="">Все мастера</option>${s.settings.employees.map(master=>`<option ${u.master===master?'selected':''} value="${e(master)}">${e(master)}</option>`).join('')}</select></label><label>Локация <select id="location-filter" aria-label="Локация заказов"><option value="">Все локации</option>${[...new Set(s.orders.map(o=>o.location).filter(Boolean))].map(location=>`<option value="${e(location)}" ${u.location===location?'selected':''}>${e(location)}</option>`).join('')}</select></label></div>`:'';
  const columns=['Заказ','Статус','Дата приёма','Тип заказа','Тип устройства','Устройство','Неисправность','Клиент','Мастер','Сумма'];
  const body=shown.length?`<div class="table-scroll orders-scroll"><table class="orders-table"><thead><tr>${columns.map(title=>`<th scope="col">${title}</th>`).join('')}</tr></thead>
    <tbody>${shown.map(o=>orderRow(s,o)).join('')}</tbody></table></div>`
    :!u.archiveReady&&(['all','issued','cancelled'].includes(filter)||u.q)
      ?`<div class="panel-body" aria-busy="${!u.archiveError}">${e(archiveStatus)}</div>`
      :empty(u.q||u.master||u.location?'Ничего не найдено':'Заказов в этом списке нет',u.q||u.master||u.location?'Измените поиск или фильтр.':'');
  const pagination=`<div class="orders-footer"><span>Показано <b>${rows.length?offset+1:0}–${offset+shown.length}</b> из ${rows.length}</span><div>${offset?btn('orders-page','←',`data-offset="${offset-100}"`,'sm'):''}${offset+100<rows.length?btn('orders-page','→',`data-offset="${offset+100}"`,'sm'):''}</div></div>`;
  return `<section class="orders-workspace">${header}${toolbar}${filters}
    <section class="panel orders-panel">${body}${pagination}</section></section>`;
}
