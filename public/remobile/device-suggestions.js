import {adaptiveScore} from './adaptive-search.js';
import {canonicalDevice} from './device-model.js';
import {deviceCatalog} from './device-catalog.js';
import {describeDevice,inferPartDeviceType} from './device-types.js';

const brands={
  iphone:'iPhone',samsung:'Samsung',infinix:'Infinix',xiaomi:'Xiaomi',redmi:'Redmi',
  poco:'POCO',huawei:'Huawei',honor:'Honor',realme:'realme',tecno:'TECNO',
  vivo:'vivo',oppo:'OPPO',pixel:'Google Pixel',
};
const words={pro:'Pro',max:'Max',plus:'Plus',mini:'mini',air:'Air',ultra:'Ultra',lite:'Lite',se:'SE',fe:'FE'};
const index=new WeakMap();
const brandLabels=new Map([
  ['apple','Apple'],...Object.entries(brands).filter(([key])=>key!=='iphone'),
  ...['Acer','Asus','BlackBerry','Blackview','Doogee','HP','Lenovo','Marchel','MSI','Nokia','OnePlus','Sony','Supra','TCL','Xbox','Яндекс','ZTE'].map(brand=>[brand.toLowerCase(),brand]),
]);
const aliases=new Map(Object.entries({
  'apple iphone':'Apple','apple watch':'Apple','one plus':'OnePlus',
  'tecno spark':'TECNO','tecno camon':'TECNO','tecno go':'TECNO',
  'sony playstation':'Sony','sony playstation 5':'Sony','playstaytion 4 slim':'Sony',
  'xbox one':'Xbox','xbox one s':'Xbox','xiaomi poco':'POCO',
}));
const names=[...brandLabels.values()];

function canonicalBrand(input){
  const raw=input.toLowerCase().trim().replace(/\s+/g,' '),key=identity(input);
  return aliases.get(raw)||brandLabels.get(raw)||(key==='iphone'?'Apple':brandLabels.get(key))||'';
}

const known=deviceCatalog.flatMap(entry=>{
  const brand=canonicalBrand(entry.brand);
  if(!brand)return [];
  return entry.models.map(model=>{
    const value=describeDevice(brand,model);
    const type=entry.type==='Телефон'?'Смартфон':entry.type==='Другое'?(inferPartDeviceType({model:value})||entry.type):entry.type;
    return {brand,type,value};
  });
});

function identity(input){
  let key='';
  try {key=canonicalDevice(input);} catch {return '';}
  return key.replace(/^apple$/,'iphone').replace(/^galaxy$/,'samsung').replace(/^google\s*$/,'pixel');
}

function label(key){
  const [family,...rest]=key.split(' ');
  return [brands[family]||family,...rest.map(word=>words[word]
    ||(/^(?:[a-z]{1,3}\d+\w?|[45]g|xr|xs|x)$/i.test(word)&&family!=='pixel'?word.toUpperCase():word[0].toUpperCase()+word.slice(1)))].join(' ');
}

function devices(state){
  if(!state)return [];
  if(index.has(state))return index.get(state);
  const keys=new Set(Object.keys(brands));
  const sources=[
    ...(state.orders||[]).map(order=>order.device),
    ...(state.stock||[]).map(part=>part.model),
    ...(state.catalog||[]).map(part=>part.model),
  ];
  for(const model of sources){
    if(typeof model!=='string')continue;
    for(const value of model.split('|')){
      const key=identity(value);
      if(Object.hasOwn(brands,key.split(' ')[0]))keys.add(key);
    }
  }
  const result=[...keys];
  index.set(state,result);
  return result;
}

