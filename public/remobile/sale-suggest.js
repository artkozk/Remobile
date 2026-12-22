import {partGroup} from './part-comparison.js';
import {deviceSearchVariants,keyboardVariants} from './device-model.js';
import {norm,rub} from './shared.js';
import {groupedClients,phoneKey} from './transfer-data.js';
import {e} from './ui-utils.js';
import {canPage} from './staff.js';

// One pass over reservations per workspace revision, not per item or keystroke.
// For restricted roles the server has already subtracted invisible reservations.
const indexes=new WeakMap();
function saleIndex(state){
  if(!indexes.has(state))indexes.set(state,{});
  return indexes.get(state);
}

function stockIndex(state){
  const index=saleIndex(state);
  if(index.stock)return index.stock;
  const reserved=new Map();
  for(const order of state.orders)for(const line of order.parts||[]){
    if(line.status==='reserved')reserved.set(line.stockId,(reserved.get(line.stockId)||0)+line.quantity);
  }
  const stock=new Map();
  for(const part of state.stock){
    const free=part.quantity-(reserved.get(part.id)||0);
    if(free<=0)continue;
    const price=part.retailKopeks>0?part.retailKopeks:part.saleKopeks>part.unitCost?part.saleKopeks:null;
    const {id,name,sku,model,location}=part;
    const keys=[sku,name,model,location].map(norm);
    const aliases=[...new Set([name,model].filter(Boolean).flatMap(value=>deviceSearchVariants(value)).map(norm))];
    stock.set(id,{id,name,sku,model,location,free,price,keys,aliases,group:partGroup(part)});
  }
  // Partition once, before the per-search limit. Exact SKU and match rank
  // still win, even if a different original matches a word in the query.
  const sorted=new Map();
  for(const group of [0,1])for(const [id,item] of stock)if(item.group===group)sorted.set(id,item);
  return index.stock=sorted;
}

function customers(state){
  const index=saleIndex(state);
  if(index.clients)return index.clients;
  const unique=new Map();
  for(const {name,phone} of groupedClients(state)){
    if(!name?.trim())continue;
    const digits=phoneKey(phone)||norm(phone);
    const key=name.trim().toLowerCase()+'\n'+digits;
    if(!unique.has(key))unique.set(key,{name,detail:phone,keys:[norm(name),digits,digits.replace(/^7(?=\d{10}$)/,'8')]});
  }
  return index.clients=[...unique.values()];
}

function services(state){
  const index=saleIndex(state);
  if(index.services)return index.services;
  const items=new Map();
  function add(name,price){
    const key=norm(name);
    if(key&&!items.has(key))items.set(key,{name,price,keys:[key]});
  }
  add('Разбор и сбор',150000);
  // Sales are newest first. Repair prices can include parts, so do not reuse them.
  for(const sale of state.sales||[])for(const line of sale.lines){
    if(line.kind==='service')add(line.name,line.unitPriceKopeks);
  }
  return index.services=[...items.values()];
}

function stockSummary(item,free){
  return [item.sku&&'Арт. '+item.sku,item.location,'Свободно '+free+' шт.'].filter(Boolean).join(' · ');
}

function searchTerms(value){
  const query=norm(value);
  // A formatted phone or SKU is one identifier. Do not scatter its fragments
  // across unrelated name and model fields when matching the same item.
  const words=/^[\d\s()+-]+$/.test(value)?[query]:value.trim().split(/\s+/u).map(norm).filter(Boolean);
  return {query,words};
}

function matchRank(keys,{query,words}){
  if(!query||keys.includes(query))return 0;
  if(keys.some(key=>key.startsWith(query)))return 1;
  if(keys.some(key=>key.includes(query)))return 2;
  if(words.length>1&&words.every(word=>keys.some(key=>key.includes(word))))return 3;
  return -1;
}

// Match only fields visible on the form, never supplier offers or part costs.
export function saleSuggestions(state,session,kind,value,used=new Map(),limit=12){
  if(!canPage(session,'sales')||kind==='stock'&&!canPage(session,'stock')||kind==='customer'&&!canPage(session,'clients'))return [];
  const direct=searchTerms(value);
  if(!direct.query&&(kind==='customer'||value.trim()))return [];
  const variants=(kind==='stock'?deviceSearchVariants(value):keyboardVariants(value)).map(searchTerms).filter(t=>t.query);
  const source=kind==='stock'?stockIndex(state).values():kind==='customer'?customers(state):services(state);
  const hits=Array.from({length:6},()=>[]);
  for(const item of source){
    if(item.id&&item.free<=(used.get(item.id)||0))continue;
    // Exact SKU wins even if a different product has that model name.
    let rank=matchRank(item.keys,direct);
    if(rank>=0){
      if(direct.query&&item.id&&item.keys[0]!==direct.query)rank++;
    }else{
      const keys=item.aliases?[...item.keys,...item.aliases]:item.keys;
      if(variants.some(term=>matchRank(keys,term)>=0))rank=5;
    }
    if(rank<0||hits[rank].length>=limit)continue;
    const {id,name,price,model}=item;
    const detail=id?stockSummary(item,item.free-(used.get(id)||0)):item.detail;
    hits[rank].push({id,name,price,model,detail});
    if(hits[0].length===limit)break;
  }
  return hits.flat().slice(0,limit);
}

