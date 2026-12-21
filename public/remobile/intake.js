import {frame} from './forms.js';
import {clientGroups} from './views.js';
import {keyboardVariants} from './device-model.js';
import {e,field,icon,input,options,accountSelect} from './ui-utils.js';
import {intakeStockSection} from './linked-stock.js';
import {orderDeviceFields} from './device-fields.js';
import {serviceOptions} from './device-types.js';
import {canEditOrderPrice,isClosed,total} from './shared.js';
import advertisingSources from './advertising-sources.json' with {type:'json'};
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
  const variants=keyboardVariants(key).map(nameKey).filter(Boolean);
  if(key)for(const [clientName,clients] of names){
    if(!variants.some(text=>clientName.includes(text)))continue;
    for(const client of clients.values()){
      // Native datalist filters twice. Include the literal keystrokes when
      // matching by layout so the browser still shows the corrected name.
      const label=variant(client,clients.size>1);
      options.set(clientName.includes(key)?label:name.value+' → '+label,client);
      if(options.size>=12)break;
    }
    if(options.size>=12)break;
  }
  list._choices=options;
  if(!list._tabBound){
    list._tabBound=true;
    name.addEventListener('keydown',event=>{
      if(event.key!=='Tab'||event.shiftKey||event.isComposing||event.altKey||event.ctrlKey||event.metaKey)return;
      if(list._choices?.size!==1||name.value.trim().length<2)return;
      const [choice]=list._choices.keys();
      name.value=choice;
      name.dispatchEvent(new Event('input',{bubbles:true}));
      // Keep native Tab movement to the phone field. A duplicate name or
      // number still requires the operator to choose a particular contact.
    });
  }
  list.replaceChildren(...Array.from(options,([value,client])=>{
    const option=document.createElement('option');
    option.value=value;option.label=client.phone;return option;
  }));
}

function section(symbol,title,body){
  return `<section class="intake-section"><h3>${icon(symbol)}${title}</h3><div class="form-grid">${body}</div></section>`;
}

function advertisingSourceField(current=''){
  const choices=[['','Не указан'],...advertisingSources];
  if(current&&!advertisingSources.includes(current))choices.push(current);
  return field('Рекламный источник',`<select name="advertisingSource">${options(choices,current)}</select>`,true);
}

export function intakeFields(s,o){
  const type=o?.deviceType||'Смартфон';
  const idPrefix=o?'edit':'intake';
  const clients=o?'':'<datalist id="existing-clients"></datalist>';
  const customerRequired=!o||Boolean(o.customer)||!(o.legacy||o.importSource==='LiveSklad');
  const orderTypes=[...new Set(['Платный','Гарантийный',o?.orderType].filter(Boolean))];
  const selectablePrice=!o||canEditOrderPrice(o);
  return `<div class="intake-compact">
    <div class="intake-order-type">${field('Тип заказа',`<select name="orderType">${options(orderTypes,o?.orderType||'Платный')}</select>`)}</div>
    ${section('person','Клиент',field(customerRequired?'Имя клиента *':'Имя клиента',input('customer',o?.customer,'text',`${customerRequired?'required':''} maxlength="120" autocomplete="off" ${o?'':'list="existing-clients"'}`))
      +field('Телефон',input('phone',o?.phone,'tel','maxlength="80" placeholder="+7…"'))
      )}
    ${clients}
    ${section('phone','Устройство и неисправность',orderDeviceFields(o,idPrefix,{type}))}
    ${section('wrench','Работы и материалы',field('Работа',`<select name="serviceId" id="${idPrefix}-work"><option value="">Выбрать работу</option>${options(serviceOptions(type),o?.serviceId)}</select>`))}
    ${!o||!isClosed(o)?intakeStockSection():''}
    ${section('wallet','Оплата и мастер',
      field('Стоимость ремонта, ₽',input('repairTotalKopeks',o&&o.priceConfirmed!==false?total(o)/100:'','number',`min="0" step="0.01" placeholder="Согласуем позже"${selectablePrice?'':' disabled'}`))
      +(o?'':field('Предоплата, ₽',input('deposit','','number','min="0" step="0.01" placeholder="0"'))+
        `<div data-deposit-account hidden>${field('Касса предоплаты',accountSelect())}</div>`)
      +field('Мастер',`<select name="master">${options([...new Set(['Не назначен',o?.master,...s.settings.employees].filter(Boolean))],o?.master||'Не назначен')}</select>`)
      +field('Срок готовности','<span class="date-entry">'+input('dueAt',o?.dueAt?.slice(0,10)||'','date','lang="ru"')+'<span aria-hidden="true">Выбрать дату</span></span><small class="intake-date-hint" aria-live="polite"></small>'))}
    <details class="intake-more"><summary>Дополнительно</summary><div class="form-grid">
      ${advertisingSourceField(o?.advertisingSource)}
      ${field('ИНН',input('inn',o?.inn,'text','inputmode="numeric" maxlength="20"'))}
      ${field('Пароль устройства',input('unlockCode',o?.unlockCode,'text','maxlength="80" autocomplete="off"'))}
      ${field('Примечание для клиента в квитанции',`<textarea name="comment" maxlength="1000" rows="2">${e(o?.comment)}</textarea>`,true)}
      <label class="check-line"><input name="urgent" type="checkbox" ${o?.urgent?'checked':''}>Срочно</label>
    </div></details>
  </div>`;
}

export function intakeForm(s){
  return frame('Принять устройство','',intakeFields(s),{form:'intake-form',submit:'Принять устройство'});
}
