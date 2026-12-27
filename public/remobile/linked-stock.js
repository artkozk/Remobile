import {partSummary,partReference,partLabel,comparisonNote,compareParts,readingOffers} from './part-comparison.js';
import {apiFetch} from './http-client.js';
import {adaptiveScore} from './adaptive-search.js';
import {canonicalDevice} from './device-model.js';
import {blockedPart} from './pricing.js';
import {componentMatches,intakeOperation,matchesServiceModel,partComponent} from './service-components.js';
import {serviceTariff,serviceTariffReason,screenTariffs} from './service-tariffs.js';
import {workMaterialPlan} from './work-materials.js';
import {screenVariant,serviceQuote,sourceQuality,sourceGroup} from './service-quote.js';
import {addedWorkAmount,fitsModel,partsAmount,rub,SERVICE_TYPES,total} from './shared.js';
import {deviceField,e,field,input,options,btn,date} from './ui-utils.js';
import {frame} from './forms.js';
import {stockLookup} from './stock-picker.js';
import {inferPartDeviceType} from './device-types.js';
import {deviceInputValues} from './device-suggestions.js';
const stockIndexes=new WeakMap();
const sources=[['smart48','Smart48'],['liberti','Liberty Parts']];
let recommendations=null;

function receiptFields(s,model=''){
  return [
    stockLookup(s,'newPartName','Название детали'),
    stockLookup(s,'newPartSku','Артикул'),
    field('Совместимые модели',deviceField('received-part-model',model,'Например, PS4',{name:'newPartModel',label:'Совместимые модели',kind:'stock'})),
    field('Количество для прихода',input('newPartQuantity','1','number','required min="1" max="10000" step="1"')),
    field('Закупка за единицу, ₽',input('newPartCost','','number','required min="0" step="0.01"')),
    field('Цена детали в ремонте, ₽',input('newPartPrice','','number','required min="0" step="0.01"')),
    stockLookup(s,'newPartSupplier','Поставщик'),
    stockLookup(s,'newPartLocation','Склад','Основной склад'),
    '<div class="field wide small muted" data-stock-source role="status"></div>',
  ].join('');
}

export function intakeStockSection(){
  return `<input type="hidden" name="partId"><div class="intake-part-recommendations">
    <section class="linked-stock" id="intake-stock-results" aria-labelledby="intake-stock-title" hidden>
      <h3 id="intake-stock-title">Свой склад</h3><div id="intake-stock-choices"></div>
    </section>
    <section class="linked-stock" id="intake-supplier-results" aria-labelledby="intake-supplier-title" hidden>
      <h3 id="intake-supplier-title">У поставщиков</h3><div id="intake-supplier-choices"></div>
    </section>
    <p class="small muted" id="intake-tariff" role="status" hidden></p>
    <p class="small muted" id="intake-supplier-status" role="status" hidden></p>
  </div>`;
}

function availableIndex(state){
  if(stockIndexes.has(state))return stockIndexes.get(state);
  const reserved=new Map();
  for(const order of state.orders)for(const line of order.parts||[]){
    if(line.stockId&&line.status==='reserved')reserved.set(line.stockId,(reserved.get(line.stockId)||0)+line.quantity);
  }
  stockIndexes.set(state,reserved);return reserved;
}

export function matchingAvailableParts(state,device,service='',deviceType=''){
  if(device.trim().length<3)return [];
  let model=device.trim();
  try {model=canonicalDevice(model);} catch { /* The typed model can still match a warehouse label. */ }
  const result=[];
  const counts=availableIndex(state);
  for(const part of state.stock){
    const free=part.quantity-(counts.get(part.id)||0);
    if(free<=0||!componentMatches(part,service)||blockedPart(part,model))continue;
    const partType=inferPartDeviceType(part);
    if(deviceType&&deviceType!=='Другое'&&partType&&partType!==deviceType)continue;
    const variant=matchesServiceModel(model,part);
    if(variant===false)continue;
    const score=variant===true||fitsModel(part,model)?100:adaptiveScore(model,part.model||part.name,{protectModel:true});
    if(!score)continue;
    result.push({part,free,score});
  }
  return result.sort((a,b)=>b.score-a.score||sourceGroup(a.part)-sourceGroup(b.part)||b.free-a.free||a.part.name.localeCompare(b.part.name,'ru'));
}

