import {apiFetch} from './http-client.js';
import {canonicalDevice} from './device-model.js';
import {intakeOperation,componentMatches,matchesServiceModel} from './service-components.js';
import {matchingParts} from './repair-flow.js';
import {SERVICE_TYPES,available,rub} from './shared.js';
import {blockedPart} from './pricing.js';
import {sourceGroup} from './service-quote.js';
import {date,e} from './ui-utils.js';

const vendors=[['smart48','Smart48'],['liberti','Liberty Parts']];
const submitters=new WeakMap();

// Only the explicit second action may switch the drawer. Validation,
// duplicate checks and the work-save command stay in the normal form.
export function submittedComponent(form){
  const component=submitters.get(form)||'';
  submitters.delete(form);
  return component;
}
function componentFor(form){
  const name=form.elements.namedItem('name').value.trim();
  const match=[...form.querySelectorAll('[data-work-name]')].find(item=>item.dataset.workName===name);
  if(!match)return '';
  const work=match.dataset.workName;
  const service=Object.keys(SERVICE_TYPES).find(key=>SERVICE_TYPES[key]===work)||'named:'+work;
  return intakeOperation(service).component;
}
function availability(part){
  if(part.stale||Date.parse(part.expiresAt)<=Date.now())return 'Цена устарела';
  if(part.availability==='in_transit')return 'В пути';
  if(part.availability==='on_order')return 'Под заказ';
  if(part.stock===0||part.availability==='out_of_stock')return 'Нет в наличии';
  if(part.availability!=='in_stock')return 'Наличие уточняется';
  return '';
}
function row(item){
  const {part,price,issue,qty,source}=item;
  const count=issue||(qty>0?qty+' шт.':'В наличии, число не указано');
  const label=[source,part.sku||part.productCode].filter(Boolean).join(' · ');
  const at=part.checkedAt||part.updatedAt;
  const detail=[label,count,part.priceScope,at?date(at,true)+' мск':''].filter(Boolean).join(' · ');
  return '<div class="work-offer-row"><span>'+e(part.name)+'</span><b>'+
    (issue==='Цена устарела'?'—':Number.isSafeInteger(price)&&price>=0?rub(price):'Нет цены')+'</b><small>'+e(detail)+'</small></div>';
}
const compare=(a,b)=>Number(!!a.issue)-Number(!!b.issue)||sourceGroup(a.part)-sourceGroup(b.part);
function paint(pending){
  const {list,items,waiting,notes}=pending;
  clearTimeout(pending.expiry);
  let expires=Infinity;
  for(const item of items){
    if(!item.live)continue;
    item.issue=availability(item.part);
    const time=Date.parse(item.part.expiresAt);
    if(time>Date.now())expires=Math.min(time,expires);
  }
  if(expires<Infinity)pending.expiry=setTimeout(()=>{
    if(list.isConnected&&!pending.controller.signal.aborted)paint(pending);
  },Math.max(1,Math.min(2147483647,expires-Date.now()+1)));
  const messages=[...notes.values()];
  if(waiting.size)messages.push('Проверяем '+[...waiting.values()].join(', ')+'…');
  if(!messages.length&&!items.length)messages.push('Для этой модели нет подходящих предложений.');
  const scroll=list.scrollTop;
  // Never move a row already being read to accommodate a later response.
  if(!scroll&&!list.matches(':hover,:focus-within'))items.sort(compare);
  list.innerHTML=items.map(row).join('')+messages.map(text=>'<small>'+e(text)+'</small>').join('');
  list.scrollTop=scroll;
}
async function load(pending,supplier,label){
  const {query,component,controller,list,items,waiting,notes}=pending;
  const active=()=>list.isConnected&&!controller.signal.aborted;
  try{
    for(const preview of ['1','0']){
      const params=new URLSearchParams({q:query,supplier,component,preview});
      const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(preview==='1'?17000:35000)]);
      const response=await apiFetch('/api/suppliers?'+params,{signal,cache:'no-store'});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(!active())return;
      const shop=data.suppliers[0];
      if(shop?.status==='error')throw Error(shop.errors?.some(err=>err.code==='smart48_auth')?'session':'error');
      const offers=data.offers.filter(part=>part.supplierId===supplier&&componentMatches(part,component)&&
        matchesServiceModel(query,part)!==false&&!blockedPart(part,query));
      if(preview==='1'&&shop?.totalPages>shop?.fetchedPages&&!offers.some(part=>!availability(part)))continue;
      for(const part of offers)items.push({part,price:part.price,qty:part.stock,source:part.supplier||label,live:true});
      if(shop?.status==='partial'||shop?.completeSearch===false)notes.set(supplier,label+' — выдача неполная.');
      else if(!offers.length)notes.set(supplier,label+' — нет совпадений.');
      break;
    }
  }catch(error){
    if(active())notes.set(supplier,label+(error.message==='session'?' — вход не подтверждён.':' — не удалось проверить.'));
  }
  if(active()){
    waiting.delete(supplier);
    paint(pending);
  }
}

