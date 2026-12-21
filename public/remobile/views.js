import {transferSection} from './transfer.js';
import {groupedClients,phoneKey} from './transfer-data.js';
import {salesView} from './sales-ui.js';
import {currentMonthOverview,financeView,reportsView} from './reports.js';
import {documentLinks} from './report-links.js';
import {modelCatalog} from './repair-flow.js';
import {payrollView} from './payroll.js';
import {purchasesView} from './purchases-ui.js';
import {launchSection} from './launch.js';
import {adaptiveMatch,searchText} from './adaptive-search.js';
import {archiveView} from './legacy-ui.js';
import {ordersView,filteredOrders,activeOrderDue} from './orders-list.js';
import {ACTIVE,paid,available,reserved,norm,purchaseTotal,purchasePaid,rub,dueFor} from './shared.js';
import {e,icon,btn,badge,date,search,empty,pageHeading,stat,field,input,countLabel,today,statusBadge,repairDeadline} from './ui-utils.js';

export {ordersView,filteredOrders};
export const orderAttrs=id=>`data-id="${e(id)}"`;

const stockTabs=[['stock','Остатки'],['movements','Движения']];
const movementNames={
  receipt:'Поступление',installation:'Установка','installation-reversal':'Возврат в резерв',
  writeoff:'Списание',sale:'Продажа',sale_return:'Возврат продажи',
};

function stockTable(s,rows){
  return `<div class="table-scroll stock-scroll stock-balance"><table><thead><tr><th>Деталь / артикул</th><th>Расположение</th>
    <th class="numeric">Остаток</th><th class="numeric">Резерв</th><th class="numeric">Доступно</th>
    <th class="money">Закупка</th><th class="money">Для клиента</th><th><span class="sr-only">Действия</span></th></tr></thead>
    <tbody>${rows.map(p=>{
      const free=available(s,p);
      return `<tr data-action="stock-detail" ${orderAttrs(p.id)}><td><span class="cell-title">${e(p.name)}</span><small class="cell-sub">${e([p.sku,p.model].filter(Boolean).join(' · '))}</small></td>
        <td>${e(p.location)}</td><td class="numeric">${p.quantity}</td><td class="numeric">${reserved(s,p.id)||'—'}</td>
        <td class="numeric">${free<=p.minStock?badge(free,'orange'):free}</td><td class="money">${rub(p.unitCost)}</td>
        <td class="money">${rub(p.saleKopeks)}</td><td>${btn('stock-detail','Открыть',orderAttrs(p.id),'sm action-link')}</td></tr>`;
    }).join('')}</tbody></table>${rows.length?'':empty('Запчасти не найдены','Проверьте поиск и фильтр остатка.')}</div>`;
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
  const matches=searchText(u.q,{devices:true});
  const movements=s.movements.filter(m=>matches([m.name,m.sku,m.reason].join(' ')));
  const totals=s.stock.reduce((result,p)=>{
    const held=reserved(withParts,p.id);
    result.value+=p.unitCost*p.quantity;
    result.held+=held;
    result.free+=p.quantity-held;
    if(p.quantity-held<=p.minStock)result.low++;
    return result;
  },{value:0,held:0,free:0,low:0});
  const receive=btn('stock-intake',icon('plus')+'Поступление','','primary');
  return pageHeading('Склад','',btn('export-stock',icon('export')+'Экспорт','','ghost'))+`<section class="inventory-page">
    <div class="table-toolbar">${receive}${search(u.q,'Деталь, модель, артикул')}<div class="tabs" aria-label="Разделы склада">
    ${stockTabs.map(([key,label])=>`<button class="tab ${u.stockTab===key?'active':''}" data-action="stock-tab" data-tab="${key}" aria-pressed="${u.stockTab===key}">${label}<span>${key==='stock'?s.stock.length:s.movements.length}</span></button>`).join('')}</div>
    ${u.stockTab==='stock'?`<label class="check-line"><input id="low-filter" type="checkbox" ${u.low?'checked':''}>Низкий остаток</label>`:''}</div>
    ${u.stockTab==='movements'?movementTable(movements):s.stock.length?stockTable(withParts,rows):empty('Склад пока пуст','Добавьте поступление или примите поставку.')}
    <h2 class="stock-summary-title" id="stock-summary-title">Весь склад</h2>
    <dl class="stats-grid stock-summary" aria-labelledby="stock-summary-title">${stat('Стоимость остатков',rub(totals.value),'По закупочной цене')}${stat('Свободно',totals.free+' шт.')}
    ${stat('В резерве',totals.held+' шт.')}${stat('Требуют пополнения',totals.low)}</dl></section>`;
}