function usedStock(form,except){
  const used=new Map();
  for(const row of form.querySelectorAll('[data-sale-line]')){
    const id=row.querySelector('[data-stock-id]')?.value;
    if(!id||row===except)continue;
    const count=Number(form.elements.namedItem('quantity-'+row.dataset.saleLine).value);
    used.set(id,(used.get(id)||0)+Math.max(0,count));
  }
  return used;
}

export function checkSaleStock(form,state,session){
  const allowed=canPage(session,'sales')&&canPage(session,'stock');
  const used=usedStock(form);
  for(const field of form.querySelectorAll('[data-sale-stock]')){
    const row=field.closest('[data-sale-line]'),i=row.dataset.saleLine;
    const id=row.querySelector('[data-stock-id]'),info=row.querySelector('[data-stock-info]');
    const quantity=form.elements.namedItem('quantity-'+i);
    const item=allowed&&stockIndex(state).get(id.value);
    const valid=item&&field.value===item.name&&!field.disabled;
    if(id.value&&!valid){
      id.value='';
      if(form.elements.namedItem('kind-'+i).value==='stock')form.elements.namedItem('price-'+i).value='';
    }
    const error=!valid&&!field.disabled?'Выберите товар из подсказок.':'';
    const free=valid?Math.max(0,item.free-used.get(item.id)+Number(quantity.value)):0;
    const excess=valid&&used.get(item.id)>item.free;
    field.setCustomValidity(error);
    quantity.setCustomValidity(excess?'Недостаточно товара с учётом всех строк продажи.':'');
    const message=valid?stockSummary(item,free)+(excess?' · Недостаточно для всех строк':''):field.value?error:'';
    if(info.textContent!==message)info.textContent=message;
    info.classList.toggle('sale-warning',Boolean(excess||error&&field.value));
  }
}

// Keep the list inside the dialog's top layer and clear of the mobile keyboard.
function place(field,list){
  const rect=field.getBoundingClientRect(),scroll=field.closest('.drawer-content').getBoundingClientRect();
  const view=window.visualViewport,top=Math.max(scroll.top,view?.offsetTop||0);
  const bottom=Math.min(scroll.bottom,(view?.offsetTop||0)+(view?.height||innerHeight));
  const above=rect.top-top-6,below=bottom-rect.bottom-6,flip=below<160&&above>below;
  if(rect.bottom<=top||rect.top>=bottom||Math.max(above,below)<40)return false;
  list.style.width=rect.width+'px';
  list.style.left=rect.left+'px';
  list.style.maxHeight=Math.min(270,flip?above:below)+'px';
  list.style.top=(flip?rect.top-4-list.offsetHeight:rect.bottom+4)+'px';
  return true;
}

function suggestionLabel(item,glass){
  const model=item.model&&!norm(item.name).includes(norm(item.model))?item.model:'';
  const detail=[model,item.detail].filter(Boolean).join(' · ');
  const price=glass||item.price===undefined?'':item.price===null?'Цена вручную':rub(item.price);
  return `<span>${e(item.name)}</span>${price?`<strong>${e(price)}</strong>`:''}${detail?`<small>${e(detail)}</small>`:''}`;
}

