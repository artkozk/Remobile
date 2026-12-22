import {partSummary,partReference,partLabel,comparisonNote,compareParts,readingOffers} from './part-comparison.js';
import {workMaterialPlan} from './work-materials.js';
import {canonicalDevice} from './device-model.js';
import {inferPartDeviceType,serviceOptions} from './device-types.js';
import {partFrame,GRADE_LABELS} from './pricing.js';
import {serviceQuote,sourceGroup,sourceGrade,sourceQuality} from './service-quote.js';
import {componentOptions,componentLabels,componentMatches,matchesServiceModel,partComponent} from './service-components.js';
import {frame} from './forms.js';
import {intakeFields} from './intake.js';
import {SERVICE_TYPES,addedWorkAmount,partService,fitsModel,partsAmount,total,workAmount,paid,isClosed,available,rub} from './shared.js';
import {adaptiveScore} from './adaptive-search.js';
import {e,btn,field,input,options,notice,empty,date} from './ui-utils.js';

function fits(part,device){return matchesServiceModel(device,part)??(fitsModel(part,device)||Boolean(device&&adaptiveScore(device,part.model||part.name,{protectModel:true})));}
function matchesDetail(part,q){
  return adaptiveScore(q,[part.name,part.model,part.sku,part.productCode,part.supplierProductId,part.color,part.quality,part.supplier].join(' '),{protectModel:true});
}
function isCompatible(part,order){
  const type=inferPartDeviceType(part);
  return (!order.deviceType||order.deviceType==='Другое'||!type||type===order.deviceType)&&fits(part,order.device);
}
export function matchingParts(s,o,component='',query=''){
  const accepts=p=>componentMatches(p,component)&&isCompatible(p,o)&&matchesDetail(p,query);
  // A reserved item or a zero in a CSV file is still a match. Its action is
  // disabled in the row, independently of eligibility checks on the server.
  return {stock:s.stock.filter(accepts),offers:s.catalog.filter(p=>p.source!=='public-live'&&accepts(p))};
}

const sources=[['','Все'],['stock','Склад'],['catalog','Из файла'],['smart48','Smart48'],['liberti','Либерти']];
const sourceKey=entry=>entry.source==='supplier'?entry.part.supplierId:entry.source;
function sourceName(shop){
  return sources.find(([key])=>key===shop.supplierId)?.[1]||shop.supplier||'Поставщик';
}
function coverageLine(shop,entries){
  const pages=Number.isInteger(shop.fetchedPages)?shop.fetchedPages:null;
  const total=Number.isInteger(shop.totalPages)?shop.totalPages:null;
  const matched=shop.matchedItems??entries.filter(row=>sourceKey(row)===shop.supplierId).length;
  const facts=[];
  if(shop.status==='error')facts.push('Не удалось получить предложения');
  else{
    if(pages!==null)facts.push('Страницы '+pages+(total!==null?' из '+total:''));
    if(shop.returnedItems!=null)facts.push('прочитано '+shop.returnedItems+(shop.totalItems!=null?' из '+shop.totalItems:''));
    facts.push('к модели и виду ремонта подходит '+matched);
    if(shop.skippedItems>0)facts.push('ошибок чтения '+shop.skippedItems);
    if(pages>=20&&total>pages)facts.push('уточните модель, чтобы сузить запрос');
    if(shop.completeSearch===false||shop.status==='partial')facts.push('результат неполный');
    if(shop.checkedAt)facts.push((shop.snapshot?'сохранённый прайс от ':'проверено ')+date(shop.checkedAt,true)+' мск');
  }
  return `<li><strong>${e(sourceName(shop))}</strong><span>${e(facts.join(' · '))}</span></li>`;
}