function filePrices(catalog,u){
  const imported=catalog.filter(p=>p.source!=='public-live');
  if(!imported.length)return '';
  const query=norm(u.fileQuery);
  const matches=searchText(u.fileQuery,{devices:true});
  const rows=query?imported.filter(p=>[p.sku,p.name,p.supplier,p.model].some(matches)):imported;
  const size=25,last=Math.max(0,Math.ceil(rows.length/size)-1),page=Math.min(u.filePage||0,last);
  const controls=last?[[-1,'Назад'],[1,'Далее']].map(([step,label])=>btn('file-page',label,
    `data-page="${page+step}" ${(step<0?page===0:page===last)?'disabled':''}`,'sm')).join(''):'';
  const lines=rows.slice(page*size,(page+1)*size).map(p=>{
    const models=[...new Set((p.model||'').split('|').map(m=>m.trim()).filter(Boolean))];
    const at=p.updatedAt||p.importedAt;
    return `<tr><td><span class="cell-title">${e(p.name)}</span><small class="cell-sub">${e(p.sku)}</small></td>
      <td>${e(p.supplier)}<small class="cell-sub">${e(p.priceScope)}</small></td>
      <td>${at?e((p.updatedAt?'Прайс · ':'Загрузка · ')+date(at,true)+' мск'):'Дата не указана'}</td>
      <td class="numeric">${p.stock===0?'Нет в наличии':Number.isInteger(p.stock)?p.stock+' шт.':'Наличие уточняется'}</td>
      <td class="money">${Number.isInteger(p.price)?rub(p.price):'Нет цены'}</td>
      <td>${models.map(model=>btn('quote-model',e(model),`data-model="${e(model)}"`,'sm ghost')).join('')||'Модель не указана'}</td></tr>`;
  }).join('');
  return `<details class="file-prices"><summary>Прайсы из файла · ${imported.length}</summary>
    <p>Здесь есть и нулевые остатки, и позиции без модели. Нажмите на модель, чтобы сравнить предложения.</p>
    <input type="search" aria-label="Поиск по загруженным прайсам" placeholder="Артикул, модель, поставщик" id="file-query" value="${e(u.fileQuery)}">
    <div id="catalog-ledger" class="catalog-ledger">
      <div class="detail-section-head"><span role="status">${rows.length?`${page*size+1}–${Math.min((page+1)*size,rows.length)} из ${rows.length}`:'Ничего не найдено'}</span>
      <div class="row-actions">${controls}</div></div>
      ${lines?`<div class="table-scroll"><table><thead><tr><th>Название / артикул</th><th>Поставщик</th><th>Дата</th>
        <th class="numeric">Остаток</th><th class="money">Цена детали</th><th>Модель для подбора</th></tr></thead><tbody>${lines}</tbody></table></div>`:''}
    </div></details>`;
}

function priceStart(s,u){
  const models=[...new Set(s.stock.flatMap(p=>String(p.model||'').split('|').map(m=>m.trim())).filter(Boolean))].slice(0,6);
  const held={orders:s.orders.filter(o=>o.parts?.length)};
  const sample=[];
  for(const p of s.stock){
    const free=available(held,p);
    if(free>0)sample.push(`<button type="button" class="price-example" data-action="stock-detail" data-id="${e(p.id)}">
      <span>${e(p.name)}<small>${e(p.sku||'Без артикула')}</small></span><span>${free} шт.</span>
      <strong>${Number.isSafeInteger(p.saleKopeks)&&p.saleKopeks>0?rub(p.saleKopeks):'Нет цены'}</strong></button>`);
    if(sample.length===6)break;
  }
  const files=filePrices(s.catalog,u);
  return `<div class="quote-start"><h2>Расчёт стоимости ремонта</h2>
    <p>Введите модель, например Samsung Galaxy A52. Сравните свой склад, Smart48 и «Либерти» с учётом стоимости работы.</p>
    ${models.length?`<h3>Модели на складе</h3><div class="row-actions">${models.map(model=>
      btn('quote-model',e(model),`data-model="${e(model)}"`,'sm')).join('')}</div>`:''}
    ${files?'':'<p>Прайсы из файлов пока не загружены. Для поиска у поставщиков файл не нужен.</p>'}
    </div>${files}
    ${sample.length?`<section class="price-stock"><div class="detail-section-head"><h2>В наличии на складе</h2>
      ${btn('nav','Весь склад · '+s.stock.length,'data-page="stock"','sm action-link')}</div>
      <div class="price-example price-head"><span>Запчасть / артикул</span><span>Свободно</span><span>Без работы</span></div>
      ${sample.join('')}</section>`:''}`;
}

