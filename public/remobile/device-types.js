import {SERVICE_TYPES} from './shared.js';

export const deviceTypes=['Смартфон','Планшет','Ноутбук','Игровая приставка','Геймпад','Колонка','Другое'];
const byType={
  'Смартфон':['display','battery','charging','housing','camera','speaker','glass','other'],
  'Планшет':['display','battery','charging','housing','camera','speaker','glass','other'],
  'Ноутбук':['display','battery','charging','housing','camera','speaker','other'],
  'Игровая приставка':['charging','housing','other'],
  'Геймпад':['joystick','battery','charging','housing','other'],
  'Колонка':['battery','charging','speaker','housing','other'],
};

export function serviceOptions(type){
  return (byType[type]||Object.keys(SERVICE_TYPES)).map(id=>[id,id==='other'?'Другая работа':SERVICE_TYPES[id]]);
}

export function inferPartDeviceType(part){
  if(deviceTypes.includes(part.deviceType))return part.deviceType;
  const text=`${part.category||''} ${part.name||''} ${part.model||''}`;
  if(/геймпад|джойстик|dualsense|dualshock|controller|стик/iu.test(text))return 'Геймпад';
  if(/приставк|playstation|xbox|nintendo switch/iu.test(text))return 'Игровая приставка';
  if(/планшет|ipad|galaxy tab|matepad|redmi pad|xiaomi pad/iu.test(text))return 'Планшет';
  if(/ноутбук|macbook|thinkpad|ideapad|vivobook|aspire/iu.test(text))return 'Ноутбук';
  if(/колонк|jbl charge|jbl flip/iu.test(text))return 'Колонка';
  if(/смартфон|iphone|(?:galaxy|samsung)\s+[asmfz]\d|infinix (?:note|hot|smart)|xiaomi \d|redmi note/iu.test(text))return 'Смартфон';
  return '';
}

export function describeDevice(brand='',model=''){
  brand=String(brand).trim();model=String(model).trim();
  if(!brand||!model)return model||brand;
  const first=model.toLowerCase(),maker=brand.toLowerCase();
  if(first===maker||first.startsWith(maker+' ')||maker==='apple'&&/^(iphone|ipad|macbook|apple watch)\b/i.test(model))return model;
  return brand+' '+model;
}
