import {adaptiveScore} from './adaptive-search.js';
import {canonicalDevice,deviceBrandMatches,exactDeviceBrand,normalizeSupplierQuery} from './device-model.js';
import {deviceCatalog} from './device-catalog.js';
import {describeDevice,inferPartDeviceType,serviceOptions} from './device-types.js';
import {findModelCodes,loadModelCodes} from './model-codes.js';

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
  'google pixel':'Google Pixel','гугл пиксель':'Google Pixel','apple iphone':'Apple','apple watch':'Apple','one plus':'OnePlus',
  'tecno spark':'TECNO','tecno camon':'TECNO','tecno go':'TECNO',
  'sony playstation':'Sony','sony playstation 5':'Sony','playstaytion 4 slim':'Sony',
  'xbox one':'Xbox','xbox one s':'Xbox','xiaomi poco':'POCO',
}));
function brandLabel(key){
  return ({iphone:'Apple',google:'Google Pixel',galaxy:'Samsung'})[key]||brandLabels.get(key)||'';
}
function canonicalBrand(input){
  const raw=input.toLowerCase().trim().replace(/\s+/g,' ');
  return aliases.get(raw)||brandLabel(exactDeviceBrand(raw));
}

// Unlike canonicalDevice (which intentionally drops colour and storage for a
// supplier query), compare the complete input before changing a field's text.
function modelText(input){
  try{
    return normalizeSupplierQuery(input).replace(/^apple (iphone|ipad|macbook) /,'$1 ')
      .replace(/^samsung galaxy /,'samsung ').replace(/^google pixel /,'pixel ');
  }catch{return '';}
}