export function partsView(s,u){
  return pageHeading('Прайсы','',btn('catalog-import',icon('upload')+'Загрузить прайс','','primary'))+
    `<section class="quote-workspace"><div class="table-toolbar">${search(u.q,'Модель устройства',true)}</div>
      <div id="parts-model">${u.q.trim()?modelCatalog(s,u.q,u.detailSearch||'',u):priceStart(s,u)}</div></section>`;
}

export function clientGroups(s){return groupedClients(s);}

export function clientsView(s,u){
  const digits=String(u.q||'').replace(/\D/g,'');
  const matches=searchText(u.q);
  const rows=clientGroups(s).filter(c=>matches(c.name+' '+c.phone)||
    (digits&&!/[\p{L}]/u.test(u.q)&&phoneKey(c.phone).includes(phoneKey(digits)||digits)));
  return pageHeading('Клиенты','')+`<div class="table-toolbar">${search(u.q,'Имя или телефон')}<span class="small muted">Найдено: ${rows.length}</span></div>
    ${rows.length?`<div class="table-scroll"><table><thead><tr><th>Клиент</th><th>Телефон</th><th class="numeric">Ремонтов</th>
      <th class="money">Оплачено</th><th>Последнее обращение</th></tr></thead><tbody>${rows.map(c=>`<tr data-action="client" data-key="${e(c.key)}">
      <td>${btn('client',e(c.name),`data-key="${e(c.key)}"`,'sm ghost')}</td><td>${e(c.phone||'—')}</td><td class="numeric">${c.orders.length}</td>
      <td class="money">${rub(c.orders.reduce((n,o)=>n+paid(s,o.id),0))}</td><td>${c.orders.length?date(c.orders[0].createdAt):'—'}</td></tr>`).join('')}</tbody></table></div>`
      :empty('Клиенты не найдены',u.q?'Проверьте имя или номер телефона.':'Клиенты добавляются при приёмке устройства.')}`;
}

