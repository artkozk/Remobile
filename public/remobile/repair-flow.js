import {canonicalDevice,matchesSamsungVariant} from './device-model.js';
import {inferPartDeviceType,serviceOptions} from './device-types.js';
import {estimateRepair,partGrade,partFrame,GRADE_LABELS} from './pricing.js';
import {frame} from './forms.js';
import {intakeFields} from './intake.js';
import {SERVICE_TYPES,addedWorkAmount,partService,fitsModel,partsAmount,total,workAmount,paid,isClosed,available,rub} from './shared.js';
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
function alreadyInOrder(order,part,source){
  return (order.parts||[]).filter(line=>line.status!=='released'&&(
    source==='stock'?line.stockId===part.id||Boolean(line.stockId&&part.sku&&line.sku===part.sku):line.offerId===part.id
  )).reduce((sum,line)=>sum+line.quantity,0);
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
    const own=source==='stock',quantity=own?available(s,p):p.stock;
    const price=own?(p.saleKopeks??p.unitCost):p.price;
    const quote=Number.isSafeInteger(price)&&price>=0?estimateRepair({
      device:model,part:p,source,defaultLaborKopeks:s.settings.defaultLabor,manualLaborKopeks:config.quoteLaborKopeks??null,
      otherPartsKopeks:partsAmount(o),otherWorkKopeks:addedWorkAmount(o),
    }):null;
    const unavailable=!own&&(source==='supplier'?p.availability!=='in_stock'||p.stock===0:p.stock===0);
    const stale=source==='supplier'&&(p.stale||p.expiresAt&&Date.parse(p.expiresAt)<=Date.now());
    const blocked=!quote?'Нет цены':quote.blocked?'Не устанавливаем на iPhone':unavailable?'Наличие не подтверждено':stale?'Обновите цену':'';
    const inOrder=alreadyInOrder(o,p,source);
    const label=blocked||(inOrder?'Добавить ещё':config.order?'Выбрать запчасть':'Выбрать вариант');
    const service=partService(p),frame=partFrame(p);
    const availability=own?`Свободно · ${quantity} шт.`:quantity===0?'Нет в наличии':quantity>0?`В наличии · ${quantity} шт.`:p.availability==='in_stock'?'В наличии · количество неизвестно':p.availability==='out_of_stock'?'Нет в наличии':p.availability==='in_transit'?'В пути':p.availability==='on_order'?'Под заказ':'Наличие уточняется';
    const detail=[p.productCode&&p.productCode===p.sku?'Код '+p.productCode:p.sku||'Без артикула',GRADE_LABELS[partGrade(p)],frame==='unknown'?'':frame==='with'?'С рамкой':'Без рамки'].filter(Boolean).join(' · ');
    const purchaseInfo=[p.priceScope,p.checkedAt?date(p.checkedAt,true)+' мск':''].filter(Boolean).join(' · ');
    const breakdown=quote?[['Деталь',quote.partKopeks],['работа',quote.laborKopeks],['доставка',quote.deliveryKopeks],
      ['детали в заказе',quote.otherPartsKopeks],['работы в заказе',quote.otherWorkKopeks],['округление',quote.roundingKopeks]]:[];
    const breakdownText=breakdown.filter(([,price],index)=>index<2||price).map(([title,price])=>`${title} ${rub(price)}`).join(' + ');
    const choice=`data-id="${e(p.id)}" data-source="${source}" data-order="${e(o.id)}" data-service="${service}"
      data-total="${quote?.repairKopeks??''}" data-part-price="${quote?.partKopeks??''}" data-supplier="${e(p.supplierId)}"
      data-query="${e(p.query||model)}" ${blocked?'disabled':''}`;
    const supplier=e(own?'Свой склад':p.supplier||'Прайс');
    const key=JSON.stringify([source,p.supplierId,p.id]);
    return `<tr data-offer="${e(key)}" class="quote-row ${quote?.blocked?'excluded':''}">
      <td class="quote-name"><span class="cell-title">${e(p.name)}</span><small class="cell-sub">${e(detail)} · ${e(SERVICE_TYPES[service])}</small>
        ${inOrder?`<span class="quote-already">Уже в заказе · ${inOrder} шт.</span>`:''}</td>
      <td class="quote-source">${p.productUrl?`<a href="${e(p.productUrl)}" target="_blank" rel="noopener">${supplier}</a>`:supplier}
      ${purchaseInfo?`<small class="cell-sub">${e(purchaseInfo)}</small>`:''}</td>
      <td class="quote-availability">${e(availability)}</td>
      <td class="money">${quote?rub(quote.partKopeks):'Нет цены'}</td>
      <td class="money" title="${e(breakdownText)}">${quote?`<strong>${rub(quote.repairKopeks)}</strong><small class="quote-breakdown">${e(breakdownText)}</small>`:'—'}</td>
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
    <th scope="col">Наличие</th><th scope="col" class="money">Цена детали</th><th scope="col" class="money">${config.order?'После добавления':'Ремонт'}</th>
    <th scope="col"><span class="sr-only">Действия</span></th></tr></thead><tbody>${rows}</tbody></table></div>`:'';
  const feedback=config.publicLoading?'Проверяем предложения поставщиков…':authError?'Smart48 не подтвердил вход. Цены кабинета недоступны.':errors.length?'Не удалось обновить '+errors.join(', ')+'.':cached?'Цены и остатки проверены '+date(cached,true):'';
  const catalog=JSON.stringify([model,q,o.id,component,config.grade,config.frame]);
  const results=`<div id="repair-results" class="spaced" data-catalog="${e(catalog)}" aria-busy="${!!config.publicLoading}">
    ${config.order?`<div class="quote-current">${o.priceConfirmed===false?'Цена пока не согласована':`Сейчас <strong>${rub(total(o))}</strong>`}. Основная работа${workAmount(o)>addedWorkAmount(o)?' ('+rub(workAmount(o)-addedWorkAmount(o))+')':''} пересчитается.</div>`:''}
    <div class="detail-section-head"><span class="small muted" role="status">${e(feedback||`Запчастей найдено: ${filtered.length}`)}</span><div class="row-actions">${actions}</div></div>
    ${table||(!config.publicLoading?empty('Подходящих деталей нет','Проверьте модель или измените фильтры.'):'' )}</div>`;
  if(config.resultsOnly)return results;
  const detected=config.order?'':'<p class="model-detected">Модель <b>'+e(model)+'</b></p>';
  return detected+'<div class="catalog-filters form-grid">'+field('Вид ремонта','<select id="picker-component">'+options([['','Все детали'],...serviceOptions(o.deviceType)],component)+'</select>')+field('Уточнить',input('query',q,'text','id="picker-search" placeholder="Цвет, артикул или название"'))+'</div><details class="intake-more"><summary>Дополнительные фильтры</summary><div class="form-grid">'+field('Качество','<select id="picker-grade">'+options([['','Все варианты'],...Object.entries(GRADE_LABELS)],config.grade||'')+'</select>')+field('Рамка','<select id="picker-frame">'+options([['','Любая'],['with','С рамкой'],['without','Без рамки']],config.frame||'')+'</select>')+field('Цена работы, ₽',input('quoteLaborKopeks',config.quoteLaborKopeks===undefined?'':config.quoteLaborKopeks/100,'number','id="quote-labor" min="0" step="0.01" placeholder="Автоматически"'))+'</div></details>'+results;
}