export function suggestDevices(query,state,{brand='',type='',kind='model'}={}){
  const entered=String(query).trim();
  const key=identity(entered);
  if(!key)return [];
  if(kind==='brand'){
    const exact=canonicalBrand(entered);
    if(exact)return [exact];
    const matching=names.filter(value=>value.toLowerCase().startsWith(key));
    for(const [alias,name] of aliases)if(alias.startsWith(key))matching.push(name);
    return [...new Set(matching)].slice(0,7);
  }
  brand=canonicalBrand(brand)||brand;
  const full=identity(describeDevice(brand,entered))||key;
  const selected=brand.toLowerCase();
  const models=new Map();
  for(const entry of known){
    if(type&&type!=='Другое'&&entry.type!==type)continue;
    if(selected&&entry.brand.toLowerCase()!==selected&&!identity(entry.value).startsWith(identity(brand)+' '))continue;
    const code=identity(entry.value);
    if(code&&!models.has(code))models.set(code,code.startsWith('iphone ')?label(code):entry.value);
  }
  const [family]=full.split(' ');
  for(const code of devices(state)){
    if(code.startsWith(family+' ')&&!models.has(code))models.set(code,label(code));
  }
  const results=[];
  for(const [code,value] of models){
    const modelOnly=selected?identity(value.replace(new RegExp('^'+escapePattern(brand)+'\\s+','i'),'')):code;
    const queryKey=selected?key:full;
    const candidate=selected?modelOnly:code;
    const score=code===full||candidate===queryKey?1000:code.startsWith(full)||candidate.startsWith(queryKey)?100
      :full.includes(' ')&&code.startsWith(family+' ')?adaptiveScore(full,code,{protectModel:true}):0;
    if(score>0)results.push({value,score});
  }
  return results.sort((a,b)=>b.score-a.score||a.value.localeCompare(b.value,'en',{numeric:true})).slice(0,7).map(option=>option.value);
}
function escapePattern(value){return value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
const withoutBrand=(value,brand)=>value.replace(new RegExp('^'+escapePattern(brand)+'\\s+','i'),'');

export function splitDeviceInput(input){
  const value=String(input||'').trim().replace(/\s+/g,' ');
  for(let at=value.lastIndexOf(' ');at>0;at=value.lastIndexOf(' ',at-1)){
    const brand=canonicalBrand(value.slice(0,at));
    if(brand)return {brand,model:value.slice(at+1)};
  }
  return {brand:canonicalBrand(value),model:''};
}

export function deviceInputValues(brandValue,modelValue){
  const brandInput=String(brandValue||'').trim(),modelInput=String(modelValue||'').trim();
  const fromBrand=splitDeviceInput(brandInput),fromModel=splitDeviceInput(modelInput);
  const brand=fromBrand.brand||fromModel.brand||brandInput;
  let model=modelInput||fromBrand.model;
  if(fromModel.brand===brand&&fromModel.model)model=withoutBrand(modelInput,brand)===modelInput?modelInput:fromModel.model;
  if(brand==='Apple'&&/^\d/.test(model))model='iPhone '+model;
  if(brand&&model){
    const key=identity(describeDevice(brand,model));
    const knownModel=suggestDevices(model,null,{brand}).find(value=>identity(value)===key);
    if(knownModel)model=withoutBrand(knownModel,brand);
  }
  const device=describeDevice(brand,model);
  return {brand,model,device};
}

function suggestionItems(input,state,options){
  if(options.kind==='brand'){
    const {brand,model}=splitDeviceInput(input);
    if(brand&&model){
      const models=suggestDevices(model,state,{...options,kind:'model',brand});
      if(models.length)return models.map(value=>({label:value,brand,model:withoutBrand(value,brand)}));
    }
  }
  return suggestDevices(input,state,options).map(value=>({label:value}));
}

export function installDeviceSuggestions(getState){
  let current=null,items=[],active=-1,dismissed=null;
  const selector='input[data-device-suggest]';
  const listFor=input=>input&&document.getElementById(input.getAttribute('aria-controls'));
  function close(){
    const list=listFor(current);
    if(list)list.hidden=true;
    current?.setAttribute('aria-expanded','false');
    current?.removeAttribute('aria-activedescendant');
    current=null;items=[];active=-1;
  }
  function update(input){
    const list=listFor(input);
    if(!list)return;
    if(current!==input)close();
    const form=input.form,kind=input.dataset.deviceSuggest||'model';
    const values=suggestionItems(input.value,getState(),{
      kind,brand:kind==='brand'?'':form?.elements.namedItem('brand')?.value?.trim()||'',
      type:form?.elements.namedItem('deviceType')?.value||'',
    });
    if(!values.length){close();return;}
    items=values;active=-1;current=input;
    list.replaceChildren(...items.map(({label},i)=>{
      const item=document.createElement('span');
      item.id=list.id+'-'+i;
      item.dataset.deviceOption=String(i);
      item.setAttribute('role','option');
      item.setAttribute('aria-selected','false');
      item.textContent=label;
      return item;
    }));
    list.hidden=false;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded','true');
  }
  function choose(position){
    if(!current||!items[position])return;
    const input=current,chosen=items[position],brand=input.form?.elements.namedItem('brand')?.value?.trim();
    const value=chosen.brand||(input.dataset.deviceSuggest!=='brand'&&brand?withoutBrand(chosen.label,brand):chosen.label);
    input.value=value;
    const model=input.form?.elements.namedItem('device');
    if(chosen.model&&model)model.value=chosen.model;
    dismissed={id:input.id,value};
    close();
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  document.addEventListener('focusin',event=>{
    if(event.target.matches(selector)&&(event.target.id!==dismissed?.id||event.target.value!==dismissed.value))update(event.target);
  });
  document.addEventListener('input',event=>{
    if(!event.target.matches(selector)||event.isComposing)return;
    if(event.target.id===dismissed?.id&&event.target.value===dismissed.value){close();return;}
    dismissed=null;update(event.target);
  });
  document.addEventListener('compositionend',event=>{
    if(event.target.matches(selector)){dismissed=null;update(event.target);}
  });
  document.addEventListener('focusout',event=>{if(event.target===current)close();});
  document.addEventListener('mousedown',event=>{if(event.target.closest('[data-device-option]'))event.preventDefault();});
  document.addEventListener('click',event=>{
    const option=event.target.closest('[data-device-option]');
    if(option&&listFor(current)?.contains(option))choose(Number(option.dataset.deviceOption));
  });
  document.addEventListener('keydown',event=>{
    if(!event.target.matches(selector)||event.isComposing)return;
    if(event.key==='Escape'&&current===event.target){
      event.preventDefault();event.stopImmediatePropagation();
      dismissed={id:current.id,value:current.value};close();return;
    }
    if((event.key==='ArrowDown'||event.key==='ArrowUp')&&event.target.value){
      if(current!==event.target)update(event.target);
      if(!items.length)return;
      event.preventDefault();
      active=active<0?(event.key==='ArrowDown'?0:items.length-1):(active+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
      [...listFor(current).children].forEach((option,i)=>option.setAttribute('aria-selected',String(i===active)));
      const selected=listFor(current).children[active];
      current.setAttribute('aria-activedescendant',selected.id);
      selected.scrollIntoView({block:'nearest'});
    }else if(event.key==='Enter'&&current===event.target&&active>=0){
      event.preventDefault();event.stopImmediatePropagation();choose(active);
    }
  });
  // A stock model chosen with a shortcut is a completed choice too. Keep
  // keyboard focus in search, but don't cover its matching parts with a menu.
  return input=>{
    dismissed={id:input.id,value:input.value};
    close();
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus({preventScroll:true});
  };
}
