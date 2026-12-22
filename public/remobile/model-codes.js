// Lazy, local lookup. These three unambiguous product codes also work offline.
// Keep radio generation visible even when the vendor calls the 4G phone "A52".
import {describeDevice,inferPartDeviceType} from './device-types.js';

const ru='йцукенгшщзхъфывапролджэячсмитьбю',en='qwertyuiop[]asdfghjkl;\'zxcvbnm,.';
const keys=(from,to)=>new Map([...from].map((c,i)=>[c,to[i]]));
const toEnglish=keys(ru+'ё',en+'`'),toRussian=keys(en+'`',ru+'ё');
const changeLayout=(text,keymap)=>[...text].map(c=>keymap.get(c)??c).join('');
export function keyboardVariants(value){
  const text=String(value??'').trim().toLowerCase();
  return [...new Set([text,changeLayout(text,toEnglish),changeLayout(text,toRussian)])];
}

const verified=[
  ['SM-A525F','Samsung','Galaxy A52 4G'],
  ['SM-A526B','Samsung','Galaxy A52 5G'],
  ['SM-A528B','Samsung','Galaxy A52s 5G'],
];
const letters={а:'a',в:'b',с:'c',е:'e',к:'k',м:'m',н:'h',о:'o',р:'p',т:'t',у:'y',х:'x',ф:'f',б:'b'};
const key=value=>value.toLowerCase().replace(/[-‐‑–—.\s_]/gu,'');
const latin=value=>value.toLowerCase().replace(/^с(?=м)/,'s').replace(/[а-я]/gu,c=>letters[c]||c);
const samsungCode=/^(?:samsung\s+|самсунг\s+)?((?:sm|см|ыь)[\s-]*[a-zа-я0-9-]+)$/iu;
function inputKeys(value){
  const text=value.trim().replace(samsungCode,'$1');
  const variants=/[а-я]/i.test(text)&&!/^а\d+$/i.test(text)?keyboardVariants(text).slice(0,2):[text];
  return [...new Set(variants.map(part=>key(latin(part))))].filter(term=>/^[a-z0-9]{2,}$/.test(term));
}
function phoneType(model){
  if(/\b(?:tab(?:let)?|[a-z]+tab|[a-z]*pad)(?=\d|\b)/i.test(model))return 'Планшет';
  return inferPartDeviceType({model})||'Смартфон';
}
function record([code,brand,name]){
  brand=({oppo:'OPPO',tecno:'TECNO',vivo:'vivo',realme:'realme',poco:'POCO'})[brand.toLowerCase()]||brand;
  const title=describeDevice(brand,name);
  const model=title.toLowerCase().startsWith(brand.toLowerCase()+' ')?title.slice(brand.length+1):title;
  return {code,brand,model:model+' ('+code+')',type:phoneType(title),label:title+' ('+code+')'};
}

export function buildModelCodes(rows){
  const codes=new Map(),names=new Map(),priorities=new Set(verified.map(([code])=>key(code)));
  const brands=new Set();
  function put(map,id,row){
    if(!map.has(id))map.set(id,[]);
    const variants=map.get(id);
    if(!variants.some(previous=>previous[1]===row[1]&&previous[2]===row[2]))variants.push(row);
  }
  for(const row of [...verified,...rows]){
    const [code,brand,model]=row;
    const id=key(code);
    if(!code||!brand||!model||priorities.has(id)&&!verified.includes(row))continue;
    brands.add(brand);
    put(codes,id,row);
    const name=key(model);
    if((name.length>=4||/^[a-z]\d{2}$/.test(name))&&name!==id&&/[a-z]/.test(name))put(names,name,row);
  }
  put(names,'a52',['','Samsung','Galaxy A52']);
  const sorted=[...codes.keys()].sort();
  function find(value,brand=''){
    const suffix=/^(?:samsung\s+|самсунг\s+)?(?:sm|см|ыь)[\s-]*[a-zа-я]\d+[a-zа-я0-9]*(\/dsn?)$/iu.exec(value.trim())?.[1]||'';
    const variants=inputKeys(suffix?value.trim().slice(0,-suffix.length):value);
    const accept=row=>(!brand||row[1].toLowerCase()===brand.toLowerCase()||brand==='Google Pixel'&&row[1]==='Google')&&
      (!/^(sm|см|ыь)-/i.test(value)||row[0].startsWith('SM-'));
    const exact=variants.flatMap(id=>codes.get(id)||[]).filter(accept);
    if(exact.length)return {exact:true,items:exact.map(row=>record(suffix?[row[0]+suffix.toUpperCase(),row[1],row[2]]:row))};
    if(suffix)return {exact:false,items:[]};
    const matches=variants.flatMap(id=>names.get(id)||[]).filter(accept);
    if(matches.length){
      // A retail name can cover several hardware codes. Never pick one for it.
      const unique=new Map();
      for(const row of matches){
        const {brand,type}=record(row),label=describeDevice(brand,row[2]);
        unique.set(label,{brand,model:row[2],type,label});
      }
      return {exact:true,items:[...unique.values()]};
    }
    const items=[],duplicates=[],titles=new Set();
    if(variants.includes('sma52'))for(const row of verified){
      if(!accept(row))continue;
      items.push(record(row));titles.add(row[1]+' '+row[2]);
    }
    for(const id of variants){
      if(!/\d/.test(id)&&!/^(sm|rmx|xt|cph)/.test(id))continue;
      let low=0,high=sorted.length;
      while(low<high){
        const mid=(low+high)>>>1;
        if(sorted[mid]<id)low=mid+1;else high=mid;
      }
      for(let i=low;i<sorted.length&&sorted[i].startsWith(id)&&items.length<7;i++){
        for(const row of codes.get(sorted[i])){
          if(!accept(row)||variants.includes('sma52')&&verified.includes(row))continue;
          const name=row[1]+' '+row[2];
          if(!titles.has(name)){titles.add(name);items.push(record(row));}
          else if(duplicates.length<7)duplicates.push(record(row));
        }
      }
    }
    return {exact:false,items:[...items,...duplicates].slice(0,7)};
  }
  // Read only the retail names for spelling suggestions. Keep hardware codes
  // in the exact/prefix index so a near match cannot invent a radio variant.
  const vocabulary={
    brands:[...brands],
    *models(){
      for(const rows of names.values())for(const [,brand,model] of rows)yield {brand,model};
    },
  };
  return {find,size:codes.size,vocabulary};
}

let index=buildModelCodes([]),loading;
export const findModelCodes=(value,brand)=>index.find(value,brand);
export const modelVocabulary=()=>index.vocabulary;
export function loadModelCodes(){
  return loading??=Promise.allSettled([
    import('./model-codes.apple.js').then(module=>module.appleCodes),
    import('./model-codes.pixel.js').then(module=>module.pixelCodes),
    import('./model-codes.android.json',{with:{type:'json'}}).then(module=>module.default),
  ]).then(results=>{
    const rows=results.flatMap(result=>result.status==='fulfilled'?result.value:[]);
    index=buildModelCodes(rows);
    if(results.some(result=>result.status==='rejected'))loading=null;
    return index.size;
  });
}
