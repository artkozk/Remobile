import {transferSection} from './transfer.js';
import {groupedClients,phoneKey} from './transfer-data.js';
import {salesView} from './sales-ui.js';
import {financeView,reportsView} from './reports.js';
import {overviewView} from './overview.js';
export {overviewView};
import {modelCatalog} from './repair-flow.js';
import {payrollView} from './payroll.js';
import {purchasesView} from './purchases-ui.js';
import {launchSection} from './launch.js';
import {paperTerms,printHtml,printMarkup,printSettings} from './print.js';
import {adaptiveMatch,searchText} from './adaptive-search.js';
import {archiveView} from './legacy-ui.js';
import {ordersView,filteredOrders} from './orders-list.js';
import {paid,available,reserved,norm,rub,partService} from './shared.js';
import {e,icon,btn,badge,date,search,empty,pageHeading,stat,field,input,today,options} from './ui-utils.js';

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
    }).join('')}</tbody></table>${rows.length?'':empty('Запчасти не найдены','Проверьте группу, поиск и фильтр остатка.')}</div>`;
}

function movementTable(rows){
  if(!rows.length)return empty('Движения не найдены','Поступления, установки и списания появятся здесь.');
  return `<div class="table-scroll stock-scroll"><table><thead><tr><th>Дата</th><th>Деталь</th><th>Операция</th>
    <th class="numeric">Количество</th><th>Основание</th></tr></thead><tbody>${rows.map(m=>`<tr>
      <td>${date(m.at,true)}</td><td>${e(m.name)}<small class="cell-sub">${e(m.sku)}</small></td><td>${e(movementNames[m.kind]||m.kind)}</td>
      <td class="numeric ${m.delta>0?'positive':'negative'}">${m.delta>0?'+':''}${m.delta} шт.</td><td>${e(m.reason)}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

// Classify for display with the same service mapping used by repair quotes.
// Counts describe stock records. Never post movements or save inferred categories.
const stockFamilies=[
  ['battery','Аккумуляторы'],['display','Дисплеи'],['speaker','Динамики'],
  ['glass','Защитные стёкла'],['camera','Камеры'],['housing','Корпуса и крышки'],
  ['charging','Разъёмы и платы'],['joystick','Стики'],['other','Прочее'],
];
function stockGrouping(items,requested){
  const families=new Map(),totals=new Map();
  for(const item of items){
    const type=partService(item);
    families.set(item,type);
    totals.set(type,(totals.get(type)||0)+1);
  }
  const groups=stockFamilies.filter(([key])=>totals.has(key));
  const active=groups.length>1&&groups.some(([key])=>key===requested)?requested:'';
  const include=item=>!active||families.get(item)===active;
  if(groups.length<2)return {include,select:'',list:''};
  groups.unshift(['','Все товары']);
  totals.set('',items.length);
  const select=`<label class="stock-type-field"><span class="sr-only">Группа деталей</span>
      <select id="stock-family" aria-label="Группа деталей">${options(groups,active)}</select></label>`;
  const list=`<aside class="stock-group-list" aria-label="Группы деталей">
      <h2>Группы</h2>${groups.map(([key,label])=>`<button type="button" data-action="stock-family" data-family="${key}"
      aria-pressed="${key===active}"><span>${label}</span><span>${totals.get(key)}</span></button>`).join('')}</aside>`;
  return {include,select,list};
}

export function stockView(s,u){
  const withParts={orders:s.orders.filter(o=>o.parts?.length)};
  const groups=stockGrouping(s.stock,u.stockFamily);
  const rows=s.stock.filter(p=>groups.include(p)&&adaptiveMatch(u.q,[p.name,p.model,p.sku].join(' '),{protectModel:true})&&(!u.low||available(withParts,p)<=p.minStock));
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
    ${u.stockTab==='stock'?`${groups.select}<label class="check-line"><input id="low-filter" type="checkbox" ${u.low?'checked':''}>Низкий остаток</label>`:''}</div>
    ${u.stockTab==='movements'?movementTable(movements):s.stock.length?`<div class="stock-browser">${groups.list}${stockTable(withParts,rows)}</div>`:empty('Склад пока пуст','Добавьте поступление или примите поставку.')}
    <h2 class="stock-summary-title" id="stock-summary-title">Весь склад</h2>
    <dl class="stats-grid stock-summary" aria-labelledby="stock-summary-title">${stat('Стоимость по закупке',rub(totals.value))}${stat('Свободно',totals.free+' шт.')}
    ${stat('В резерве',totals.held+' шт.')}${stat('К пополнению, позиций',totals.low)}</dl></section>`;
}

function filePrices(imported,u){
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
    <input type="search" name="file-query" autocomplete="off" spellcheck="false" aria-label="Поиск по загруженным прайсам" placeholder="Артикул, модель, поставщик…" id="file-query" value="${e(u.fileQuery)}">
    <div id="catalog-ledger" class="catalog-ledger">
      <div class="detail-section-head"><span role="status">${rows.length?`${page*size+1}–${Math.min((page+1)*size,rows.length)} из ${rows.length}`:'Ничего не найдено'}</span>
      <div class="row-actions">${controls}</div></div>
      ${lines?`<div class="table-scroll"><table><thead><tr><th>Название / артикул</th><th>Поставщик</th><th>Дата</th>
        <th class="numeric">Остаток</th><th class="money">Цена детали</th><th>Модель для подбора</th></tr></thead><tbody>${lines}</tbody></table></div>`:''}
    </div></details>`;
}

function priceStart(s,u,imported){
  const modelNames=items=>[...new Set(items.flatMap(p=>String(p.model||'').split('|').map(m=>m.trim())).filter(Boolean))].slice(0,6);
  const stockModels=modelNames(s.stock);
  const models=stockModels.length?stockModels:modelNames(imported);
  const label=stockModels.length?'Модели на складе':models.length?'Модели из прайса':'Примеры поиска';
  const options=models.length?models:['iPhone 13 Pro Max','Samsung Galaxy A52'];
  const held={orders:s.orders.filter(o=>o.parts?.length)};
  const sample=[];
  for(const p of s.stock){
    const free=available(held,p);
    if(free>0)sample.push(`<button type="button" class="price-example" data-action="stock-detail" data-id="${e(p.id)}">
      <span>${e(p.name)}<small>${e(p.sku||'Без артикула')}</small></span><span class="price-code">${e(p.sku||'—')}</span>
      <span class="price-location">${e(p.location||'—')}</span><span>${free} шт.</span>
      <strong>${Number.isSafeInteger(p.saleKopeks)&&p.saleKopeks>=0?rub(p.saleKopeks):'Нет цены'}</strong></button>`);
    if(sample.length===6)break;
  }
  return `<div class="quote-start">
    <div class="row-actions"><h3 title="${label}">${stockModels.length?'Выберите модель':label}</h3>${options.map(model=>
      btn('quote-model',e(model),`data-model="${e(model)}"`,'sm ghost')).join('')}</div>
    <p><span>Источники поиска</span><span>Свой склад${imported.length?' · Прайс из файла':''} · Smart48 · Либерти</span></p>
    </div>${filePrices(imported,u)}
    ${sample.length?`<section class="price-stock"><div class="detail-section-head"><h2>В наличии на складе</h2>
      ${btn('nav','Весь склад · '+s.stock.length,'data-page="stock" data-stock-all','sm action-link')}</div>
      <div class="price-samples"><div class="price-example price-head"><span>Запчасть</span><span class="price-code">Артикул</span>
      <span class="price-location">Расположение</span><span>Свободно</span><span>Цена детали</span></div>
      ${sample.join('')}</div></section>`:''}`;
}

export function partsView(s,u){
  const imported=s.catalog.filter(p=>p.source!=='public-live');
  const hint=imported.length?'':'<small class="no-file-prices" id="price-file-state">Файлов пока нет</small>';
  const upload=btn('catalog-import',icon('upload')+'<span>Загрузить прайс'+hint+'</span>',
    hint?'aria-label="Загрузить прайс" aria-describedby="price-file-state"':'','ghost');
  return pageHeading('Прайсы','',upload)+
    `<section class="quote-workspace"><div class="table-toolbar">
      <h2><label for="main-search">Расчёт стоимости ремонта</label></h2>
      ${search(u.q,'Введите модель устройства',true)}</div>
      <div id="parts-model">${u.q.trim()?modelCatalog(s,u.q,u.detailSearch||'',u):priceStart(s,u,imported)}</div></section>`;
}

const visitDay=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Europe/Moscow'});
export function clientDate(value){
  const at=Date.parse(value);
  return Number.isFinite(at)?visitDay.format(at):'Дата не указана';
}

export function clientGroups(s){
  // The workspace returns active orders before the archive. Sort only the new arrays from groupedClients.
  const groups=groupedClients(s);
  for(const client of groups)client.orders.sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0));
  return groups;
}

export const clientProgress=u=>u.archiveReady===false?
  `<span class="client-progress" role="status">${u.archiveError?'История неполная. Обновите базу.':'Загружаем историю обращений…'}</span>`:'';

export function clientsView(s,u){
  const digits=String(u.q||'').replace(/\D/g,'');
  const matches=searchText(u.q);
  const rows=clientGroups(s).filter(c=>matches(c.name+' '+c.phone)||
    (digits&&!/[\p{L}]/u.test(u.q)&&phoneKey(c.phone).includes(phoneKey(digits)||digits)));
  return pageHeading('Клиенты','')+`<section class="client-list"><div class="table-toolbar">${search(u.q,'Имя или телефон')}<span class="small muted" role="status">Найдено: ${rows.length}</span>${clientProgress(u)}</div>
    ${rows.length?`<div class="table-scroll trade-table contact-list"><table><thead><tr><th>Клиент</th><th>Телефон</th><th>Последнее обращение</th>
      <th class="numeric">Ремонтов</th><th class="money">Оплачено</th></tr></thead><tbody>${rows.map(c=>{
        const latest=c.orders[0];
        return `<tr data-action="client" data-key="${e(c.key)}">
          <td>${btn('client',e(c.name),`data-key="${e(c.key)}"`,'sm ghost')}</td><td>${e(c.phone||'Нет телефона')}</td>
          <td>${latest?`<span>${clientDate(latest.createdAt)}</span> <span class="visit-device">${e(latest.device)}</span>`:'Нет обращений'}</td>
          <td class="numeric">${c.orders.length}</td><td class="money">${rub(c.orders.reduce((n,o)=>n+paid(s,o.id),0))}</td></tr>`;
      }).join('')}</tbody></table></div>`
      :empty('Клиенты не найдены',u.q?'Проверьте имя или номер телефона.':'Клиенты добавляются при приёмке устройства.')}</section>`;
}

function integrations(session,mode){
  const owner=session?.role==='owner'&&mode==='real';
  const rows=[
    ['Smart48','Поиск запчастей, наличие и импорт прайса','Отправка заказов'],
    ['Liberty Parts','Публичный поиск и корзина закупок','Личный кабинет'],
    ['LiveSklad','История из выгрузок XLSX','Синхронизация'],
  ];
  return `<section class="settings-section"><h2>Источники данных</h2>
    <div class="table-scroll"><table><thead><tr><th>Источник</th><th>Доступно в Remobile</th><th>Не подключено</th></tr></thead>
    <tbody>${rows.map(([name,available,requires])=>`<tr><td><strong>${e(name)}</strong></td>
      <td>${e(available)}</td><td>${e(requires)}</td></tr>`).join('')}</tbody></table></div></section>
    ${owner?`<aside class="settings-aside"><h2>Цены Smart48</h2><div id="smart48-status">
      <div role="status" aria-live="polite">Загружаем статус…</div>
      <button type="button" class="btn sm primary" disabled>Проверить Smart48</button>
    </div></aside>`:''}`;
}

const sampleTitles={intake:'Квитанция',warranty:'Гарантия',act:'Акт',settlement:'Расчёт',refusal:'Отказ'};
function samplePicker(){
  return `<div class="sample-picker" role="group" aria-label="Вид образца">
    ${Object.entries(sampleTitles).map(([kind,label])=>`<button type="button" class="btn" data-sample="${kind}" aria-pressed="${kind==='intake'}">${label}</button>`).join('')}
  </div>`;
}

function serviceSettings(cfg,showStaff){
  return `<div class="service-workspace">
    <form id="settings-form" class="settings-layout">
      <section class="settings-section"><h2>Сервисный центр</h2>
        <div class="form-grid">
          ${field('Название',input('name',cfg.name,'text','required maxlength="100"'))}
          ${field('Город',input('city',cfg.city,'text','required maxlength="100"'))}
          ${field('Адрес в документах',input('address',cfg.address))}
          ${field('Телефон сервиса',input('phone',cfg.phone,'tel'))}
        </div>
      </section>
      <section class="settings-section"><h2>Новые заказы</h2>
        <div class="form-grid">
          ${field('Имена для назначения заказов',input('employees',(cfg.manualEmployees||cfg.employees).join(', '),'text','required aria-describedby="assignment-note"'))}
          ${field('Работа по умолчанию, ₽',input('defaultLabor',cfg.defaultLabor/100,'number','required min="0" step="0.01"'))}
        </div>
        <p class="settings-note" id="assignment-note">Укажите имена через запятую. ${showStaff?'<button type="button" data-settings-jump="staff">Настроить вход в «Сотрудниках»</button>':''}</p>
      </section>
      <section class="settings-section settings-document-fields">
        <h2>Печатные документы</h2>
        <div class="form-grid">
          ${field('Срок гарантии',input('warrantyText',cfg.warrantyText||'','text','maxlength="200" placeholder="Если есть общий срок"'),true)}
          ${field('Условия приёма',`<textarea name="intakeTerms" rows="3" maxlength="4000" placeholder="Стандартный текст квитанции">${e(cfg.intakeTerms||'')}</textarea>`)}
          ${field('Условия гарантии',`<textarea name="warrantyTerms" rows="3" maxlength="4000" placeholder="Стандартный текст талона">${e(cfg.warrantyTerms||'')}</textarea>`)}
        </div>
      </section>
      <div class="settings-footer">
        <div class="form-error" role="alert"></div>
        <button class="btn primary" type="submit">${icon('check','sm')}Сохранить настройки</button>
        <button class="btn sample-mobile" data-open-sample type="button" aria-haspopup="dialog">Образцы и условия</button>
        <span class="settings-dirty" role="status"></span>
      </div>
    </form>
    <aside class="sample-aside" aria-label="Образцы документов">
      <div class="sample-controls">${samplePicker()}
        <button type="button" class="btn sample-expand" data-open-sample aria-haspopup="dialog">Образцы и условия</button>
      </div>
      <div class="sample-paper" tabindex="0" role="region" aria-label="Образец документа"></div>
      <p class="settings-note" data-sample-note>Заказ и клиент вымышлены.</p>
    </aside>
    <dialog id="settings-sample" aria-label="Предпросмотр документа">
      <div class="sample-controls">${samplePicker()}
        <button type="button" class="btn" data-close-sample autofocus aria-label="Закрыть образец">${icon('close')}</button>
      </div>
      <div class="sample-paper" tabindex="0" role="region" aria-label="Образец документа"></div>
      <div class="sample-footer">
        <p class="settings-note" role="status" data-proof-note>Образец с вымышленным заказом. Настройки не изменятся.</p>
        <div class="sample-actions">
          <button type="button" class="btn" hidden data-show-terms>Условия с бумажного талона</button>
          <button type="button" class="btn" hidden data-use-terms>Вставить в форму</button>
          <button type="button" class="btn primary" data-print-sample>Печать образца</button>
        </div>
      </div>
    </dialog>
  </div>`;
}

// Preview a new order only. Reading a live order would expose customer details
// and could show its historical document snapshot instead of the form's draft.
function renderSample(form,kind,mode,paper=false){
  const values=Object.fromEntries(new FormData(form));
  const price=Math.round(Number(values.defaultLabor)*100);
  const laborKopeks=Number.isSafeInteger(price+170000)&&price>=0?price:0;
  const settings={...values,defaultLabor:laborKopeks};
  if(paper&&Object.hasOwn(paperTerms,kind))settings[kind+'Terms']=paperTerms[kind];
  const printed=printSettings(settings,mode);
  const defaults=printed!==settings;
  for(const name of ['address','phone'])form.elements.namedItem(name).placeholder=defaults?printed[name]:'';
  form.closest('.service-workspace').querySelector('[data-sample-note]').textContent=defaults
    ?'Адрес и телефон взяты из стандартного бланка. Заказ и клиент вымышлены.'
    :'Пример с вашими реквизитами. Заказ и клиент вымышлены.';
  const day=today();
  const order={id:'preview',number:'ОБРАЗЕЦ',customer:'Учебный клиент',device:'Samsung Galaxy A54',
    master:'Мастер',kit:'Телефон без чехла',appearance:'Потёртости на корпусе',fault:'Быстро разряжается',
    createdAt:day,issuedAt:day,status:kind==='intake'?'new':'issued',workName:'Замена аккумулятора',
    laborKopeks,agreedKopeks:laborKopeks+170000,workLines:[],
    parts:[{name:'Аккумулятор',quantity:1,saleKopeks:170000,status:'consumed'}]};
  const transactions=[];
  if(kind==='refusal'){
    Object.assign(order,{issuedAt:null,returnedAt:day,status:'cancelled',workName:'Диагностика',
      returnReason:'Клиент отказался от замены аккумулятора',laborKopeks:20000,agreedKopeks:20000,parts:[]});
    transactions.push({kind:'payment',account:'cash',amount:70000,orderId:order.id,at:day},
      {kind:'refund',account:'cash',amount:50000,orderId:order.id,at:day});
  }else if(kind==='settlement'){
    transactions.push({kind:'payment',account:'bank',amount:order.agreedKopeks,orderId:order.id,at:day});
  }
  return printMarkup({settings,orders:[order],transactions},order,kind,mode);
}

function bindSamples(settings,mode){
  const form=settings.querySelector('#settings-form'),dialog=settings.querySelector('#settings-sample');
  if(!form||!dialog)return;
  const inline=settings.querySelector('.sample-aside .sample-paper'),full=dialog.querySelector('.sample-paper');
  const pristine=new URLSearchParams(new FormData(form)).toString();
  const dirty=form.querySelector('.settings-dirty');
  const toggle=dialog.querySelector('[data-show-terms]'),apply=dialog.querySelector('[data-use-terms]');
  const note=dialog.querySelector('[data-proof-note]');
  let kind='intake',paper=false;
  function paint(next=kind){
    const changed=kind!==next;
    kind=next;
    for(const button of settings.querySelectorAll('[data-sample]')){
      button.setAttribute('aria-pressed',String(button.dataset.sample===kind));
    }
    if(changed)paper=false;
    inline.innerHTML=renderSample(form,kind,mode,paper);
    const table=inline.querySelector('.receipt-table');
    if(table?.tHead&&table.tBodies[0]){
      const labels=Array.from(table.tHead.rows[0].cells,cell=>cell.getAttribute('aria-label')||cell.textContent.replace(', ₽',''));
      for(const row of table.tBodies[0].rows)for(const index of [1,3,4,5,6]){
        if(row.cells[index])row.cells[index].dataset.caption=labels[index];
      }
    }
    toggle.hidden=!Object.hasOwn(paperTerms,kind);
    apply.hidden=!paper;
    toggle.textContent=paper?'Вернуться к моему тексту':kind==='intake'?'Условия с бумажной квитанции':'Условия с бумажного талона';
    const fromPaper=paper||!form.elements.namedItem(kind+'Terms')?.value.trim();
    note.textContent=!fromPaper||toggle.hidden?'Пробная печать вымышленного заказа. Настройки не изменятся.':
      kind==='intake'?'В пункте 4 оставлено место для тарифа, как на бумажной квитанции. Проверьте условия хранения и диагностики.':
      'На образце шесть пунктов, включая проверку во всех режимах. Перед сохранением сверьте их с практикой сервиса.';
    if(dialog.open)full.innerHTML=inline.innerHTML;
    if(changed)inline.scrollTop=full.scrollTop=0;
  }
  toggle.onclick=()=>{
    paper=!paper;
    paint();
    full.querySelector('.receipt-terms')?.scrollIntoView({block:'start'});
  };
  apply.onclick=()=>{
    if(!paper||!Object.hasOwn(paperTerms,kind))return;
    const field=form.elements.namedItem(kind+'Terms'),source=paperTerms[kind];
    const label=kind==='intake'?'приёма':'гарантии';
    if(field.value.trim()&&field.value!==source&&!window.confirm('Заменить введённый текст '+label+'? Изменения попадут в документы только после сохранения настроек.'))return;
    dialog.close();
    paper=false;
    field.value=source;
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.focus();
    const fee=source.indexOf('___');
    if(fee>=0)field.setSelectionRange(fee,fee+3);
    else {field.setSelectionRange(0,0);field.scrollTop=0;}
  };
  dialog.querySelector('[data-print-sample]').onclick=()=>{
    if(!dialog.open)return;
    const html=renderSample(form,kind,mode,paper);
    // Keep only the real print template in the print area. A modal in the top
    // layer can obscure the sheet in some print engines.
    dialog.close();
    printHtml(html);
  };
  for(const button of settings.querySelectorAll('[data-sample]'))button.onclick=()=>paint(button.dataset.sample);
  for(const button of settings.querySelectorAll('[data-open-sample]'))button.onclick=()=>{
    paper=false;
    paint();
    full.innerHTML=inline.innerHTML;
    dialog.showModal();
    full.scrollTop=0;
  };
  dialog.querySelector('[data-close-sample]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if(!dialog.open){
      full.replaceChildren();
      if(paper){paper=false;paint();}
    }
  });
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  form.addEventListener('input',event=>{
    const changed=new URLSearchParams(new FormData(form)).toString()!==pristine;
    if(changed!==Boolean(dirty.textContent))dirty.textContent=changed?'Есть несохранённые изменения':'';
    const target={warrantyTerms:'warranty',warrantyText:'warranty',intakeTerms:'intake'}[event.target.name];
    paint(target||kind);
    if(!inline.clientHeight)return;
    if(['name','city','address','phone'].includes(event.target.name))inline.scrollTop=0;
    if(target){
      const line=inline.querySelector(event.target.name==='warrantyText'?'.receipt-lines + p':'.receipt-terms');
      if(line){
        // Keep the text being edited in view without scrolling the outer form.
        const area=inline.getBoundingClientRect(),box=line.getBoundingClientRect();
        if(box.top<area.top||box.bottom>area.bottom)inline.scrollTop+=box.top-area.top-28;
      }
    }
  });
  paint();
}

function exchangeSettings(){
  return `<div class="exchange-layout">${transferSection()}
    <aside class="exchange-help">
      <div><h3>Как загрузить данные</h3>
      <p>Нажмите «Импорт», скачайте шаблон и заполните его. Проверьте новые строки и дубли до подтверждения.</p></div>
      <div><h3>Что попадёт в выгрузку</h3>
      <p>«Экспорт» скачает CSV выбранного раздела. <button type="button" data-settings-jump="launch">Резервная копия в JSON</button></p></div>
    </aside></div>`;
}

export function settingsView(s,u={}){
  if(u.session&&!['owner','admin'].includes(u.session.role))return '';
  const mode=u.mode||'real';
  const sections=[
    ['service','Сервис и документы',serviceSettings(s.settings,Boolean(u.session)),'table'],
    ...(u.session?[['staff','Сотрудники','<div id="staff-panel"></div>','users']]:[]),
    ['transfer','Импорт и экспорт',exchangeSettings(),'transfer'],
    ['integrations','Подключения',integrations(u.session,mode),'link'],
    ['launch','Кассы и резервная копия',launchSection(s,mode),'wallet'],
  ];
  const selected=sections.some(([key])=>key===u.settingsTab)?u.settingsTab:'service';
  return `<div class="management-settings">
    ${pageHeading('Настройки','',btn('help',icon('help','sm')+'Как провести смену','data-shift-help'))}
    <div class="settings-tabs" role="tablist" aria-label="Разделы настроек">
      ${sections.map(([key,label,,glyph])=>`<button type="button" role="tab" id="settings-tab-${key}" data-settings-tab="${key}"
        aria-controls="settings-panel-${key}" aria-selected="${key===selected}" tabindex="${key===selected?'0':'-1'}">${icon(glyph,'sm')}${label}</button>`).join('')}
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
  bindSamples(settings,u.mode||'real');
  for(const jump of settings.querySelectorAll('[data-settings-jump]'))jump.onclick=()=>{
    const tab=tabs.find(item=>item.dataset.settingsTab===jump.dataset.settingsJump);
    if(tab){tab.click();tab.focus();}
  };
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

export function renderPage(s,u){
  return ({sales:salesView,payroll:payrollView,archive:archiveView,orders:ordersView,overview:overviewView,stock:stockView,
    parts:partsView,purchases:purchasesView,finance:financeView,reports:reportsView,clients:clientsView,settings:settingsView})[u.page](s,u);
}