export function mountSaleSuggestions(form,getState,getSession,refreshTotals){
  let active;
  const update=()=>{
    checkSaleStock(form,getState(),getSession());
    refreshTotals(form);
  };
  function close(){
    if(!active)return;
    const {field,list,controller}=active;
    active=null;
    controller.abort();
    list.remove();
    field.setAttribute('aria-expanded','false');
    field.removeAttribute('aria-controls');
    field.removeAttribute('aria-activedescendant');
  }
  function matches(field){
    return saleSuggestions(getState(),getSession(),field.dataset.saleSearch,field.value,usedStock(form,field.closest('[data-sale-line]')));
  }
  function choose(index,touch){
    const {field,items,term}=active,choice=items[index];
    close();
    if(!choice||!field.isConnected||term!==field.value)return;
    const current=matches(field).find(item=>item.id===choice.id&&item.name===choice.name&&item.detail===choice.detail&&item.price===choice.price);
    if(!current)return show(field);
    const row=field.closest('[data-sale-line]');
    delete field.dataset.edited;
    field.value=current.name;
    if(row){
      const i=row.dataset.saleLine;
      if(current.id)row.querySelector('[data-stock-id]').value=current.id;
      if(form.elements.namedItem('kind-'+i).value!=='glass'){
        form.elements.namedItem('price-'+i).value=current.price==null?'':current.price/100;
      }
    }
    update();
    if(touch)field.blur();
    else field.setSelectionRange(0,0);
  }
  function show(field){
    close();
    if(field.disabled)return;
    const kind=field.dataset.saleSearch,items=matches(field);
    if(!items.length&&kind!=='stock')return;
    const list=document.createElement('div'),controller=new AbortController();
    const glass=field.closest('[data-sale-line]')?.querySelector('[data-sale-kind]').value==='glass';
    list.className='sale-suggestions';
    list.id='sale-suggestions';
    list.setAttribute('role','listbox');
    list.setAttribute('aria-label',{stock:'Товары со склада',customer:'Клиенты',service:'Услуги'}[kind]);
    list.innerHTML=items.map((item,i)=>`<div role="option" aria-selected="false" id="sale-option-${i}" data-index="${i}">${suggestionLabel(item,glass)}</div>`).join('')
      ||'<p role="status">Свободных товаров не найдено</p>';
    form.append(list);
    active={field,items,controller,list,term:field.value,index:-1};
    field.setAttribute('aria-expanded','true');
    field.setAttribute('aria-controls',list.id);
    list.addEventListener('mousedown',event=>event.preventDefault());
    list.addEventListener('click',event=>{
      const option=event.target.closest('[role=option]');
      if(option&&active?.list===list)choose(Number(option.dataset.index),event.pointerType==='touch');
    });
    const reposition=()=>{if(!field.isConnected||!place(field,list))close();};
    const options={signal:controller.signal};
    field.closest('.drawer-content').addEventListener('scroll',reposition,options);
    window.addEventListener('resize',reposition,options);
    window.visualViewport?.addEventListener('resize',reposition,options);
    window.visualViewport?.addEventListener('scroll',reposition,options);
    field.closest('dialog').addEventListener('close',close,options);
    reposition();
  }

  // A background response can complete while the user is still typing. Never
  // replace a confirmed choice or trigger another request for archive data.
  form.addEventListener('sale-history',()=>{
    const field=form.elements.namedItem('customer');
    if(field===document.activeElement&&field.dataset.edited)show(field);
  });
  form.addEventListener('input',event=>{
    const field=event.target;
    if(field.dataset.saleSearch)field.dataset.edited='true';
    if(field.matches('[data-sale-stock],[data-sale-material]')){
      const row=field.closest('[data-sale-line]'),i=row.dataset.saleLine;
      const query=row.querySelector('[data-sale-stock]');
      row.querySelector('[data-stock-id]').value='';
      if(field.matches('[data-sale-material]')){
        query.value='';
        query.disabled=field.checked;
        query.required=!field.checked;
      }
      if(form.elements.namedItem('kind-'+i).value==='stock')form.elements.namedItem('price-'+i).value='';
    }
    update();
    if(field.dataset.saleSearch&&!event.isComposing)show(field);
    else close();
  });
  form.addEventListener('focusin',event=>{if(event.target.dataset.saleSearch)show(event.target);});
  form.addEventListener('focusout',event=>{if(active?.field===event.target)close();});
  form.addEventListener('click',event=>{if(!active&&event.target.dataset.saleSearch)show(event.target);});
  form.addEventListener('keydown',event=>{
    const field=event.target,key=event.key;
    if(event.isComposing||!field.matches('input'))return;
    // Selecting a result or finishing text input must never submit a payment.
    if(key==='Enter')event.preventDefault();
    if(!field.dataset.saleSearch)return;
    if(key==='Tab'){
      // Keep native traversal. In particular, revisiting a confirmed product
      // must not replace its ID with the first item sharing the same name.
      if(!event.shiftKey&&active?.items.length&&field.value.trim()&&(field.dataset.edited||active.index>=0)){
        choose(Math.max(0,active.index),false);
      }else close();
      return;
    }
    if(key==='ArrowDown'||key==='ArrowUp'){
      event.preventDefault();
      if(!active)show(field);
      if(!active?.items.length)return;
      const {list,index,items}=active;
      list.children[index]?.setAttribute('aria-selected','false');
      active.index=key==='ArrowDown'?(index+1)%items.length:index<=0?items.length-1:index-1;
      const selected=list.children[active.index];
      selected.setAttribute('aria-selected','true');
      field.setAttribute('aria-activedescendant',selected.id);
      selected.scrollIntoView({block:'nearest'});
    }else if(active&&key==='Escape'){
      delete field.dataset.edited;
      event.preventDefault();
      event.stopPropagation();
      close();
    }else if(active&&key==='Enter'){
      if(active.index>=0)choose(active.index,false);
      else if(field.hasAttribute('data-sale-stock')&&active.items.length===1)choose(0,false);
      else close();
    }
  });
  update();
}