const known=deviceCatalog.flatMap(entry=>{
  const brand=canonicalBrand(entry.brand);
  if(!brand)return [];
  return entry.models.map(model=>{
    const value=describeDevice(brand,model);
    const type=entry.type==='Телефон'?'Смартфон':entry.type==='Другое'?(inferPartDeviceType({model:value})||entry.type):entry.type;
    const code=identity(value);
    const display=code.startsWith('iphone ')?label(code):value
      .replace(/(^|\s)([амс])(?=\d)/gi,(_,gap,letter)=>gap+({а:'A',м:'M',с:'C'})[letter.toLowerCase()])
      .replace(/\b([samf])(?=\d)/gi,letter=>letter.toUpperCase());
    return {brand,type,value:display,code,model:identity(withoutBrand(display,brand)),text:modelText(display)};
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
  if(!entered)return [];
  if(kind==='brand'){
    const exact=canonicalBrand(entered);
    if(exact)return [exact];
    const matching=deviceBrandMatches(entered).map(brandLabel);
    for(const [alias,name] of aliases)if(alias.startsWith(entered.toLowerCase()))matching.push(name);
    return [...new Set(matching)].slice(0,7);
  }
  brand=canonicalBrand(brand)||brand;
  const [completion,...others]=brand?[]:deviceBrandMatches(entered);
  const key=identity(!brand&&completion&&!others.length?completion:entered);
  if(!key)return [];
  const full=brand?identity(describeDevice(brand,entered))||key:key;
  const selected=brand.toLowerCase(),selectedKey=identity(brand);
  const models=new Map();
  for(const entry of known){
    if(type&&type!=='Другое'&&entry.type!==type)continue;
    if(selected&&entry.brand.toLowerCase()!==selected&&!entry.code.startsWith(selectedKey+' '))continue;
    if(entry.code&&!models.has(entry.code))models.set(entry.code,entry);
  }
  const [family]=full.split(' ');
  for(const code of devices(state)){
    if(code.startsWith(family+' ')&&!models.has(code))models.set(code,{value:label(code),model:code});
  }
  const results=[];
  for(const [code,{model,value}] of models){
    const queryKey=selected?key:full;
    const candidate=selected?model:code;
    const score=code===full||candidate===queryKey?1000:code.startsWith(full)||candidate.startsWith(queryKey)?100
      :full.includes(' ')&&code.startsWith(family+' ')?adaptiveScore(full,code,{protectModel:true}):0;
    if(score>0)results.push({value,score});
  }
  return results.sort((a,b)=>b.score-a.score||a.value.localeCompare(b.value,'en',{numeric:true})).slice(0,7).map(option=>option.value);
}
function escapePattern(value){return value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function withoutBrand(value,brand){return value.replace(new RegExp('^'+escapePattern(brand)+'\\s+','i'),'');}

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
  const brand=fromBrand.brand||brandInput||fromModel.brand;
  let model=modelInput||fromBrand.model;
  if(fromModel.brand===brand&&fromModel.model){
    const prefix=modelInput.slice(0,modelInput.length-fromModel.model.length).trim();
    // iPhone, Galaxy and Watch are part of the model name.
    if(!['iphone','galaxy'].includes(exactDeviceBrand(prefix))&&!/^apple watch$/i.test(prefix))model=fromModel.model;
  }
  if(brand==='Apple'&&/^\d/.test(model))model='iPhone '+model;
  if(brand==='Google Pixel')model=model.replace(/^Pixel\s+/i,'');
  if(brand&&!fromModel.model&&fromModel.brand===brand&&exactDeviceBrand(modelInput)===exactDeviceBrand(brand))model='';
  if(brand&&model){
    const key=modelText(describeDevice(brand,model));
    const knownModel=key&&known.find(entry=>entry.brand===brand&&entry.text===key);
    if(knownModel&&!/[()]/.test(model))model=withoutBrand(knownModel.value,brand);
  }
  const device=describeDevice(brand,model);
  return {brand,model,device};
}

// The local catalog has both OPPO A52 and Samsung A52. An exact match on a
// model suffix must still be unique across makers before it can fill a field.
const byName=new Map();
for(const {brand,value,type,text} of known){
  const model=withoutBrand(value,brand);
  for(const key of [text,modelText(model)]){
    if(!key||!/[a-zа-я]/i.test(key)||key.length<3)continue;
    if(!byName.has(key))byName.set(key,new Map());
    const names=byName.get(key);
    if(!names.has(brand)||names.get(brand).type==='Другое')names.set(brand,{brand,model,type,label:value});
  }
}

function familyName(input){
  const text=modelText(input);
  const family=[
    [/^(?:apple )?iphone(?: |$)/,'Apple','Смартфон','iPhone'],
    [/^(?:apple )?ipad(?: |$)/,'Apple','Планшет','iPad'],
    [/^(?:apple )?macbook(?: |$)/,'Apple','Ноутбук','MacBook'],
    [/^lenovo tab /,'Lenovo','Планшет','Tab'],
    [/^(?:samsung )?galaxy tab(?: |$)/,'Samsung','Планшет','Galaxy Tab'],
    [/^(?:samsung )?galaxy (?:[asmf]\d|z (?:fold|flip))/,'Samsung','Смартфон','Galaxy'],
    [/^(?:sony )?(?:playstation |ps ?)[1-5]\b/,'Sony','Игровая приставка','PlayStation'],
    [/^(?:sony )?dual(?:sense|shock)/,'Sony','Геймпад','DualSense'],
    [/^xbox(?: |$)/,'Xbox','Игровая приставка','Xbox'],
    [/^(?:google )?pixel \d/,'Google Pixel','Смартфон','Pixel'],
  ].find(([re])=>re.test(text));
  if(!family)return null;
  const [,brand,type,name]=family;
  let model=withoutBrand(input,brand);
  if(name==='PlayStation')model=model.replace(/^(?:ps|пс)\s*([1-5])/i,'PlayStation $1');
  else if(['iPhone','iPad','MacBook','Galaxy','Xbox'].includes(name)){
    model=model.replace(/^[\p{L}]+/u,first=>modelText(first)===name.toLowerCase()?name:first);
  }
  if(name==='Galaxy')model=model.replace(/^(Galaxy )([асм])(?=\d)/i,(_,prefix,c)=>prefix+({а:'A',с:'S',м:'M'})[c.toLowerCase()]);
  return {brand,type,model,label:describeDevice(brand,model)};
}

function modelChoices(value,brand=''){
  const input=value.trim();
  // The supplier lookup strips parenthesised notes and codes. It must not
  // turn a saved model into a shorter suggestion on blur or Tab.
  if(input.length<2||input.length>150||/[()]/.test(input))return {items:[]};
  const selected=canonicalBrand(brand)||brand;
  const local=[...(byName.get(modelText(input))?.values()||[])].filter(item=>!selected||item.brand===selected);
  const codes=findModelCodes(input,selected);
  if(codes.exact&&codes.items[0]?.code&&(!local.length||/^(sm|см|ыь)/i.test(input)))return codes;
  const family=familyName(input);
  if(family&&(!selected||family.brand===selected)){
    const match=local.find(item=>item.brand===family.brand&&item.type===family.type);
    return {exact:true,items:[match||family]};
  }
  if(local.length){
    if(codes.exact&&!codes.items[0]?.code){
      for(const row of codes.items)if(!local.some(item=>item.brand.toLowerCase()===row.brand.toLowerCase()))local.push(row);
    }
    return {exact:true,items:local};
  }
  return codes;
}
export function identifyDevice(value,brand=''){
  const {exact,items}=modelChoices(value,brand);
  return exact&&items.length===1?items[0]:null;
}

function suggestionItems(input,state,options){
  if(options.kind==='brand'){
    const {brand,model}=splitDeviceInput(input);
    if(brand&&model){
      const models=suggestDevices(model,state,{...options,kind:'model',brand});
      if(models.length)return models.map(value=>({label:value,brand,model:withoutBrand(value,brand)}));
    }
  }
  if(options.kind!=='brand'){
    if(/[()]/.test(input))return [];
    const {exact,items}=modelChoices(input,options.brand);
    if(options.brand&&!exact){
      const other=findModelCodes(input);
      if(other.exact&&other.items[0]?.code){
        return other.items.slice(0,7).map(item=>({...item,changeBrand:true,label:item.label+' · сменить марку'}));
      }
    }
    if(items.length&&(exact||/^(sm|см|ыь)[-\s]*[a-zа-я0-9]*/i.test(input))){
      return items.slice(0,7).map(item=>({...item,exact,ambiguous:items.length>1}));
    }
    const suggestions=suggestDevices(input,state,options).map(value=>({label:value}));
    return [...suggestions,...items].slice(0,7);
  }
  return suggestDevices(input,state,options).map(value=>({label:value}));
}

export function installDeviceSuggestions(getState){
  let current=null,items=[],active=-1;
  const edited=new WeakSet(),dismissed=new WeakMap();
  const selector='input[data-device-suggest]';
  const automatic=new WeakMap(),manualTypes=new WeakSet(),autofilling=new WeakSet();
  const revisions=new WeakMap();
  let ready=false;
  function selectedBrand(input){
    const brand=input.form?.elements.namedItem('brand');
    return !brand||automatic.has(brand)?'':brand.value.trim();
  }
  function applyIdentity(input,item,complete=false){
    const form=input.form,brand=form?.elements.namedItem('brand'),type=form?.elements.namedItem('deviceType');
    if(!brand||!type||input===brand)return;
    if(!item||!item.brand){
      if(automatic.has(brand)&&!/[()]/.test(input.value)){brand.value='';automatic.delete(brand);}
      return;
    }
    if(!brand.value||automatic.has(brand)){
      brand.value=item.brand;automatic.set(brand,item.brand);
    }else if((canonicalBrand(brand.value)||brand.value).toLowerCase()!==(canonicalBrand(item.brand)||item.brand).toLowerCase())return;
    if(complete&&item.model)input.value=item.model;
    if(!item.type||item.type==='Другое'||type.value===item.type||manualTypes.has(type))return;
    const service=form.elements.namedItem('serviceId')?.value;
    if(service&&!serviceOptions(item.type).some(([id])=>id===service))return;
    if(![...type.options].some(option=>option.value===item.type))return;
    type.value=item.type;
    autofilling.add(type);
    type.dispatchEvent(new Event('change',{bubbles:true}));
    autofilling.delete(type);
  }
  document.addEventListener('change',event=>{
    if(event.target.name==='deviceType'&&!autofilling.has(event.target))manualTypes.add(event.target);
  });
  function lookup(input){
    const version=(revisions.get(input)||0)+1;
    revisions.set(input,version);
    if(input.dataset.deviceSuggest==='brand')automatic.delete(input);
    else applyIdentity(input,identifyDevice(input.value,selectedBrand(input)));
    edited.add(input);
    update(input);
    if(ready||input.dataset.deviceSuggest==='brand')return;
    const value=input.value;
    loadModelCodes().then(()=>{
      ready=true;
      if(!input.isConnected||input.value!==value||dismissed.get(input)===value||revisions.get(input)!==version)return;
      const item=identifyDevice(value,selectedBrand(input));
      if(document.activeElement===input){
        if(current===input&&active>=0)return;
        applyIdentity(input,item);
        update(input);
      }else if(item?.code&&input.form){
        // A quick Tab must keep the original code while dictionaries load.
        applyIdentity(input,item,true);
        commit(input);
      }
    });
  }
  const listFor=input=>input&&document.getElementById(input.getAttribute('aria-controls'));
  function close(){
    const list=listFor(current);
    if(list)list.hidden=true;
    current?.setAttribute('aria-expanded','false');
    current?.removeAttribute('aria-activedescendant');
    current=null;items=[];active=-1;
  }
  function update(input,requested=false){
    const list=listFor(input);
    if(!list)return;
    if(current!==input)close();
    const form=input.form,kind=input.dataset.deviceSuggest||'model';
    const values=suggestionItems(input.value,getState(),{
      kind,brand:kind==='brand'?'':selectedBrand(input),
      type:manualTypes.has(form?.elements.namedItem('deviceType'))?form.elements.namedItem('deviceType').value:'',
    });
    // An identical completion hides the next field on a phone. Suppress only
    // the automatic popup. Keep identity lookup, blur, and explicit arrows.
    const only=values.length===1&&values[0];
    const unchanged=only&&!only.changeBrand&&!only.ambiguous&&!only.code&&(
      only.label===input.value||
      kind!=='brand'&&only.model===input.value&&only.brand===form?.elements.namedItem('brand')?.value
    );
    if(!values.length||(!requested&&unchanged)){close();return;}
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
    if(canComplete(input))list.firstElementChild.setAttribute('data-tab-choice','');
    list.hidden=false;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded','true');
  }
  function canComplete(input){
    if(!edited.has(input))return false;
    const first=items[0],brand=input.form?.elements.namedItem('brand')?.value?.trim()||'';
    if(first.changeBrand||first.ambiguous||first.code&&!first.exact)return false;
    if(first.exact)return true;
    if(input.dataset.deviceSuggest==='brand'){
      if(!first.brand)return items.length===1;
      if(input.form?.elements.namedItem('device')?.value.trim())return false;
    }
    const value=input.dataset.deviceSuggest==='brand'?input.value:describeDevice(brand,input.value);
    const key=modelText(value),label=modelText(first.label);
    // A supplier model can omit capacity or colour. Don't replace longer text
    // with an abbreviated suggestion when moving through a form.
    return Boolean(key&&(label.startsWith(key)||!brand&&deviceBrandMatches(input.value).length===1));
  }
  function commit(input){
    edited.delete(input);
    dismissed.set(input,input.value);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function finish(input){
    if(!edited.delete(input)||dismissed.get(input)===input.value||!input.form)return;
    const brand=input.form.elements.namedItem('brand');
    if(!brand)return;
    if(input===brand){
      const exact=canonicalBrand(input.value);
      if(exact&&exact!==input.value){input.value=exact;commit(input);}
    }else if(input.value){
      const item=identifyDevice(input.value,selectedBrand(input));
      if(item){applyIdentity(input,item,true);commit(input);return;}
      const values=deviceInputValues(brand.value,input.value);
      if(values.brand&&values.model&&values.model!==input.value){
        if(!brand.value)brand.value=values.brand;
        input.value=values.model;commit(input);
      }
    }
  }
  function choose(position){
    if(!current||!items[position])return;
    const input=current,chosen=items[position];
    const brand=input.form?.elements.namedItem('brand');
    if(input.dataset.deviceSuggest==='brand'){
      input.value=chosen.brand||chosen.label;
      const model=input.form?.elements.namedItem('device');
      if(chosen.model&&model)model.value=chosen.model;
    }else if(brand){
      const item=chosen.brand?chosen:identifyDevice(chosen.label,selectedBrand(input));
      if(chosen.changeBrand){
        brand.value=chosen.brand;
        automatic.delete(brand);
      }
      if(item)applyIdentity(input,item,true);
      else input.value=brand.value?withoutBrand(chosen.label,brand.value):chosen.label;
    }else input.value=chosen.label;
    close();
    commit(input);
  }
  document.addEventListener('focusin',event=>{
    if(!event.target.matches(selector))return;
    if(!ready)void loadModelCodes();
    if(dismissed.get(event.target)!==event.target.value)update(event.target);
  });
  document.addEventListener('input',event=>{
    if(!event.target.matches(selector)||event.isComposing)return;
    if(dismissed.get(event.target)===event.target.value){close();return;}
    dismissed.delete(event.target);lookup(event.target);
  });
  document.addEventListener('compositionend',event=>{
    if(event.target.matches(selector)){dismissed.delete(event.target);lookup(event.target);}
  });
  document.addEventListener('submit',event=>{
    for(const input of event.target.querySelectorAll(selector))finish(input);
  },true);
  document.addEventListener('focusout',event=>{
    if(event.target===current)close();
    if(event.target.matches(selector))finish(event.target);
  });
  document.addEventListener('mousedown',event=>{if(event.target.closest('[data-device-option]'))event.preventDefault();});
  document.addEventListener('click',event=>{
    const option=event.target.closest('[data-device-option]');
    if(option&&listFor(current)?.contains(option))choose(Number(option.dataset.deviceOption));
  });
  document.addEventListener('keydown',event=>{
    if(!event.target.matches(selector)||event.isComposing)return;
    if(event.key==='Escape'&&current===event.target){
      event.preventDefault();event.stopImmediatePropagation();
      dismissed.set(current,current.value);close();return;
    }
    if(event.key==='Tab'&&current===event.target&&!event.shiftKey&&!event.altKey&&!event.ctrlKey&&!event.metaKey){
      if(active>=0)choose(active);
      else if(canComplete(current))choose(0);
      // Leave the native focus move intact, including field order in a modal.
      return;
    }
    if((event.key==='ArrowDown'||event.key==='ArrowUp')&&event.target.value){
      if(current!==event.target)update(event.target,true);
      if(!items.length)return;
      event.preventDefault();
      active=active<0?(event.key==='ArrowDown'?0:items.length-1):(active+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
      [...listFor(current).children].forEach((option,i)=>{
        option.setAttribute('aria-selected',String(i===active));
        option.toggleAttribute('data-tab-choice',i===active);
      });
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
    close();
    commit(input);
    input.focus({preventScroll:true});
  };
}
