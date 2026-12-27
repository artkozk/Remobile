import {adaptiveScore} from './adaptive-search.js';
import {brandSpellings,canonicalDevice,deviceBrandMatches,deviceSearchVariants,exactDeviceBrand,keyboardVariants,
  normalizeSupplierQuery,oneEdit,transliterateDeviceWord} from './device-model.js';
import {deviceCatalog} from './device-catalog.js';
import {serviceBrands} from './service-devices.js';
import {gaming,gameType,deviceExamples,serviceChoices,serviceIdentity,serviceMaker} from './service-lookup.js';
import {describeDevice,deviceTypes,inferPartDeviceType,serviceOptions} from './device-types.js';
import {findModelCodes,loadModelCodes,modelVocabulary} from './model-codes.js';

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
  'xiaomi poco':'POCO',
}));
function brandLabel(key){
  return ({iphone:'Apple',google:'Google Pixel',galaxy:'Samsung'})[key]||brandLabels.get(key)||'';
}
function canonicalBrand(input){
  const raw=input.toLowerCase().trim().replace(/\s+/g,' ');
  return aliases.get(raw)||brandLabel(exactDeviceBrand(raw));
}

// Keep corrections separate from recognition. No fuzzy result is used when
// saving, leaving the field with the mouse, or looking up a spare part.
const brandKey=value=>value.toLowerCase().replace(/[\s-]/gu,'');
const spellingIndex=new WeakMap();
function makerNames(source){
  if(spellingIndex.has(source))return spellingIndex.get(source);
  const entries=new Map(),literal=new Map();
  for(const name of [...brandLabels.values(),...source.brands]){
    const key=brandKey(name);
    if(!literal.has(name.toLowerCase()))literal.set(name.toLowerCase(),name);
    if(!entries.has(key))entries.set(key,brandLabel(key)||name);
  }
  for(const [key,name] of brandSpellings())entries.set(brandKey(key),brandLabel(name));
  for(const [key,name] of Object.entries({мейзу:'Meizu',насинг:'Nothing',натинг:'Nothing',мото:'Motorola',эйчтиси:'HTC',нтс:'HTC',орро:'OPPO'})){
    if(entries.has(brandKey(name)))entries.set(key,name);
  }
  const vocabulary={entries,literal};
  spellingIndex.set(source,vocabulary);
  return vocabulary;
}
function makerSuggestions(input){
  const exact=canonicalBrand(input);
  if(exact)return [exact];
  const matching=deviceBrandMatches(input).map(brandLabel);
  if(input.includes(' '))for(const [alias,name] of aliases)if(alias.startsWith(input.toLowerCase()))matching.push(name);
  const {entries,literal}=makerNames(modelVocabulary());
  if(literal.has(input.toLowerCase()))return [literal.get(input.toLowerCase())];
  const keys=new Set(keyboardVariants(input).map(brandKey));
  for(const key of keys)if(entries.has(key))return [entries.get(key)];
  // Keep the familiar short aliases (сам + Tab) ahead of obscure catalog
  // prefixes. Spell checking starts later to avoid guessing from two letters.
  if(matching.length)return [...new Set(matching)].slice(0,7);
  for(const key of [...keys])if(/[а-я]/i.test(key)&&key.length>=3)keys.add(transliterateDeviceWord(key));
  const result=new Set();
  let best=0;
  for(const key of keys){
    if(key.length<3||key.length>50)continue;
    for(const [word,name] of entries){
      let rank=0;
      if(word===key)rank=4;
      // Prefer a typo in a familiar Cyrillic name to a coincidental exact
      // transliteration. For example, хуавй resembles хуавей and HUAVI.
      else if(key.length>=4&&/[а-я]/i.test(word)&&oneEdit(key,word))rank=5;
      else if(word.startsWith(key))rank=3;
      else if(best<3&&word.length>=4&&!/\d/.test(key+word)){
        if(oneEdit(key,word))rank=2;
        // A dropped letter in an unfinished word, e.g. smsun → samsun(g).
        else if(best<2&&key.length>=5&&word.length>key.length&&[0,1,-1].some(n=>oneEdit(key,word.slice(0,key.length+n))))rank=1;
      }
      if(!rank||rank<best)continue;
      if(rank>best){result.clear();best=rank;}
      result.add(name);
    }
  }
  return [...result].slice(0,7);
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
  // The second BV9300 row explicitly records its type with inverted fields.
  if(entry.brand==='BV9300'&&entry.models.length===1&&entry.models[0]==='Blackview'){
    entry={type:entry.type,brand:'Blackview',models:['BV9300']};
  }
  // The legacy vocabulary includes inverted brands and PS4 as a controller.
  // Never feed those rows to spelling correction or exact device matching.
  if(gaming(entry.type)||/^(?:sony playstation|playstaytion|xbox)/i.test(entry.brand))return [];
  const brand=canonicalBrand(entry.brand);
  if(!brand)return [];
  return entry.models.filter(model=>brand!=='Sony'||!/^playstation|^ps\d|^dual/i.test(model)).map(model=>{
    // Older entries put a TECNO family in the make. Preserve it when moving
    // from "Tecno Spark" + "5" to a canonical brand and full model.
    const series=/^tecno (spark|camon|go)$/i.exec(entry.brand)?.[1];
    if(series&&!model.toLowerCase().startsWith(series.toLowerCase()+' '))model=series+' '+model;
    const value=describeDevice(brand,model);
    const type=entry.type==='Телефон'?'Смартфон':entry.type==='Другое'?(inferPartDeviceType({model:value})||entry.type):entry.type;
    const code=identity(value);
    const display=brand==='Apple'&&code.startsWith('iphone ')&&modelText(label(code))===modelText(value)?label(code):value
      .replace(/(^|\s)([амс])(?=\d)/gi,(_,gap,letter)=>gap+({а:'A',м:'M',с:'C'})[letter.toLowerCase()])
      .replace(/\b([samf])(?=\d)/gi,letter=>letter.toUpperCase());
    return {brand,type,value:display,code,model:identity(withoutBrand(display,brand)),text:modelText(display)};
  });
});

