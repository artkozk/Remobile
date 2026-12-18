import {e,btn} from './ui-utils.js';
import {rub} from './shared.js';
import {roundRepairQuote} from './pricing.js';
export const QUALITY_LABELS={original:'Оригинал',premium:'Хорошая копия',copy:'Копия',unknown:'Качество не указано'};
export function qualityClass(part){
  const name=String(part.quality||'')+' '+String(part.name||'');
  if(/восстанов|refurb|\bref\b/iu.test(name))return 'unknown';
  if(/ориг(?:инал)?(?=$|[^\p{L}])|\borig(?:inal)?\b|service\s*pack|сервисн.{0,12}пак/iu.test(name))return 'original';
  if(/soft\s*oled|\baaa\+?\b|премиум|premium|высок.{0,8}качеств|хорош.{0,8}копи/iu.test(name))return 'premium';
  if(/копи|\bcopy\b|\btft\b|\bips\b|in[\s-]*cell|hard\s*oled|эконом/iu.test(name))return 'copy';
  return 'unknown';
}
export function repairQuotes(entries,{laborKopeks=0,otherPartsKopeks=0}={}){
  if(!Number.isSafeInteger(laborKopeks)||laborKopeks<0||!Number.isSafeInteger(otherPartsKopeks)||otherPartsKopeks<0)throw new Error('Проверьте стоимость работы.');
  const unique=[...new Map(entries.map(entry=>[entry.part.id,entry])).values()];
  return unique.map(({part,source})=>{
    const partKopeks=source==='stock'?part.unitCost:part.price;
    if(!Number.isSafeInteger(partKopeks)||partKopeks<0)return null;
    const subtotal=partKopeks+laborKopeks+otherPartsKopeks,repairKopeks=roundRepairQuote(subtotal);
    return {part,source,quality:qualityClass(part),partKopeks,laborKopeks,otherPartsKopeks,repairKopeks,roundingKopeks:repairKopeks-subtotal};
  }).filter(Boolean).sort((a,b)=>a.repairKopeks-b.repairKopeks||Number(b.source==='stock')-Number(a.source==='stock'));
}
export function quoteCards(quotes,{orderId='',loading=false,hasAgreedPrice=false,agreedKopeks=0,query=''}={}){
  const keys=['original','premium','copy',...(quotes.some(q=>q.quality==='unknown')?['unknown']:[])];
  return `<div class="repair-quotes">${keys.map(key=>{const group=quotes.filter(q=>q.quality===key),q=group[0];return `<article class="repair-quote ${q?'':'unavailable'}"><h4>${QUALITY_LABELS[key]}</h4>${q?`<strong class="repair-quote-price">${group.length>1?'от ':''}${rub(q.repairKopeks)}</strong><p>Деталь ${rub(q.partKopeks)} + работа ${rub(q.laborKopeks)}${q.roundingKopeks?' + округление '+rub(q.roundingKopeks):''}</p><div class="repair-quote-source">${q.source==='stock'?'Свой склад':e(q.part.supplier)}${group.length>1?' · '+group.length+' поз.':''}</div>${btn('quote-select','Выбрать вариант',`data-id="${e(q.part.id)}" data-source="${q.source}" data-order="${e(orderId)}" data-total="${q.repairKopeks}" data-part-price="${q.partKopeks}" data-supplier="${e(q.part.supplierId||'')}" data-query="${e(q.part.query||query)}" data-expected-price="${q.partKopeks}" ${q.source==='supplier'&&(loading||q.part.stale||q.part.expiresAt&&Date.parse(q.part.expiresAt)<=Date.now())?'disabled':''}`,'sm action-link')}`:`<p class="repair-quote-empty">${loading?'Ищем цену…':'Предложений пока нет'}</p>`}</article>`;}).join('')}</div><p class="quote-disclosure">Итог округляется вверх до 500 ₽. Категории определяются по обозначениям в прайсе; подлинность не проверена.${quotes[0]?.otherPartsKopeks? " Ранее добавленные детали: "+rub(quotes[0].otherPartsKopeks)+".":""}${hasAgreedPrice?` Сейчас согласовано ${rub(agreedKopeks)}. Новый вариант изменит цену только после сохранения.`:''}</p>`;
}