// Приход второго прайса не должен менять строку под указателем. При явной
// смене фильтров заново применяем обычную сортировку из modelCatalog.
export function updateCatalogResults(target,html){
  const fragment=document.createElement('template');
  fragment.innerHTML=html;
  const next=fragment.content.firstElementChild;
  const before=target.querySelector('tbody'),after=next.querySelector('tbody');
  if(!before||!after||target.dataset.catalog!==next.dataset.catalog){
    target.replaceWith(next);
    return next;
  }
  target.setAttribute('aria-busy',next.getAttribute('aria-busy'));
  const current=target.querySelector('.detail-section-head'),fresh=next.querySelector('.detail-section-head');
  current.querySelector('[role=status]').textContent=fresh.querySelector('[role=status]').textContent;
  const actions=current.querySelector('.row-actions'),newActions=fresh.querySelector('.row-actions');
  if(!actions.isEqualNode(newActions))actions.replaceWith(newActions);
  const pending=new Map([...after.rows].map(row=>[row.dataset.offer,row]));
  for(const row of [...before.rows]){
    const match=pending.get(row.dataset.offer);
    if(!match){row.remove();continue;}
    pending.delete(row.dataset.offer);
    // prepareTables adds responsive roles and labels to each cell. Compare
    // contents only, keeping the focused button connected for unchanged prices.
    for(let i=0;i<row.cells.length;i++){
      const cell=row.cells[i],replacement=match.cells[i];
      if(cell.title!==replacement.title||cell.innerHTML!==replacement.innerHTML){
        cell.replaceWith(replacement.cloneNode(true));
      }
    }
    row.className=match.className;
  }
  before.append(...pending.values());
  return target;
}
export function partsPicker(s,o,q='',config={}){
  const receive=o?btn('order-stock-receipt','Принять новую запчасть на склад','data-id="'+e(o.id)+'"','ghost'):'';
  return frame('Выбрать запчасть',o?'№ '+e(o.number)+' · '+e(o.device):'',modelCatalog(s,o?.device||'',q,{...config,order:o}),{back:o?.id||'',footer:receive});
}
export function supplierPriceInfo(part){
  const at=part.checkedAt||part.updatedAt;
  return [part.priceScope||part.supplier||'Цена поставщика',rub(part.price),at?date(at,true)+' мск':''].filter(Boolean).join(' · ');
}