// The curated service list has Asus laptops, while the local catalog also has
// Asus phones. Never treat a manufacturer's first matching row as its type.
const brandTypes=new Map();
for(const {brand,type} of [...serviceBrands,...known]){
  if(!deviceTypes.includes(type)||type==='Другое')continue;
  if(!brandTypes.has(brand))brandTypes.set(brand,new Set());
  brandTypes.get(brand).add(type);
}
const notebook=value=>keyboardVariants(value).some(text=>/^(?:noot|nout|ноут|ноутбук|notebook|laptop)$/i.test(text));
function makerInfo(value){
  const brand=serviceMaker(value)||canonicalBrand(value);
  const types=brandTypes.get(brand);
  const family=gameType(value)||(notebook(value)?'Ноутбук':exactDeviceBrand(value)==='iphone'?'Смартфон':'');
  return {brand,types,type:family||(types?.size===1?[...types][0]:'')};
}

// Group once by the exact sequence of numbers. A spelling fix can never
// change 4G to 5G, remove memory size, or silently pick a hardware code.
const modelIndex=new WeakMap();
const numbers=value=>value.match(/\d+/g)?.join('|')||'';
const tokens=value=>value.toLowerCase().match(/[\p{L}]+|\d+|\+/gu)||[];
function groupedModels(source){
  if(modelIndex.has(source))return modelIndex.get(source);
  const groups=new Map();
  function add(brand,model,type){
    const key=numbers(model);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push({brand,model,type});
  }
  for(const {brand,value,type} of known)add(brand,withoutBrand(value,brand),type);
  for(const {brand,model} of source.models())add(brand,model);
  modelIndex.set(source,groups);
  return groups;
}
function matchesSpelling(query,target){
  if(query.length!==target.length)return false;
  let edited=false;
  for(let i=0;i<query.length;i++){
    const a=query[i],b=target[i];
    if(a===b)continue;
    if(edited||a.length<3||b.length<3||/\d/.test(a+b)||!oneEdit(a,b))return false;
    edited=true;
  }
  return true;
}
function modelCorrections(value,brand,type){
  const input=value.trim();
  if(input.length<4||input.length>90||!/\p{L}{3}/u.test(input)||/[()\/]/.test(input))return [];
  const source=modelVocabulary(),group=groupedModels(source).get(numbers(input));
  if(!group)return [];
  const queries=new Set(deviceSearchVariants(input));
  for(const text of [...queries])if(/[а-я]/.test(text))queries.add(transliterateDeviceWord(text));
  const terms=[...queries].map(tokens);
  const selected=(canonicalBrand(brand)||brand).toLowerCase(),results=new Map();
  for(const entry of group){
    const maker=entry.brand.toLowerCase();
    if(selected&&maker!==selected&&!(maker==='google'&&selected==='google pixel'))continue;
    if(!entry.words){
      const {brand,model}=entry;
      entry.label=describeDevice(brand,model);
      const forms=new Set([entry.label,model]);
      if(maker==='samsung'&&/^galaxy /i.test(model))forms.add(model.slice(7));
      entry.words=[...forms].map(tokens);
    }
    if(!entry.words.some(row=>terms.some(q=>matchesSpelling(q,row))))continue;
    const kind=entry.type||inferPartDeviceType({model:entry.label})||'Смартфон';
    if(type&&type!=='Другое'&&kind!==type)continue;
    // Let exact models follow the existing path, including hidden popups for
    // completed names, alternative codes and ambiguous manufacturers.
    if(entry.words.some(row=>row.join(' ')===terms[0].join(' ')))return [];
    const key=entry.label.toLowerCase().replace(/^samsung galaxy /,'samsung ');
    if(!results.has(key))results.set(key,{label:entry.label,brand:entry.brand,model:entry.model,type:kind,correction:true});
  }
  return [...results.values()].slice(0,7);
}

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
  if(!entered)return emptyChoices({brand,type,kind}).map(row=>row.label);
  const curated=serviceChoices(entered,{kind,type,brand});
  if(curated)return curated.map(row=>row.label);
  if(kind==='brand')return makerSuggestions(entered);
  const corrections=modelCorrections(entered,brand,type);
  if(corrections.length)return corrections.map(item=>item.label);
  return catalogSuggestions(entered,state,brand,type);
}

