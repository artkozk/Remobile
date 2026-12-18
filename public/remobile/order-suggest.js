import {orderWorkItems} from './shared.js';

const kinds={serial:'Серийный №',work:'Работа',part:'Деталь'};
const fieldSelector='.orders-workspace .desk-search #main-search';
const text=value=>String(value??'').trim().replace(/\s+/gu,' ');
const fold=value=>text(value).toLowerCase().replace(/ё/g,'е');

// Only values present on orders that the server has already disclosed.
// Keep code and name together so two visually similar parts never merge.
function items(order,visit){
  if(order.serial)visit('serial',order.serial,'');
  for(const work of orderWorkItems(order))visit('work',work.name,work.code);
  for(const part of order.parts||[])if(part.status!=='released')visit('part',part.name,part.sku);
}

export function lookupMatches(order,u){
  const choice=u.lookup;
  if(!choice)return true;
  let found=false;
  items(order,(kind,name,code)=>{
    if(kind===choice.kind&&text(name)===choice.name&&text(code)===choice.code)found=true;
  });
  return found;
}

export function orderSuggestions(rows,query,limit=12){
  const term=fold(query);
  if(!term)return [];
  // Keep the dropdown bounded even when an archive contains thousands of
  // different serials. Later exact hits take priority over earlier substrings.
  const groups=[new Map(),new Map(),new Map()];
  for(const order of rows){
    items(order,(kind,rawName,rawCode)=>{
      const name=text(rawName),code=text(rawCode),fields=[fold(name),fold(code)];
      if(!fields.some(value=>value.includes(term)))return;
      const rank=fields.includes(term)?0:fields.some(value=>value.startsWith(term))?1:2;
      const group=groups[rank];
      if(group.size>=limit)return;
      const key=JSON.stringify([kind,name,code]);
      if(group.has(key))return;
      const label=[kinds[kind],code,name].filter(Boolean).join(' · ');
      group.set(key,{kind,name,code,label});
    });
  }
  return groups.flatMap(group=>[...group.values()]).slice(0,limit);
}

function place(field,popup){
  const rect=field.getBoundingClientRect(),view=window.visualViewport;
  const left=view?.offsetLeft||0,top=view?.offsetTop||0;
  const width=view?.width||document.documentElement.clientWidth;
  const bottom=top+(view?.height||innerHeight);
  const below=bottom-rect.bottom-12,above=rect.top-top-12;
  if(rect.bottom<top||rect.top>bottom||Math.max(above,below)<48)return false;
  const flip=below<160&&above>below;
  const size=Math.max(0,Math.min(Math.max(rect.width,340),width-16));
  popup.style.width=size+'px';
  popup.style.left=Math.max(left+8,Math.min(rect.left,left+width-size-8))+'px';
  popup.style.maxHeight=Math.min(300,flip?above:below)+'px';
  popup.style.top=(flip?rect.top-4-popup.offsetHeight:rect.bottom+4)+'px';
  return true;
}