function attachmentPrice(s,o,part,source,quote,price){
  const next=estimateRepair({
    device:o?.device||part.model,part,source,defaultLaborKopeks:s.settings.defaultLabor,
    manualLaborKopeks:quote?.manualLaborKopeks??null,otherPartsKopeks:o?partsAmount(o):0,otherWorkKopeks:o?addedWorkAmount(o):0,
  });
  // An allocation edited before changing the repair must still fit in the
  // suggested total. Manual edits to the total itself are never clamped.
  return {...next,full:Math.max(next.repairKopeks,next.otherPartsKopeks+next.otherWorkKopeks+price)};
}

export function refreshAttachment(drawer,s,open,amount,orderChanged=false){
  const form=drawer.querySelector('#attach-form');
  if(!form||!open?.part)return false;
  const order=s.orders.find(o=>o.id===form.elements.orderId.value);
  const submit=drawer.querySelector('[form=attach-form][type=submit]');
  if(!order){submit.disabled=true;return false;}
  const allocation=form.elements.saleKopeks,repair=form.elements.repairTotalKopeks;
  const price=amount(allocation.value);
  const quote=attachmentPrice(s,order,open.part,open.source,open.quote,price);
  if(orderChanged)repair.value=quote.full/100;
  const full=amount(repair.value),parts=partsAmount(order)+price,work=addedWorkAmount(order);
  const labor=full-parts-work,received=paid(s,order.id);
  const box=form.querySelector('#repair-split');
  const units=alreadyInOrder(order,open.part,open.source);
  const current=order.priceConfirmed===false?'Цена пока не согласована':'Сейчас '+rub(total(order));
  form.querySelector('#attachment-current').textContent=units?current+'. Этот артикул уже в заказе · '+units+' шт. Добавится ещё одна деталь.':current;
  for(const [key,value]of Object.entries({total:full,parts,work,labor})){
    box.querySelector('[data-split='+key+']').textContent=rub(value);
  }
  box.querySelector('[data-split=work]').parentElement.hidden=!work;
  const details=[quote.deliveryKopeks?'доставка '+rub(quote.deliveryKopeks):'',quote.roundingKopeks?'округление '+rub(quote.roundingKopeks):''].filter(Boolean);
  box.querySelector('[data-split=details]').textContent=full===quote.repairKopeks&&price===quote.partKopeks&&details.length?
    'Работа '+rub(quote.laborKopeks)+' + '+details.join(' + '):'';
  const error=!allocation.validity.valid||!repair.validity.valid?'Введите обе суммы в рублях с точностью до копейки.':
    labor<0?'Укажите не меньше '+rub(parts+work)+'. Это сумма всех деталей'+(work?' и дополнительных работ':'')+'.':
    full<received?'Итог ниже уже внесённых '+rub(received)+'. Проверьте сумму ремонта.':'';
  box.classList.toggle('negative',!!error);
  form.querySelector('#attachment-problem').textContent=error;
  repair.setAttribute('aria-invalid',String(!!error));
  if(!submit.hasAttribute('aria-busy'))submit.disabled=!!error;
  return !error;
}

