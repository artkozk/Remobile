import {frame} from './forms.js';
import {clientGroups} from './views.js';
import {e,field,input,options,accountSelect,deviceField} from './ui-utils.js';
import {intakeStockSection} from './linked-stock.js';
import {deviceInputValues} from './device-suggestions.js';
import {deviceTypes,serviceOptions} from './device-types.js';
import {canEditOrderPrice,isClosed,total} from './shared.js';
const clientIndexes=new WeakMap();
const nameKey=value=>String(value||'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
const phoneKey=value=>String(value||'').replace(/\D/g,'').replace(/^[78](?=\d{10}$)/,'');

function intakeClients(state){
  if(!clientIndexes.has(state)){
    const names=new Map();
    for(const client of clientGroups(state)){
      const name=nameKey(client.name),phone=phoneKey(client.phone);
      if(!name||phone.length<7)continue;
      if(!names.has(name))names.set(name,new Map());
      names.get(name).set(phone,client);
    }
    clientIndexes.set(state,names);
  }
  return clientIndexes.get(state);
}

export function refreshIntakeClients(form,state){
  const list=form?.querySelector('#existing-clients');
  if(!list)return;
  const name=form.elements.namedItem('customer'),phone=form.elements.namedItem('phone'),names=intakeClients(state);
  const variant=(client,ambiguous)=>ambiguous?client.name+' · '+client.phone:client.name;
  const explicit=list._choices?.get(name.value);
  if(explicit){name.value=explicit.name;}
  const key=nameKey(name.value),matches=names.get(key),candidate=explicit||(matches?.size===1?[...matches.values()][0]:null);
  if(phone.dataset.autofill&&phone.value===phone.dataset.autofill&&phone.value!==candidate?.phone){
    phone.value='';delete phone.dataset.autofill;
  }
  if(candidate&&!phone.value){phone.value=candidate.phone;phone.dataset.autofill=candidate.phone;}
  const options=new Map();
  if(key)for(const [clientName,clients] of names){
    if(!clientName.split(' ').some(word=>word.startsWith(key))&&!clientName.includes(key))continue;
    for(const client of clients.values()){
      options.set(variant(client,clients.size>1),client);
      if(options.size>=12)break;
    }
    if(options.size>=12)break;
  }
  list._choices=options;
  list.replaceChildren(...Array.from(options,([value,client])=>{
    const option=document.createElement('option');
    option.value=value;option.label=client.phone;return option;
  }));
}

function section(title,body){
  return `<section class="intake-section"><h3>${title}</h3><div class="form-grid">${body}</div></section>`;
}

export function intakeFields(s,o){
  const type=o?.deviceType||'Смартфон';
  const idPrefix=o?'edit':'intake';
  const device=o?deviceInputValues(o.brand,o.deviceModel||o.device):{};
  const clients=o?'':'<datalist id="existing-clients"></datalist>';
  const customerRequired=!o||Boolean(o.customer)||!(o.legacy||o.importSource==='LiveSklad');
  const orderTypes=[...new Set(['Платный','Гарантийный',o?.orderType].filter(Boolean))];
  const types=[...new Set([...deviceTypes,type])];
  const selectablePrice=!o||canEditOrderPrice(o);
  return `<div class="intake-compact">
    <div class="intake-order-type">${field('Тип заказа',`<select name="orderType">${options(orderTypes,o?.orderType||'Платный')}</select>`)}</div>
    ${section('Клиент',field(customerRequired?'Имя клиента *':'Имя клиента',input('customer',o?.customer,'text',`${customerRequired?'required':''} maxlength="120" autocomplete="off" ${o?'':'list="existing-clients"'}`))
      +field('Телефон',input('phone',o?.phone,'tel','maxlength="80" placeholder="+7…"')))}
    ${clients}
    ${section('Устройство и неисправность',
      field('Серийный номер / IMEI',input('serial',o?.serial,'text','maxlength="100"'))
      +field('Тип устройства',`<select name="deviceType" id="${idPrefix}-device-type">${options(types,type)}</select>`)
      +field('Марка',deviceField(idPrefix+'-brand',device.brand,'Например, Samsung',{name:'brand',label:'Марка',kind:'brand'}))
      +field('Модель',deviceField(idPrefix+'-device',device.model,'Например, Galaxy A54',{label:'Модель'}))
      +field('Цвет',input('color',o?.color,'text','maxlength="60"'))
      +field('Комплектация',input('kit',o?.kit,'text','maxlength="300"'))
      +field('Внешний вид',input('appearance',o?.appearance??o?.condition??'Потёртости, царапины','text','maxlength="400"'))
      +field('Неисправность',input('fault',o?.fault,'text','maxlength="1000" placeholder="Со слов клиента"')))}
    ${section('Работы и материалы',field('Работа',`<select name="serviceId" id="${idPrefix}-work"><option value="">Выбрать работу</option>${options(serviceOptions(type),o?.serviceId)}</select>`))}
    ${!o||!isClosed(o)?intakeStockSection():''}
    ${section('Оплата и мастер',
      field('Стоимость ремонта, ₽',input('repairTotalKopeks',o&&o.priceConfirmed!==false?total(o)/100:'','number',`min="0" step="0.01" placeholder="0"${selectablePrice?'':' disabled'}`))
      +(o?'':field('Предоплата, ₽',input('deposit','','number','min="0" step="0.01" placeholder="0"'))+
        `<div data-deposit-account hidden>${field('Касса предоплаты',accountSelect())}</div>`)
      +field('Мастер',`<select name="master">${options([...new Set([...(o?[o.master]:[]),...s.settings.employees].filter(Boolean))],o?.master||s.settings.employees[0])}</select>`))}
    <details class="intake-more"><summary>Дополнительно</summary><div class="form-grid">
      ${field('ИНН',input('inn',o?.inn,'text','inputmode="numeric" maxlength="20"'))}
      ${field('Рекламный источник',input('advertisingSource',o?.advertisingSource,'text','maxlength="80"'))}
      ${field('Пароль устройства',input('unlockCode',o?.unlockCode,'text','maxlength="80" autocomplete="off"'))}
      ${field('Комментарий приёмщика',`<textarea name="comment" maxlength="1000" rows="2">${e(o?.comment)}</textarea>`,true)}
      <label class="check-line"><input name="urgent" type="checkbox" ${o?.urgent?'checked':''}>Срочно</label>
    </div></details>
  </div>`;
}

export function intakeForm(s){
  return frame('Принять устройство','',intakeFields(s),{form:'intake-form',submit:'Принять устройство'});
}
