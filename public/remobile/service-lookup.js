import {serviceDevices,serviceBrands} from './service-devices.js';
import {keyboardVariants} from './model-codes.js';
import {describeDevice} from './device-types.js';

export const gaming=type=>type==='Игровая приставка'||type==='Геймпад';
const key=value=>value.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[\s-]+/g,'')
  .replace(/^(?:pс|пs|пc|рs)(?=\d|$)/u,'ps');
const variants=value=>[...new Set(keyboardVariants(value).map(key))].filter(Boolean);
const names=serviceBrands.map(({type,brand,aliases})=>({type,brand,keys:[brand,...aliases].map(key)}));
const catalog=serviceDevices.map(({brand,model,type,aliases})=>{
  const label=describeDevice(brand,model);
  const maker=names.find(row=>row.type===type&&row.brand===brand);
  const strong=new Set([label,model,...aliases].map(key));
  const spellings=new Set(strong);
  for(const name of maker.keys){
    for(const entry of strong){
      if(entry.startsWith(name)||entry.startsWith(key(brand)))continue;
      if(name===key(brand)||name==='сони'||entry===key(model))spellings.add(name+entry);
    }
  }
  if(brand==='Sony'&&type==='Игровая приставка'){
    const tail=key(model).replace(/^playstation/,'');
    for(const name of maker.keys)if(name!=='sony'&&name!=='сони')spellings.add(name+tail);
  }
  return {brand,model,type,label,spellings,maker};
});
const accepted=(type,row)=>!type||type==='Другое'||row.type===type;
// A family is enough to open the corresponding list, never to pick a model.
export function gameType(value){
  for(const q of variants(value)){
    if(/(?:dualshock|dualsense|дуалшок|дуалсе|дуалсэ|геймпад|джойстик|controller|joycon|джойкон)|^(?:ds|дс)[2-5]/.test(q))return 'Геймпад';
    if(/^(?:(?:sony|сони)?(?:ps|пс|playst|плейст|плойка)|xbox|иксбокс|хбокс|nintendo|нинтендо|switch|свитч|steamdeck)/.test(q))return 'Игровая приставка';
  }
  return '';
}
export function serviceMaker(input,type=''){
  const queries=variants(input);
  const brands=new Set(names.filter(row=>accepted(type,row)&&queries.some(q=>row.keys.includes(q))).map(r=>r.brand));
  return brands.size===1?[...brands][0]:'';
}

export function serviceIdentity(input,brand='',type=''){
  if(!input||/[()|,;/]/.test(input))return null;
  const queries=variants(input),maker=serviceMaker(brand,type)||brand;
  const found=catalog.filter(row=>{
    if(!accepted(type,row)||maker&&maker!==row.brand)return false;
    return queries.some(q=>{
      // A bare generation is meaningful only in an explicitly selected family.
      if(row.brand==='Sony'&&row.type==='Игровая приставка'&&type===row.type){
        const tail=q.replace(/^(sony|сони)/,'');
        if((maker==='Sony'||tail!==q)&&/^[1-5](?:slim|pro)?$/.test(tail))return key(row.model)==='playstation'+tail;
      }
      if(!maker&&!type&&/^(?:\d+|one[ sx]?|pad6|taba8)$/.test(q))return false;
      return row.spellings.has(q);
    });
  });
  if(found.length!==1)return null;
  const {brand:b,model,label,type:t}=found[0];
  return {brand:b,model,label,type:t};
}

// Null defers to the phone/code index. For games an empty array intentionally
// prevents a phone with a matching number from getting into this list.
export function serviceChoices(value,{kind='model',brand='',type=''}={}){
  const entered=value.trim(),queries=variants(entered);
  if(!type&&kind!=='stock')type=gameType(entered);
  const games=gaming(type);
  if(!games&&!entered&&!type)return null;
  if(entered&&!queries.length||/[()|,;/]/.test(entered))return games?[]:null;
  const maker=serviceMaker(brand,type)||brand;
  const exact=serviceIdentity(entered,maker,type);
  const typedMaker=serviceMaker(entered,type);
  const makers=new Set(),rows=[];
  for(const row of catalog){
    if(!entered&&type==='Другое'&&kind!=='stock'&&row.type!==type)continue;
    if(!accepted(type,row)||maker&&maker!==row.brand)continue;
    const {label,model,brand:b,type:t}=row;
    const makerMatch=!entered||queries.some(q=>row.maker.keys.some(k=>k.startsWith(q)));
    if(makerMatch)makers.add(b);
    const match=queries.some(q=>[...row.spellings].some(k=>k.startsWith(q)));
    const full=exact?.label===label;
    const suffix=games&&queries.some(q=>
      (maker==='Sony'&&t==='Игровая приставка'&&key(model).slice('playstation'.length).startsWith(q))||
      q.length>=2&&[...row.spellings].some(k=>k.includes(q)));
    if(!makerMatch&&!match&&!full&&!suffix)continue;
    rows.push({label,model,brand:b,type:t,exact:full,service:true,rank:full?0:match||makerMatch?1:2});
  }
  const gameQuery=!type&&(gaming(exact?.type)||queries.some(q=>/^(?:ps|пс|playst|плейст|dual|дуал|джой|геймпа|xbox|иксбо|nint|нинтен|steamdeck|свитч|switch|sony|сони)/.test(q)));
  if(!games&&!rows.length)return null;
  if(!games&&!gameQuery){
    if(entered&&!exact&&!type)return null;
    if(!type&&!brand&&kind==='brand'&&!gaming(exact?.type))return null;
  }
  const list=rows.sort((a,b)=>a.rank-b.rank);
  if(kind==='brand'&&!exact){
    const labels=[...makers].map(label=>({label,service:true,brandOnly:true}));
    if(!entered)return labels;
    if(typedMaker&&gameType(entered))return list;
    if(typedMaker&&key(entered)===key(typedMaker))return labels.concat(list);
    if(labels.length&&!gameQuery&&!games)return labels;
    if(!queries.some(q=>/^(?:пс|ps|playstation|плейстейшн|плойка)$/.test(q)))return labels.concat(list);
  }
  return list;
}

export function deviceExamples(type){
  return ({
    'Игровая приставка':['Sony, Xbox, Nintendo','PS4, PS5 Slim, Switch'],
    'Геймпад':['Sony, Xbox, Nintendo','DualShock 4, DualSense'],
    'Планшет':['Apple, Samsung, Lenovo','iPad Air, Galaxy Tab S9'],
    'Ноутбук':['Apple, Lenovo, Asus','MacBook Air, ThinkPad T480'],
    'Колонка':['JBL, Яндекс','Charge 5, Станция Мини'],
    'Смартфон':['Например, Samsung','Galaxy A52 или SM-A525F'],
  })[type]||['Введите марку','Введите модель'];
}