// Reuse the fixed-height suggestion slot. Picking a title does not reserve
// a part, change a price, or replace the current order with another view.
export function installWorkOffers(form,state,order,real){
  if(!form||!order.device||form.querySelector('[data-material]')||order.status==='ready')return;
  const title=form.elements.namedItem('name'),options=form.querySelector('#work-options');
  const slot=form.querySelector('.work-offers'),list=slot.querySelector('.work-offer-list');
  const choose=slot.querySelector('[data-work-choose]'),expand=form.querySelector('[data-work-expand]');
  let current=null;
  function reset(){
    if(!current)return;
    clearTimeout(current.timer);
    clearTimeout(current.expiry);
    current.controller.abort();
    current=null;
    slot.hidden=choose.hidden=true;
    options.hidden=false;
    list.replaceChildren();
    title.setAttribute('aria-expanded','true');
  }
  function preview(){
    const component=componentFor(form);
    if(!component||!form.isConnected)return;
    let query;
    try{query=canonicalDevice(order.device);}catch{return;}
    const {stock,offers}=matchingParts(state,order,component);
    const items=[];
    for(const part of stock){
      const qty=available(state,part);
      if(qty>0&&!blockedPart(part,query))items.push({part,qty,source:'Свой склад',price:part.saleKopeks});
    }
    for(const part of offers)if(part.stock>0&&!blockedPart(part,query)){
      items.push({part,source:part.supplier||'Из файла',qty:part.stock,price:part.price});
    }
    const waiting=new Map(real?vendors:[]);
    const pending={query,component,list,items,waiting,notes:new Map(),controller:new AbortController()};
    current=pending;
    options.hidden=true;
    slot.hidden=choose.hidden=false;
    expand.hidden=false;
    title.setAttribute('aria-expanded','false');
    list.scrollTop=0;
    paint(pending);
    if(real)pending.timer=setTimeout(()=>{
      if(current===pending&&form.isConnected)for(const [id,label] of vendors)void load(pending,id,label);
    },200);
  }
  form.addEventListener('input',event=>{
    if(event.target!==title)return;
    reset();
    // The existing title handler completes name, price and focus first.
    queueMicrotask(()=>{if(!current)preview();});
  });
  form.addEventListener('submit',event=>{
    submitters.delete(form);
    if(event.submitter===choose&&current&&current.component===componentFor(form))submitters.set(form,current.component);
  });
  expand.addEventListener('click',()=>{
    if(!current)return;
    reset();
    for(const option of options.querySelectorAll('[data-work-name]'))option.hidden=false;
  });
  title.addEventListener('click',reset);
  title.addEventListener('keydown',event=>{
    if(['ArrowDown','ArrowUp'].includes(event.key))reset();
  });
  const observer=new MutationObserver(()=>{
    if(!form.isConnected){reset();observer.disconnect();}
  });
  observer.observe(form.closest('#drawer')||form.parentElement,{childList:true,subtree:true});
}
