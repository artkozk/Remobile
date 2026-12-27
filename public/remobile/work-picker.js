import {norm,orderWorkItems,rub,SERVICE_TYPES,total,unpricedMainWork,workMaterial} from './shared.js';
import {e,icon,input} from './ui-utils.js';
import {inferPartDeviceType} from './device-types.js';
import {serviceIdentity} from './service-lookup.js';
import {fixedServiceNames,serviceTariff,serviceTariffReason} from './service-tariffs.js';

const {battery,camera,charging,display,glass,housing,joystick,speaker}=SERVICE_TYPES;
const diagnosis='Диагностика',board='Ремонт платы',liquid='Чистка после попадания влаги';
const mobile=[display,battery,charging,camera,speaker,housing,glass,'Замена микрофона','Замена кнопки питания','Замена шлейфа'];
const cleaning='Чистка устройства',cooling='Чистка с заменой термопасты';
const mobileExtras=[cleaning,'Замена заднего стекла','Замена нижнего шлейфа','Наклейка гидрогелевой плёнки',
  'Переклейка стекла дисплея','Замена стекла камеры','Проклейка дисплея','Перенос данных'];
const names={
  'Смартфон':[...mobile,...mobileExtras],
  'Планшет':[display,'Замена сенсорного стекла',...mobile.slice(1),'Замена разъёма наушников',...mobileExtras],
  'Игровая приставка':['Чистка системы охлаждения','Замена термопасты','Замена разъёма HDMI','Ремонт блока питания',
    'Замена вентилятора','Замена накопителя','Ремонт привода','Замена разъёма USB','Замена разъёма USB-C','Установка системного ПО',housing,
    cooling,'Замена жидкого металла и термопрокладок',cleaning,'Восстановление видеовыхода'],
  'Геймпад':[joystick,'Калибровка стиков','Замена потенциометра','Замена кнопок','Замена курка','Замена бампера',
    charging,battery,'Замена шлейфа','Замена мембраны','Чистка контактов',housing,
    'Установка стиков с датчиками Холла','Замена колпачков стиков',cleaning],
  'Ноутбук':['Чистка системы охлаждения','Замена термопасты','Замена клавиатуры','Замена матрицы',battery,
    'Замена разъёма питания','Замена SSD','Замена оперативной памяти','Замена петель','Замена вентилятора','Установка ОС',housing,
    cooling,'Замена жёсткого диска','Установка программ'],
  'Колонка':[battery,charging,speaker,'Замена кнопок','Ремонт блока питания','Ремонт усилителя','Замена разъёма AUX',housing],
  'Другое':[battery,charging,'Чистка контактов','Замена кнопок',housing,'Замена шлейфа',speaker,'Ремонт блока питания'],
};
export function workNames(type,device=''){
  const list=Object.hasOwn(names,type)?names[type]:names['Другое'];
  const jobs=[diagnosis,...list,board,liquid];
  const fixed=fixedServiceNames(device);
  if(!fixed.length)return jobs;
  const offered=new Set(jobs.map(name=>serviceTariff(device,name)?.workName||name));
  return jobs.concat(fixed.filter(name=>!offered.has(name)));
}

const terms=[['аккумулятор','акб'],['диспле','экран'],['разъем','зарядка'],['hdmi','хдми'],
  ['стик','джойстик'],['матриц','экран'],['чистк','профилактика'],['холла','hall магнитные 3d аналог'],
  ['колпачков','грибки накладки шляпки'],['гидрогел','поклейка гидрогель'],['заднегостекла','задняя крышка'],
  ['термопрокладок','термопрокладки термоинтерфейс'],['видеовыхода','hdmi видеопорт'],
  ['заменанакопителя','hdd жесткий диск'],['жесткогодиска','hdd винчестер'],['установкапрограмм','установка по софт']];
export function workSearchKey(name){
  const text=norm(name);
  return [text,...terms.filter(([stem])=>text.includes(stem)).map(([,alias])=>alias)].join(' ');
}
const moneyInput=kopeks=>String(kopeks/100).replace('.',',');
const maxKopeks=10_000_000_000;
const periods=['14 дней','1 месяц','3 месяца','6 месяцев'];
const workKey=(device,name)=>norm(serviceTariff(device,name)?.workName||name);

function clearable(name,value,label,attrs){
  return '<div class="work-edit">'+input(name,value,'text','autocomplete="off" '+attrs)+
    '<button type="button" tabindex="-1" data-work-clear="'+name+'" aria-label="'+label+'"'+(value?'':' hidden')+'>'+icon('close','sm')+'</button></div>';
}
function workButton(name,selected,index){
  return '<button type="button" role="option" tabindex="-1" id="work-option-'+index+'" data-work-name="'+e(name)+'" data-match="'+e(workSearchKey(name))+'" aria-selected="'+(norm(name)===norm(selected))+'">'+e(name)+'</button>';
}

