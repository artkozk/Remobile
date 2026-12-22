import {normalizeSupplierQuery,canonicalDevice,samsungModelNames} from '../../public/remobile/device-model.js';
import {componentLabels,exactSamsungModel,matchesServiceModel} from '../../public/remobile/service-components.js';
export {normalizeSupplierQuery,canonicalDevice};

export const COMPONENT_SEARCH_TERMS={display:'дисплей',battery:'аккумулятор',charging:'разъем',housing:'задняя крышка',camera:'камера',speaker:'динамик',glass:'защитное стекло',joystick:'стик',other:'',...componentLabels};
// Colours are compared by the client against both Russian and English names.
// Adding one spelling to a vendor's query can otherwise hide its synonym.
const colorTokens=new Set(['green','зеленый','зеленая','зеленое','зеленого','черный','черная','черное','черного','black','white','белый','белая','белое','белого','blue','синий','синяя','синее','синего','red','красный','красная','красного','yellow','желтый','желтая','желтого','purple','фиолетовый','фиолетовая','фиолетового','pink','розовый','розовая','розового','gray','grey','серый','серая','серого','silver','серебристый','серебристая','gold','золотой','золотая','золотого','orange','оранжевый','оранжевая','natural','натуральный','transparent','прозрачный','прозрачная']);
export function composeSupplierQuery({query,component='',detail=''}){
  const normalizedQuery=canonicalDevice(exactSamsungModel(query)||query);
  if(typeof component!=='string'||component&&!Object.hasOwn(COMPONENT_SEARCH_TERMS,component))throw new Error('Выберите поддерживаемый узел устройства.');
  if(typeof detail!=='string'||detail.length>80)throw new Error('Уточнение поиска должно содержать до 80 символов.');
  const detailQuery=detail.trim().toLowerCase().replace(/ё/g,'е');
  const detailSearchQuery=(detailQuery.match(/[\p{L}\p{N}]+/gu)||[]).filter(token=>!colorTokens.has(token)).join(' ');
  const searchQuery=component==='display'?normalizedQuery+' '+COMPONENT_SEARCH_TERMS.display:normalizedQuery;
  return {normalizedQuery,searchQuery,component,detailQuery,detailSearchQuery};
}

// Only inherit the family name inside an explicit list. Never expand ranges,
// storage capacities or slash-separated order codes elsewhere in the title.
const iphoneVariant=String.raw`(?:[3-8][sc]|\d{1,2}|x[sr]?)(?:\s*(?:pro\s*max|pro|plus|mini|air|e|max))?\b`;
const iphoneList=new RegExp(String.raw`\biphone\s*(${iphoneVariant}(?:\s*\/\s*${iphoneVariant}(?!\s*(?:gb|гб|tb|тб)))*)`,'gi');
export function iphoneModelNames(input){
  const names=new Set();
  for(const match of String(input||'').matchAll(iphoneList)){
    const variants=match[1].split('/');
    for(const variant of variants){
      const clean=variant.trim().toLowerCase().replace(/^(x[sr]?|[3-8][sc]|\d{1,2})\s*/,(_,id)=>id.toUpperCase()+' ')
        .replace(/pro\s*max/,'pro max').replace(/\b\w/g,char=>char.toUpperCase()).trim();
      names.add('Apple iPhone '+clean);
    }
  }
  return [...names];
}

// Vendor searches often include Pro/Mini/A52s in the broad result for a base
// model. Keep explicit variants apart even when the vendor search is broad.
export function matchesQueryModel(query,offer){
  const target=String(offer.model||offer.name||'').toLowerCase();
  const [iphone]=iphoneModelNames(query);
  if(iphone&&!iphoneModelNames(target).includes(iphone))return false;
  const [samsung]=samsungModelNames(query);
  if(samsung&&matchesServiceModel(query,offer)!==true)return false;
  const version=/\b([45]g)\b/i.exec(query)?.[1]?.toLowerCase();
  if(version){
    // A neighbouring phone's 5G label cannot qualify the requested 4G model.
    const models=target.split('|').filter(model=>!samsung||samsungModelNames(model).includes(samsung));
    const source=models.some(model=>/\b[45]g\b/i.test(model))?models.join(' '):offer.name||'';
    const versions=[...source.matchAll(/\b([45]g)\b/gi)].map(m=>m[1].toLowerCase());
    if(versions.length&&!versions.includes(version))return false;
  }
  return true;
}
