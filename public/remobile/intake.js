import {frame} from './forms.js';
import {groupedClients} from './transfer-data.js';
import {canPage} from './staff.js';
import {keyboardVariants} from './device-model.js';
import {faultSuggestions} from './fault-suggestions.js';
import {e,field,icon,input,options,accountSelect} from './ui-utils.js';
import {intakeStockSection} from './linked-stock.js';
import {intakeLookup,orderDeviceFields} from './device-fields.js';
import advertisingSources from './advertising-sources.json' with {type:'json'};
import {serviceOptions} from './device-types.js';
import {canEditOrderPrice,isClosed,total} from './shared.js';
const clientIndexes=new WeakMap();
const nameKey=value=>String(value||'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
const phoneKey=value=>String(value||'').replace(/\D/g,'').replace(/^[78](?=\d{10}$)/,'');
const labels={customer:'Клиенты',fault:'Неисправности',appearance:'Внешний вид',color:'Цвет',advertisingSource:'Источники обращения'};
const choicesByName={
  advertisingSource:advertisingSources,
  appearance:['Без видимых повреждений','Следы использования','Потёртости на корпусе','Царапины на корпусе',
    'Царапины на экране','Скол на рамке','Трещина на экране','Трещина на корпусе','Вмятина на корпусе',
    'Разбито заднее стекло','Следы вскрытия','Не хватает винтов'],
  color:['Чёрный','Белый','Серый','Серебристый','Золотистый','Синий','Голубой','Зелёный','Красный',
    'Розовый','Фиолетовый','Жёлтый','Оранжевый','Бежевый','Коричневый','Графитовый','Прозрачный'],
};

function intakeClients(state){
  if(!clientIndexes.has(state)){
    const names=new Map(),recent=[];
    for(const client of groupedClients(state)){
      const name=nameKey(client.name),phone=phoneKey(client.phone);
      if(!name||phone.length<7)continue;
      if(!names.has(name))names.set(name,new Map());
      const contact={name:client.name,phone:client.phone};
      names.get(name).set(phone,contact);
      const time=client.orders.reduce((last,order)=>Math.max(last,Date.parse(order.createdAt)||0),0);
      recent.push({time,contact});
    }
    // Keep only a contact pair in the menu, never expose an order or its date.
    recent.sort((a,b)=>b.time-a.time);
    clientIndexes.set(state,{names,recent:recent.slice(0,12).map(row=>row.contact)});
  }
  return clientIndexes.get(state);
}

export function refreshIntakeClients(form){
  // The archive can arrive after the operator has already started typing.
  form?.dispatchEvent(new Event('intake-history',{bubbles:true}));
}

function clientChoices(names,key){
  if(!key)return [];
  const variants=keyboardVariants(key).map(nameKey).filter(Boolean);
  const number=/^[\d\s()+-]+$/.test(key)&&phoneKey(key);
  const groups=[[],[],[]];
  for(const [name,contacts] of names){
    const rank=variants.some(v=>name===v)?0:variants.some(v=>name.startsWith(v))?1:
      variants.some(v=>name.includes(v))?2:-1;
    if(rank<0&&!number)continue;
    for(const [digits,client] of contacts){
      const bucket=number&&digits.includes(number)?groups[digits===number?0:1]:groups[rank];
      if(bucket&&bucket.length<12)bucket.push(client);
    }
  }
  return groups.flat().slice(0,12);
}

function fieldChoices(input,key){
  if(input.name==='fault'){
    const type=input.form.elements.namedItem('deviceType')?.value;
    return faultSuggestions(type,key).map(name=>({name}));
  }
  const variants=keyboardVariants(key).map(nameKey);
  const choices=new Set(choicesByName[input.name]);
  if(input.name==='advertisingSource'&&input.defaultValue)choices.add(input.defaultValue);
  return [...choices].filter(name=>variants.some(v=>nameKey(name).includes(v))).map(name=>({name}));
}

function placeList(input,list){
  const area=input.closest('.drawer-content')?.getBoundingClientRect();
  const box=input.getBoundingClientRect(),viewport=window.visualViewport;
  const top=Math.max(area?.top||0,viewport?.offsetTop||0);
  const bottom=Math.min(area?.bottom||innerHeight,viewport?viewport.offsetTop+viewport.height:innerHeight);
  if(!input.isConnected||box.bottom<=top||box.top>=bottom)return false;
  list.style.width=box.width+'px';
  list.style.left=box.left+'px';
  const below=bottom-box.bottom-8,above=box.top-top-8;
  const flip=below<Math.min(320,list.scrollHeight+2)&&above>below;
  const limit=Math.min(320,flip?above:below);
  if(limit<=0)return false;
  list.style.maxHeight=limit+'px';
  // Avoid cutting through the phone half of an entry at the edge of a drawer.
  if(list.scrollHeight>list.clientHeight){
    const edge=list.offsetHeight-list.clientHeight;
    const last=[...list.children].reverse().find(row=>row.offsetTop+row.offsetHeight+edge<=limit);
    if(last)list.style.maxHeight=(last.offsetTop+last.offsetHeight+edge)+'px';
  }
  list.style.top=(flip?box.top-list.offsetHeight-4:box.bottom+4)+'px';
  return true;
}

function section(symbol,title,body){
  return `<section class="intake-section"><h3>${icon(symbol)}${title}</h3><div class="form-grid">${body}</div></section>`;
}

export function intakeFields(s,o){
  const type=o?.deviceType||'Смартфон';
  const idPrefix=o?'edit':'intake';
  const customerRequired=!o||Boolean(o.customer)||!(o.legacy||o.importSource==='LiveSklad');
  const orderTypes=[...new Set(['Платный','Гарантийный',o?.orderType].filter(Boolean))];
  const selectablePrice=!o||canEditOrderPrice(o);
  const master=field('Мастер',`<select name="master">${options([...new Set(['Не назначен',o?.master,...s.settings.employees].filter(Boolean))],o?.master||'Не назначен')}</select>`);
  const due=field('Срок готовности','<span class="date-entry">'+input('dueAt',o?.dueAt?.slice(0,10)||'','date','lang="ru"')+'<span aria-hidden="true">Выбрать дату</span></span><small class="intake-date-hint" aria-live="polite"></small>');
  const price=field('Стоимость ремонта, ₽',input('repairTotalKopeks',o&&o.priceConfirmed!==false?total(o)/100:'','number',`min="0" step="0.01" placeholder="Согласуем позже"${selectablePrice?'':' disabled'}`));
  return `<div class="intake-compact">
    <div class="intake-order-type">${field('Тип заказа',`<select name="orderType">${options(orderTypes,o?.orderType||'Платный')}</select>`)}
      <label class="check-line"><input name="urgent" type="checkbox" ${o?.urgent?'checked':''}>Срочно</label>
    </div>
    ${section('person','Клиент',intakeLookup(idPrefix,'customer',customerRequired?'Имя клиента *':'Имя клиента',o?.customer,`${customerRequired?'required':''} maxlength="120"`)
      +field('Телефон',input('phone',o?.phone,'tel','maxlength="80" placeholder="+7…"'))
      )}
    ${section('phone','Устройство и неисправность',orderDeviceFields(o,idPrefix,{type}))}
    ${section('wrench','Работы и материалы',field('Работа',`<select name="serviceId" id="${idPrefix}-work" data-main-service="${e(o?.serviceId)}" data-main-name="${e(o?.workName)}">
      <option value="">Выбрать работу</option>${options(serviceOptions(type),o?.serviceId)}</select>`))}
    ${!o||!isClosed(o)?intakeStockSection():''}
    ${section('wallet','Оплата и мастер',o?price+master+due:
      master+due+price+field('Предоплата, ₽',input('deposit','','number','min="0" step="0.01" placeholder="0"')))}
    <div class="intake-tail form-grid">
    ${o?'':`<div data-deposit-account hidden>${field('Касса предоплаты',accountSelect())}</div>`}
    <details class="intake-more"><summary>Дополнительно</summary><div class="form-grid">
      ${o?.kit?field('Комплектация',input('kit',o.kit,'text','maxlength="300"'),true):''}
      ${field('ИНН',input('inn',o?.inn,'text','inputmode="numeric" maxlength="20"'))}
      ${field('Пароль устройства',input('unlockCode',o?.unlockCode,'text','maxlength="80" autocomplete="off"'))}
      ${field('Примечание для клиента в квитанции',`<textarea name="comment" maxlength="1000" rows="2">${e(o?.comment)}</textarea>`,true)}
    </div></details>
    </div>
  </div>`;
}

export function intakeForm(s){
  return frame('Принять устройство','',intakeFields(s),{form:'intake-form',submit:'Принять устройство'});
}
export function installIntakeLists(drawer,getState,getSession){
  const selector='input[data-intake-list]';
  const dirty=new WeakSet(),autoPhone=new WeakMap();
  const menu=document.createElement('div');
  menu.className='intake-options';
  menu.id='intake-options';
  menu.setAttribute('role','listbox');
  let current=null,items=[],active=-1,accepting=false;
  const trigger=input=>input.nextElementSibling;
  const allowed=input=>{
    const granted=canPage(getSession(),'clients');
    trigger(input).hidden=!granted;
    return granted;
  };

  function close(){
    if(!current)return;
    current.setAttribute('aria-expanded','false');
    current.removeAttribute('aria-controls');
    current.removeAttribute('aria-activedescendant');
    trigger(current).setAttribute('aria-expanded','false');
    trigger(current).removeAttribute('aria-controls');
    menu.remove();
    menu.replaceChildren();
    current=null;items=[];active=-1;
  }
  function position(){
    if(current&&!placeList(current,menu))close();
  }
  function syncPhone(input,contact,explicit=false){
    const phone=input.form.elements.namedItem('phone');
    // Typing and delayed history must never overwrite a phone entered by hand.
    // Only picking a specific row can replace the existing pair in an edit.
    if(autoPhone.has(phone)&&phone.value===autoPhone.get(phone))phone.value='';
    autoPhone.delete(phone);
    if(contact&&(!phone.value||explicit)){
      phone.value=contact.phone;
      autoPhone.set(phone,phone.value);
    }
  }
  function show(input,typing=false,explicit=false){
    const customer=input.name==='customer',key=nameKey(input.value);
    if(customer&&!allowed(input)){close();return;}
    const contacts=customer&&(key||explicit)?intakeClients(getState()):null;
    if(customer&&typing&&(input.form.id==='intake-form'||autoPhone.has(input.form.elements.namedItem('phone')))){
      const match=contacts?.names.get(key);
      syncPhone(input,input.form.id==='intake-form'&&match?.size===1?match.values().next().value:null);
    }
    if(document.activeElement!==input&&document.activeElement!==trigger(input))return;
    const choices=customer?(key?clientChoices(contacts.names,key):contacts?.recent||[]):fieldChoices(input,typing?key:'');
    close();
    if(!choices.length&&!explicit)return;
    if(typing&&!customer&&choices.length===1&&nameKey(choices[0].name)===key)return;
    current=input;
    items=choices;
    menu.setAttribute('aria-label',labels[input.name]);
    if(!choices.length){
      const empty=document.createElement('div');
      empty.className='intake-no-results';
      empty.textContent=key?'Нет совпадений':'Нет доступных клиентов';
      menu.append(empty);
    }
    items.forEach(({name,phone},index)=>{
      const row=document.createElement('div');
      row.id=menu.id+'-'+index;
      row.setAttribute('role','option');
      row.setAttribute('aria-selected','false');
      row.textContent=name;
      if(phone){
        const detail=document.createElement('small');
        detail.textContent=phone;
        row.append(detail);
      }
      menu.append(row);
    });
    input.setAttribute('aria-expanded','true');
    input.setAttribute('aria-controls',menu.id);
    trigger(input).setAttribute('aria-expanded','true');
    trigger(input).setAttribute('aria-controls',menu.id);
    drawer.append(menu);
    menu.scrollTop=0;
    position();
  }
  function highlight(index){
    menu.children[active]?.setAttribute('aria-selected','false');
    active=index;
    const row=menu.children[index];
    row.setAttribute('aria-selected','true');
    current.setAttribute('aria-activedescendant',row.id);
    if(row.offsetTop<menu.scrollTop)menu.scrollTop=row.offsetTop;
    else if(row.offsetTop+row.offsetHeight>menu.scrollTop+menu.clientHeight)
      menu.scrollTop=row.offsetTop+row.offsetHeight-menu.clientHeight;
  }
  function choose(index){
    const input=current,item=items[index];
    close();
    if(!input?.isConnected||!item||item.phone&&!allowed(input))return;
    if(item.phone)syncPhone(input,item,true);
    input.value=item.name;
    dirty.delete(input);
    accepting=true;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    accepting=false;
  }
  // Opening the last row can otherwise leave every revealed field below
  // the fold. Keep the summary in reach without taking the keyboard focus.
  drawer.addEventListener('toggle',event=>{
    const section=event.target;
    if(section.matches('.intake-tail > details[open]'))section.scrollIntoView({block:'nearest'});
  },true);
  drawer.addEventListener('input',event=>{
    const input=event.target;
    if(input.name==='phone'){
      autoPhone.delete(input);
      dirty.delete(input.form?.elements.namedItem('customer'));
    }
    if(accepting||!input.matches(selector)||event.isComposing)return;
    dirty.add(input);
    show(input,true);
  });
  drawer.addEventListener('intake-history',event=>{
    const input=event.target.elements.namedItem('customer');
    if(!input?.matches(selector))return;
    if(!allowed(input)){
      if(current===input)close();
      return;
    }
    if(input!==current&&!dirty.has(input))return;
    const previous=current===input&&items[active];
    show(input,dirty.has(input),current===input&&!input.value.trim());
    if(current===input&&previous){
      const index=items.findIndex(item=>item.phone===previous.phone&&item.name===previous.name);
      if(index>=0)highlight(index);
    }
  });
  drawer.addEventListener('focusin',event=>{
    if(event.target.matches(selector)&&['customer','advertisingSource'].includes(event.target.name))show(event.target);
  });
  drawer.addEventListener('focusout',event=>{
    if(current&&(event.target===current||event.target===trigger(current)))close();
  });
  drawer.addEventListener('click',event=>{
    const button=event.target.closest('[data-intake-open]');
    if(button){
      const input=button.previousElementSibling;
      if(input===current){close();return;}
      // Focusing the separate button keeps the virtual keyboard closed.
      button.focus({preventScroll:true});
      show(input,false,true);
      return;
    }
    if(event.target.matches(selector)&&event.target!==current)show(event.target);
  });
  menu.addEventListener('pointerdown',event=>event.preventDefault());
  menu.addEventListener('click',event=>{
    const row=event.target.closest('[role=option]');
    if(row)choose([...menu.children].indexOf(row));
  });
  drawer.addEventListener('keydown',event=>{
    const input=event.target.matches('[data-intake-open]')?event.target.previousElementSibling:event.target,key=event.key;
    if(!input.matches(selector)||event.isComposing||event.altKey||event.ctrlKey||event.metaKey)return;
    const arrow=key==='ArrowDown'||key==='ArrowUp';
    if(arrow&&current!==input)show(input,false,true);
    if(key==='Enter')event.preventDefault();
    if(current!==input)return;
    if(key==='Tab'){
      const phone=input.name==='customer'&&input.form.elements.namedItem('phone');
      const unique=(input.name==='customer'||input.name==='advertisingSource')&&dirty.has(input)&&input.value.trim().length>=2&&items.length===1&&
        (!phone?.value||autoPhone.has(phone));
      if(!event.shiftKey&&(active>=0||unique))choose(Math.max(0,active));
      else close();
      return; // Native Tab advances to the next field.
    }
    if(!arrow&&key!=='Enter'&&key!=='Escape')return;
    event.preventDefault();
    event.stopPropagation();
    if(arrow&&items.length){
      const previous=active<0?items.length-1:(active+items.length-1)%items.length;
      highlight(key==='ArrowDown'?(active+1)%items.length:previous);
    }else if(key==='Enter'&&(active>=0||items.length===1))choose(Math.max(0,active));
    else {dirty.delete(input);close();}
  });
  drawer.closest('dialog')?.addEventListener('close',close);
  drawer.addEventListener('scroll',event=>{if(event.target!==menu)position();},true);
  window.addEventListener('resize',position);
  window.visualViewport?.addEventListener('resize',position);
  window.visualViewport?.addEventListener('scroll',position);
}
