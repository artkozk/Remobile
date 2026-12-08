import {adaptiveScore} from './adaptive-search.js';
import {canonicalDevice} from './device-model.js';
import {blockedPart} from './pricing.js';
import {available,fitsModel,partService,rub,SERVICE_TYPES,total} from './shared.js';
import {e,field,input,options} from './ui-utils.js';
import {frame} from './forms.js';

const sourceOptions=[['none','Добавить позже'],['stock','Взять со склада'],['receive','Оприходовать и зарезервировать']];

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
  return `<section class="linked-stock" aria-labelledby="intake-stock-title"><div class="detail-section-head"><h3 id="intake-stock-title">Запчасть для ремонта</h3></div>
    <div class="form-grid">${field('Как добавить запчасть',`<select id="intake-part-source" name="partSource">${options(sourceOptions,'none')}</select>`)}</div>
    <p class="small muted linked-stock-hint" id="intake-stock-hint" role="status">Укажите модель устройства, чтобы увидеть подходящие детали.</p>
    <fieldset id="intake-stock-existing" hidden disabled class="linked-stock-fields">
      ${field('Подходящая деталь', '<select name="partId" id="intake-stock-part" required></select>',true)}
    </fieldset>
    <fieldset id="intake-stock-receipt" hidden disabled class="linked-stock-fields form-grid">${receiptFields()}</fieldset>
  </section>`;
}

export function matchingAvailableParts(state,device,service=''){
  if(device.trim().length<3)return [];
  let model=device.trim();
  try {model=canonicalDevice(model);} catch { /* The typed model can still match a warehouse label. */ }
  const result=[];
  for(const part of state.stock){
    if(service&&partService(part)!==service||blockedPart(part,model))continue;
    const score=fitsModel(part,model)?100:adaptiveScore(model,part.model||part.name,{protectModel:true});
    if(!score)continue;
    const free=available(state,part);
    if(free>0)result.push({part,free,score});
  }
  return result.sort((a,b)=>b.score-a.score||b.free-a.free||a.part.name.localeCompare(b.part.name,'ru'));
}

export function refreshIntakeStock(form,state){
  if(!form||!state)return;
  const source=form.querySelector('#intake-part-source'),choice=form.querySelector('#intake-stock-part');
  if(!source||!choice)return;
  const device=form.elements.namedItem('device').value;
  const service=form.elements.namedItem('serviceId').value;
  const hits=matchingAvailableParts(state,device,service);
  const current=choice.value;
  const list=options([['','Выберите деталь'],...hits.slice(0,60).map(({part,free})=>[
    part.id,`${part.name} · ${part.sku} · свободно ${free} шт. · ${rub(part.saleKopeks)}`,
  ])],current);
  if(choice.dataset.options!==list){choice.innerHTML=list;choice.dataset.options=list;}
  const existing=form.querySelector('#intake-stock-existing'),receipt=form.querySelector('#intake-stock-receipt');
  existing.hidden=existing.disabled=source.value!=='stock';
  receipt.hidden=receipt.disabled=source.value!=='receive';
  form.querySelector('#intake-stock-hint').textContent=source.value==='receive'
    ?'Одна деталь уйдёт в резерв под этот ремонт. Остальные останутся свободными на складе.'
    :hits.length?`На складе есть подходящие детали: ${hits.length}. Выберите «Взять со склада», чтобы зарезервировать.`
      :device.trim().length<3?'Укажите модель устройства, чтобы увидеть подходящие детали.'
        :'По этой модели и виду работ свободных деталей не найдено.';
  const model=form.elements.namedItem('newPartModel');
  if(!model.value||model.value===model.dataset.autoValue){model.value=device.trim();model.dataset.autoValue=model.value;}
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