function resultHeader(entries,shown,selectable,o,model,q,config){
  const shops=config.publicResult?.suppliers||[],source=config.catalogSource||'';
  const bySource=sources.map(([key,title])=>{
    const count=key?entries.filter(row=>sourceKey(row)===key).length:entries.length;
    return {key,title,count};
  });
  const tabs=bySource.map(({key,title,count})=>btn('catalog-source',`${title} <span>${count}</span>`,
    `data-filter="${key}" aria-pressed="${key===source}"`,'ghost')).join('');
  const mobile=options(bySource.map(({key,title,count})=>[key,title+' · '+count]),source);
  const errors=shops.filter(shop=>shop.status==='error');
  const authError=shops.some(shop=>shop.errors?.some(item=>item.code==='smart48_auth'));
  const incomplete=shops.some(shop=>shop.status==='partial'||shop.completeSearch===false);
  const more=shops.some(shop=>shop.totalPages>shop.fetchedPages&&shop.status!=='error');
  const expanded=!!config.publicResult?.expanded;
  const reset=!!(source||q||config.component||config.grade||config.frame);
  const summary=authError?'Smart48 не подтвердил вход. Цены кабинета недоступны.':
    config.publicLoading?'Проверяем предложения поставщиков…':
    errors.length?'Не удалось обновить '+errors.map(sourceName).join(', ')+'.':
    more&&!expanded?'Есть ещё страницы':
    incomplete||more?'Проверены не все позиции':
    `Можно выбрать ${selectable} из ${shown}`;
  const attrs=`data-query="${e(model)}" data-order="${e(o.id)}"`;
  const actions=config.publicLoading?'':
    (more&&!expanded?btn('supplier-more','<span class="wide-action">Загрузить ещё</span><span class="short-action">Ещё</span>',attrs+' aria-label="Загрузить ещё"','sm'):'')+
    (shops.length||config.publicError?btn('supplier-search',errors.length?'Повторить':'<span class="wide-action">Обновить цены</span><span class="short-action">Обновить</span>',errors.length?attrs:attrs+' aria-label="Обновить цены"','sm'):'');
  return `<div class="detail-section-head quote-tools">
    <div role="group" aria-label="Источник запчастей" class="quote-sources">${tabs}</div>
    <select id="picker-source" size="1" aria-label="Источник запчастей">${mobile}</select>
    <div class="row-actions">${actions}</div>
    <div class="quote-information">
      <details class="quote-coverage">
        <summary><span class="small" role="status">${e(summary)}</span><span class="coverage-link">Подробнее</span></summary>
        <div class="coverage-body">
          <p>Показано ${shown} · можно выбрать ${selectable}. Счётчики учитывают вид ремонта и уточнения. Недоступные позиции видны в списке.</p>
          ${shops.length?`<ul>${shops.map(shop=>coverageLine(shop,entries)).join('')}</ul>`:''}
          <p>Поставщик может вернуть и другие модели. Повторно проверим цену и наличие перед добавлением. Заказ поставщику автоматически не отправляется.</p>
        </div>
      </details>
      ${reset?btn('picker-reset',config.component&&!source&&!q&&!config.grade&&!config.frame?'Все детали':'Сбросить фильтры','','sm ghost'):''}
    </div>
  </div>`;
}
function availabilityText(p,source,quantity){
  if(source==='stock')return quantity>0?'Свободно · '+quantity+' шт.':p.quantity>0?'Всё в резерве':'Нет на складе';
  if(p.availability==='in_transit')return 'В пути';
  if(p.availability==='on_order')return 'Под заказ';
  if(p.availability==='out_of_stock'||quantity===0)return 'Нет в наличии';
  if(source==='supplier'&&p.availability!=='in_stock')return 'Наличие уточняется';
  if(quantity>0)return 'В наличии · '+quantity+' шт.';
  return source==='supplier'?'В наличии · количество неизвестно':'Наличие уточняется';
}