export function workPicker(order,line){
  const price=line?moneyInput(line.price):'';
  const warranty=line?(line.warranty??''):'1 месяц';
  const base=total(order)-(line?line.price*line.quantity:0);
  const material=workMaterial(order,line);
  // Bundled main repairs can include multiple jobs joined by semicolons.
  const existing=orderWorkItems(order).filter(item=>!line||item.id!==line.id)
    .flatMap(item=>item.id?[item.name]:item.name.split(';')).map(name=>workKey(order.device,name));
  const jobs=workNames(order.deviceType||serviceIdentity(order.device)?.type||inferPartDeviceType({model:order.device}),order.device);
  // Surface fixed prices for this exact device ahead of unpriced suggestions.
  const priced=new Set(jobs.filter(name=>serviceTariff(order.device,name)));
  jobs.sort((a,b)=>Number(priced.has(b))-Number(priced.has(a)));
  return `<div class="work-picker" data-base="${base}" data-device="${e(order.device||'')}" data-existing="${e(JSON.stringify(existing))}"${material?' data-material="'+material.saleKopeks+'"':''}>
    ${material?`<p class="work-material">В цену услуги входит ${e(material.name)} · ${rub(material.saleKopeks)}. Для замены работы или количества сначала снимите деталь.</p>`:''}
    <div class="work-name">
      <div class="work-toolbar">
        <label for="work-title">Название работы</label>
        <button type="button" data-work-expand aria-controls="work-options" aria-expanded="false">Все работы (${jobs.length})</button>
      </div>
      ${material?input('name',line.name,'text','id="work-title" readonly'):clearable('name',line?.name,'Очистить название','id="work-title" required maxlength="300" placeholder="Поиск или своё название" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="work-options"')}
      <div id="work-options" role="listbox" tabindex="-1" aria-label="Работы для устройства">
        ${jobs.map((name,index)=>workButton(name,line?.name,index)).join('')}
        <p data-work-empty role="presentation" hidden>Сохранится введённое название</p>
      </div>
      <div class="work-offers" hidden>
        <div class="work-offer-head">
          <strong>Запчасти</strong>
          <button type="submit" data-work-choose hidden>Сохранить и выбрать запчасть</button>
        </div>
        <div class="work-offer-list" role="region" aria-label="Подходящие запчасти" aria-live="polite" tabindex="0"></div>
      </div>
      <label class="work-duplicate" hidden><input type="checkbox">Эта работа уже есть в заказе. Учесть отдельно</label>
    </div>
    <div class="work-price">
      <label for="work-price">${material?'С деталью':'Цена за единицу'}, ₽</label>
      ${input('price',price,'text','id="work-price" aria-describedby="work-source" inputmode="decimal" autocomplete="off" required maxlength="12" pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="Не задана"'+(line?' data-manual':''))}
    </div>
    <div class="work-quantity">
      <label for="work-quantity">Количество</label>
      <div class="work-step">
        <button type="button" tabindex="-1" data-work-step="-1" aria-label="Уменьшить количество"${(line?.quantity??1)<=1?' disabled':''}>−</button>
        ${input('quantity',line?.quantity??1,'number','id="work-quantity" inputmode="numeric" min="1" max="10000" required step="1"'+(material?' readonly':''))}
        <button type="button" tabindex="-1" data-work-step="1" aria-label="Увеличить количество"${line?.quantity>=10000?' disabled':''}>+</button>
      </div>
    </div>
    <div class="work-warranty">
      <label for="work-warranty">Гарантия</label>
      ${clearable('warranty',warranty,'Очистить гарантию','id="work-warranty" maxlength="80" list="work-periods" placeholder="Не указана"')}
      <datalist id="work-periods">${periods.map(value=>`<option value="${value}"></option>`).join('')}</datalist>
    </div>
    <div id="work-source" role="status">${line?'Цена сохранена в заказе.':''}</div>
    <div class="work-summary" aria-live="polite" aria-atomic="true">
      <div>За работу<strong data-work-sum>${line?rub(line.price*line.quantity):'—'}</strong></div>
      <div>Итого по заказу${unpricedMainWork(order)
        ?'<strong data-work-total data-unpriced>Не указано</strong>'
        :`<strong data-work-total>${line?rub(total(order)):'—'}</strong>`}</div>
      <p data-work-error hidden></p>
    </div>
  </div>`;
}

