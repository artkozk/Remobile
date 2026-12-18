import {transferSection} from './transfer.js';
import {groupedClients,phoneKey} from './transfer-data.js';
import {salesView} from './sales-ui.js';
import {currentMonthOverview,financeView,reportsView} from './reports.js';
import {modelCatalog} from './repair-flow.js';
import {payrollView} from './payroll.js';
import {purchasesView} from './purchases-ui.js';
import {launchSection} from './launch.js';
import {adaptiveMatch} from './adaptive-search.js';
import {archiveView} from './legacy-ui.js';
import {ordersView,filteredOrders,activeOrderDue} from './orders-list.js';
import {ACTIVE,paid,available,reserved,norm,purchaseTotal,purchasePaid,rub} from './shared.js';
import {e,icon,btn,badge,date,search,empty,pageHeading,stat,field,input,countLabel} from './ui-utils.js';

export {ordersView,filteredOrders};
export const orderAttrs=id=>`data-id="${e(id)}"`;

const stockTabs=[['stock','Остатки'],['movements','Движения']];
const movementNames={
  receipt:'Поступление',installation:'Установка','installation-reversal':'Возврат в резерв',
  writeoff:'Списание',sale:'Продажа',sale_return:'Возврат продажи',
};

function stockTable(s,rows){
  if(!rows.length)return empty('Запчасти не найдены','Проверьте поиск и фильтр остатка.');
  return `<div class="table-scroll stock-scroll"><table><thead><tr><th>Деталь / артикул</th><th>Расположение</th>
    <th class="numeric">Остаток</th><th class="numeric">Резерв</th><th class="numeric">Доступно</th>
    <th class="money">Закупка</th><th class="money">Для клиента</th><th><span class="sr-only">Действия</span></th></tr></thead>
    <tbody>${rows.map(p=>{
      const free=available(s,p);
      return `<tr data-action="stock-detail" ${orderAttrs(p.id)}><td><span class="cell-title">${e(p.name)}</span><small class="cell-sub">${e([p.sku,p.model].filter(Boolean).join(' · '))}</small></td>
        <td>${e(p.location)}</td><td class="numeric">${p.quantity}</td><td class="numeric">${reserved(s,p.id)||'—'}</td>
        <td class="numeric">${free<=p.minStock?badge(free,'orange'):free}</td><td class="money">${rub(p.unitCost)}</td>
        <td class="money">${rub(p.saleKopeks)}</td><td>${btn('stock-detail','Открыть',orderAttrs(p.id),'sm ghost')}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}

