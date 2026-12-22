import {STATUS,STAGE_OPTIONS} from './shared.js';
import {e,btn,options,repairDeadline} from './ui-utils.js';
import {lookupMatches} from './order-suggest.js';
import {adaptiveMatch} from './adaptive-search.js';
import {presetsView,quickPresets} from './order-presets.js';

const stages=[...STAGE_OPTIONS,'issued'];
const groupName='Новые, на согласовании, в ремонте и ожидающие запчасть';
export function matchOrder(o,u){
  if(u.stage&&(o.status==='diagnostics'?'new':o.status)!==u.stage)return false;
  if(u.overdue&&repairDeadline(o)?.tone!=='overdue')return false;
  if(u.lookup)return lookupMatches(o,u);
  const q=(u.q||'').trim();
  if(!q)return true;
  const digits=q.replace(/\D/g,'');
  if(digits&&/^[+()#№\d .-]+$/.test(q)){
    if(String(o.number).includes(digits))return true;
    if(digits.length>=3&&String(o.phone||'').replace(/\D/g,'').includes(digits.replace(/^[78](?=\d{10}$)/,'')))return true;
  }
  const fields=[o.number,o.customer,o.phone,o.device,o.fault,o.master,o.brand,o.deviceType].filter(Boolean).join(' ');
  return fields.toLowerCase().includes(q.toLowerCase())||adaptiveMatch(q,fields);
}
export function emphasize(value,q){
  const text=String(value??''),term=String(q||'').trim().toLowerCase(),index=term?text.toLowerCase().indexOf(term):-1;
  if(index<0)return e(text);
  return e(text.slice(0,index))+'<mark>'+e(text.slice(index,index+term.length))+'</mark>'+e(text.slice(index+term.length));
}
export function orderFilters(s,u){
  if(!u.showFilters)return quickPresets(u);
  const pick=(label,id,items,current)=>`<label><span>${label}</span><select id="${id}-filter" aria-label="${label}">${options(current&&!items.some(x=>(Array.isArray(x)?x[0]:x)===current)?[...items,[current,'Нет в списке']]:items,current)}</select></label>`;
  const staff=[...new Set(['Не назначен',...s.settings.employees,...s.orders.map(o=>o.master).filter(Boolean)])];
  const places=[...new Set(s.orders.map(o=>o.location).filter(Boolean))];
  return `<div class="orders-extra-filters">
    ${pick('Точный статус','order-stage',[['','Любой'],...stages.map(key=>[key,STATUS[key].label])],u.stage)}
    ${pick('Мастер','master',[['','Все мастера'],...staff],u.master)}
    ${pick('Локация','location',[['','Все локации'],...places],u.location)}
    <label class="check-line"><input id="order-overdue" type="checkbox" ${u.overdue?'checked':''}>Истёк срок ремонта</label>
    ${presetsView(u)}
    <span class="filter-explain">Группа «В работе» · ${e(groupName)}</span>
  </div>`;
}
export {groupName};
