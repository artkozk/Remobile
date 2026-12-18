import {btn,e,icon} from './ui-utils.js';

let columnStorage='remobile.orders.columns.v4.';
const previousLayouts=[
  ['remobile.orders.columns.v3',{}],
  ['remobile.orders.columns.v2',{number:112,status:106,date:128,master:86,kind:74,deviceType:112,device:118,fault:124,customer:134,amount:94}],
  ['remobile.orders.columns',{number:76,status:110,date:94,master:88,kind:86,deviceType:104,device:125,fault:134,customer:120,amount:94}],
];
export const columns=[
  ['number','Заказ',104,82],['status','Статус',156,120],['date','Дата приёма',154,122],['master','Мастер',104,66,2],
  ['kind','Тип заказа',94,68],['deviceType','Тип устройства',126,88],['device','Устройство',150,98,3],
  ['fault','Неисправность',178,105,4],['customer','Клиент',164,119,3],['amount','Сумма, ₽',152,111],
];

// Only existing, already formatted order cells may be placed under a parent.
// Parent keys never occur on the left, so cycles and deeper nesting are impossible.
const parentFor=new Map([
  ['kind','number'],['date','number'],['master','number'],
  ['deviceType','device'],['fault','device'],
]);
const titles=new Map(columns.map(([key,title])=>[key,title]));
function parentOf(input,key){
  const parent=parentFor.get(key);
  if(!parent||input?.[key]?.parent!==parent||input[key].shown===false)return null;
  return parent==='number'||input[parent]?.shown!==false?parent:null;
}

export function normalizeColumns(input={}){
  return Object.fromEntries(columns.map(([key,,width,compact])=>{
    const preference=input?.[key],parent=parentOf(input,key);
    const chosen=Number(preference?.width);
    const rank=Number(preference?.rank);
    return [key,{rank:Number.isInteger(rank)&&rank>=0&&rank<columns.length?rank:columns.findIndex(item=>item[0]===key),
      ...(key==='number'?{manualWidth:preference?.manualWidth===true}:{}),
      parent,group:!parent&&preference?.group!==false,detail:preference?.detail!==false,shown:key==='number'||preference?.shown!==false,width:Number.isFinite(chosen)?Math.min(420,Math.max(compact,Math.round(chosen))):width}];
  }));
}

export function loadOrderColumns(key=''){
  columnStorage='remobile.orders.columns.v4.'+key;
  try{
    const saved=localStorage.getItem(columnStorage);
    if(saved)return normalizeColumns(JSON.parse(saved));
    const layout=previousLayouts.find(([storage])=>localStorage.getItem(storage));
    if(!layout)return normalizeColumns();
    const [storage,defaults]=layout,previous=JSON.parse(localStorage.getItem(storage));
    return normalizeColumns(Object.fromEntries(columns.map(([key])=>{
      const {shown,width}=previous?.[key]||{};
      return [key,{shown,width:width===defaults[key]?undefined:width}];
    })));
  }
  catch{return normalizeColumns();}
}

export function changeOrderColumns(current,key,change){
  const next=normalizeColumns(key?{...current,[key]:{...current[key],...change}}:undefined);
  try{localStorage.setItem(columnStorage,JSON.stringify(next));}catch{ /* The current tab still keeps its layout. */ }
  return next;
}

export const ordered=preferences=>[...columns].sort(([a],[b])=>preferences[a].rank-preferences[b].rank);
export function moveOrderColumn(current,key,step){
  const list=ordered(current),index=list.findIndex(([k])=>k===key);
  if(!list[index]||!list[index+step])return current;
  list.splice(index+step,0,...list.splice(index,1));
  return changeOrderColumns(Object.fromEntries(list.map(([k],rank)=>[k,{...current[k],rank}])),key,{});
}

// A date or a master needs more room than just the order link. Keep this
// derived width out of storage so removing the last extra field restores the
// normal number column. Explicit input, even the original width, wins.
export function columnLayout(preferences){
  const number=preferences.number;
  if(number.manualWidth||number.width!==columns[0][2])return preferences;
  const width=preferences.master.parent==='number'?204:preferences.date.parent==='number'?158:null;
  return width?{...preferences,number:{...number,width}}:preferences;
}

export function nestedFields(preferences){
  const layout={};
  for(const [key] of ordered(preferences)){
    const parent=parentOf(preferences,key);
    if(parent)(layout[parent]??=[]).push(key);
  }
  return layout;
}

export function additionalFields(cell,children){
  return children.map(key=>{
    const title=e(titles.get(key));
    return `<div class="order-column-secondary" data-order-field="${key}"><span class="column-caption${key==='master'?'':' sr-only'}">${title}</span> ${cell[key]}</div>`;
  }).join('');
}