function movementTable(rows){
  if(!rows.length)return empty('Движения не найдены','Поступления, установки и списания появятся здесь.');
  return `<div class="table-scroll stock-scroll"><table><thead><tr><th>Дата</th><th>Деталь</th><th>Операция</th>
    <th class="numeric">Количество</th><th>Основание</th></tr></thead><tbody>${rows.map(m=>`<tr>
      <td>${date(m.at,true)}</td><td>${e(m.name)}<small class="cell-sub">${e(m.sku)}</small></td><td>${e(movementNames[m.kind]||m.kind)}</td>
      <td class="numeric ${m.delta>0?'positive':'negative'}">${m.delta>0?'+':''}${m.delta} шт.</td><td>${e(m.reason)}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

export function stockView(s,u){
  const withParts={orders:s.orders.filter(o=>o.parts?.length)};
  const rows=s.stock.filter(p=>adaptiveMatch(u.q,[p.name,p.model,p.sku].join(' '),{protectModel:true})&&(!u.low||available(withParts,p)<=p.minStock));
  const movements=s.movements.filter(m=>norm([m.name,m.sku,m.reason].join(' ')).includes(norm(u.q)));
  const totals=s.stock.reduce((result,p)=>{
    const held=reserved(withParts,p.id);
    result.value+=p.unitCost*p.quantity;
    result.held+=held;
    result.free+=p.quantity-held;
    if(p.quantity-held<=p.minStock)result.low++;
    return result;
  },{value:0,held:0,free:0,low:0});
  const actions=btn('stock-intake',icon('plus')+'Добавить поступление','','primary')+btn('export-stock',icon('export')+'Экспорт');
  return pageHeading('Склад','',actions)+`<section class="inventory-page">
    <div class="table-toolbar">${search(u.q,'Деталь, модель, артикул')}<div class="tabs" aria-label="Разделы склада">
    ${stockTabs.map(([key,label])=>`<button class="tab ${u.stockTab===key?'active':''}" data-action="stock-tab" data-tab="${key}" aria-pressed="${u.stockTab===key}">${label}<span>${key==='stock'?s.stock.length:s.movements.length}</span></button>`).join('')}</div>
    <label class="check-line"><input id="low-filter" type="checkbox" ${u.low?'checked':''}>Низкий остаток</label></div>
    ${u.stockTab==='movements'?movementTable(movements):s.stock.length?stockTable(withParts,rows):empty('Склад пока пуст','Добавьте поступление или примите поставку.')}
    <dl class="stats-grid stock-summary">${stat('Стоимость остатков',rub(totals.value),'По закупочной цене')}${stat('Свободно',totals.free+' шт.')}
    ${stat('В резерве',totals.held+' шт.')}${stat('Требуют пополнения',totals.low)}</dl></section>`;
}

export function partsView(s,u){
  return pageHeading('Стоимость ремонта','',btn('catalog-import',icon('upload')+'Загрузить прайс'))+
    `<section class="quote-workspace"><div class="table-toolbar">${search(u.q,'Модель устройства',true)}</div>
      <div id="parts-model">${modelCatalog(s,u.q,u.detailSearch||'',u)}</div></section>`;
}

export function clientGroups(s){return groupedClients(s);}

export function clientsView(s,u){
  const digits=String(u.q||'').replace(/\D/g,'');
  const rows=clientGroups(s).filter(c=>norm(c.name+' '+c.phone).includes(norm(u.q))||
    (digits&&!/[\p{L}]/u.test(u.q)&&phoneKey(c.phone).includes(phoneKey(digits)||digits)));
  return pageHeading('Клиенты','')+`<div class="table-toolbar">${search(u.q,'Имя или телефон')}<span class="small muted">Найдено: ${rows.length}</span></div>
    ${rows.length?`<div class="table-scroll"><table><thead><tr><th>Клиент</th><th>Телефон</th><th class="numeric">Ремонтов</th>
      <th class="money">Оплачено</th><th>Последнее обращение</th></tr></thead><tbody>${rows.map(c=>`<tr data-action="client" data-key="${e(c.key)}">
      <td>${btn('client',e(c.name),`data-key="${e(c.key)}"`,'sm ghost')}</td><td>${e(c.phone||'—')}</td><td class="numeric">${c.orders.length}</td>
      <td class="money">${rub(c.orders.reduce((n,o)=>n+paid(s,o.id),0))}</td><td>${c.orders.length?date(c.orders[0].createdAt):'—'}</td></tr>`).join('')}</tbody></table></div>`
      :empty('Клиенты не найдены','Клиенты добавляются при приёмке устройства.')}`;
}

function integrations(session,mode){
  const owner=session?.role==='owner'&&mode==='real';
  const rows=[
    ['Smart48','Поиск запчастей, наличие и импорт прайса','Отправка заказов'],
    ['Liberty Parts','Публичный поиск и корзина закупок','Личный кабинет'],
    ['LiveSklad','История из выгрузок XLSX','Синхронизация'],
  ];
  return `<div class="table-scroll"><table><thead><tr><th>Источник</th><th>Доступно</th><th>Требует подключения</th></tr></thead>
    <tbody>${rows.map(([name,available,requires])=>`<tr><td>${e(name)}</td>
      <td>${owner&&name==='Smart48'?`<div id="smart48-status">
        <div role="status" aria-live="polite">Загружаем статус…</div>
        <button type="button" class="btn sm" disabled>Проверить Smart48</button>
      </div>`:e(available)}</td><td>${e(requires)}</td></tr>`).join('')}</tbody></table></div>`;
}

export function settingsView(s,u={}){
  const cfg=s.settings;
  const management=!u.session||['owner','admin'].includes(u.session.role);
  return pageHeading('Настройки','',btn('help',icon('help','sm')+'Как провести смену','data-shift-help'))+`
    ${management?transferSection()+'<div id="staff-panel"></div>':''}
    <form id="settings-form" class="settings-layout">
    <section class="settings-section"><h2>Документы</h2><div class="form-grid">${field('Срок гарантии',input('warrantyText',cfg.warrantyText||'','text','maxlength="200"'))}
      ${field('Условия гарантии',`<textarea name="warrantyTerms" maxlength="4000">${e(cfg.warrantyTerms||'')}</textarea>`)}
      ${field('Условия приёма',`<textarea name="intakeTerms" maxlength="4000">${e(cfg.intakeTerms||'')}</textarea>`,true)}</div></section>
    <section class="settings-section"><h2>Сервисный центр</h2><div class="form-grid">${field('Название',input('name',cfg.name,'text','required maxlength="100"'))}
      ${field('Город',input('city',cfg.city,'text','required maxlength="100"'))}
      ${field('Адрес для печатной квитанции',input('address',cfg.address),true)}${field('Телефон сервиса',input('phone',cfg.phone),true)}</div></section>
    <section class="settings-section"><h2>Рабочий процесс</h2><div class="form-grid">${field('Мастера через запятую',input('employees',(cfg.manualEmployees||cfg.employees).join(', '),'text','required'),true)}
      ${field('Работы по умолчанию, ₽',input('defaultLabor',cfg.defaultLabor/100,'number','required min="0" step="0.01"'))}</div></section>
    <div class="settings-footer"><div class="form-error" role="alert"></div><button class="btn primary" type="submit">Сохранить настройки</button></div></form>
    <section class="panel settings-layout spaced"><div class="panel-heading"><h2>Подключения</h2></div>${integrations(u.session,u.mode||'real')}</section>${launchSection(s,u.mode||'real')}`;
}

function readyOrders(orders){
  if(!orders.length)return empty('Готовых заказов пока нет','');
  return `<div class="table-scroll overview-table"><table><thead><tr><th>Заказ</th><th>Устройство</th><th>Клиент</th><th><span class="sr-only">Действия</span></th></tr></thead>
    <tbody>${orders.slice(0,6).map(o=>`<tr><td>${e(o.number)}</td><td>${e(o.device)}</td><td>${e(o.customer)}</td><td>${btn('order','Открыть',orderAttrs(o.id),'sm ghost')}</td></tr>`).join('')}</tbody></table></div>`;
}

function orderMetric(status,label,value,detail=''){
  return `<button type="button" class="stat-card order-metric" data-action="nav" data-page="orders" data-order-status="${status}">
    <span class="stat-label">${e(label)}${icon('arrow')}</span><span class="stat-value money">${e(value)}</span>
    ${detail?`<span class="stat-sub">${e(detail)}</span>`:''}</button>`;
}

export function overviewView(s,u){
  const active=s.orders.filter(o=>ACTIVE.includes(o.status)),ready=filteredOrders(s,{status:'ready'});
  const due=active.reduce((n,o)=>n+activeOrderDue(s,o),0);
  const supplyDue=s.purchases.filter(b=>['ordered','partial','received'].includes(b.status)).reduce((n,b)=>n+purchaseTotal(b)-purchasePaid(s,b.id),0);
  return `<div class="overview-layout">`+pageHeading('Рабочий стол','',btn('intake',icon('plus')+'Принять устройство','','primary'))+currentMonthOverview(u)+`
    <section class="panel"><div class="panel-heading"><h2>Актуальные заказы</h2></div><div class="stats-grid">
      ${orderMetric('repair','В работе',filteredOrders(s,{status:'repair'}).length,'Включая ожидание запчастей')}
      ${orderMetric('waiting','Ожидают запчасти',filteredOrders(s,{status:'waiting'}).length)}
      ${orderMetric('ready','Готовы к выдаче',ready.length)}
      ${orderMetric('due','К получению',rub(due),'Остаток оплаты активных заказов')}</div></section>
    <div class="overview-work"><section class="panel"><div class="panel-heading"><h2>Готовы к выдаче</h2></div>${readyOrders(ready)}</section>
    <div class="overview-side"><section class="panel"><div class="panel-heading"><h2>Загрузка мастеров</h2></div><div class="panel-body surface-card">
      ${s.settings.employees.map(master=>`<div class="summary-row"><span>${e(master)}</span><strong>${countLabel(active.filter(o=>o.master===master).length,'заказ','заказа','заказов')}</strong></div>`).join('')}
      </div></section><section class="panel"><div class="panel-heading"><h2>К оплате поставщикам</h2></div>
      <div class="panel-body surface-card overview-supplier"><strong class="money">${rub(supplyDue)}</strong>
      ${btn('nav','Открыть закупки','data-page="purchases"','sm ghost')}</div></section></div></div>
    <section class="panel overview-activity"><div class="panel-heading"><h2>Последние действия</h2>${btn('activity','Вся история','','sm')}</div>
      ${s.activity.length?`<ul class="overview-log surface-card">${s.activity.slice(0,7).map(a=>`<li><span>${e(a.message)}</span><time datetime="${e(a.at)}">${date(a.at,true)} · ${e(a.actor)}</time></li>`).join('')}</ul>`:empty('Действий пока нет','')}</section></div>`;
}

export function renderPage(s,u){
  return ({sales:salesView,payroll:payrollView,archive:archiveView,orders:ordersView,overview:overviewView,stock:stockView,
    parts:partsView,purchases:purchasesView,finance:financeView,reports:reportsView,clients:clientsView,settings:settingsView})[u.page](s,u);
}
