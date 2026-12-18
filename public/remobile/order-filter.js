import {STATUS,STAGE_OPTIONS,ACTIVE} from './shared.js';
import {e,btn,options,today} from './ui-utils.js';
import {adaptiveMatch} from './adaptive-search.js';

const stages=[...STAGE_OPTIONS,'issued'];
const filterName=u=>'remobile.orders.filter.v1.'+u.preferenceKey;
const groupName='Новые, на согласовании, в работе и ожидающие запчасть';
export function matchOrder(o,u){
  if(u.stage&&(o.status==='diagnostics'?'new':o.status)!==u.stage)return false;
  if(u.overdue&&(!o.dueAt||o.dueAt>=today()||!ACTIVE.includes(o.status)))return false;
  const q=(u.q||'').trim();
  if(!q)return true;
  const digits=q.replace(/\D/g,'');
  if(digits&&/^[+()#№\d .-]+$/.test(q)){
    if(String(o.number).includes(digits)||String(o.serial||'').includes(digits))return true;
    if(digits.length>=3&&String(o.phone||'').replace(/\D/g,'').includes(digits.replace(/^[78](?=\d{10}$)/,'')))return true;
  }
  const fields=[o.number,o.customer,o.phone,o.device,o.serial,o.fault,o.master,o.brand,o.deviceType,o.serviceId,o.workName].filter(Boolean).join(' ');
  return fields.toLowerCase().includes(q.toLowerCase())||adaptiveMatch(q,fields);
}
export function emphasize(value,q){
  const text=String(value??''),term=String(q||'').trim().toLowerCase(),index=term?text.toLowerCase().indexOf(term):-1;
  if(index<0)return e(text);
  return e(text.slice(0,index))+'<mark>'+e(text.slice(index,index+term.length))+'</mark>'+e(text.slice(index+term.length));
}
export function resetSelection(u){
  Object.assign(u,{q:'',master:'',location:'',stage:'',overdue:false,status:'all',orderOffset:0});
}
export function saveSelection(u){
  // Never save search strings, names, phone numbers or user-provided labels.
  try{
    if(!u.stage&&!u.overdue)localStorage.removeItem(filterName(u));
    else localStorage.setItem(filterName(u),JSON.stringify({stage:u.stage,overdue:u.overdue}));
    return true;
  }catch{return false;}
}
export function loadSelection(u){
  try{
    const value=JSON.parse(localStorage.getItem(filterName(u)));
    if(!value)return;
    const stage=stages.includes(value.stage)?value.stage:'',overdue=value.overdue===true;
    if(stage||overdue)Object.assign(u,{stage,overdue,status:'all',showFilters:true});
  }catch{/* Blocked storage or obsolete selection. */}
}
export function orderFilters(s,u){
  if(!u.showFilters)return '';
  const pick=(label,id,items,current)=>`<label><span>${label}</span><select id="${id}-filter" aria-label="${label}">${options(items,current)}</select></label>`;
  const staff=[...new Set(['Не назначен',...s.settings.employees])];
  const places=[...new Set(s.orders.map(o=>o.location).filter(Boolean))];
  return `<div class="orders-extra-filters">
    ${pick('Точный статус','order-stage',[['','Любой'],...stages.map(key=>[key,STATUS[key].label])],u.stage)}
    ${pick('Мастер','master',[['','Все мастера'],...staff],u.master)}
    ${pick('Локация','location',[['','Все локации'],...places],u.location)}
    <label class="check-line"><input id="order-overdue" type="checkbox" ${u.overdue?'checked':''}>Просроченные</label>
    ${btn('save-order-filter','Запомнить статус и срок','','ghost')}${btn('reset-order-filter','Сбросить','','ghost')}
    <span class="filter-hint">Группа «В работе» · ${e(groupName)}</span>
  </div>`;
}
export {groupName};