export function attachForm(s,part,source,orderId='',quote={}){
  if(!part)return frame('Предложение недоступно','',notice('Обновите предложения и выберите деталь заново.','warning'),{back:orderId});
  const orders=s.orders.filter(o=>!isClosed(o)&&o.status!=='ready'),o=orders.find(o=>o.id===orderId)||orders[0],own=source==='stock';
  const price=Number.isSafeInteger(quote.partKopeks)?quote.partKopeks:own?(part.saleKopeks??part.unitCost):part.price;
  const {full}=attachmentPrice(s,o,part,source,quote,price);
  const service=partService(part);
  return frame('Добавить запчасть',e(part.name),`<div class="form-grid">${field('Ремонт',`<select name="orderId" required>${options(orders.map(item=>[item.id,`#${item.number} · ${item.device} · ${item.customer}`]),o?.id)}</select>`,true)}${field('Работа заполняется автоматически',`<select name="serviceId">${options(Object.entries(SERVICE_TYPES),service)}</select>`,true)}${field('Стоимость ремонта целиком, ₽',input('repairTotalKopeks',full/100,'number','required min="0" step="0.01" aria-describedby="attachment-problem"'))}${field('Запчасть в составе ремонта, ₽',input('saleKopeks',price/100,'number','required min="0" step="0.01" aria-describedby="attachment-problem"'))}</div>
    <p id="attachment-current" class="small muted"></p>
    <div class="cost-box" id="repair-split">
      <div class="summary-row"><span>После добавления</span><strong data-split="total">${rub(full)}</strong></div>
      <div class="summary-row"><span>Все запчасти</span><strong data-split="parts">${rub(price+(o?partsAmount(o):0))}</strong></div>
      <div class="summary-row" hidden><span>Дополнительные работы</span><strong data-split="work"></strong></div>
      <div class="summary-row total"><span>Остаток на работу и расходы</span><strong data-split="labor">${rub(full-price-(o?partsAmount(o)+addedWorkAmount(o):0))}</strong></div>
      <small class="cell-sub" data-split="details"></small>
    </div>
    <p id="attachment-problem" role="status"></p>
    ${source==='supplier'?notice('<span data-supplier-price>'+e(supplierPriceInfo(part))+'</span><br>Сохранится черновик закупки. Перед оформлением проверьте цену и наличие.') : ''}${notice(own?'Деталь добавится к остальным и будет зарезервирована. Общий итог заменит прежнюю сумму ремонта.':'Позиция добавится в корзину. Заказ поставщику пока не отправлен.')}`,{form:orders.length?'attach-form':'',submit:own?'Добавить и зарезервировать':'Добавить в общую корзину',back:orderId});
}
export function editOrder(s,o){return frame('Изменить заказ #'+e(o.number),e(o.device),intakeFields(s,o),{form:'edit-order-form',submit:'Сохранить',back:o.id});}