export function stopIntakeRecommendations(){
  if(!recommendations)return;
  clearTimeout(recommendations.timer);
  clearTimeout(recommendations.expiry);
  recommendations.controller.abort();
  recommendations=null;
}

function canSearch(device,model,component){
  return (device.includes(' ')||/\d|dualsense|dualshock/i.test(device))&&/[\d\p{L}]{2}/u.test(model)&&Boolean(component);
}

export function refreshIntakeStock(form,state,order=null,real=false){
  if(!form||!state)return;
  const fields=form.elements;
  const {model,device}=deviceInputValues(fields.namedItem('brand').value,fields.namedItem('device').value,fields.namedItem('deviceType').value);
  const type=fields.namedItem('deviceType').value,service=fields.namedItem('serviceId').value;
  const {component:inferred,workName}=intakeOperation(service);
  const key=type+'\0'+device+'\0'+service;
  if(recommendations?.form!==form||recommendations.key!==key){
    const field=fields.namedItem('repairTotalKopeks');
    if(recommendations?.form===form&&field.value==='')delete field.dataset.manual;
    stopIntakeRecommendations();
    const search=real&&order?.status!=='ready'&&canSearch(device,model,inferred);
    const controller=new AbortController();
    const basePrice=fields.namedItem('repairTotalKopeks').defaultValue;
    // A confirmed free repair has a saved price too. Looking up parts while
    // opening an order must not turn it into a paid repair.
    const keepSavedPrice=order&&(basePrice!==''||order.status==='ready');
    recommendations={form,key,controller,offers:[],checked:new Map(),more:[],partial:false,pending:search?sources.length:0,
      real,component:inferred,
      waiting:new Map(search?sources:[]),errors:new Map(),selection:null,basePrice,keepSavedPrice,search};
    if(search){
      const request=recommendations;
      request.timer=setTimeout(()=>void fetchIntakeOffers(request,device,inferred),220);
    }
  }
  Object.assign(recommendations,{state,order,device,model,type,service,workName});
  renderIntakeParts(recommendations);
}

async function fetchIntakeOffers(request,device,component,more=null,retry=false){
  const signal=AbortSignal.any([request.controller.signal,AbortSignal.timeout(more?35000:17000)]);
  await Promise.all((more||sources).map(async ([supplier,label])=>{
    try{
      const query=new URLSearchParams({q:device,supplier,component,preview:more?'0':'1'});
      if(retry)query.set('fresh','1');
      const response=await apiFetch('/api/suppliers?'+query,{signal,cache:'no-store'});
      if(!response.ok)throw Error('Не удалось загрузить предложения');
      const data=await response.json();
      if(request!==recommendations||!request.form.isConnected)return;
      if(data.suppliers.some(item=>item.status==='error')){
        const auth=data.suppliers.some(item=>item.errors?.some(error=>error.code==='smart48_auth'));
        throw Error(auth?'auth':'unavailable');
      }
      const partial=data.suppliers.some(item=>item.status==='partial'||item.completeSearch===false);
      const additional=!more&&data.suppliers.some(item=>item.totalPages>item.fetchedPages);
      if(additional&&!data.offers.some(item=>!offerProblem(item))){
        // A preview containing no usable match is not a negative result.
        // Continue this source independently; don't delay the other one.
        await fetchIntakeOffers(request,device,component,[[supplier,label]]);
        return;
      }
      if(additional)request.more.push([supplier,label]);
      else if(partial)request.partial=true;
      // Preserve the exact row already chosen. Repricing and stock checks
      // for that selection still happen on the server before any mutation.
      if(retry)request.offers=request.offers.filter(item=>item.supplierId!==supplier);
      const current=new Set(request.offers.map(item=>item.id));
      for(const item of data.offers)if(!current.has(item.id)){
        const previous=request.chosen?.part;
        const changed=request.selection==='supplier:'+item.id&&previous&&previous.price!==item.price;
        request.offers.push(changed?{...item,previousPrice:previous.price}:item);
        current.add(item.id);
      }
      request.checked.set(supplier,data.suppliers[0]?.checkedAt||'');
    }catch(error){
      if(!request.controller.signal.aborted)request.errors.set(supplier,label+(error.message==='auth'?' — вход не подтверждён':
        signal.aborted?' — время ожидания истекло':' — источник недоступен'));
    }
    request.waiting.delete(supplier);
    request.pending--;
    if(request===recommendations&&request.form.isConnected)renderIntakeParts(request);
  }));
}