function refreshTariff(form){
  const {device}=form.querySelector('.work-picker').dataset;
  const name=form.elements.namedItem('name').value.trim();
  const field=form.elements.namedItem('price');
  const tariff=serviceTariff(device,name),manual=field.hasAttribute('data-manual');
  // Never replace a saved or manually entered amount (including zero).
  if(!manual)field.value=tariff?moneyInput(tariff.priceKopeks):'';
  const source=form.querySelector('#work-source');
  const note=tariff?tariff.source+' · '+rub(tariff.priceKopeks)+(tariff.includesParts?' с материалами':''):'';
  source.textContent=!name?'':manual&&field.value?
    (field.defaultValue===field.value?'Цена сохранена в заказе.':'Цена указана вручную.')+(note?' '+note:''):
    note||'Цена не задана. '+serviceTariffReason(device,name);
  refreshTotals(form);
}

function refreshOptions(form,filter){
  const title=form.elements.namedItem('name'),key=norm(title.value);
  highlight(title,null);
  const words=filter?title.value.split(/\s+/).map(norm).filter(Boolean):[];
  let count=0;
  for(const button of form.querySelectorAll('[data-work-name]')){
    button.hidden=!words.every(word=>button.dataset.match.includes(word));
    button.setAttribute('aria-selected',String(key===norm(button.dataset.workName)));
    if(!button.hidden)count++;
  }
  form.querySelector('[data-work-empty]').hidden=count>0;
  if(filter)form.querySelector('#work-options').scrollTop=0;
  form.querySelector('[data-work-expand]').hidden=filter&&words.length>0;
  setExpanded(form,false);
  const duplicate=form.querySelector('.work-duplicate'),check=duplicate.querySelector('input');
  const {device,existing}=form.querySelector('.work-picker').dataset;
  const selected=workKey(device,title.value);
  duplicate.hidden=!key||selected===workKey(device,title.defaultValue)||!JSON.parse(existing).includes(selected);
  check.checked=false;
  check.required=!duplicate.hidden;
  title.setCustomValidity(title.value.trim()===''?'Укажите название работы':'');
}

function setExpanded(form,expanded){
  const list=form.querySelector('#work-options'),button=form.querySelector('[data-work-expand]');
  button.setAttribute('aria-expanded',String(expanded));
  button.textContent=expanded?'Свернуть':'Все работы ('+list.querySelectorAll('button').length+')';
  list.classList.toggle('work-expanded',expanded);
}

function refreshTotals(form){
  const price=form.elements.namedItem('price'),quantity=form.elements.namedItem('quantity');
  const units=quantity.valueAsNumber,raw=price.value;
  form.querySelector('[data-work-step="-1"]').disabled=units<=1;
  form.querySelector('[data-work-step="1"]').disabled=units>=10000;
  const validPrice=/^\d+([.,]\d{1,2})?$/.test(raw);
  const amount=validPrice?Math.round(Number(raw.replace(',','.'))*100):NaN;
  const sum=amount*units;
  const total=Number(form.querySelector('.work-picker').dataset.base)+sum;
  const invalid=raw&&!validPrice&&!/^\d+[.,]$/.test(raw);
  const material=form.querySelector('.work-picker').dataset.material;
  const error=invalid?'Укажите цену в рублях и до двух знаков копеек':
    material!==undefined&&amount<Number(material)?'Цена услуги ниже стоимости включённой детали.':
    amount>maxKopeks||total>maxKopeks?'Итог заказа не может превышать '+rub(maxKopeks):
    quantity.value&&!quantity.validity.valid?'Количество от 1 до 10 000, только целые числа':'';
  const warning=form.querySelector('[data-work-error]');
  warning.hidden=!error;
  warning.textContent=error;
  price.setCustomValidity(error&&quantity.validity.valid?error:'');
  const valid=validPrice&&quantity.validity.valid&&!error;
  form.querySelector('[data-work-sum]').textContent=valid?rub(sum):'—';
  const summary=form.querySelector('[data-work-total]');
  if(!summary.hasAttribute('data-unpriced'))summary.textContent=valid?rub(total):'—';
}

function reveal(option){
  const list=option.parentElement;
  const row=option.getBoundingClientRect(),box=list.getBoundingClientRect();
  if(row.top<box.top)list.scrollTop+=row.top-box.top;
  else if(row.bottom>box.bottom)list.scrollTop+=row.bottom-box.bottom;
}
function highlight(title,option){
  title.form.querySelector('[data-work-active]')?.removeAttribute('data-work-active');
  title.removeAttribute('aria-activedescendant');
  if(!option)return;
  option.setAttribute('data-work-active','');
  title.setAttribute('aria-activedescendant',option.id);
  reveal(option);
}

const desktop=()=>!matchMedia('(max-width:640px), (pointer:coarse)').matches;
function write(form,name,value,picked=false){
  const field=form.elements.namedItem(name);
  field.value=value;
  field.dispatchEvent(new CustomEvent('input',{bubbles:true,detail:{picked}}));
}
function chooseWork(button,focusPrice){
  write(button.form,'name',button.dataset.workName,true);
  reveal(button);
  if(focusPrice)button.form.elements.namedItem('price').focus();
}