function supplierLabel(p,source){
  if(source==='stock')return 'Свой склад';
  const label=e(p.supplier||'Прайс');
  if(source==='supplier'&&p.productUrl){
    try{
      const url=new URL(p.productUrl);
      const origin={smart48:'https://smart-48.ru',liberti:'https://liberti.ru'}[p.supplierId];
      if(url.origin===origin&&!url.username&&!url.password){
        return `<a href="${e(url.href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      }
    }catch{ /* The product name remains visible without a link. */ }
  }
  return label;
}
function alreadyInOrder(order,part,source){
  return (order.parts||[]).filter(line=>line.status!=='released'&&(
    source==='stock'?line.stockId===part.id||Boolean(line.stockId&&part.sku&&line.sku===part.sku):line.offerId===part.id
  )).reduce((sum,line)=>sum+line.quantity,0);
}
function materialActions(order,plan,quote,attrs,label){
  const amount=total(order),extra=quote.repairKopeks==null?null:quote.repairKopeks-quote.otherPartsKopeks-quote.otherWorkKopeks;
  const possible=plan.choices.filter(item=>!item.reason);
  const actions=possible.map(({line})=>{
    const text=plan.automatic?label:possible.length===1?'Включить без доплаты':'В работу № '+(order.workLines.indexOf(line)+1);
    return btn('quote-select',text,attrs+' data-work-line="'+e(line.id)+'" data-total="'+amount+'"','sm action-link');
  });
  if(extra!=null&&extra>=quote.partKopeks)actions.push(btn('quote-separate','Отдельно +'+rub(extra),
    attrs+' data-work-line="separate" data-total="'+(amount+extra)+'"','sm ghost'));
  const details=plan.choices.map(({line,reason})=>{
    const number=plan.choices.length>1?'№ '+(order.workLines.indexOf(line)+1)+' · ':'';
    const split=reason||('деталь '+rub(quote.partKopeks)+' + работа '+rub(line.price-quote.partKopeks));
    return number+'«'+line.name+'» · '+split;
  });
  const detail=details.join(' · ');
  const heading=possible.length?rub(amount)+' без доплаты':extra!=null?rub(amount+extra):'Проверьте цену';
  return `<td class="money" title="${e(detail)}"><strong>${heading}</strong><small class="quote-breakdown">${e(detail)}</small></td>
    <td><div class="quote-work-actions">${actions.join('')}</div></td>`;
}
export function modelCatalog(s,device,q='',config={}){
  let model;try{model=canonicalDevice(config.modelQuery||device);}catch{return empty('Укажите модель устройства','Введите марку и модель для поиска цены и совместимых запчастей.');}
  if(!model)return empty('Укажите модель устройства','');
  const component=config.component||'',o=config.order||{id:'',parts:[],device:model,priceConfirmed:false},found=matchingParts(s,{...o,device:model},component,q);
  const live=(config.publicResult?.offers||[]).filter(p=>isCompatible(p,{...o,device:model})&&matchesDetail(p,q));
  const entries=[...found.stock.map(part=>({part,source:'stock'})),...found.offers.map(part=>({part,source:'catalog'})),...live.map(part=>({part,source:'supplier'}))];
  const filtered=entries.filter(({part})=>componentMatches(part,component)&&(!config.grade||sourceGrade(part,config.grade))&&(!config.frame||partFrame(part)===config.frame));
  const withParts={orders:s.orders.filter(order=>order.parts?.length)};
  const visible=filtered.filter(entry=>!config.catalogSource||sourceKey(entry)===config.catalogSource).map(({part:p,source})=>{
    const own=source==='stock';
    const quantity=own?available(withParts,p):p.stock;
    const unavailable=source==='supplier'?p.availability!=='in_stock'||quantity===0:!(quantity>0);
    const price=own?(p.saleKopeks??p.unitCost):p.price;
    const quote=Number.isSafeInteger(price)&&price>=0?serviceQuote({
      device:model,part:p,source,defaultLaborKopeks:s.settings.defaultLabor,manualLaborKopeks:config.quoteLaborKopeks??null,
      otherPartsKopeks:partsAmount(o),otherWorkKopeks:addedWorkAmount(o),
    }):null;
    const plan=quote&&workMaterialPlan(o,p,quote.partKopeks);
    const stale=source==='supplier'&&(p.stale||p.expiresAt&&Date.parse(p.expiresAt)<=Date.now());
    const blocked=!quote?'Нет цены':quote.blocked?'Не устанавливаем на iPhone':unavailable?(own?'Нет свободных':'Недоступно'):stale?'Обновите цену':
      quote.repairKopeks==null&&!plan?.choices.some(choice=>!choice.reason)?'Укажите цену работы':'';
    const service=partService(p);
    return {part:p,source,own,service,quantity,unavailable,summary:partSummary(p),quote,blocked,plan,
      group:sourceGroup(p),price:quote?.repairKopeks??-1};
  });
  const priority=['display','battery','housing','charging','camera','speaker','glass','joystick','other'];
  visible.sort((a,b)=>Number(a.unavailable)-Number(b.unavailable)||
    Number(!!a.blocked)-Number(!!b.blocked)||
    priority.indexOf(a.service)-priority.indexOf(b.service)||compareParts(a,b));
  let selectable=0;
  const rows=visible.map(({part:p,source,own,service,quantity,unavailable,summary,quote,blocked,plan})=>{
    if(!blocked)selectable++;
    const inOrder=alreadyInOrder(o,p,source);
    const label=blocked||(inOrder?'Добавить ещё':config.order?(own?'В резерв':'В заказ и корзину'):'Выбрать вариант');
    const availability=availabilityText(p,source,quantity);
    const detail=[partReference(p)||'Без артикула',componentLabels[partComponent(p)]||SERVICE_TYPES[service],sourceQuality(p)].filter(Boolean).join(' · ');
    const when=p.checkedAt||p.updatedAt||p.importedAt;
    const purchaseInfo=own?p.location:[source==='catalog'?'Из файла':p.snapshot?'Сохранённая цена':'',
      p.priceScope,when?(source==='catalog'&&!p.updatedAt?'Загружен ':'')+date(when,true)+' мск':''].filter(Boolean).join(' · ');
    const breakdown=quote?[['Деталь',quote.partKopeks],[Number.isInteger(config.quoteLaborKopeks)?'работа вручную':'работа',quote.laborKopeks],['доставка',quote.deliveryKopeks],
      ['детали в заказе',quote.otherPartsKopeks],['работы в заказе',quote.otherWorkKopeks],['округление',quote.roundingKopeks]]:[];
    const breakdownText=quote?.repairKopeks==null?quote?.basis||'':(quote.tariff?'Прайс сайта · ':'')+breakdown.filter(([,price],index)=>index<2||price).map(([title,price])=>`${title} ${rub(price)}`).join(' + ');
    const choice=`data-id="${e(p.id)}" data-source="${source}" data-order="${e(o.id)}" data-service="${service}" data-component="${e(partComponent(p))}"
      data-part-price="${quote?.partKopeks??''}" data-supplier="${e(p.supplierId)}"
      data-query="${e(p.query||model)}" ${blocked?'disabled':''}`;
    const allocation=plan&&!blocked?materialActions(o,plan,quote,choice,label):`
      <td class="money" title="${e(breakdownText)}">${quote?.repairKopeks==null?e(breakdownText||"—"):`<strong>${rub(quote.repairKopeks)}</strong><small class="quote-breakdown">${e(breakdownText)}</small>`}</td>
      <td>${btn('quote-select',label,choice+' data-total="'+(quote?.repairKopeks??'')+'"',blocked?'sm':'sm action-link')}</td>`;
    const key=JSON.stringify([source,p.supplierId,p.id]);
    return `<tr data-offer="${e(key)}" class="quote-row ${quote?.blocked?'excluded':''}">
      <td class="quote-name"><span class="cell-title">${partLabel(p,summary)}</span><small class="cell-sub">${e(detail)}</small>
        ${inOrder?`<span class="quote-already">Уже в заказе · ${inOrder} шт.</span>`:''}</td>
      <td class="quote-source">${supplierLabel(p,source)}
      ${purchaseInfo?`<small class="cell-sub">${e(purchaseInfo)}</small>`:''}</td>
      <td class="quote-availability ${unavailable?'quote-missing':''}">${e(availability)}${p.region?`<small class="cell-sub">${e(p.region)}</small>`:''}</td>
      <td class="money">${quote?rub(quote.partKopeks):'Нет цены'}</td>
      ${allocation}</tr>`;
  }).join('');
  const table=rows?`<div class="table-scroll quotes-scroll"><table><thead><tr><th scope="col">Запчасть</th><th scope="col">Поставщик</th>
    <th scope="col">Наличие</th><th scope="col" class="money">Цена детали</th><th scope="col" class="money">${config.order?'После добавления':'Ремонт'}</th>
    <th scope="col"><span class="sr-only">Действия</span></th></tr></thead><tbody>${rows}</tbody></table></div>`:'';
  const catalog=JSON.stringify([model,q,o.id,component,config.grade,config.frame,config.catalogSource]);
  const results=`<div id="repair-results" class="spaced" data-catalog="${e(catalog)}" aria-busy="${!!config.publicLoading}">
    ${config.order?`<div class="quote-current">${o.priceConfirmed===false?'Цена пока не согласована':`Сейчас <strong>${rub(total(o))}</strong>`}. ${visible.some(row=>row.plan)?'Включите деталь в работу без доплаты или выберите отдельную услугу.':`Основная работа${workAmount(o)>addedWorkAmount(o)?' ('+rub(workAmount(o)-addedWorkAmount(o))+')':''} пересчитается.`}</div>`:''}
    ${resultHeader(filtered,visible.length,selectable,o,model,q,config)}
    ${table?table+comparisonNote(visible):(!config.publicLoading?empty('Нет совпадений','Проверьте модель, выбранный источник и фильтры.'):'' )}</div>`;
  if(config.resultsOnly)return results;
  const displayModel=String(device).trim().toLowerCase()===model?String(device).trim():model;
  const detected=config.order?'':'<p class="model-detected">Модель <b>'+e(displayModel)+'</b></p>';
  return detected+'<div class="catalog-filters form-grid">'+field('Вид ремонта','<select id="picker-component">'+options([['','Все детали'],...serviceOptions(o.deviceType),...componentOptions(o.deviceType)],component)+'</select>')+field('Уточнить',input('query',q,'text','id="picker-search" placeholder="Цвет, код, артикул, название"'))+'</div><details class="intake-more"><summary>Дополнительные фильтры</summary><div class="form-grid">'+field('Качество','<select id="picker-grade">'+options([['','Все варианты'],...Object.entries(GRADE_LABELS)],config.grade||'')+'</select>')+field('Рамка','<select id="picker-frame">'+options([['','Любая'],['with','С рамкой'],['without','Без рамки']],config.frame||'')+'</select>')+field('Цена работы, ₽',input('quoteLaborKopeks',config.quoteLaborKopeks===undefined?'':config.quoteLaborKopeks/100,'number','id="quote-labor" min="0" step="0.01" placeholder="Автоматически"'))+'</div></details>'+results;
}

// При обновлении прайса последние строки временно исчезают. Браузер
// сдвигает прокрутку вверх, если под выбранной деталью кончилась таблица.
// До удаления строк сохраняем только видимую часть внизу. На телефоне
// прокручивается вся страница, на компьютере — сама таблица.
function keepVisibleBottom(before,after,reading){
  const table=before.closest('table'),pane=table.closest('.quotes-scroll');
  const previous=pane.querySelector('[data-offer-gap]');
  if(!reading||(!previous&&before.rows.length<=after.rows.length)){
    previous?.remove();
    return;
  }
  // На планшете низ самой таблицы может оказаться ниже окна. Для её
  // внутренней прокрутки важна вся высота контейнера, включая эту часть.
  const nested=pane.scrollTop>0;
  const bottom=Math.min(innerHeight,pane.closest('.drawer-content')?.getBoundingClientRect().bottom??Infinity);
  const height=Math.ceil(nested?pane.scrollTop+pane.clientHeight:Math.min(bottom,pane.getBoundingClientRect().bottom)-table.getBoundingClientRect().top);
  if(height<=0)return;
  const gap=previous||document.createElement('div');
  gap.dataset.offerGap='';
  gap.setAttribute('aria-hidden','true');
  gap.style.height=height+'px';
  if(!previous){
    pane.append(gap);
    // Убираем запас, как только сотрудник прокрутил таблицу обратно.
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting){gap.remove();observer.disconnect();}
    },{root:nested?pane:null});
    observer.observe(gap);
  }
  return ()=>{
    const missing=height-table.offsetHeight;
    if(missing>0)gap.style.height=missing+'px';
    else gap.remove();
  };
}

// При поступлении следующего прайса объединяем выдачу по цене, пока
// пользователь не начал выбирать строку. Смена фильтра обновляет весь список.
export function updateCatalogResults(target,html){
  const fragment=document.createElement('template');
  fragment.innerHTML=html;
  const next=fragment.content.firstElementChild;
  const before=target.querySelector('tbody'),after=next.querySelector('tbody');
  const previous=target.querySelector('.quote-coverage'),details=next.querySelector('.quote-coverage');
  if(previous?.open&&details)details.open=true;
  if(!before||!after||target.dataset.catalog!==next.dataset.catalog){
    target.replaceWith(next);
    return next;
  }
  target.setAttribute('aria-busy',next.getAttribute('aria-busy'));
  const current=target.querySelector('.detail-section-head'),fresh=next.querySelector('.detail-section-head');
  for(const selector of ['.quote-sources','#picker-source','.row-actions','.quote-information']){
    const old=current.querySelector(selector),replacement=fresh.querySelector(selector);
    if(!old.isEqualNode(replacement))old.replaceWith(replacement);
  }
  const pending=new Map([...after.rows].map(row=>[row.dataset.offer,row]));
  const reading=readingOffers(before);
  const sortedKeys=reading?null:[...pending.keys()];
  const restoreBottom=keepVisibleBottom(before,after,reading);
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
  restoreBottom?.();
  if(sortedKeys){
    const saved=new Map([...before.rows].map(row=>[row.dataset.offer,row]));
    sortedKeys.forEach((key,i)=>{
      const row=saved.get(key);
      if(before.rows[i]!==row)before.insertBefore(row,before.rows[i]||null);
    });
  }
  const note=next.querySelector('.part-match-note');
  target.querySelector('.part-match-note')?.remove();
  if(note)target.append(note);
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
  const next=serviceQuote({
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
  const actual=open.source==='stock'?open.part.saleKopeks??open.part.unitCost:open.part.price;
  const plan=workMaterialPlan(order,open.part,actual);
  const chooser=form.querySelector('[data-material-allocation]');
  const key=plan?JSON.stringify([order.id,actual,plan.choices.map(({line,reason})=>[line.id,reason])]):'';
  const changed=chooser.dataset.key!==key;
  if(changed){
    chooser.dataset.key=key;
    chooser.hidden=!plan;
    chooser.innerHTML=!plan?'':`<legend>Как учесть деталь</legend>${plan.choices.map(({line,reason})=>
      `<label class="check-line"><input type="radio" name="workLineId" required value="${e(line.id)}" ${reason?'disabled':plan.automatic===line?'checked':''}>
        <span>№ ${order.workLines.indexOf(line)+1} · ${e(line.name)} · ${rub(line.price)} · ${e(reason||'без доплаты')}</span></label>`).join('')}
      <label class="check-line"><input type="radio" name="workLineId" required value="separate">Отдельная услуга с доплатой</label>`;
    if(plan)allocation.value=actual/100;
  }
  allocation.readOnly=!!plan;
  form.elements.serviceId.closest('label').hidden=!!plan;
  const price=amount(allocation.value);
  const quote=attachmentPrice(s,order,open.part,open.source,open.quote,price);
  const link=chooser.querySelector('input:checked')?.value||'';
  const linked=link&&link!=='separate';
  repair.readOnly=!!plan&&link!=='separate';
  if(plan&&(changed||chooser.dataset.choice!==link)){
    const extra=quote.repairKopeks==null?null:quote.repairKopeks-quote.otherPartsKopeks-quote.otherWorkKopeks;
    repair.value=link==='separate'?extra==null?'':(total(order)+extra)/100:total(order)/100;
  }else if(!plan&&orderChanged)repair.value=quote.full/100;
  chooser.dataset.choice=link;
  const full=amount(repair.value),parts=partsAmount(order)+price,work=addedWorkAmount(order)-(linked?price:0);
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
  const error=plan&&!link?'Выберите работу, в которую входит деталь, или отдельную услугу.':
    !allocation.validity.valid||!repair.validity.valid?'Введите обе суммы в рублях с точностью до копейки.':
    link==='separate'&&full<total(order)+price?'Итог отдельной услуги должен включать стоимость детали сверх согласованного заказа.':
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
  const caption=partReference(part,own?'Свой склад':part.supplier);
  const subtitle=partLabel(part)+(caption?'<span class="part-origin">'+e(caption)+'</span>':'');
  return frame('Добавить запчасть',subtitle,`<div class="form-grid">${field('Ремонт',`<select name="orderId" required>${options(orders.map(item=>[item.id,`#${item.number} · ${item.device} · ${item.customer}`]),o?.id)}</select>`,true)}${field('Работа заполняется автоматически',`<select name="serviceId">${options(Object.entries(SERVICE_TYPES),service)}</select>`,true)}${field('Стоимость ремонта целиком, ₽',input('repairTotalKopeks',full/100,'number','required min="0" step="0.01" aria-describedby="attachment-problem"'))}${field('Запчасть в составе ремонта, ₽',input('saleKopeks',price/100,'number','required min="0" step="0.01" aria-describedby="attachment-problem"'))}</div>
    <p id="attachment-current" class="small muted"></p>
    <fieldset data-material-allocation hidden></fieldset>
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