function renderRecommendations(form,id,rows,selection){
  const section=form.querySelector('#'+id+'-results'),list=form.querySelector('#'+id+'-choices');
  section.hidden=!rows.length;
  const offers=rows.map(row=>({...row,summary:partSummary(row.part)}));
  if(list.childElementCount&&readingOffers(list)){
    const current=new Map([...list.querySelectorAll('button[data-id]')].map((button,i)=>[button.dataset.id,i]));
    offers.sort((a,b)=>(current.get(a.key)??current.size)-(current.get(b.key)??current.size));
  }
  const row=({part,key,note,price,source,summary,quote,plan})=>{
    const selected=selection===key,own=source==='stock';
    const caption=partReference(part,own?part.location:part.supplier);
    const action=selected?'Запчасть выбрана':plan?.automatic?'Включить в работу':'Выбрать запчасть';
    const label=[action,summary||part.name,caption].filter(Boolean).join(', ');
    const attrs=`data-id="${e(key)}" aria-pressed="${selected}" aria-label="${e(label)}"`;
    return `<div class="intake-stock-row">
      <div class="part-profile">${partLabel(part,summary)}
        ${caption?`<span class="part-origin">${e(caption)}</span>`:''}
        <small>${e(note)} · ${e(quote.basis)}</small>
        ${Number.isSafeInteger(part.previousPrice)?'<small>Было '+rub(part.previousPrice)+', сейчас '+rub(part.price)+'</small>':''}
      </div>
      <div class="intake-quote-price">
        <span>Деталь <b>${rub(own?part.saleKopeks:part.price)}</b></span>
        <strong>Клиенту <b>${price==null?'Цена не задана':rub(price)}</b></strong>
        ${plan&&!plan.automatic?'<small>Уточните привязку в «Работах и материалах»</small>':btn('intake-part-choose',action,attrs,selected?'sm':'sm action-link')}
      </div>
    </div>`;
  };
  const html=offers.slice(0,3).map(row).join('')+(offers.length>3?`<details><summary>Ещё ${offers.length-3}</summary>${offers.slice(3).map(row).join('')}</details>`:'')+comparisonNote(offers);
  if(list.dataset.content===html)return;
  const expanded=list.querySelector('details')?.open;
  const focused=list.contains(document.activeElement)?document.activeElement.dataset.id:null;
  list.innerHTML=html;list.dataset.content=html;
  const details=list.querySelector('details');
  if(details)details.open=Boolean(expanded)||offers.slice(3).some(row=>row.key===selection);
  if(focused)[...list.querySelectorAll('button')].find(button=>button.dataset.id===focused)?.focus({preventScroll:true});
}

