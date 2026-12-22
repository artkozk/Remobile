import {partSummary,partReference,partLabel,comparisonNote,partGroup,compareParts,readingOffers} from './part-comparison.js';
import {apiFetch} from './http-client.js';
import {adaptiveScore} from './adaptive-search.js';
import {canonicalDevice,matchesSamsungVariant} from './device-model.js';
import {blockedPart,estimateRepair} from './pricing.js';
import {addedWorkAmount,fitsModel,partService,partsAmount,rub,SERVICE_TYPES,total} from './shared.js';
import {deviceField,e,field,input,options,btn,date} from './ui-utils.js';
import {frame} from './forms.js';
import {stockLookup} from './stock-picker.js';
import {inferPartDeviceType} from './device-types.js';
import {deviceInputValues} from './device-suggestions.js';
const stockIndexes=new WeakMap();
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
      <h3 id="intake-stock-title">Есть на складе</h3><div id="intake-stock-choices"></div>
    </section>
    <section class="linked-stock" id="intake-supplier-results" aria-labelledby="intake-supplier-title" hidden>
      <h3 id="intake-supplier-title">У поставщиков</h3><div id="intake-supplier-choices"></div>
    </section>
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
    if(free<=0||service&&partService(part)!==service||blockedPart(part,model))continue;
    const partType=inferPartDeviceType(part);
    if(deviceType&&deviceType!=='Другое'&&partType&&partType!==deviceType)continue;
    const variant=matchesSamsungVariant(model,part.model,part.name);
    if(variant===false)continue;
    const score=variant===true||fitsModel(part,model)?100:adaptiveScore(model,part.model||part.name,{protectModel:true});
    if(!score)continue;
    result.push({part,free,score});
  }
  return result.sort((a,b)=>b.score-a.score||partGroup(a.part)-partGroup(b.part)||b.free-a.free||a.part.name.localeCompare(b.part.name,'ru'));
}

export function stopIntakeRecommendations(){
  if(!recommendations)return;
  clearTimeout(recommendations.timer);
  recommendations.controller.abort();
  recommendations=null;
}

function canSearch(device,model,service){
  return device.includes(' ')&&/[\d\p{L}]{2}/u.test(model)&&Boolean(service&&service!=='other'&&!service.startsWith('named:'));
}

export function refreshIntakeStock(form,state,order=null,real=false){
  if(!form||!state)return;
  const fields=form.elements;
  const {model,device}=deviceInputValues(fields.namedItem('brand').value,fields.namedItem('device').value,fields.namedItem('deviceType').value);
  const type=fields.namedItem('deviceType').value,service=fields.namedItem('serviceId').value;
  const key=type+'\0'+device+'\0'+service;
  if(recommendations?.form!==form||recommendations.key!==key){
    stopIntakeRecommendations();
    const search=real&&canSearch(device,model,service);
    const controller=new AbortController();
    const basePrice=fields.namedItem('repairTotalKopeks').defaultValue;
    const sameRepair=order&&(order.deviceType||'Смартфон')===type&&(order.serviceId||'')===service
      &&deviceInputValues(order.brand,order.deviceModel||order.device,order.deviceType).device===device;
    // A confirmed free repair has a saved price too. Looking up parts while
    // opening an order must not turn it into a paid repair.
    const keepSavedPrice=sameRepair&&(basePrice!==''||order.status==='ready');
    recommendations={form,key,controller,offers:[],checked:[],more:[],partial:false,pending:search?2:0,errors:[],selection:null,basePrice,keepSavedPrice};
    if(search){
      const request=recommendations;
      request.timer=setTimeout(()=>void fetchIntakeOffers(request,device,service),220);
    }
  }
  Object.assign(recommendations,{state,order,device,model,type,service});
  renderIntakeParts(recommendations);
}