// The app keeps #app but replaces its children on navigation and filter changes.
// Keep listbox state local to the active input, never in URLs or saved filters.
export function setupSuggestions(root,getState,getUi,onSelect,filteredOrders){
  let active=null;
  function close(){
    if(!active)return;
    const {field,popup}=active;
    active=null;
    popup.remove();
    field.setAttribute('aria-expanded','false');
    field.removeAttribute('aria-controls');
    field.removeAttribute('aria-activedescendant');
  }
  function choices(field,editing=false){
    const s=getState(),u=getUi();
    if(!s||u.page!=='orders'||!text(field.value)||u.lookup&&!editing)return [];
    return orderSuggestions(filteredOrders(s,{...u,q:'',lookup:null}),field.value);
  }
  function show(field,editing=false){
    close();
    const options=choices(field,editing);
    if(!options.length)return;
    const popup=document.createElement('div'),caption=document.createElement('div'),list=document.createElement('div');
    popup.className='order-suggest';
    caption.className='order-suggest-caption';
    caption.textContent='Выберите значение для точного поиска';
    list.id='order-suggestions';
    list.setAttribute('role','listbox');
    list.setAttribute('aria-label','Точный поиск по заказам');
    popup.append(caption,list);
    options.forEach(({kind,name,code},index)=>{
      const row=document.createElement('div'),type=document.createElement('span'),value=document.createElement('span');
      row.id='order-suggestion-'+index;
      row.setAttribute('role','option');
      row.setAttribute('aria-selected','false');
      type.textContent=kinds[kind];
      if(code){
        const sku=document.createElement('span');
        sku.className='order-suggest-code';
        sku.textContent=code;
        type.append(sku);
      }
      value.textContent=name;
      row.append(type,value);
      list.append(row);
    });
    active={field,popup,list,options,index:-1,term:field.value};
    field.parentElement.append(popup);
    if(!place(field,popup))return close();
    field.setAttribute('aria-expanded','true');
    field.setAttribute('aria-controls',list.id);
  }
  function select(index,touch=false){
    const {field,term,options}=active;
    const choice=options[index];
    close();
    if(!field.isConnected||field.value!==term||!choice)return;
    // A transfer, permission change or background refresh may replace the rows.
    const current=choices(field).find(item=>item.kind===choice.kind&&item.name===choice.name&&item.code===choice.code);
    if(!current)return;
    field.value=current.label;
    field.closest('.desk-search').dataset.lookup='true';
    if(touch)field.blur();
    else{
      field.focus({preventScroll:true});
      field.select();
    }
    onSelect(current);
  }
  function move(index){
    const {popup,field,list,options}=active;
    list.children[active.index]?.setAttribute('aria-selected','false');
    active.index=(index+options.length)%options.length;
    const node=list.children[active.index];
    node.setAttribute('aria-selected','true');
    field.setAttribute('aria-activedescendant',node.id);
    const rect=node.getBoundingClientRect(),bounds=popup.getBoundingClientRect();
    if(rect.top<bounds.top)popup.scrollTop+=rect.top-bounds.top-4;
    else if(rect.bottom>bounds.bottom)popup.scrollTop+=rect.bottom-bounds.bottom+4;
  }
  root.addEventListener('input',event=>{
    const field=event.target;
    if(!field.matches(fieldSelector))return;
    delete field.closest('.desk-search').dataset.lookup;
    if(event.isComposing)return close();
    // This bubbles to the document handler that updates ui.q. The field already
    // contains the new query, even when replacing a previously selected value.
    if(field.isConnected&&document.activeElement===field)show(field,true);
  });
  root.addEventListener('keydown',event=>{
    const field=event.target;
    if(!field.matches(fieldSelector)||event.isComposing)return;
    const key=event.key;
    if(key==='Tab')return close();
    if(key==='ArrowDown'||key==='ArrowUp'){
      if(active?.field!==field)show(field);
      if(!active)return;
      event.preventDefault();
      move(key==='ArrowDown'?active.index+1:active.index<0?active.options.length-1:active.index-1);
    }else if(active?.field===field&&(key==='Escape'||key==='Enter')){
      event.preventDefault();
      if(key==='Enter'&&active.index>=0)select(active.index);
      else close();
    }
  });
  root.addEventListener('mousedown',event=>{
    if(active?.popup.contains(event.target))event.preventDefault();
  });
  root.addEventListener('click',event=>{
    if(event.target.closest('[data-action="clear-order-search"]')){
      const wrapper=root.querySelector('.desk-search');
      if(wrapper)delete wrapper.dataset.lookup;
    }
    const option=event.target.closest('[role=option]');
    if(option&&active?.list.contains(option))select([...active.list.children].indexOf(option),event.pointerType==='touch');
  });
  root.addEventListener('focusout',event=>{if(active?.field===event.target)close();});
  document.addEventListener('pointerdown',event=>{
    if(active&&event.target!==active.field&&!active.popup.contains(event.target))close();
  },true);
  const reposition=()=>{
    if(active&&(!active.field.isConnected||!place(active.field,active.popup)))close();
  };
  window.addEventListener('scroll',reposition,true);
  window.addEventListener('resize',reposition);
  window.visualViewport?.addEventListener('resize',reposition);
  window.visualViewport?.addEventListener('scroll',reposition);
  return close;
}