function renderTariff(request,priceField,selected,preferred,amounts){
  const {form,device,service,workName,component,keepSavedPrice,basePrice}=request;
  const block=form.querySelector('#intake-tariff');
  const manual=priceField.dataset.manual==='true';
  const keep=keepSavedPrice&&!manual;
  const variants=component==='display'&&service==='display'?screenTariffs(device):{};
  const grades=Object.keys(variants).filter(key=>variants[key]);
  const choose=grades.length>0;
  const tariff=serviceTariff(device,workName)||variants[request.variant];
  const quote=selected?.quote||(!choose&&!tariff&&!request.browse?preferred?.quote:null);
  const suggest=quote?quote.repairKopeks:tariff?tariff.priceKopeks+amounts.otherPartsKopeks+amounts.otherWorkKopeks:null;
  if(!manual&&!priceField.disabled)priceField.value=keep?basePrice:suggest==null?'':suggest/100;
  const info=quote?.tariff||tariff;
  let message='';
  if(service){
    if(manual)message=priceField.value===''?'Цена не задана. Можно согласовать позже.':'Цена введена вручную.';
    else if(keep)message='Цена заказа сохранена · '+rub(total(request.order))+'.';
    else if(info&&suggest!=null)message='Прайс сайта · '+info.workName+' · '+rub(info.priceKopeks)+(component?' с деталью.':'.');
    else if(quote?.repairKopeks!=null)message='Расчёт по детали · '+rub(suggest)+'.';
    else if(choose&&!selected)message='Тариф с установкой. Деталь выберите в списке выше.';
    else if(!request.pending||!component)message='Цена не задана. '+(quote?.basis==='Деталь дороже тарифа сайта'?quote.basis+'.':
      serviceTariffReason(request.model?device:'',workName));
  }
  if(quote?.repairKopeks!=null&&!manual&&!keep){
    const lines=[['Деталь',quote.partKopeks],['работа',quote.laborKopeks],['доставка',quote.deliveryKopeks],
      ['прочие детали',quote.otherPartsKopeks],['другие работы',quote.otherWorkKopeks],['округление',quote.roundingKopeks]];
    message+=' '+lines.filter(([,value],i)=>i<2||value).map(([name,value])=>name+' '+rub(value)).join(' + ')+'.';
    const hint=serviceTariffReason(device,workName);
    if(/от \d/iu.test(hint))message+=' Ориентир сайта. '+hint;
  }
  const applyQuote=keep&&!priceField.disabled&&(selected||request.variant)&&suggest!=null&&suggest!==total(request.order);
  if(selected?.plan?.automatic)message+=' Деталь входит в «'+selected.plan.automatic.name+'».';
  if(applyQuote)message+=' С учётом выбора · '+rub(suggest)+'.';
  block.hidden=!message;
  const showChoices=choose&&!selected&&!manual&&!priceField.disabled&&!request.order?.workLines?.some(line=>line.component===component);
  const visibleGrades=showChoices?grades:[];
  if(block.dataset.choices!==visibleGrades.join(',')){
    block.replaceChildren(document.createElement('span'));
    block.dataset.choices=visibleGrades.join(',');
    for(const key of visibleGrades){
      const button=document.createElement('button');
      button.type='button';
      button.className='btn sm action-link';
      button.dataset.tariff=key;
      block.append(' ',button);
    }
  }
  block.firstElementChild.textContent=message;
  block.querySelector('[data-apply-quote]')?.remove();
  if(applyQuote){
    const button=document.createElement('button');
    button.dataset.applyQuote='true';
    button.type='button';
    button.className='btn sm action-link';
    button.textContent='Изменить цену на '+rub(suggest);
    button.onclick=()=>{
      if(request!==recommendations||priceField.disabled||priceField.dataset.manual==='true')return;
      priceField.value=suggest/100;
      priceField.dispatchEvent(new Event('input',{bubbles:true}));
      renderIntakeParts(request);
    };
    block.append(button);
  }
  if(showChoices)for(const button of block.querySelectorAll('button')){
    const key=button.dataset.tariff;
    button.textContent=(key==='original'?'Оригинал ':'Аналог ')+rub(variants[key].priceKopeks);
    button.setAttribute('aria-pressed',String(request.variant===key));
    button.onclick=()=>{
      if(request!==recommendations||priceField.disabled)return;
      request.variant=request.variant===key?'':key;
      renderIntakeParts(request);
    };
  }
}
function offerProblem(part){
  if(part.stale||part.expiresAt&&Date.parse(part.expiresAt)<=Date.now())return 'цена устарела';
  if(part.availability==='in_transit')return 'в пути';
  if(part.availability==='on_order')return 'под заказ';
  if(part.availability==='out_of_stock'||part.stock===0)return 'нет в наличии';
  if(part.availability!=='in_stock')return 'наличие не подтверждено';
  if(!Number.isSafeInteger(part.price)||part.price<0)return 'нет цены';
  return '';
}
function renderIntakeParts(request){
  const {form,state,order,device,model,type,component,variant}=request,priceField=form.elements.namedItem('repairTotalKopeks');
  const eligible=device.length>=3&&model&&(component||request.browse)&&order?.status!=='ready';
  const quoteOptions={device,defaultLaborKopeks:state.settings.defaultLabor,otherPartsKopeks:order?partsAmount(order):0,otherWorkKopeks:order?addedWorkAmount(order):0};
  const row=(part,source,note,score)=>{
    let quote=serviceQuote({...quoteOptions,part,source});
    const plan=workMaterialPlan(order,part,quote.partKopeks);
    if(plan){
      // A linked job already includes the part. Resolve an ambiguous
      // allocation only through the explicit actions on the order card.
      quote={...quote,repairKopeks:plan.automatic?total(order):null,
        basis:plan.automatic?'В цене работы «'+plan.automatic.name+'»':'Есть связанная работа'};
    }
    return {part,plan,service:component,group:sourceGroup(part),key:source+':'+part.id,source,
      note:[note,sourceQuality(part)].filter(Boolean).join(' · '),price:quote.repairKopeks,quote,score};
  };
  const quality=part=>!variant||screenVariant(part)===variant;
  const stock=eligible?matchingAvailableParts(state,device,component,type)
    .filter(({part})=>quality(part)&&Number.isSafeInteger(part.saleKopeks)&&part.saleKopeks>=0&&
      !order?.parts.some(line=>line.stockId===part.id&&line.status==='reserved'))
    .map(({part,free,score})=>row(part,'stock',free+' шт.',score))
    .sort((left,right)=>right.score-left.score||compareParts(left,right)):[];
  const fits=part=>{
    if(!quality(part)||!componentMatches(part,component)||blockedPart(part,device))return false;
    const inferred=inferPartDeviceType(part);
    if(type&&type!=='Другое'&&inferred&&type!==inferred)return false;
    return matchesServiceModel(device,part)??(fitsModel(part,device)||adaptiveScore(device,part.model||part.name,{protectModel:true}));
  };
  const catalog=eligible?state.catalog.filter(part=>part.source!=='public-live'&&part.stock>0&&fits(part)
    &&Number.isSafeInteger(part.price)&&part.price>=0):[];
  const rejected=new Set(),live=[],expired=new Set();
  let expires=Infinity;
  if(eligible)for(const part of request.offers){
    if(!fits(part))continue;
    const issue=offerProblem(part);
    if(issue){
      const when=part.checkedAt?' · '+date(part.checkedAt,true):'';
      rejected.add((part.supplier||'Поставщик')+' — '+issue+when);
      if(issue==='цена устарела')expired.add(part.supplierId);
    }else{
      if(part.expiresAt&&Number.isFinite(Date.parse(part.expiresAt)))expires=Math.min(expires,Date.parse(part.expiresAt));
      live.push(part);
    }
  }
  clearTimeout(request.expiry);
  if(expires<Infinity)request.expiry=setTimeout(()=>{
    if(request===recommendations&&form.isConnected)renderIntakeParts(request);
  },Math.max(1,Math.min(2147483647,expires-Date.now()+1)));
  const suppliers=[...live,...catalog].map(part=>row(part,'supplier',[part.region,part.priceScope,
    part.stock>0?part.stock+' шт.':'В наличии, количество неизвестно',part.checkedAt?date(part.checkedAt,true):''].filter(Boolean).join(' · ')))
    .sort(compareParts);
  request.rows=new Map([...stock,...suppliers].map(row=>[row.key,row]));
  const selected=request.rows.get(request.selection);
  if(selected)request.chosen=selected;
  const expiredSelection=!selected&&request.selection&&request.chosen;
  form.elements.namedItem('partId').value=selected?.source==='stock'?selected.part.id:'';
  // Match the quote to the leading eligible offer. This only suggests a
  // price. A reservation or purchase requires an explicit part selection.
  const supplierFirst=suppliers.length&&(!stock.length||compareParts(suppliers[0],stock[0])<0);
  const preferred=supplierFirst?suppliers[0]:stock[0];
  const container=form.querySelector('.intake-part-recommendations');
  const first=form.querySelector(supplierFirst?'#intake-supplier-results':'#intake-stock-results');
  const previous=container.firstElementChild;
  if(first!==previous&&(previous.hidden||!readingOffers(container)))container.prepend(first);
  renderTariff(request,priceField,selected||expiredSelection,preferred,quoteOptions);
  renderRecommendations(form,'intake-stock',stock,request.selection);
  renderRecommendations(form,'intake-supplier',suppliers,request.selection);
  const status=form.querySelector('#intake-supplier-status');
  const message=request.waiting.size?'Проверяем '+[...request.waiting.values()].join(', ')+'…':'';
  const incomplete=!request.pending&&(request.more.length||request.partial);
  const note=incomplete?'Показана часть предложений.':'';
  const empty=eligible&&!request.pending&&!live.length&&!rejected.size&&request.search&&!incomplete?
    sources.filter(([id])=>request.checked.has(id)&&!request.errors.has(id)).map(([id,label])=>{
      const time=request.checked.get(id);
      return label+' — нет совпадений'+(time?' · '+date(time,true):'')+'.';
    }):[];
  const missing=request.service&&!component&&!request.browse&&model&&order?.status!=='ready'&&
    !/^(?:чистка|диагностика|перенос данных|установка программ|установка ос|установка системного по|калибровка|ремонт платы|восстановление ios|прошивка|переустановка системы)/iu.test(request.workName);
  const errors=[...request.errors].map(([id,error])=>error+(request.checked.get(id)?'. Последняя проверка '+date(request.checked.get(id),true):''));
  status.textContent=[message,...errors,...empty,...rejected,note,
    missing?'Для этой работы вид детали не задан.':'',
    expiredSelection?'Выбрано: '+expiredSelection.part.name+' · '+rub(expiredSelection.part.price)+'. Проверим цену и наличие перед сохранением.':''].filter(Boolean).join(' ');
  status.hidden=!status.textContent;
  if(expiredSelection){
    const clear=document.createElement('button');
    clear.type='button';
    clear.className='btn sm action-link';
    clear.textContent='Снять выбор';
    clear.onclick=()=>{
      if(request!==recommendations)return;
      request.selection=request.chosen=null;
      renderIntakeParts(request);
    };
    status.append(' ',clear);
  }
  if(missing){
    const browse=document.createElement('button');
    browse.type='button';
    browse.className='btn sm action-link';
    browse.textContent='Показать детали для этой модели';
    browse.onclick=()=>{
      if(request!==recommendations)return;
      request.browse=true;
      request.search=request.real&&canSearch(device,model,'other');
      if(request.search){
        request.pending=sources.length;
        request.waiting=new Map(sources);
        void fetchIntakeOffers(request,device,'');
      }
      renderIntakeParts(request);
    };
    status.append(' ',browse);
  }
  if(!request.pending)for(const retry of [false,true]){
    const batch=retry?sources.filter(([id])=>request.errors.has(id)||expired.has(id)):request.more;
    if(!batch.length)continue;
    const button=document.createElement('button');
    button.type='button';
    button.className='btn sm action-link';
    button.textContent=retry?(request.errors.size?'Повторить':'Обновить цены'):'Загрузить ещё';
    button.onclick=()=>{
      if(request!==recommendations||request.pending)return;
      const more=retry?batch:request.more.splice(0);
      if(!more.length)return;
      request.pending=more.length;
      request.waiting=new Map(more);
      for(const [id] of more)request.errors.delete(id);
      renderIntakeParts(request);
      void fetchIntakeOffers(request,device,component,more,retry);
    };
    status.append(' ',button);
  }
}

