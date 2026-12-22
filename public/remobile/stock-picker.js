import {e,input} from './ui-utils.js';
import {norm,rub} from './shared.js';
import {searchText} from './adaptive-search.js';

const labels={name:'Выбрать деталь',sku:'Выбрать артикул',supplier:'Выбрать поставщика',location:'Выбрать расположение'};
// Only part fields belong to the template. The order total, work and quantity
// remain independent of the selected warehouse batch.
const orderFields={name:'newPartName',sku:'newPartSku',supplier:'newPartSupplier',location:'newPartLocation',
  model:'newPartModel',unitCost:'newPartCost',saleKopeks:'newPartPrice'};
const isPart=key=>key==='name'||key==='sku';
const price=value=>Number.isSafeInteger(value)&&value>=0?String(value/100):'';
const sources=(state,key)=>key==='supplier'?[state?.stock,state?.purchases,state?.catalog]:[state?.stock];
const entry=(item,key)=>String(item[key]??'').trim();

export function stockLookup(state,name,label,value=''){
  const key=Object.keys(orderFields).find(k=>orderFields[k]===name)??name;
  const rules=name==='newPartSku'?'placeholder="Заполним, если оставить пустым"':isPart(key)?'required':'';
  const available=sources(state,key).some(rows=>rows?.some(item=>isPart(key)?item.name:
    entry(item,key).length>0&&entry(item,key).length<=100));
  const selector=available?`data-stock-lookup="${key}" role="combobox" aria-autocomplete="list" aria-expanded="false"`:'';
  return `<div class="field ${key==='name'?'wide':''}"><span><label for="stock-${key}">${e(label)}</label></span>
    <div class="stock-lookup">
      ${input(name,value,'text',`id="stock-${key}" ${selector} ${rules} maxlength="${key==='name'?200:100}" autocomplete="off"`)}
      ${available?`<button type="button" data-stock-open="${key}" aria-label="${labels[key]}" aria-haspopup="listbox" aria-expanded="false">
        <span class="choice-chevron" aria-hidden="true"></span></button>`:''}
    </div></div>`;
}

