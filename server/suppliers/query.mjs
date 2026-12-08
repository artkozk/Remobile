import {normalizeSupplierQuery,canonicalDevice} from '../../public/remobile/device-model.js';
export {normalizeSupplierQuery,canonicalDevice};

export const COMPONENT_SEARCH_TERMS={display:'дисплей',battery:'аккумулятор',charging:'разъем',housing:'задняя крышка',camera:'камера',speaker:'динамик',glass:'защитное стекло',joystick:'стик',other:''};
// Colours are compared by the client against both Russian and English names.
// Adding one spelling to a vendor's query can otherwise hide its synonym.
const colorTokens=new Set(['green','зеленый','зеленая','зеленое','зеленого','черный','черная','черное','черного','black','white','белый','белая','белое','белого','blue','синий','синяя','синее','синего','red','красный','красная','красного','yellow','желтый','желтая','желтого','purple','фиолетовый','фиолетовая','фиолетового','pink','розовый','розовая','розового','gray','grey','серый','серая','серого','silver','серебристый','серебристая','gold','золотой','золотая','золотого','orange','оранжевый','оранжевая','natural','натуральный','transparent','прозрачный','прозрачная']);
export function composeSupplierQuery({query,component='',detail=''}){
  const normalizedQuery=canonicalDevice(query);
  if(typeof component!=='string'||component&&!Object.hasOwn(COMPONENT_SEARCH_TERMS,component))throw new Error('Выберите поддерживаемый узел устройства.');
  if(typeof detail!=='string'||detail.length>80)throw new Error('Уточнение поиска должно содержать до 80 символов.');
  const detailQuery=detail.trim().toLowerCase().replace(/ё/g,'е');
  const detailSearchQuery=(detailQuery.match(/[\p{L}\p{N}]+/gu)||[]).filter(token=>!colorTokens.has(token)).join(' ');
  const searchQuery=normalizedQuery;
  return {normalizedQuery,searchQuery,component,detailQuery,detailSearchQuery};
}

// Vendor searches often include Pro/Mini/A52s in the broad result for a base
// model. Keep explicit variants apart even when the vendor search is broad.
export function matchesQueryModel(query,offer){
  const target=String(offer.model||offer.name||'').toLowerCase();
  const requestedIPhone=/\biphone\s*(\d{1,2})(?:\s*(pro\s*max|pro|plus|mini))?\b/i.exec(query);
  if(requestedIPhone){const key=m=>m[1]+'|'+(m[2]||'').replace(/\s+/g,'');if(![...target.matchAll(/\biphone\s*(\d{1,2})(?:\s*(pro\s*max|pro|plus|mini))?\b/gi)].some(m=>key(m)===key(requestedIPhone)))return false;}
  const requestedSamsung=/\bsamsung\s+(?:galaxy\s*)?([samf]\d{1,3}[a-z]?)(?:\s+(ultra|plus|fe|lite))?\b/i.exec(query);
  if(requestedSamsung){const key=m=>m[1].replace(/\s+/g,'').toLowerCase()+'|'+(m[2]||'').toLowerCase();if(![...target.matchAll(/\bsamsung\s+(?:galaxy\s*)?([samf]\s*\d{1,3}[a-z]?)(?:\s+(ultra|plus|fe|lite))?\b/gi)].some(m=>key(m)===key(requestedSamsung)))return false;}
  const version=/\b([45]g)\b/i.exec(query)?.[1]?.toLowerCase();const versions=[...target.matchAll(/\b([45]g)\b/gi)].map(m=>m[1].toLowerCase());if(version&&versions.length&&!versions.includes(version))return false;
  return true;
}
