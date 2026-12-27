import {labels,models} from './service-tariffs-data.js';

// Exact commercial identities only. Supplier search deliberately accepts
// partial models, so it cannot be used to agree a price with the customer.
const normalized=text=>String(text??'').normalize('NFKC').toLowerCase().replace(/ё/g,'е').trim().replace(/\s+/g,' ');
function modelKey(device){
  return normalized(device)
    .replace(/^sony (?=playstation|ps\d|dual)/,'').replace(/^(?:ps|пс)\s*(\d)/,'playstation $1')
    .replace(/^apple (?=iphone|ipad|macbook)/,'').replace(/^microsoft (?=xbox)/,'')
    .replace(/^samsung (?:galaxy )?/,'galaxy ').replace(/^([as]\d{2})(?= |$)/,'galaxy $1')
    .replace(/^galaxy z (fold|flip) (\d+)$/,'galaxy z $1$2').replace(/^xbox wireless controller$/,'xbox controller')
    .replace(/^honor magic ?7 ?pro$/,'honor magic7 pro')
    .replace(/^xiaomi (?=redmi|poco)/,'').replace(/^(dualshock 4|dualsense) \(ps[45]\)$/,'$1');
}
const cards=new Map();
for(const row of models){
  const key=modelKey(row[0]);
  // Never pick the first of two identically named cards.
  cards.set(key,cards.has(key)?null:row);
}
const aliases=new Map([
  ['Чистка с заменой термопасты','Чистка и замена термопасты'],
  ['Замена разъёма HDMI','Замена HDMI-разъёма'],
  ['Установка защитного стекла','Замена защитного стекла'],
  ['Замена дисплейного модуля','Замена экрана'],
  ['Замена дисплея','Замена экрана'],
  ['Замена стекла дисплея','Переклейка стекла дисплея'],
  ['Чистка после попадания влаги','Чистка после воды'],
].map(([key,value])=>[normalized(key),normalized(value)]));
const operations=labels.map(normalized);
const original='Замена экрана (оригинал)',copy='Замена экрана (аналог)';
function lookup(device,workName){
  const card=cards.get(modelKey(device));
  if(!card)return {};
  const [model,path,prices]=card;
  const typed=normalized(workName);
  const key=aliases.get(typed)||typed;
  const index=operations.indexOf(key),price=prices[index];
  if(!price)return {card,key};
  const match=/^(\d+(?: \d{3})*) ₽$/u.exec(price);
  if(!match)return {card,key,price};
  const priceKopeks=Number(match[1].replaceAll(' ',''))*100;
  return {card,key,price,tariff:{priceKopeks,model,workName:labels[index],path,source:'Прайс сайта',includesParts:true}};
}
export function serviceTariff(device,workName){
  return lookup(device,workName).tariff??null;
}
export function fixedServiceNames(device){
  const card=cards.get(modelKey(device));
  if(!card)return [];
  // Screen grades are choices within the display repair, not separate jobs.
  return Object.keys(card[2]).map(index=>labels[index])
    .filter(name=>name!==original&&name!==copy&&serviceTariff(device,name));
}
export function screenTariffs(device){
  return {original:serviceTariff(device,original),copy:serviceTariff(device,copy)};
}
export function serviceTariffReason(device,workName){
  if(!device)return 'Укажите модель устройства.';
  const {card,price,key,tariff}=lookup(device,workName);
  if(tariff)return '';
  if(!card&&cards.has(modelKey(device)))return 'В прайсе несколько карточек этой модели. Уточните цену вручную.';
  if(!card)return 'Для этой модели нет точного прайса сайта.';
  if(price)return 'В прайсе сайта — '+price+'.';
  if(key==='замена экрана'){
    const variants=[original,copy].map(name=>lookup(device,name).price);
    if(variants.every(Boolean))return 'Оригинал — '+variants[0]+', аналог — '+variants[1]+'.';
  }
  return 'В прайсе этой модели нет такой работы.';
}