async function fetchIntakeOffers(request,device,component,more=null){
  const sources=more||[['smart48','Smart48'],['liberti','Liberty Parts']];
  const signal=AbortSignal.any([request.controller.signal,AbortSignal.timeout(17000)]);
  await Promise.all(sources.map(async ([supplier,label])=>{
    try{
      const query=new URLSearchParams({q:device,supplier,component,preview:more?'0':'1'});
      const response=await apiFetch('/api/suppliers?'+query,{signal,cache:'no-store'});
      if(!response.ok)throw Error('Не удалось загрузить предложения');
      const data=await response.json();
      if(request!==recommendations||!request.form.isConnected)return;
      if(data.suppliers.some(item=>item.status==='error'))throw Error('Источник недоступен');
      const partial=data.suppliers.some(item=>item.status==='partial'||item.completeSearch===false);
      if(!more&&data.suppliers.some(item=>item.totalPages>item.fetchedPages))request.more.push([supplier,label]);
      else if(partial)request.partial=true;
      // Preserve the exact row already chosen. Repricing and stock checks
      // for that selection still happen on the server before any mutation.
      const current=new Set(request.offers.map(item=>item.id));
      for(const item of data.offers)if(!current.has(item.id)){
        request.offers.push(item);current.add(item.id);
      }
      for(const item of data.suppliers)if(item.status!=='error'&&item.checkedAt)request.checked.push(item.checkedAt);
    }catch{
      if(!request.controller.signal.aborted)request.errors.push(label);
    }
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
  const row=({part,key,note,price,source,summary})=>{
    const selected=selection===key,own=source==='stock';
    const caption=partReference(part,own?part.location:part.supplier);
    const action=selected?'Запчасть выбрана':'Выбрать запчасть';
    const label=[action,summary||part.name,caption].filter(Boolean).join(', ');
    const attrs=`data-id="${e(key)}" aria-pressed="${selected}" aria-label="${e(label)}"`;
    return `<div class="intake-stock-row">
      <div class="part-profile">${partLabel(part,summary)}
        ${caption?`<span class="part-origin">${e(caption)}</span>`:''}
        <small>${e(note)}</small>
      </div>
      <div class="intake-quote-price">
        <span>Деталь <b>${rub(own?part.saleKopeks:part.price)}</b></span>
        <strong>Клиенту <b>${rub(price)}</b></strong>
        ${btn('intake-part-choose',action,attrs,selected?'sm':'sm action-link')}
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

function renderIntakeParts(request){
  const {form,state,order,device,model,type,service}=request,priceField=form.elements.namedItem('repairTotalKopeks');
  const eligible=device.length>=3&&model&&service&&service!=='other'&&!service.startsWith('named:');
  const quoteOptions={device,defaultLaborKopeks:state.settings.defaultLabor,otherPartsKopeks:order?partsAmount(order):0,otherWorkKopeks:order?addedWorkAmount(order):0};
  const canReserve=!order||order.status!=='ready';
  const stock=eligible&&canReserve?matchingAvailableParts(state,device,service,type)
    .filter(({part})=>!order?.parts.some(line=>line.stockId===part.id&&line.status==='reserved'))
    .map(({part,free,score})=>({part,service,group:partGroup(part),key:'stock:'+part.id,source:'stock',note:free+' шт.',price:estimateRepair({...quoteOptions,part,source:'stock'}).repairKopeks,score}))
    .sort((left,right)=>right.score-left.score||compareParts(left,right)):[];
  const catalog=eligible?state.catalog.filter(part=>part.source!=='public-live'&&part.stock>0&&partService(part)===service
    &&(matchesSamsungVariant(device,part.model,part.name)??(fitsModel(part,device)||adaptiveScore(device,part.model||part.name,{protectModel:true})))):[];
  const suppliers=eligible&&canReserve?[...request.offers.filter(part=>part.availability==='in_stock'&&part.stock!==0&&!part.stale&&!(part.expiresAt&&Date.parse(part.expiresAt)<=Date.now())),...catalog]
    .filter(part=>partService(part)===service&&Number.isSafeInteger(part.price)&&part.price>=0&&!blockedPart(part,device))
    .map(part=>({part,service,group:partGroup(part),key:'supplier:'+part.id,source:'supplier',note:[part.region,part.priceScope,part.stock>0?part.stock+' шт.':'В наличии, количество неизвестно',part.checkedAt?date(part.checkedAt,true):''].filter(Boolean).join(' · '),price:estimateRepair({...quoteOptions,part}).repairKopeks}))
    .sort(compareParts):[];
  request.rows=new Map([...stock,...suppliers].map(row=>[row.key,row]));
  const selected=request.rows.get(request.selection);
  form.elements.namedItem('partId').value=selected?.source==='stock'?selected.part.id:'';
  // Match the quote to the leading eligible offer. This only suggests a
  // price. A reservation or purchase requires an explicit part selection.
  const supplierFirst=suppliers.length&&(!stock.length||compareParts(suppliers[0],stock[0])<0);
  const preferred=supplierFirst?suppliers[0]:stock[0];
  const container=form.querySelector('.intake-part-recommendations');
  const first=form.querySelector(supplierFirst?'#intake-supplier-results':'#intake-stock-results');
  const previous=container.firstElementChild;
  if(first!==previous&&(previous.hidden||!readingOffers(container)))container.prepend(first);
  const automatic=!selected&&!request.keepSavedPrice&&priceField.dataset.manual!=='true';
  if(priceField.dataset.manual!=='true'){
    const quote=selected||(automatic?preferred:null);
    priceField.value=quote?quote.price/100:request.basePrice;
  }
  renderRecommendations(form,'intake-stock',stock,request.selection);
  renderRecommendations(form,'intake-supplier',suppliers,request.selection);
  const status=form.querySelector('#intake-supplier-status');
  const checked=request.checked.reduce((first,at)=>!first||at<first?at:first,'');
  const message=request.pending?'Проверяем наличие и цены у поставщиков…':request.errors.length?'Не удалось проверить '+request.errors.join(', ')+'.':checked?'Цены и остатки проверены '+date(checked,true):'';
  const incomplete=!request.pending&&(request.more.length||request.partial);
  const note=incomplete?'Показана часть предложений.':'';
  status.textContent=[message,note].filter(Boolean).join(' ');
  status.hidden=!status.textContent;
  if(!request.pending&&request.more.length){
    const button=document.createElement('button');
    button.type='button';
    button.className='btn sm action-link';
    button.textContent='Загрузить ещё';
    button.onclick=()=>{
      if(request!==recommendations||request.pending)return;
      const more=request.more.splice(0);
      if(!more.length)return;
      request.pending=more.length;
      renderIntakeParts(request);
      void fetchIntakeOffers(request,device,service,more);
    };
    status.append(' ',button);
  }
}

export function chooseIntakePart(form,key){
  const request=recommendations;
  if(request?.form!==form||!request.rows.has(key))return;
  request.selection=request.selection===key?null:key;
  delete form.elements.namedItem('repairTotalKopeks').dataset.manual;
  renderIntakeParts(request);
}

export function selectedIntakePart(form){
  const request=recommendations;
  if(request?.form!==form)return null;
  const row=request.rows.get(request.selection);
  if(!row)return null;
  const {part}=row;
  if(row.source==='stock')return {source:'stock',partId:part.id};
  return {source:part.source==='public-live'?'supplier':'catalog',partId:part.id,supplierId:part.supplierId,
    query:part.query,expectedPriceKopeks:part.price,saleKopeks:part.price};
}

export function updateSelectedIntakeOffer(form,part){
  const request=recommendations;
  if(request?.form!==form||request.selection!=='supplier:'+part.id)return false;
  request.offers=request.offers.map(offer=>offer.id===part.id?{...offer,...part}:offer);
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
