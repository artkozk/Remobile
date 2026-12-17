import {canonicalDevice,matchesSamsungVariant} from './device-model.js';
import {inferPartDeviceType,serviceOptions} from './device-types.js';
import {estimateRepair,partGrade,partFrame,GRADE_LABELS} from './pricing.js';
import {frame} from './forms.js';
import {intakeFields} from './intake.js';
import {SERVICE_TYPES,addedWorkAmount,partService,fitsModel,partsAmount,isClosed,available,rub} from './shared.js';
import {adaptiveScore} from './adaptive-search.js';
import {e,btn,field,input,options,notice,empty,date} from './ui-utils.js';

function fits(part,device){return matchesSamsungVariant(device,part.model,part.name)??(fitsModel(part,device)||Boolean(device&&adaptiveScore(device,part.model||part.name,{protectModel:true})));}
export function matchingParts(s,o,component='',query=''){
  const accepts=p=>{
    const type=inferPartDeviceType(p);
    return (!o.deviceType||o.deviceType==='Другое'||!type||type===o.deviceType)
      &&(!component||component==='other'||partService(p)===component)
      &&fits(p,o.device)&&adaptiveScore(query,[p.name,p.sku,p.model].join(' '),{protectModel:true});
  };
  return {stock:s.stock.filter(p=>p.quantity>0&&accepts(p)&&available(s,p)>0),offers:s.catalog.filter(p=>p.source!=='public-live'&&(p.stock>0||p.stock===null&&p.availability==='in_stock')&&accepts(p)).sort((a,b)=>a.price-b.price)};
}
export function modelCatalog(s,device,q='',config={}){
  let model;try{model=canonicalDevice(config.modelQuery||device);}catch{return empty('Укажите модель устройства','Введите марку и модель для поиска цены и совместимых запчастей.');}
  if(!model)return empty('Укажите модель устройства','');
  const component=config.component||'',o=config.order||{id:'',parts:[],device:model,priceConfirmed:false},found=matchingParts(s,{...o,device:model},component,q);
  const live=(config.publicResult?.offers||[]).filter(p=>fits(p,model)&&adaptiveScore(q,[p.name,p.model,p.sku].join(' '),{protectModel:true}));
  const entries=[...found.stock.map(part=>({part,source:'stock'})),...found.offers.map(part=>({part,source:'catalog'})),...live.map(part=>({part,source:'supplier'}))];
  const filtered=entries.filter(({part})=>(!component||partService(part)===component)&&(!config.grade||partGrade(part)===config.grade)&&(!config.frame||partFrame(part)===config.frame));
  const priority=['display','battery','housing','charging','camera','speaker','glass','other'];
  filtered.sort((a,b)=>Number(b.source==='stock')-Number(a.source==='stock')||priority.indexOf(partService(a.part))-priority.indexOf(partService(b.part))||(a.part.price??a.part.unitCost)-(b.part.price??b.part.unitCost));
  const rows=filtered.map(({part:p,source})=>{
    const quote=estimateRepair({device:model,part:p,source,defaultLaborKopeks:s.settings.defaultLabor,manualLaborKopeks:config.quoteLaborKopeks??null,otherPartsKopeks:partsAmount(o),otherWorkKopeks:addedWorkAmount(o)});
    const own=source==='stock',blocked=quote.blocked,unavailable=!own&&(source==='supplier'?p.availability!=='in_stock':p.stock===0),stale=source==='supplier'&&(p.stale||p.expiresAt&&Date.parse(p.expiresAt)<=Date.now());
    const frame=partFrame(p),label=blocked?'Не устанавливаем на iPhone':unavailable?'Наличие не подтверждено':stale?'Обновите цену':config.order?'Выбрать запчасть':'Выбрать вариант';
    const service=partService(p),quantity=own?available(s,p):p.stock;
    const availability=quantity>0?`В наличии · ${quantity} шт.`:p.availability==='in_stock'?'В наличии · количество неизвестно':p.availability==='out_of_stock'?'Нет в наличии':p.availability==='in_transit'?'В пути':p.availability==='on_order'?'Под заказ':'Наличие уточняется';
    const detail=[p.productCode&&p.productCode===p.sku?'Код '+p.productCode:p.sku||'Без артикула',GRADE_LABELS[quote.grade],frame==='unknown'?'':frame==='with'?'С рамкой':'Без рамки'].filter(Boolean).join(' · ');
    const purchaseInfo=[p.priceScope,p.checkedAt?date(p.checkedAt,true):''].filter(Boolean).join(' · ');
    const breakdown=[['Деталь',quote.partKopeks],['работа',quote.laborKopeks],['доставка',quote.deliveryKopeks],
      ['детали в заказе',quote.otherPartsKopeks],['работы в заказе',quote.otherWorkKopeks],['округление',quote.roundingKopeks]];
    const breakdownText=breakdown.filter(([,price],index)=>index<2||price).map(([title,price])=>`${title} ${rub(price)}`).join(' + ');
    const choice=`data-id="${e(p.id)}" data-source="${source}" data-order="${e(o.id)}" data-service="${service}"
      data-total="${quote.repairKopeks}" data-part-price="${quote.partKopeks}" data-supplier="${e(p.supplierId)}"
      data-query="${e(p.query||model)}" ${blocked||unavailable||stale?'disabled':''}`;
    const supplier=e(own?'Свой склад':p.supplier||'Прайс');
    return `<tr class="quote-row ${blocked?'excluded':''}">
      <td class="quote-name"><span class="cell-title">${e(p.name)}</span><small class="cell-sub">${e(detail)} · ${e(SERVICE_TYPES[service])}</small></td>
      <td class="quote-source">${p.productUrl?`<a href="${e(p.productUrl)}" target="_blank" rel="noopener">${supplier}</a>`:supplier}
      ${purchaseInfo?`<small class="cell-sub">${e(purchaseInfo)}</small>`:''}</td>
      <td class="quote-availability">${e(availability)}</td>
      <td class="money">${rub(quote.partKopeks)}</td>
      <td class="money" title="${e(breakdownText)}"><strong>${rub(quote.repairKopeks)}</strong><small class="quote-breakdown">${e(breakdownText)}</small></td>
      <td>${btn('quote-select',label,choice,'sm')}</td></tr>`;
  }).join('');
  const shops=config.publicResult?.suppliers||[];
  const errors=[...new Set(shops.filter(shop=>shop.status==='error').map(shop=>shop.supplier).filter(Boolean))];
  const more=shops.some(shop=>shop.totalPages>shop.fetchedPages);
  const cached=shops.filter(shop=>shop.snapshot).map(shop=>shop.checkedAt).sort()[0];
  const attrs='data-query="'+e(model)+'" data-order="'+e(o.id)+'"';
  const authError=shops.some(shop=>shop.errors?.some(item=>item.code==='smart48_auth'));
  const actions=config.publicLoading?'':(more?btn('supplier-more','Все предложения',attrs,'sm'):'')+
    (shops.length||config.publicError?btn('supplier-search',errors.length?'Повторить поиск':'Обновить цены',attrs,'sm'):'');
  const table=rows?`<div class="table-scroll quotes-scroll"><table><thead><tr><th scope="col">Запчасть</th><th scope="col">Поставщик</th>
    <th scope="col">Наличие</th><th scope="col" class="money">Цена детали</th><th scope="col" class="money">Ремонт</th>
    <th scope="col"><span class="sr-only">Действия</span></th></tr></thead><tbody>${rows}</tbody></table></div>`:'';
  const feedback=config.publicLoading?'Проверяем предложения поставщиков…':authError?'Smart48 не подтвердил вход. Цены кабинета недоступны.':errors.length?'Не удалось обновить '+errors.join(', ')+'.':cached?'Цены и остатки проверены '+date(cached,true):'';
  const results=`<div id="repair-results" class="spaced" aria-busy="${!!config.publicLoading}">
    <div class="detail-section-head"><span class="small muted" role="status">${e(feedback||`Запчастей найдено: ${filtered.length}`)}</span><div class="row-actions">${actions}</div></div>
    ${table||(!config.publicLoading?empty('Подходящих деталей нет','Проверьте модель или измените фильтры.'):'' )}</div>`;
  if(config.resultsOnly)return results;
  return '<p class="model-detected">Модель <b>'+e(model)+'</b></p><div class="catalog-filters form-grid">'+field('Вид ремонта','<select id="picker-component">'+options([['','Все детали'],...serviceOptions(o.deviceType)],component)+'</select>')+field('Уточнить',input('query',q,'text','id="picker-search" placeholder="Цвет, артикул или название"'))+'</div><details class="intake-more"><summary>Дополнительные фильтры</summary><div class="form-grid">'+field('Качество','<select id="picker-grade">'+options([['','Все варианты'],...Object.entries(GRADE_LABELS)],config.grade||'')+'</select>')+field('Рамка','<select id="picker-frame">'+options([['','Любая'],['with','С рамкой'],['without','Без рамки']],config.frame||'')+'</select>')+field('Цена работы, ₽',input('quoteLaborKopeks',config.quoteLaborKopeks===undefined?'':config.quoteLaborKopeks/100,'number','id="quote-labor" min="0" step="0.01" placeholder="Автоматически"'))+'</div></details>'+results;
}
export function partsPicker(s,o,q='',config={}){
  const receive=o?btn('order-stock-receipt','Принять новую запчасть на склад','data-id="'+e(o.id)+'"','ghost'):'';
  return frame('Выбрать запчасть',o?'№ '+e(o.number)+' · '+e(o.device):'',modelCatalog(s,o?.device||'',q,{...config,order:o}),{back:o?.id||'',footer:receive});
}
export function attachForm(s,part,source,orderId='',quote={}){
  if(!part)return frame('Предложение недоступно','',notice('Обновите предложения и выберите деталь заново.','warning'),{back:orderId});
  const orders=s.orders.filter(o=>!isClosed(o)&&o.status!=='ready'),o=orders.find(o=>o.id===orderId)||orders[0],own=source==='stock';
  const price=Number.isSafeInteger(quote.partKopeks)?quote.partKopeks:own?(part.saleKopeks??part.unitCost):part.price;
  const quoted=estimateRepair({device:o?.device||part.model,part,source,defaultLaborKopeks:s.settings.defaultLabor,otherPartsKopeks:o?partsAmount(o):0,otherWorkKopeks:o?addedWorkAmount(o):0});
  const full=Number.isSafeInteger(quote.repairKopeks)?quote.repairKopeks:quoted.repairKopeks;
  const service=partService(part);
  return frame('Добавить запчасть',e(part.name),`<div class="form-grid">${field('Ремонт',`<select name="orderId" required>${options(orders.map(item=>[item.id,`#${item.number} · ${item.device} · ${item.customer}`]),o?.id)}</select>`,true)}${field('Работа заполняется автоматически',`<select name="serviceId">${options(Object.entries(SERVICE_TYPES),service)}</select>`,true)}${field('Стоимость ремонта целиком, ₽',input('repairTotalKopeks',full/100,'number','required min="0" step="0.01"'))}${field('Запчасть в составе ремонта, ₽',input('saleKopeks',price/100,'number','required min="0" step="0.01"'))}</div>
    <div class="cost-box" id="repair-split" data-other-parts="${o?partsAmount(o):0}"><div class="summary-row"><span>Общий итог</span><strong data-split="total">${rub(full)}</strong></div><div class="summary-row"><span>Запчасти выделяются из итога</span><strong data-split="parts">${rub(price+(o?partsAmount(o):0))}</strong></div><div class="summary-row total"><span>Остаётся стоимость работы</span><strong data-split="labor">${rub(full-price-(o?partsAmount(o):0))}</strong></div></div>
    ${source==='supplier'?notice('Цена получена с публичной страницы и не подтверждена для вашего аккаунта и региона. Сохранится только черновик общей закупки. Перед отправкой потребуется проверить цену и наличие.','warning'):''}${notice(own?'После сохранения деталь зарезервируется под этот ремонт. Итог ремонта не увеличится.':'Позиция попадёт в общую корзину этого поставщика. Сам заказ поставщику сейчас не отправляется.')}`,{form:orders.length?'attach-form':'',submit:own?'Добавить и зарезервировать':'Добавить в общую корзину',back:orderId});
}
export function editOrder(s,o){return frame('Изменить заказ #'+e(o.number),e(o.device),intakeFields(s,o),{form:'edit-order-form',submit:'Сохранить',back:o.id});}
