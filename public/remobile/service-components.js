import {SERVICE_TYPES,partService} from './shared.js';
import {samsungCodes} from './service-samsung-codes.js';
import {matchesSamsungVariant} from './device-model.js';

const samsungNames=new Map(samsungCodes.flatMap(([model,codes])=>codes.map(code=>[code,'Samsung '+model])));
export function exactSamsungModel(code){
  return samsungNames.get(String(code??'').trim().toUpperCase());
}
export function matchesServiceModel(device,part){
  const result=matchesSamsungVariant(device,part.model,part.name);
  if(result===true||!/\b(?:galaxy|samsung)\b/i.test(device))return result;
  const text=[part.model,part.name].join(' ');
  const codes=text.match(/\bSM-[ASMF]\d{3}[a-z0-9]*\b/gi);
  if(!codes)return result;
  // An explicit retail model takes precedence over a neighbouring code.
  if(/\b(?:samsung|galaxy)\s+[asmf]\d{2}(?!\d)/iu.test(text))return result;
  const names=codes.map(exactSamsungModel).filter(Boolean);
  return names.length?matchesSamsungVariant(device,names.join('|'),''):result;
}

// Filter keys are independent of stored service IDs. A named repair remains
// 'other' + its original name. No free-form work text goes to a supplier.
export const componentLabels={
  frontGlass:'Стекло для переклейки дисплея',backGlass:'Заднее стекло / крышка',
  cameraGlass:'Стекло камеры',film:'Гидрогелевая плёнка',displayTape:'Проклейка дисплея',
  microphone:'Микрофон',lowerFlex:'Нижний шлейф',hdmi:'Разъём HDMI',fan:'Вентилятор',
  keyboard:'Клавиатура',ssd:'SSD',hdd:'Жёсткий диск',ram:'Оперативная память',hinge:'Петли',
};
const namedComponents=new Map([
  ['Переклейка стекла дисплея','frontGlass'],['Замена стекла дисплея','frontGlass'],
  ['Замена заднего стекла','backGlass'],['Замена стекла камеры','cameraGlass'],
  ['Наклейка гидрогелевой плёнки','film'],['Проклейка дисплея','displayTape'],
  ['Замена микрофона','microphone'],['Замена нижнего шлейфа','lowerFlex'],
  ['Замена разъёма HDMI','hdmi'],['Замена вентилятора','fan'],
  ['Замена клавиатуры','keyboard'],['Замена матрицы','display'],['Замена SSD','ssd'],
  ['Замена жёсткого диска','hdd'],['Замена оперативной памяти','ram'],['Замена петель','hinge'],
  ['Замена экрана (оригинал)','display'],['Замена экрана (аналог)','display'],
]);
export function orderPartComponent(order){
  if(!order)return '';
  const main=order.serviceId==='other'?namedComponents.get(order.workName):
    Object.hasOwn(SERVICE_TYPES,order.serviceId)?order.serviceId:'';
  if(main)return main;
  // Only use a known additional operation when it is unambiguous. Imported
  // free text cannot unilaterally change a component on a saved order.
  const extra=[...new Set((order.workLines||[]).map(line=>line.component).filter(Boolean))];
  return extra.length===1?extra[0]:'';
}
export function intakeOperation(service){
  const named=service.startsWith('named:');
  const workName=named?service.slice(6):SERVICE_TYPES[service]||'';
  return {workName,component:orderPartComponent({serviceId:named?'other':service,workName})};
}
export function componentOptions(type){
  const keys={
    'Смартфон':['frontGlass','backGlass','cameraGlass','film','displayTape','microphone','lowerFlex'],
    'Планшет':['frontGlass','backGlass','cameraGlass','film','displayTape','microphone','lowerFlex'],
    'Игровая приставка':['hdmi','fan'],'Ноутбук':['keyboard','ssd','hdd','ram','hinge','fan'],
  };
  return (keys[type]||(!type?Object.keys(componentLabels):[])).map(key=>[key,componentLabels[key]]);
}

// Glass accessories often arrive with a generic "display" service ID.
// Prefer explicit purpose over that broad category, never infer a front
// lens from a bare "стекло" or a refurbished module with replaced glass.
export function partComponent(part){
  const name=String(part.name||'').trim().toLowerCase().replace(/ё/g,'е');
  const base=partService(part);
  if(/^(?:lcd\s+)?(?:дисплей|экран|дисплейный модуль|матрица|oled|amoled)(?:\s|$)/u.test(name))return 'display';
  if(/гидрогел|пленк/u.test(name))return 'film';
  if(/защитн.{0,18}стекл|стекл.{0,18}защитн|tempered glass/u.test(name))return 'glass';
  if(/^(?:проклейк|скотч|клей|лента).*(?:диспле|экран)/u.test(name))return 'displayTape';
  if(/^(?:стекло|линза).*камер|камер.{0,10}стекло/u.test(name))return 'cameraGlass';
  if(/задн.{0,20}(?:крышк|стекл)|(?:стекло|крышка).{0,14}задн|\bback (?:glass|cover)\b/u.test(name))return 'backGlass';
  if(/^(?:(?:внешнее|переднее|лицевое|верхнее)\s+)?стекло(?:\s|$)/u.test(name)){
    if(/диспле|экран|перекле|восстановлен|сепарац|\boca\b|переднее|лицевое/u.test(name))return 'frontGlass';
    return 'other';
  }
  if(/\bfront (?:lens|glass)\b/u.test(name))return 'frontGlass';
  if(/сенсорное стекло|тачскрин|дисплейная рамка/u.test(name))return 'other';
  if(/^(?:разъем|коннектор|гнездо|порт).*\bhdmi\b/u.test(name))return 'hdmi';
  if(/^(?:шлейф.*нижн|нижн.*шлейф)/u.test(name))return 'lowerFlex';
  for(const [key,re] of [
    ['microphone',/^микрофон/u],['fan',/^(?:вентилятор|кулер)/u],['keyboard',/^клавиатура/u],
    ['ssd',/^(?:накопитель )?ssd\b/u],['hdd',/^(?:жесткий диск|hdd\b)/u],
    ['ram',/^(?:оперативная память|модуль памяти|ram\b)/u],['hinge',/^петл/u],
  ])if(re.test(name))return key;
  return base;
}
export function componentMatches(part,component){
  if(!component)return true;
  const detected=partComponent(part);
  return detected===component||component==='housing'&&detected==='backGlass';
}