export function chooseIntakePart(form,key){
  const request=recommendations;
  if(request?.form!==form||!request.rows.has(key))return;
  request.selection=request.selection===key?null:key;
  request.chosen=request.rows.get(request.selection);
  renderIntakeParts(request);
}

export function selectedIntakePart(form){
  const request=recommendations;
  if(request?.form!==form)return null;
  // Keep the chosen ID through expiry. The server verifies supplier offers
  // again before saving. A silent save without the material would be wrong.
  const row=request.rows.get(request.selection)||(request.selection?request.chosen:null);
  if(!row)return null;
  const {part}=row;
  const unpriced=form.elements.namedItem('repairTotalKopeks').value===''?{keepUnconfirmed:true}:{};
  const component=request.component||partComponent(part);
  const allocation=row.plan?.automatic?{workLineId:row.plan.automatic.id,expectedPriceKopeks:row.quote.partKopeks}:{};
  if(row.source==='stock')return {source:'stock',partId:part.id,component,...allocation,...unpriced};
  return {source:part.source==='public-live'?'supplier':'catalog',partId:part.id,supplierId:part.supplierId,
    query:part.query,expectedPriceKopeks:part.price,saleKopeks:part.price,component,...allocation,...unpriced};
}

export function updateSelectedIntakeOffer(form,part){
  const request=recommendations;
  if(request?.form!==form||request.selection!=='supplier:'+part.id)return false;
  const previous=request.chosen?.part;
  if(!previous||previous.id!==part.id||previous.supplierId!==part.supplierId)return false;
  const replacement={...previous,...part,previousPrice:previous.price};
  request.offers=[replacement,...request.offers.filter(offer=>offer.id!==part.id)];
  request.chosen={...request.chosen,part:replacement};
  renderIntakeParts(request);
  return true;
}

export function stockReceiptPayload(data,money){
  return {
    name:data.newPartName,sku:data.newPartSku,model:data.newPartModel,quantity:Number(data.newPartQuantity),
    unitCost:money(data.newPartCost),saleKopeks:money(data.newPartPrice),supplier:data.newPartSupplier,
    location:data.newPartLocation,minStock:1,
  };
}

export function receiveForOrderForm(s,o){
  if(!o)return frame('Заказ недоступен','Обновите список заказов','');
  return frame('Оприходовать запчасть','Заказ #'+e(o.number)+' · '+e(o.device),`
    <div class="form-grid">${receiptFields(s,o.device)}
      ${field('Работа',`<select name="serviceId">${options([['','Определить по детали'],...Object.entries(SERVICE_TYPES)],o.serviceId)}</select>`)}
      ${field('Стоимость ремонта целиком, ₽',input('repairTotalKopeks',o.priceConfirmed===false?'':total(o)/100,'number','min="0" step="0.01" placeholder="Согласуем позже"'))}
    </div><p class="intake-hint">Одна деталь зарезервируется под ремонт, остальные останутся на складе.</p>`,
  {form:'order-stock-receipt-form',submit:'Оприходовать и зарезервировать',back:o.id});
}