export function installWorkPicker(drawer,canLeave=()=>true,refreshChoice=()=>{}){
  // Other card actions can replace the editor. Use the same dirty guard as
  // Close and browser Back. Re-selecting this line keeps its draft in place.
  const editing=()=>drawer.querySelector('#order-work-form');
  drawer.addEventListener('click',event=>{
    const shortcut=event.target.closest('[data-work-shortcut]');
    if(shortcut){
      shortcut.closest('details').open=false;
      shortcut.closest('.order-items-actions').querySelector('[data-action=order-work]').click();
      return;
    }
    const action=event.target.closest('[data-action]')?.dataset.action;
    if(action==='order-work')drawer.querySelector('.order-add-menu')?.removeAttribute('open');
    if(action&&editing()&&!['close','order','order-work','order-work-cancel'].includes(action)&&!canLeave()){
      event.preventDefault();
      event.stopPropagation();
    }
  });
  drawer.addEventListener('change',event=>{
    const select=event.target;
    if(editing()&&select.matches('#status-select,#order-card-master')&&!canLeave()){
      event.stopPropagation();
      select.selectedIndex=Math.max(0,[...select.options].findIndex(option=>option.defaultSelected));
      refreshChoice(select);
    }
  });
  drawer.addEventListener('submit',event=>{
    if(event.target.id==='note-form'&&editing()&&!canLeave()){
      event.preventDefault();
      event.stopPropagation();
    }
  });
  drawer.addEventListener('focusin',event=>{
    if(event.target.id==='work-price'&&desktop())event.target.select();
  });
  drawer.addEventListener('focusout',event=>{
    if(event.target.id==='work-title')highlight(event.target,null);
  });
  drawer.addEventListener('keydown',event=>{
    const field=event.target;
    if(event.isComposing||!field.matches('#order-work-form input'))return;
    if(field.id==='work-title'&&!field.readOnly){
      const active=field.form.querySelector('[data-work-active]');
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        event.preventDefault();
        const choices=[...field.form.querySelectorAll('[data-work-name]:not([hidden])')];
        if(!choices.length)return;
        const next=event.key==='ArrowDown'?1:-1;
        const from=active?choices.indexOf(active):next===1?-1:0;
        highlight(field,choices[(from+next+choices.length)%choices.length]);
        return;
      }
      // Explicitly highlighted suggestions can be accepted with Tab. Without
      // an arrow selection, keep the operator's wording and native focus order.
      if(event.key==='Tab'&&active&&!event.shiftKey&&!event.altKey&&!event.metaKey&&!event.ctrlKey){
        // A newly visible offer action precedes the price in DOM order.
        // Accepting a highlighted name must still lead to the price field.
        event.preventDefault();
        chooseWork(active,true);
        return;
      }
      if(event.key==='Enter'){
        event.preventDefault();
        if(event.repeat)return;
        const choices=field.form.querySelectorAll('[data-work-name]:not([hidden])');
        const selected=active||(choices.length===1?choices[0]:null);
        if(selected)chooseWork(selected,desktop());
        else if(field.value.trim()&&desktop())field.form.elements.namedItem('price').focus();
        return;
      }
    }
    // Enter in a text or money field must not submit an edited repair.
    if(event.key==='Enter')event.preventDefault();
  });
  drawer.addEventListener('input',event=>{
    const field=event.target,form=field.closest('#order-work-form');
    if(!form||!field.name)return;
    const clear=form.querySelector('[data-work-clear="'+field.name+'"]');
    if(clear)clear.hidden=!field.value;
    if(field.name==='name')refreshOptions(form,!event.detail?.picked);
    if(field.name==='price'){
      field.toggleAttribute('data-manual',true);
      field.toggleAttribute('data-edited',true);
    }
    if(field.name==='name'||field.name==='price')refreshTariff(form);
    if(field.name==='quantity')refreshTotals(form);
  });
  drawer.addEventListener('click',event=>{
    const button=event.target.closest('#order-work-form button[type=button]');
    if(!button)return;
    if(button.hasAttribute('data-work-expand')){
      setExpanded(button.form,button.getAttribute('aria-expanded')!=='true');
      return;
    }
    const {workName,workClear,workStep}=button.dataset;
    const form=button.form;
    if(workName)chooseWork(button,desktop()&&event.pointerType!=='touch');
    else if(workClear)write(form,workClear,'');
    else if(workStep){
      const units=form.elements.namedItem('quantity').valueAsNumber;
      write(form,'quantity',Number.isInteger(units)?Math.max(1,Math.min(10000,units+Number(workStep))):1);
    }
  });
}
