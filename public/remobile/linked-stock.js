import {adaptiveScore} from './adaptive-search.js';
import {canonicalDevice} from './device-model.js';
import {blockedPart,roundRepairQuote} from './pricing.js';
import {fitsModel,partService,rub,SERVICE_TYPES,total} from './shared.js';
import {e,field,input,options,btn} from './ui-utils.js';
import {frame} from './forms.js';
import {describeDevice,inferPartDeviceType} from './device-types.js';
const stockIndexes=new WeakMap();

function receiptFields(model=''){
  return [
    field('Название детали',input('newPartName','','text','required maxlength="200"'),true),
    field('Артикул',input('newPartSku','','text','maxlength="100" placeholder="Заполним, если оставить пустым"')),
    field('Совместимые модели',input('newPartModel',model,'text','maxlength="200"')),
    field('Количество для прихода',input('newPartQuantity','1','number','required min="1" max="10000" step="1"')),
    field('Закупка за единицу, ₽',input('newPartCost','','number','required min="0" step="0.01"')),
    field('Цена детали в ремонте, ₽',input('newPartPrice','','number','required min="0" step="0.01"')),
    field('Поставщик',input('newPartSupplier','','text','maxlength="100"')),
    field('Склад',input('newPartLocation','Основной склад','text','maxlength="100"')),
  ].join('');
}

export function intakeStockSection(){
  return `<input type="hidden" name="partId"><section class="linked-stock" id="intake-stock-results" aria-labelledby="intake-stock-title" hidden>
    <h3 id="intake-stock-title">Есть на складе</h3><div id="intake-stock-choices"></div>
  </section>`;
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
    const score=fitsModel(part,model)?100:adaptiveScore(model,part.model||part.name,{protectModel:true});
    if(!score)continue;
    result.push({part,free,score});
  }
  return result.sort((a,b)=>b.score-a.score||b.free-a.free||a.part.name.localeCompare(b.part.name,'ru'));
}

export function refreshIntakeStock(form,state){
  if(!form||!state)return;
  const section=form.querySelector('#intake-stock-results'),list=form.querySelector('#intake-stock-choices'),choice=form.elements.namedItem('partId');
  if(!section||!choice)return;
  const brand=form.elements.namedItem('brand').value,model=form.elements.namedItem('device').value;
  const device=describeDevice(brand,model),type=form.elements.namedItem('deviceType').value;
  const service=form.elements.namedItem('serviceId').value;
  const hits=model&&service&&service!=='other'?matchingAvailableParts(state,device,service,type):[];
  if(choice.value&&!hits.some(({part})=>part.id===choice.value))choice.value='';
  const selected=hits.find(({part})=>part.id===choice.value);
  const price=form.elements.namedItem('repairTotalKopeks');
  if(price.dataset.manual!=='true')price.value=selected?roundRepairQuote(selected.part.saleKopeks+state.settings.defaultLabor)/100:'';
  section.hidden=!hits.length;
  const row=({part,free})=>{
    const current=choice.value===part.id;
    return `<div class="intake-stock-row"><div><strong>${e(part.name)}</strong><small>${free} шт. · ${rub(part.saleKopeks)}</small></div>${btn('intake-stock-use',current?'Убрать':'Использовать',`data-id="${e(part.id)}" aria-pressed="${current}"`,current?'sm':'sm primary')}</div>`;
  };
  const html=hits.slice(0,3).map(row).join('')+(hits.length>3?`<details><summary>Ещё ${hits.length-3}</summary>${hits.slice(3).map(row).join('')}</details>`:'');
  if(list.dataset.content!==html){list.innerHTML=html;list.dataset.content=html;}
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
    <div class="form-grid">${receiptFields(o.device)}
      ${field('Работа',`<select name="serviceId">${options([['','Определить по детали'],...Object.entries(SERVICE_TYPES)],o.serviceId)}</select>`)}
      ${field('Стоимость ремонта целиком, ₽',input('repairTotalKopeks',o.priceConfirmed===false?'':total(o)/100,'number','min="0" step="0.01" placeholder="Согласуем позже"'))}
    </div><p class="intake-hint">Одна деталь зарезервируется под ремонт, остальные останутся на складе.</p>`,
  {form:'order-stock-receipt-form',submit:'Оприходовать и зарезервировать',back:o.id});
}