function catalogSuggestions(entered,state,brand,type){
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

export function splitDeviceInput(input,type=''){
  const value=String(input||'').trim().replace(/\s+/g,' ');
  const match=serviceIdentity(value,'',type);
  if(match)return {brand:match.brand,model:match.model};
  // Spark, Camon and Go are part of the model, even though the brand
  // autocomplete accepts older compound maker labels such as "Tecno Spark".
  if(/^tecno (?:spark|camon|go)\b/i.test(value))return {brand:'TECNO',model:withoutBrand(value,'TECNO')};
  for(let at=value.lastIndexOf(' ');at>0;at=value.lastIndexOf(' ',at-1)){
    const brand=canonicalBrand(value.slice(0,at));
    if(brand)return {brand,model:value.slice(at+1)};
  }
  return {brand:canonicalBrand(value),model:''};
}

export function deviceInputValues(brandValue,modelValue,type=''){
  const brandInput=String(brandValue||'').trim(),modelInput=String(modelValue||'').trim();
  const family=serviceMaker(brandInput,type);
  const selected=modelInput
    ?serviceIdentity(modelInput,family||brandInput,type)||serviceIdentity(brandInput+' '+modelInput,'',type)
    :serviceIdentity(brandInput,'',type);
  if(selected)return {brand:selected.brand,model:selected.model,device:selected.label};
  const fromBrand=splitDeviceInput(brandInput,type),fromModel=splitDeviceInput(modelInput,type);
  const brand=fromBrand.brand||family||brandInput||fromModel.brand;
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

// These historical spellings specify both a maker and a model. Reuse
// the normal catalogue lookup. Never reverse a customer's arbitrary text.
const historicSpellings=new Map([
  ['bv9300 blackview','Blackview BV9300'],
  ['s21 fe samsung','Samsung S21 FE'],
  ['note 12 4g redmi','Redmi Note 12 4G'],
]);
export function modelChoices(value,brand='',type=''){
  const input=historicSpellings.get(value.trim().toLowerCase())||value.trim();
  const curated=serviceIdentity(input,brand,type);
  if(curated)return {exact:true,items:[curated]};
  if(gaming(type))return {items:[]};
  // The supplier lookup strips parenthesised notes and codes. It must not
  // turn a saved model into a shorter suggestion on blur or Tab.
  const suffix=/\s+\(([a-z0-9._/-]{3,30})\)$/i.exec(input);
  if(suffix){
    // A year in parentheses can be part of the actual catalogue name.
    // Do not strip arbitrary parentheses or a revision from the label.
    if(/^20\d\d$/.test(suffix[1])){
      const literal=known.filter(row=>(!brand||row.brand===brand)&&row.value.toLowerCase()===input.toLowerCase());
      if(literal.length===1){
        const {brand:maker,value:label,type:category}=literal[0];
        return {exact:true,items:[{brand:maker,type:category,model:withoutBrand(label,maker),label}]};
      }
    }
    const subBrand=/^xiaomi\s+(redmi|poco)\s+/i.exec(input);
    if(subBrand&&(!brand||brand.toLowerCase()==='xiaomi')){
      const code=findModelCodes(suffix[1]);
      const row=code.items[0];
      if(code.exact&&code.items.length===1&&row.code&&('xiaomi '+row.label).toLowerCase()===input.toLowerCase()){
        return {exact:true,items:[{...row,brand:'Xiaomi',model:row.label,label:'Xiaomi '+row.label}]};
      }
    }
    const found=findModelCodes(suffix[1],brand);
    if(found.exact){
      const exact=found.items.filter(row=>row.code&&[row.label,row.model].some(text=>text.toLowerCase()===input.toLowerCase()));
      if(exact.length===1)return {exact:true,items:exact};
    }
  }
  if(input.length<2||input.length>150||/[()]/.test(input))return {items:[]};
  const selected=canonicalBrand(brand)||brand;
  const text=modelText(input).replace(/^one plus /,'oneplus ');
  let local=[...(byName.get(text)?.values()||[])].filter(item=>!selected||item.brand===selected);
  // A full name can also appear as a suffix of another maker's model
  // (Redmi 12 and Xiaomi Redmi 12). Prefer the explicitly named brand.
  const maker=!selected&&local.length&&splitDeviceInput(input).brand;
  const named=maker&&local.some(item=>item.brand===maker);
  if(named)local=local.filter(item=>item.brand===maker);
  const codes=findModelCodes(input,selected);
  if(codes.exact&&codes.items[0]?.code){
    // A14 is both a Samsung model and an Itel hardware code. A known code of
    // the same maker takes precedence over a catalog row repeating the code.
    const other=local.filter(item=>!codes.items.some(row=>row.brand===item.brand));
    if(!other.length||/^(sm|см|ыь)/i.test(input))return codes;
    return {exact:true,items:[...other,...codes.items]};
  }
  const family=familyName(input);
  if(family&&(!selected||family.brand===selected)){
    const match=local.find(item=>item.brand===family.brand&&item.type===family.type);
    return {exact:true,items:[match||family]};
  }
  if(local.length){
    if(!named&&codes.exact&&!codes.items[0]?.code){
      for(const row of codes.items)if(!local.some(item=>item.brand.toLowerCase()===row.brand.toLowerCase()))local.push(row);
    }
    return {exact:true,items:local};
  }
  return codes;
}
export function identifyDevice(value,brand='',type=''){
  const {exact,items}=modelChoices(value,brand,type);
  return exact&&items.length===1?items[0]:null;
}

// Empty fields use the curated service catalog plus local model names, never
// the customer's order history or 15,000 searchable hardware code variants.
function emptyChoices({kind,brand,type}){
  if(!type&&kind!=='stock')return [];
  const group=kind==='stock'?'Другое':type;
  const choices=serviceChoices('',{kind,brand,type:group})||[];
  const catalog=new Map(choices.map(row=>[row.label.toLowerCase(),row]));
  const selected=canonicalBrand(brand)||brand;
  for(const entry of known){
    if(kind!=='stock'&&entry.type!==group||selected&&entry.brand!==selected)continue;
    if(entry.brand==='Apple'&&entry.type==='Смартфон'&&!/^iphone /i.test(entry.value))continue;
    const label=kind==='brand'?entry.brand:entry.value;
    const key=label.toLowerCase();
    if(!catalog.has(key))catalog.set(key,kind==='brand'?{label,brandOnly:true}:
      {label,type:entry.type,brand:entry.brand,model:withoutBrand(entry.value,entry.brand)});
  }
  const rows=[...catalog.values()];
  if(kind!=='model'||brand||!gaming(group))return rows;
  // Show every platform in the first few rows, even on a narrow phone.
  const makers=new Set(),first=[],rest=[];
  for(const row of rows){
    (makers.has(row.brand)?rest:first).push(row);
    makers.add(row.brand);
  }
  return first.concat(rest);
}

function suggestionItems(input,state,options){
  if(!input.trim())return emptyChoices(options);
  if(options.kind==='brand'){
    const model=serviceIdentity(input,'',options.type);
    if(model)return [{...model,service:true,exact:true}];
    const {exact,items}=modelChoices(input);
    if(exact&&items.some(row=>row.code)){
      return items.map(row=>({...row,exact:true,ambiguous:items.length>1}));
    }
    if(!exact&&/^(sm|см|ыь)[-\s]*[a-zа-я]\d/i.test(input)&&items.length)return items;
  }
  const curated=serviceChoices(input,options);
  if(curated)return curated;
  if(options.kind==='brand'){
    const {brand,model}=splitDeviceInput(input);
    if(brand&&model){
      const models=suggestDevices(model,state,{...options,kind:'model',brand});
      if(models.length)return models.map(value=>({label:value,brand,model:withoutBrand(value,brand)}));
    }
  }
  if(options.kind!=='brand'){
    if(/[()]/.test(input))return [];
    const {exact,items}=modelChoices(input,options.brand,options.type);
    if(options.brand&&!exact){
      const other=findModelCodes(input);
      if(other.exact&&other.items[0]?.code){
        return other.items.slice(0,7).map(item=>({...item,changeBrand:true,label:item.label+' · сменить марку'}));
      }
    }
    if(!items[0]?.code&&items.length<=1){
      const fixes=modelCorrections(input,options.brand,options.type);
      if(fixes.length)return fixes;
    }
    if(items.length&&(exact||/^(sm|см|ыь)[-\s]*[a-zа-я0-9]*/i.test(input))){
      // Some hardware codes genuinely have more than seven matches.
      // Limit prefix results only, so every exact candidate can be chosen.
      return (exact?items:items.slice(0,7)).map(item=>({...item,exact,ambiguous:items.length>1}));
    }
    const suggestions=catalogSuggestions(input.trim(),state,options.brand,options.type).map(value=>({label:value}));
    return [...suggestions,...items].slice(0,7);
  }
  return suggestDevices(input,state,options).map(value=>({label:value}));
}

export function installDeviceSuggestions(getState){
  let current=null,items=[],active=-1;
  const edited=new WeakSet(),dismissed=new WeakMap();
  const selector='input[data-device-suggest]';
  const automatic=new WeakMap(),manualTypes=new WeakSet(),autofilling=new WeakSet();
  const opener=input=>input?.parentElement?.querySelector('[data-device-open]');
  const choiceModels=new WeakMap(),inferredTypes=new WeakSet();
  const revisions=new WeakMap();
  let ready=false;
  function selectedBrand(input){
    const brand=input.form?.elements.namedItem('brand');
    return !brand||automatic.has(brand)?'':brand.value.trim();
  }
  function fixedType(input){
    const type=input?.form?.elements.namedItem('deviceType');
    const saved=type&&input.form.id!=='intake-form'&&gaming(type.value)&&type.selectedOptions[0]?.defaultSelected;
    return type&&(saved||manualTypes.has(type))?type.value:'';
  }
  // A fully typed identity in the new-order model field supersedes a
  // previously recognised maker. A short suffix such as A34 cannot do so.
  // Saved orders and hand-written makes require explicit confirmation.
  function replacementModel(input){
    if(input.form?.id!=='intake-form'||input.dataset.deviceSuggest!=='model')return null;
    const current=selectedBrand(input);
    if(!current)return null;
    const old=makerInfo(current).brand;
    if(!old)return null;
    const item=identifyDevice(input.value);
    if(!item||item.brand===old||!item.model)return null;
    const type=fixedType(input);
    if(type&&type!=='Другое'&&item.type!==type)return null;
    const entered=splitDeviceInput(input.value);
    if(!item.code&&(!entered.model||entered.brand!==item.brand))return null;
    return {...item,changeBrand:true,explicit:true,exact:true,label:item.label+' · сменить марку'};
  }
  function infer(input){
    const brand=selectedBrand(input),typed=fixedType(input);
    const item=identifyDevice(input.value,brand,typed);
    if(item)return item;
    const info=makerInfo(input.value);
    return info.brand?{brand:info.brand,type:typed||info.type}:null;
  }
  function setType(form,value,confirmed=false){
    const type=form?.elements.namedItem('deviceType');
    if(!type||(!confirmed&&fixedType(type)))return;
    // Dropping a previous inference is only allowed in a new draft. In a saved
    // order an unfamiliar value must never reset the original type to a phone.
    if((!value||value==='Другое')&&inferredTypes.has(type)&&form.id==='intake-form')value='Смартфон';
    if(!value||value==='Другое'||type.value===value)return;
    const service=form.elements.namedItem('serviceId')?.value;
    if(form.id!=='intake-form'&&service&&!serviceOptions(value).some(([id])=>id===service))return;
    if(![...type.options].some(option=>option.value===value))return;
    type.value=value;
    if(confirmed)manualTypes.add(type);
    else inferredTypes.add(type);
    autofilling.add(type);
    type.dispatchEvent(new Event('change',{bubbles:true}));
    autofilling.delete(type);
  }
  function applyIdentity(input,item,complete=false){
    const form=input.form,brand=form?.elements.namedItem('brand'),type=form?.elements.namedItem('deviceType');
    if(!brand||!type||input===brand)return;
    if(!item||!item.brand){
      if(automatic.has(brand)&&!/[()]/.test(input.value)){brand.value='';automatic.delete(brand);}
      if(!/[()]/.test(input.value))setType(form,makerInfo(input.value).type||makerInfo(brand.value).type);
      return;
    }
    if(!brand.value||automatic.has(brand)){
      brand.value=item.brand;automatic.set(brand,item.brand);
    }else if((canonicalBrand(brand.value)||brand.value).toLowerCase()!==(canonicalBrand(item.brand)||item.brand).toLowerCase())return;
    if(complete&&item.model){
      input.value=item.model;
      choiceModels.set(input,{brand:item.brand,type:item.type,value:input.value});
    }
    setType(form,item.type,item.changeType);
  }
  document.addEventListener('change',event=>{
    const type=event.target;
    if(type.name!=='deviceType'||!type.form)return;
    const brand=type.form.elements.namedItem('brand'),model=type.form.elements.namedItem('device');
    if(!brand?.matches(selector)||!model?.matches(selector))return;
    [brand.placeholder,model.placeholder]=deviceExamples(type.value);
    if(autofilling.has(type))return;
    revisions.delete(type.form);
    inferredTypes.delete(type);
    manualTypes.add(type);
    const previous=choiceModels.get(model);
    if(previous&&previous.type!==type.value&&previous.value===model.value){
      model.value='';
      choiceModels.delete(model);
    }
    if(automatic.has(brand)){
      brand.value='';
      automatic.delete(brand);
    }
    close();
    if(gaming(type.value)){
      model.scrollIntoView({block:'nearest'});
      opener(model).focus({preventScroll:true});
      update(model,true,'type');
    }
  });
  function updateBrand(input){
    const form=input.form,model=form?.elements.namedItem('device');
    const previous=choiceModels.get(model);
    const info=makerInfo(input.value);
    if(previous&&previous.brand!==info.brand&&model.value===previous.value){
      model.value='';
      choiceModels.delete(model);
      dismissed.delete(model);
    }
    if(!previous||previous.brand!==info.brand)setType(form,info.type);
  }
  function chooseFromBrand(input,row){
    const model=input.form.elements.namedItem('device');
    input.value=row.brand;
    model.value=row.model;
    automatic.set(input,row.brand);
    choiceModels.set(model,{brand:row.brand,type:row.type,value:row.model});
    setType(input.form,row.type,row.changeType);
  }
  function lookup(input){
    // Both text boxes and the type belong to one draft. A late code lookup
    // for the previous model must not restore it after a change of maker.
    const owner=input.form||input,version={};
    revisions.set(owner,version);
    if(input.dataset.deviceSuggest==='brand'){
      automatic.delete(input);
      updateBrand(input);
    }else if(input.dataset.deviceSuggest!=='stock'){
      choiceModels.delete(input);
      applyIdentity(input,infer(input));
    }
    edited.add(input);
    update(input);
    if(ready)return;
    const value=input.value;
    loadModelCodes().then(()=>{
      ready=true;
      if(!input.isConnected||input.value!==value||dismissed.get(input)===value||revisions.get(owner)!==version)return;
      if(input.dataset.deviceSuggest!=='model'){
        if(document.activeElement===input&&!(current===input&&active>=0))update(input);
        else if(document.activeElement!==input&&input.dataset.deviceSuggest==='brand'&&!input.form.elements.namedItem('device')?.value){
          const item=identifyDevice(value);
          if(item?.code&&(!fixedType(input)||fixedType(input)===item.type)){
            chooseFromBrand(input,item);
            close();
            commit(input);
          }
        }
        return;
      }
      const item=infer(input);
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
  function placeOptions(){
    // The price search has its own layout. Only drawers have a fixed action
    // bar that can hide an entire list below a perfectly visible field.
    const area=current?.closest('.drawer-content');
    if(!area||!current.isConnected)return;
    const list=listFor(current),box=current.getBoundingClientRect();
    const content=area.getBoundingClientRect(),view=window.visualViewport;
    const top=Math.max(content.top,view?.offsetTop||0);
    const bottom=Math.min(content.bottom,view?view.offsetTop+view.height:innerHeight);
    if(box.bottom<=top||box.top>=bottom){close();return;}
    const fieldTop=current.closest('label')?.getBoundingClientRect().top??box.top;
    const above=fieldTop-top-8,below=bottom-box.bottom-8;
    list.style.maxBlockSize='';
    // When the gaming list opens after changing type, leave the following
    // inspection fields reachable even if the exact generation is unknown.
    const browse=current.name==='device'&&!current.value&&document.activeElement===opener(current);
    const flip=below<list.offsetHeight&&above>below||browse&&above>=Math.min(180,list.offsetHeight);
    list.classList.toggle('device-options-above',flip);
    list.style.setProperty('--device-label-height',(box.top-fieldTop)+'px');
    const limit=Math.min(list.offsetHeight,Math.floor(flip?above:below));
    if(limit<=0){close();return;}
    // Leave complete options visible, including a model code on a second line.
    const edge=list.offsetHeight-list.clientHeight;
    const last=[...list.children].reverse().find(row=>row.offsetTop+row.offsetHeight+edge<=limit);
    const height=last&&last!==list.lastElementChild?last.offsetTop+last.offsetHeight+edge:limit;
    list.style.maxBlockSize=height+'px';
    const selected=list.children[active];
    if(selected){
      const start=selected.offsetTop,end=start+selected.offsetHeight;
      if(start<list.scrollTop)list.scrollTop=start;
      else if(end>list.scrollTop+list.clientHeight)list.scrollTop=end-list.clientHeight;
    }
  }
  document.addEventListener('scroll',event=>{
    if(current&&event.target===current.closest('.drawer-content'))placeOptions();
  },true);
  function resizeOptions(){
    // The creation footer may wrap onto two lines on a small phone. On
    // resize only, keep the field above it before placing the open menu.
    // Ordinary scrolling must still close a menu that leaves the viewport.
    const area=current?.closest('.drawer-content');
    if(area&&(document.activeElement===current||document.activeElement===opener(current))){
      const bounds=area.getBoundingClientRect(),box=current.getBoundingClientRect();
      const view=window.visualViewport;
      const top=Math.max(bounds.top,view?.offsetTop||0)+4;
      const bottom=Math.min(bounds.bottom,view?view.offsetTop+view.height:innerHeight)-4;
      if(box.bottom>bottom)area.scrollTop+=box.bottom-bottom;
      else if(box.top<top)area.scrollTop-=top-box.top;
    }
    placeOptions();
  }
  window.addEventListener('resize',resizeOptions);
  window.visualViewport?.addEventListener('resize',resizeOptions);
  window.visualViewport?.addEventListener('scroll',placeOptions);
  function close(){
    const list=listFor(current);
    if(list)list.hidden=true;
    opener(current)?.setAttribute('aria-expanded','false');
    current?.setAttribute('aria-expanded','false');
    current?.removeAttribute('aria-activedescendant');
    current=null;items=[];active=-1;
  }
  function familyOptions(input,query,browse){
    const kind=input.dataset.deviceSuggest;
    if(kind==='stock'||browse==='type'||!query&&kind==='brand')return null;
    const maker=input.form?.elements.namedItem('brand')?.value.trim();
    const fixed=fixedType(input),text=query||maker;
    if(!text)return null;
    const info=makerInfo(text);
    if(notebook(text)){
      const selected=kind==='model'&&query?selectedBrand(input):'';
      const rows=emptyChoices({kind:'model',type:'Ноутбук',brand:selected});
      return rows.map(row=>({...row,service:true}));
    }
    if(!info.types||gameType(text)||exactDeviceBrand(text)==='iphone')return null;
    if(fixed&&info.types.has(fixed)&&!query)return null;
    const type=input.form?.elements.namedItem('deviceType');
    if(!query&&inferredTypes.has(type)&&gaming(type.value)&&info.types.has(type.value))return null;
    // With an unfixed type offer one model of each kind first. Do not mix
    // brands or promote an arbitrary generation when leaving the field.
    const types=fixed&&info.types.has(fixed)?[fixed]:[...info.types];
    if(types.length===1&&!fixed&&!query)return null;
    const first=[],more=[];
    for(const type of types){
      const rows=emptyChoices({kind:'model',brand:info.brand,type});
      rows.forEach((row,index)=>{
        const label=row.label+(types.length>1?' · '+type:'');
        (index?more:first).push({...row,label,service:true});
      });
    }
    return first.length?first.concat(more):null;
  }
  function update(input,requested=false,browse=false){
    const list=listFor(input);
    if(!list)return;
    if(current!==input)close();
    const form=input.form,kind=input.dataset.deviceSuggest||'model';
    const query=browse?'':input.value;
    const type=form?.elements.namedItem('deviceType')?.value;
    const maker=form?.elements.namedItem('brand')?.value.trim();
    const group=!query?type:fixedType(input)||gameType(query);
    const brand=kind==='brand'||kind==='stock'?'':!query?maker||'':selectedBrand(input);
    const replacement=query&&replacementModel(input);
    let values=replacement?[replacement]:familyOptions(input,query,browse)??suggestionItems(query,getState(),{kind,brand,type:group});
    const fixed=fixedType(input);
    if((brand||fixed)&&kind!=='stock'&&query&&!values.length){
      const other=identifyDevice(query);
      if(other&&(brand&&other.brand!==brand||fixed&&fixed!=='Другое'&&other.type!==fixed))values=[other];
    }
    if(kind!=='stock')values=values.map(row=>{
      if(fixed&&fixed!=='Другое'&&row.type&&row.type!==fixed){
        row={...row,changeType:true,label:row.label+' · сменить тип на «'+row.type+'»'};
      }
      if(kind==='model'&&row.brand&&brand&&!row.changeBrand&&row.brand!==(canonicalBrand(brand)||serviceMaker(brand)||brand)){
        row={...row,changeBrand:true,label:row.label+' · сменить марку'};
      }
      return row;
    });
    // A manually entered maker can belong to the previous device type.
    // Keep both fields intact until a different maker is explicitly accepted.
    if(brand&&gaming(group)&&(!values.length||browse==='type')){
      const selected=serviceMaker(brand,group)||brand;
      values=suggestionItems(query,getState(),{kind,brand:'',type:group})
        .map(row=>row.brand===selected?row:{...row,changeBrand:true,label:row.label+' · сменить марку'});
    }
    const existing=kind==='brand'&&form?.elements.namedItem('device')?.value.trim();
    if(existing)for(const item of values){
      if(item.model&&item.model!==existing){
        item.changeModel=true;
        item.label+=' · сменить модель';
      }
    }
    // An identical completion hides the next field on a phone. Suppress only
    // the automatic popup. Keep identity lookup, blur, and explicit arrows.
    const only=values.length===1&&values[0];
    const unchanged=only&&!only.changeBrand&&!only.ambiguous&&!only.code&&(
      only.label===input.value&&(!only.model||!gaming(only.type))||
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
    list.scrollTop=0;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded','true');
    opener(input)?.setAttribute('aria-expanded','true');
    placeOptions();
  }
  function canComplete(input){
    if(!edited.has(input))return false;
    const first=items[0],brand=input.form?.elements.namedItem('brand')?.value?.trim()||'';
    if(!input.value.trim()||first.changeModel||first.changeBrand&&!first.explicit||first.changeType||first.ambiguous||first.code&&!first.exact)return false;
    if(items.length>1&&!first.exact)return false;
    if(first.service)return first.exact===true;
    if(first.correction)return items.length===1;
    if(first.exact)return true;
    if(input.dataset.deviceSuggest==='brand'){
      if(!first.brand){
        const key=brandKey(input.value);
        return items.length===1&&(key.length>=4||first.label.length<=key.length+1||deviceBrandMatches(input.value).length===1);
      }
      if(input.form?.elements.namedItem('device')?.value.trim())return false;
    }
    const value=input.dataset.deviceSuggest==='brand'?input.value:describeDevice(brand,input.value);
    const key=modelText(value),label=modelText(first.label);
    // A supplier model can omit capacity or colour. Don't replace longer text
    // with an abbreviated suggestion when moving through a form.
    return Boolean(key&&(label.startsWith(key)||!brand&&deviceBrandMatches(input.value).length===1));
  }
  function commit(input){
    revisions.delete(input.form||input);
    edited.delete(input);
    dismissed.set(input,input.value);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function finish(input){
    if(!edited.delete(input)||input.dataset.deviceSuggest==='stock'||dismissed.get(input)===input.value||!input.form)return;
    const brand=input.form.elements.namedItem('brand');
    if(!brand)return;
    if(notebook(input.value)&&input.form.elements.namedItem('deviceType')?.value==='Ноутбук'){
      input.value='';
      commit(input);
      return;
    }
    if(input===brand){
      const selected=serviceIdentity(input.value,'',fixedType(input));
      const model=input.form.elements.namedItem('device');
      if(selected&&model&&!model.value.trim()){
        chooseFromBrand(input,selected);
        commit(input);
        return;
      }
      const exact=serviceMaker(input.value,fixedType(input))||canonicalBrand(input.value);
      if(exact&&exact!==input.value){input.value=exact;commit(input);}
    }else if(input.value){
      const replacement=replacementModel(input);
      if(replacement){
        brand.value=replacement.brand;
        automatic.set(brand,replacement.brand);
      }
      const item=replacement||infer(input);
      if(item?.model){applyIdentity(input,item,true);commit(input);return;}
      const values=deviceInputValues(brand.value,input.value,input.form.elements.namedItem('deviceType')?.value);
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
    if(input.dataset.deviceSuggest==='stock')input.value=chosen.label;
    else if(input.dataset.deviceSuggest==='brand'){
      input.value=chosen.brand||chosen.label;
      automatic.delete(input);
      const model=input.form?.elements.namedItem('device');
      if(chosen.model&&model)chooseFromBrand(input,chosen);
      else updateBrand(input);
    }else if(brand){
      const item=chosen.brand?chosen:identifyDevice(chosen.label,selectedBrand(input),fixedType(input));
      if(chosen.changeBrand){
        brand.value=chosen.brand;
        automatic.set(brand,chosen.brand);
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
    if(!event.target.value||dismissed.get(event.target)!==event.target.value)update(event.target);
  });
  // Describe conflicts only for known identities. A custom device or a
  // manually recorded revision can still be accepted without a catalog row.
  function showConflict(form){
    const model=form?.elements.namedItem('device'),type=form?.elements.namedItem('deviceType');
    const maker=form?.elements.namedItem('brand');
    if(!model||!type||!maker)return;
    const {brand,types}=makerInfo(maker.value);
    const item=identifyDevice(model.value);
    const kind=type.value,known=kind&&kind!=='Другое';
    const actual=brand||maker.value.trim();
    let message='';
    if(item&&actual&&actual.toLowerCase()!==item.brand.toLowerCase()&&!(actual==='Google Pixel'&&item.brand==='Google')){
      message='Модель найдена у '+item.brand+'. Проверьте марку «'+actual+'» или выберите модель из списка.';
    }else if(known&&item?.type&&item.type!=='Другое'&&item.type!==kind){
      message='Для '+item.label+' указан тип «'+item.type+'». Проверьте выбранный тип «'+kind+'».';
    }else if(known&&fixedType(type)&&types&&!types.has(kind)){
      message='Для '+brand+' в списке доступны другие типы. Выберите модель, чтобы изменить тип «'+kind+'».';
    }
    let hint=form.querySelector('[data-device-conflict]');
    if(!message){hint?.remove();return;}
    if(!hint){
      hint=document.createElement('small');
      hint.className='cell-sub';
      hint.dataset.deviceConflict='';
      hint.setAttribute('role','status');
      model.closest('.field')?.append(hint);
    }
    if(hint.textContent!==message)hint.textContent=message;
  }
  document.addEventListener('input',event=>{
    if(!event.target.matches(selector)||event.isComposing)return;
    if(dismissed.get(event.target)===event.target.value){close();return;}
    dismissed.delete(event.target);lookup(event.target);
  });
  for(const name of ['input','change'])document.addEventListener(name,event=>{
    if(!event.isComposing&&(event.target.matches(selector)||event.target.name==='deviceType'))showConflict(event.target.form);
  });
  document.addEventListener('compositionend',event=>{
    if(event.target.matches(selector)){dismissed.delete(event.target);lookup(event.target);}
  });
  document.addEventListener('submit',event=>{
    for(const input of event.target.querySelectorAll(selector))finish(input);
  },true);
  document.addEventListener('focusout',event=>{
    if(event.target===current||event.target===opener(current))close();
    if(event.target.matches(selector))finish(event.target);
  });
  document.addEventListener('pointerdown',event=>{if(event.target.closest('[data-device-option]'))event.preventDefault();});
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-device-open]');
    if(button){
      event.preventDefault();
      const input=button.previousElementSibling;
      if(input===current){close();return;}
      button.focus({preventScroll:true});
      update(input,true,true);
      return;
    }
    const option=event.target.closest('[data-device-option]');
    if(option&&listFor(current)?.contains(option)){
      event.preventDefault();
      choose(Number(option.dataset.deviceOption));
    }
  });
  document.addEventListener('keydown',event=>{
    const button=event.target.closest('[data-device-open]');
    const input=button?button.previousElementSibling:event.target;
    if(!input.matches(selector)||event.isComposing)return;
    if(event.key==='Escape'&&current===input){
      event.preventDefault();event.stopImmediatePropagation();
      dismissed.set(current,current.value);close();return;
    }
    if(event.key==='Tab'&&current===input&&!event.shiftKey&&!event.altKey&&!event.ctrlKey&&!event.metaKey){
      if(active>=0)choose(active);
      else if(!button&&canComplete(current))choose(0);
      // Leave the native focus move intact, including field order in a modal.
      return;
    }
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      if(current!==input)update(input,true,Boolean(button));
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
    }else if(event.key==='Enter'&&current===input){
      event.preventDefault();event.stopImmediatePropagation();
      if(active>=0||!button&&canComplete(input))choose(Math.max(active,0));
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