// Search the role-filtered workspace. No raw import rows, remote supplier
// lookups or local storage. Sold out batches can also serve as templates.
function choices(state,key,query){
  const stock=state.stock||[];
  const matches=searchText(query,{devices:isPart(key)});
  if(!isPart(key)){
    const names=new Map();
    for(const rows of sources(state,key))for(const row of rows||[]){
      const name=entry(row,key);
      const id=name.toLowerCase().replace(/\s+/gu,' ');
      if(name&&name.length<=100&&!names.has(id)&&matches(name))names.set(id,{name});
    }
    return [...names.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'));
  }
  const exact=[],others=[],requested=norm(query);
  for(const item of stock){
    if(!item.name||query&&![item.name,item.sku,item.model,item.supplier,item.location].some(value=>value&&matches(value)))continue;
    const target=requested&&norm(item.sku)===requested?exact:others;
    target.push(item);
  }
  return exact.concat(others);
}

function priceInfo(part){
  const show=amount=>price(amount)===''?'не указана':rub(amount);
  return 'Закупка '+show(part.unitCost)+' · для клиента '+show(part.saleKopeks);
}

function usePart(form,item){
  // This is a new receipt, never a request to change an existing batch.
  const fields=form.elements;
  const linked=form.id==='order-stock-receipt-form';
  const field=key=>fields.namedItem(linked?orderFields[key]:key);
  const previous={unitCost:price(item.unitCost),saleKopeks:price(item.saleKopeks)};
  const changed=Object.keys(previous).some(key=>field(key).value!==''&&field(key).value!==previous[key]);
  for(const key of ['name','sku','supplier'])field(key).value=item[key]||'';
  field('model').value=entry(item,'model')||field('model').defaultValue;
  field('location').value=item.location||'Основной склад';
  if(fields.minStock)fields.minStock.value=item.minStock>0?item.minStock:1;
  if(fields.payNow)fields.payNow.checked=false;
  const hint=form.querySelector('[data-stock-source]');
  const applyPrices=()=>{
    for(const key of Object.keys(previous))field(key).value=previous[key];
    hint.textContent='Новая партия. Сверьте цены с накладной, при необходимости исправьте их.';
  };
  if(changed){
    // A previous choice or manual price is never silently replaced.
    hint.textContent='Оставлены заполненные цены. В выбранной партии · '+priceInfo(item)+'. ';
    const apply=document.createElement('button');
    apply.type='button';
    apply.className='btn sm';
    apply.textContent='Взять цены из партии';
    apply.addEventListener('click',applyPrices);
    hint.append(apply);
  }else applyPrices();
}

export function installStockPicker(drawer,getState){
  const menu=document.createElement('div');
  menu.className='intake-options stock-options';
  menu.id='stock-options';
  menu.setAttribute('role','listbox');
  let open;
  function close(){
    if(!open)return;
    for(const trigger of [open.field,open.button]){
      trigger.setAttribute('aria-expanded','false');
      trigger.removeAttribute('aria-controls');
      trigger.removeAttribute('aria-activedescendant');
    }
    menu.remove();
    menu.replaceChildren();
    open=null;
  }
  function position(){
    if(!open)return;
    const {field}=open,box=field.getBoundingClientRect();
    const area=field.closest('.drawer-content')?.getBoundingClientRect(),viewport=window.visualViewport;
    const top=Math.max(area?.top||0,viewport?.offsetTop||0);
    const bottom=Math.min(area?.bottom||innerHeight,viewport?viewport.offsetTop+viewport.height:innerHeight);
    const above=box.top-top-6,below=bottom-box.bottom-6;
    if(!field.isConnected||box.bottom<=top||box.top>=bottom||Math.max(above,below)<44)return close();
    const flip=below<Math.min(260,menu.scrollHeight+2)&&above>below;
    const width=Math.min(Math.max(box.width,isPart(open.key)?360:220),area.width);
    menu.style.width=width+'px';
    menu.style.left=Math.max(area.left,Math.min(box.left,area.right-width))+'px';
    menu.style.maxHeight=Math.min(300,flip?above:below)+'px';
    menu.style.top=(flip?box.top-menu.offsetHeight-4:box.bottom+4)+'px';
  }
  function more(){
    const {rows,key}=open;
    const first=menu.children.length;
    for(const [offset,item] of rows.slice(first,first+30).entries()){
      const row=document.createElement('div');
      row.id='stock-option-'+(first+offset);
      row.setAttribute('role','option');
      row.setAttribute('aria-selected','false');
      row.textContent=item.name;
      if(isPart(key)){
        const detail=document.createElement('small');
        detail.textContent=[item.sku,item.model,item.supplier,item.location].filter(Boolean).join(' · ');
        const prices=document.createElement('small');
        prices.textContent=priceInfo(item);
        row.append(detail,prices);
      }
      menu.append(row);
    }
  }
  function show(field,filter=false){
    close();
    const state=getState(),key=field.dataset.stockLookup,rows=choices(state,key,filter?field.value.trim():'');
    if(!rows.length)return;
    const button=field.nextElementSibling;
    open={field,button,rows,state,key,index:-1};
    for(const trigger of [field,button]){
      trigger.setAttribute('aria-expanded','true');
      trigger.setAttribute('aria-controls',menu.id);
    }
    menu.setAttribute('aria-label',labels[key]);
    more();
    field.form.append(menu);
    menu.scrollTop=0;
    position();
  }
  function choose(index){
    const {field,state,rows,key}=open,item=rows[index];
    close();
    if(!field.isConnected||!item)return;
    if(state!==getState())return show(field);
    if(isPart(key))usePart(field.form,item);
    else field.value=item.name;
    field.dispatchEvent(new Event('change',{bubbles:true}));
  }
  menu.addEventListener('scroll',()=>{
    if(open&&menu.scrollTop+menu.clientHeight>=menu.scrollHeight-60&&menu.children.length<open.rows.length)more();
  });
  menu.addEventListener('mousedown',event=>event.preventDefault());
  drawer.addEventListener('click',event=>{
    const row=event.target.closest('#stock-options [role=option]');
    if(open&&row)return choose([...menu.children].indexOf(row));
    const button=event.target.closest('[data-stock-open]');
    if(button)return open?.button===button?close():show(button.previousElementSibling);
    if(event.target.matches('[data-stock-lookup]'))show(event.target);
  });
  drawer.addEventListener('input',event=>{
    if(event.target.matches('[data-stock-lookup]')&&!event.isComposing)show(event.target,true);
  });
  drawer.addEventListener('pointerdown',event=>{
    if(open&&!menu.contains(event.target)&&!open.button.contains(event.target)&&event.target!==open.field)close();
  });
  drawer.addEventListener('focusout',event=>{
    if(open&&(event.target===open.button||event.target===open.field))close();
  });
  drawer.addEventListener('keydown',event=>{
    const trigger=event.target,key=event.key;
    if(event.isComposing||!trigger.matches('[data-stock-lookup],[data-stock-open]'))return;
    const arrow=key==='ArrowDown'||key==='ArrowUp';
    if(arrow&&!open)show(trigger.matches('input')?trigger:trigger.previousElementSibling);
    if(key==='Enter'&&trigger.matches('input'))event.preventDefault();
    if(!open||!arrow&&key!=='Escape'&&key!=='Enter')return;
    event.preventDefault();
    event.stopPropagation();
    if(key==='Escape')return close();
    if(key==='Enter')return open.index>=0?choose(open.index):close();
    menu.children[open.index]?.setAttribute('aria-selected','false');
    open.index=Math.max(0,Math.min(open.rows.length-1,open.index+(key==='ArrowDown'?1:-1)));
    if(open.index>=menu.children.length)more();
    const active=menu.children[open.index];
    active.setAttribute('aria-selected','true');
    trigger.setAttribute('aria-activedescendant',active.id);
    active.scrollIntoView({block:'nearest'});
  });
  drawer.closest('dialog')?.addEventListener('close',close);
  drawer.addEventListener('scroll',event=>{if(event.target!==menu)position();},true);
  window.addEventListener('resize',position);
  window.visualViewport?.addEventListener('resize',position);
  window.visualViewport?.addEventListener('scroll',position);
}