function integrations(session,mode){
  const owner=session?.role==='owner'&&mode==='real';
  const rows=[
    ['Smart48','Поиск запчастей, наличие и импорт прайса','Отправка заказов'],
    ['Liberty Parts','Публичный поиск и корзина закупок','Личный кабинет'],
    ['LiveSklad','История из выгрузок XLSX','Синхронизация'],
  ];
  return `<section class="settings-section"><h2>Подключения</h2>
    <div class="table-scroll"><table><thead><tr><th>Источник</th><th>Доступно</th><th>Требует подключения</th></tr></thead>
    <tbody>${rows.map(([name,available,requires])=>`<tr><td><strong>${e(name)}</strong></td>
      <td>${e(available)}${owner&&name==='Smart48'?`<div id="smart48-status">
        <div role="status" aria-live="polite">Загружаем статус…</div>
        <button type="button" class="btn sm primary" disabled>Проверить Smart48</button>
      </div>`:''}</td><td>${e(requires)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

function serviceSettings(cfg){
  return `<form id="settings-form" class="settings-layout">
    <section class="settings-section"><h2>Сервисный центр</h2><div class="form-grid">
      ${field('Название',input('name',cfg.name,'text','required maxlength="100"'))}
      ${field('Город',input('city',cfg.city,'text','required maxlength="100"'))}
      ${field('Адрес для печатной квитанции',input('address',cfg.address))}
      ${field('Телефон сервиса',input('phone',cfg.phone,'tel'))}</div></section>
    <section class="settings-section"><h2>Рабочий процесс</h2><div class="form-grid">
      ${field('Мастера через запятую',input('employees',(cfg.manualEmployees||cfg.employees).join(', '),'text','required')+
        '<small>Имена для назначения заказов. Доступ в систему выдаётся отдельно в разделе «Сотрудники».</small>')}
      ${field('Работы по умолчанию, ₽',input('defaultLabor',cfg.defaultLabor/100,'number','required min="0" step="0.01"'))}</div></section>
    <section class="settings-section"><h2>Документы</h2><div class="form-grid">
      ${field('Срок гарантии',input('warrantyText',cfg.warrantyText||'','text','maxlength="200"'),true)}
      ${field('Условия гарантии',`<textarea name="warrantyTerms" maxlength="4000">${e(cfg.warrantyTerms||'')}</textarea>`)}
      ${field('Условия приёма',`<textarea name="intakeTerms" maxlength="4000">${e(cfg.intakeTerms||'')}</textarea>`)}</div></section>
    <div class="settings-footer"><div class="form-error" role="alert"></div><button class="btn primary" type="submit">Сохранить настройки</button></div>
  </form>`;
}

function exchangeSettings(){
  return `<div class="exchange-layout">${transferSection()}
    <aside class="exchange-help">
      <h3>Как загрузить данные</h3>
      <p>Выберите раздел и нажмите «Импорт». Скачайте шаблон, заполните его и проверьте файл. До подтверждения записи не добавляются.</p>
      <h3>Что попадёт в выгрузку</h3>
      <p>«Экспорт» скачает CSV выбранного раздела. Копия рабочих данных в формате JSON доступна в разделе «Кассы и копия».</p>
    </aside></div>`;
}

export function settingsView(s,u={}){
  if(u.session&&!['owner','admin'].includes(u.session.role))return '';
  const mode=u.mode||'real';
  const sections=[
    ['transfer','Импорт и экспорт',exchangeSettings()],
    ...(u.session?[['staff','Сотрудники','<div id="staff-panel"></div>']]:[]),
    ['service','Сервис и документы',serviceSettings(s.settings)],
    ['integrations','Подключения',integrations(u.session,mode)],
    ['launch','Кассы и копия',launchSection(s,mode)],
  ];
  const selected=sections.some(([key])=>key===u.settingsTab)?u.settingsTab:'transfer';
  return `<div class="management-settings">
    ${pageHeading('Настройки','',btn('help',icon('help','sm')+'Как провести смену','data-shift-help'))}
    <div class="settings-tabs" role="tablist" aria-label="Разделы настроек">
      ${sections.map(([key,label])=>`<button type="button" role="tab" id="settings-tab-${key}" data-settings-tab="${key}"
        aria-controls="settings-panel-${key}" aria-selected="${key===selected}" tabindex="${key===selected?'0':'-1'}">${label}</button>`).join('')}
    </div>
    ${sections.map(([key,,body])=>`<div id="settings-panel-${key}" role="tabpanel" aria-labelledby="settings-tab-${key}"
      tabindex="0" ${key===selected?'':'hidden'}>${body}</div>`).join('')}
  </div>`;
}

// Toggle existing panels in place. File inputs, server preview tickets and partial edits
// belong to these DOM nodes. They must not be copied into storage or reconstructed.
export function syncSettings(root,u){
  const settings=root.querySelector('.management-settings');
  if(!settings)return;
  const tabs=[...settings.querySelectorAll('[data-settings-tab]')];
  const visible=tab=>!tab.disabled&&!tab.hidden&&tab.getClientRects().length;
  function show(selected){
    if(!visible(selected))return;
    u.settingsTab=selected.dataset.settingsTab;
    for(const tab of tabs){
      const on=tab===selected;
      tab.setAttribute('aria-selected',String(on));
      tab.tabIndex=on?0:-1;
      settings.querySelector('#'+tab.getAttribute('aria-controls')).hidden=!on;
    }
  }
  for(const tab of tabs){
    tab.onclick=()=>show(tab);
    tab.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      event.stopPropagation();
      const choices=tabs.filter(visible);
      if(!choices.length)return;
      const index=event.key==='Home'?0:event.key==='End'?choices.length-1:
        (choices.indexOf(tab)+(event.key==='ArrowRight'?1:-1)+choices.length)%choices.length;
      show(choices[index]);
      choices[index].focus();
    };
  }
  settings.addEventListener('submit',event=>{
    if(event.target.closest('[role=tabpanel][hidden]')){
      event.preventDefault();
      event.stopPropagation();
    }
  },true);
}

function orderMetric(status,label,value,detail=''){
  return `<button type="button" class="stat-card order-metric" data-action="nav" data-page="orders" data-order-status="${status}">
    <span class="stat-label">${e(label)}${icon('arrow')}</span><span class="stat-value money">${e(value)}</span>
    ${detail?`<span class="stat-sub">${e(detail)}</span>`:''}</button>`;
}

function queueRow(s,order,day){
  const ready=order.status==='ready';
  const due=order.dueAt;
  const deadline=repairDeadline(order,day);
  const balance=ready&&order.priceConfirmed!==false?dueFor(s,order):null;
  const payment=balance===null?'Цена не согласована':balance<0?'Переплата '+rub(-balance):balance?'К оплате '+rub(balance):'Оплачен';
  return `<li><button type="button" data-action="order" ${orderAttrs(order.id)} class="queue-order">
    <span class="queue-number">№${e(order.number)}${order.urgent?'<small>Срочно</small>':''}</span>
    <span class="queue-device">${e(order.device)}<small>${e(order.customer)}</small></span>
    <span class="queue-stage">${statusBadge(order)}</span>
    <span class="queue-detail ${deadline?.tone==='overdue'?'is-late':deadline?.tone==='today'?'is-urgent':''}">
      ${deadline?`<strong>${deadline.label}</strong>`:''}
      ${ready?`<span>${e(payment)}</span>`:deadline?`<time datetime="${e(due)}">${e(deadline.date)}</time>`:'Без срока'}
    </span>${icon('chevron')}
  </button></li>`;
}

function workQueue(s,orders,day,title,emptyLabel){
  const rows=items=>`<ul>${items.map(o=>queueRow(s,o,day)).join('')}</ul>`;
  return `<section class="work-queue"><div class="panel-heading"><h2>${title}</h2><span>${orders.length}</span></div>
    ${orders.length?`<div class="surface-card">${rows(orders.slice(0,5))}
      ${orders.length>5?`<details><summary>Показать ещё ${orders.length-5}</summary>${rows(orders.slice(5))}</details>`:''}</div>`:
      `<p class="queue-empty">${emptyLabel}</p>`}
  </section>`;
}

function masterLoad(s,active){
  const counts=new Map(s.settings.employees.map(name=>[name,0]));
  for(const order of active){
    const master=order.master||'Не назначен';
    counts.set(master,(counts.get(master)||0)+1);
  }
  return `<section class="panel"><div class="panel-heading"><h2>Загрузка мастеров</h2></div>
    <div class="panel-body surface-card master-load">
      ${[...counts].sort((a,b)=>b[1]-a[1]).map(([master,count])=>`<div class="summary-row">
        <span>${e(master)}</span><strong>${countLabel(count,'заказ','заказа','заказов')}</strong></div>`).join('')}
      <p class="small muted">Включая готовые к выдаче</p>
    </div></section>`;
}

export function overviewView(s,u){
  const links=documentLinks(s,u.session);
  const day=today(),working=filteredOrders(s,{status:'repair'}),ready=filteredOrders(s,{status:'ready'});
  const active=s.orders.filter(o=>ACTIVE.includes(o.status));
  const attention=working.filter(o=>o.urgent||o.dueAt&&o.dueAt<=day)
    .sort((a,b)=>(a.dueAt||'9999').localeCompare(b.dueAt||'9999')||Number(!!b.urgent)-Number(!!a.urgent));
  const due=active.reduce((n,o)=>n+activeOrderDue(s,o),0);
  const supplyDue=s.purchases.filter(b=>['ordered','partial','received'].includes(b.status)).reduce((n,b)=>n+purchaseTotal(b)-purchasePaid(s,b.id),0);
  return `<div class="overview-layout management-overview">${pageHeading('Рабочий стол','',btn('intake',icon('plus')+'Принять устройство','','primary'))}
    <section class="stats-grid current-orders" aria-label="Актуальные заказы">
      ${orderMetric('repair','В работе',working.length,'Включая ожидание запчастей')}
      ${orderMetric('waiting','Ожидают запчасти',filteredOrders(s,{status:'waiting'}).length)}
      ${orderMetric('ready','Готовы к выдаче',ready.length)}
      ${orderMetric('due','К получению',rub(due),'Остаток оплаты активных заказов')}
    </section>
    <div class="overview-work">
      <div class="order-queues">
        ${workQueue(s,attention,day,'Требуют внимания','Нет срочных заказов и ремонтов со сроком до конца дня.')}
        ${workQueue(s,ready,day,'Готовы к выдаче','Готовых заказов пока нет.')}
      </div>
      <div class="overview-side">${masterLoad(s,active)}
        <section class="panel"><div class="panel-heading"><h2>К оплате поставщикам</h2></div>
          <div class="panel-body surface-card overview-supplier"><strong class="money">${rub(supplyDue)}</strong>
            ${btn('nav','К оплате','data-page="purchases" data-purchase-status="due"','sm ghost')}</div></section>
      </div>
    </div>
    ${currentMonthOverview(u)}
    <section class="panel overview-activity"><div class="panel-heading"><h2>Последние действия</h2>${btn('activity','Вся история','','sm')}</div>
      ${s.activity.length?`<ul class="overview-log surface-card">${s.activity.slice(0,7).map(a=>`<li><span>${links.activity(a)}</span><time datetime="${e(a.at)}">${date(a.at,true)} · ${e(a.actor)}</time></li>`).join('')}</ul>`:empty('Действий пока нет','')}</section></div>`;
}

export function renderPage(s,u){
  return ({sales:salesView,payroll:payrollView,archive:archiveView,orders:ordersView,overview:overviewView,stock:stockView,
    parts:partsView,purchases:purchasesView,finance:financeView,reports:reportsView,clients:clientsView,settings:settingsView})[u.page](s,u);
}