function groupOptions(preferences,key){
  const fields=ordered(preferences).filter(([child])=>parentFor.get(child)===key);
  if(!fields.length)return '';
  return `<fieldset class="column-children"><legend>Под полем «${titles.get(key)}»</legend>
    ${fields.map(([child,label])=>`<label class="check-line"><input type="checkbox" data-order-child="${child}"
      ${preferences[child].parent===key?'checked':''} ${preferences[key].shown?'':'disabled'}>${label}</label>`).join('')}
  </fieldset>`;
}

function placement(parent){
  return parent?'В столбце «'+titles.get(parent)+'»':'';
}

export function columnMenu(preferences){
  return `<details class="columns-menu desk-column-menu"><summary class="icon-button ghost desk-icon-button" role="button" title="Настроить столбцы">${icon('settings','desk-icon')}<span class="sr-only">Столбцы</span></summary>
    <div class="columns-editor"><strong>Столбцы на компьютере</strong>
    <p class="column-hint">Снимите отметку у вложенного поля, чтобы вернуть отдельный столбец.</p>
    ${ordered(preferences).map(([key,label,,compact],index)=>{
      const {shown,width,parent,group,detail}=preferences[key];
      const automatic=['kind','deviceType'].includes(key);
      return `<div class="column-setting">
        <label class="check-line"><input type="checkbox" data-order-column="${key}" ${shown?'checked':''} ${key==='number'?'disabled':''}>${label}</label>
        <input type="number" aria-label="Ширина столбца ${label}, пиксели" data-order-width="${key}" min="${compact}" max="420" value="${width}" ${shown&&!parent?'':'disabled'}>
        ${[-1,1].map(step=>`<button type="button" class="link-button" aria-label="${label} ${step<0?'выше':'ниже'}" data-action="move-order-column" data-column-key="${key}" data-step="${step}" ${columns[index+step]?'':'disabled'}>${step<0?'↑':'↓'}</button>`).join('')}
        ${parentFor.has(key)?`<small class="column-placement" data-placement="${key}">${placement(parent)}</small>`:''}
        ${groupOptions(preferences,key)}
        ${automatic?`<label class="check-line column-detail"><input type="checkbox" data-order-group="${key}" ${group?'checked':''}
          ${!shown||parent||!preferences[parentFor.get(key)].shown?'disabled':''}>${key==='kind'?'Под номером':'Под моделью'} в узком окне</label>`:''}
        ${['customer','amount'].includes(key)?`<label class="check-line column-detail"><input type="checkbox" data-order-detail="${key}" ${detail?'checked':''} ${shown?'':'disabled'}>${key==='customer'?'Телефон':'Внесено'}</label>`:''}
      </div>`;
    }).join('')}${btn('reset-order-columns','Вернуть исходные столбцы','','')}</div></details>`;
}

// Keep focus and the editor's scroll position when the table itself refreshes.
function reflectSettings(editor,preferences){
  for(const input of editor.querySelectorAll('input')){
    const {orderChild,orderColumn,orderWidth,orderGroup,orderDetail}=input.dataset;
    const key=orderChild||orderColumn||orderWidth||orderGroup||orderDetail;
    if(!titles.has(key))continue;
    const {shown,width,group,parent,detail}=preferences[key];
    if(orderChild){
      input.checked=!!parent;input.disabled=!preferences[parentFor.get(key)].shown;
    }else if(orderColumn)input.checked=shown;
    else if(orderWidth){
      input.disabled=!shown||!!parent;input.value=width;
    }else if(orderGroup){
      input.checked=group;input.disabled=!shown||!!parent||!preferences[parentFor.get(key)].shown;
    }else if(orderDetail){
      input.checked=detail;input.disabled=!shown;
    }
  }
  for(const note of editor.querySelectorAll('[data-placement]')){
    note.textContent=placement(preferences[note.dataset.placement].parent);
  }
}

export function applyColumnControl(target,ui){
  const editor=target.closest('.columns-editor');
  if(!editor)return false;
  const {orderChild,orderColumn,orderWidth,orderGroup,orderDetail}=target.dataset;
  const key=orderChild||orderColumn||orderWidth||orderGroup||orderDetail;
  if(!titles.has(key))return false;
  const checked=target.checked;
  let change;
  if(orderChild){
    const parent=parentFor.get(key);
    if(!parent||!ui.orderColumns[parent].shown)return false;
    change={parent:checked?parent:null,shown:true,group:false};
  }else if(orderColumn)change={shown:checked};
  else if(orderWidth)change={width:target.valueAsNumber,manualWidth:Number.isFinite(target.valueAsNumber)};
  else if(orderGroup)change={group:checked};
  else change={detail:checked};
  ui.orderColumns=changeOrderColumns(ui.orderColumns,key,change);
  reflectSettings(editor,columnLayout(ui.orderColumns));
  return true;
}
