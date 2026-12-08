import {partService} from './shared.js';
import {canonicalDevice} from './device-model.js';

export const GRADE_LABELS={ref:'Переклеенный оригинал',hardoled:'Hard OLED',softoled:'Soft OLED',oled:'OLED',original:'Заводской оригинал',servicepack:'Service Pack',incell:'InCell',lcd:'LCD / TFT',copy:'Копия',unknown:'Качество не указано'};
export function partGrade(p){
  if(GRADE_LABELS[p.grade])return p.grade;
  const name=String(p.quality||'')+' '+String(p.name||'');
  if(/перекле|восстанов|заменено стекло|refurb|\bref\b|\bchange\s+glass\b/iu.test(name))return 'ref';
  if(/soft\s*oled/iu.test(name))return 'softoled';
  if(/hard\s*oled/iu.test(name))return 'hardoled';
  if(/service\s*pack|сервис.{0,10}пак|сервисн.{0,5}\s*100\s*%|\bor\s+sp\b/iu.test(name))return 'servicepack';
  if(/ориг(?:инал)?(?=$|[^\p{L}])|\borig(?:inal)?\b|\b100\s*%\s*or\b/iu.test(name))return 'original';
  if(/in[\s-]*cell|ин[сц]елл/iu.test(name))return 'incell';
  if(/\b(?:amoled|oled)\b/iu.test(name))return 'oled';
  if(/копи|\bcopy\b/iu.test(name))return 'copy';
  if(/\blcd\b|\btft\b|\bips\b/iu.test(String(p.quality||'')+' '+String(p.name||'').replace(/^\s*LCD\s+дисплей/iu,'дисплей')))return 'lcd';
  return 'unknown';
}
export function partFrame(p){if(['with','without'].includes(p.frame))return p.frame;return /без\s*рам/iu.test(p.name)?'without':/(?:с\s*рам|в\s*рам)/iu.test(p.name)?'with':'unknown';}
export function blockedPart(part,device){let model='';try{model=canonicalDevice(device);}catch{}return /^iphone\b/.test(model)&&partService(part)==='display'&&['incell','lcd','copy'].includes(partGrade(part));}
const quoteStepKopeks=50000;
export const roundRepairQuote=value=>Math.ceil(value/quoteStepKopeks)*quoteStepKopeks;
function policyCharge(device,service,price,grade,baseLabor){
  if(service==='glass')return {charge:Math.max(0,50000-price),minimum:50000};
  if(service==='battery')return {charge:baseLabor,minimum:price+baseLabor};
  if(service!=='display')return {charge:({housing:250000,charging:200000,camera:250000,speaker:150000,joystick:200000})[service]??250000,minimum:0};
  const iphone=/^iphone\s+(\d+)(.*)/.exec(device),flagship=iphone&&Number(iphone[1])>=16;
  let charge=price<=100000?150000:price<=300000?250000:price<=800000?350000:price<=2000000?450000:550000;
  if(['ref','hardoled','softoled','original','servicepack'].includes(grade))charge=Math.max(charge,250000);
  if(flagship)charge=Math.max(charge,/pro/.test(iphone[2])?(['ref','original','servicepack'].includes(grade)?700000:600000):500000);
  return {charge,minimum:price<=100000?250000:0};
}
export function estimateRepair({device,part,source='supplier',history=[],defaultLaborKopeks=150000,manualLaborKopeks=null,otherPartsKopeks=0,otherWorkKopeks=0}={}){
  let model='';
  try{model=canonicalDevice(device);}catch{ /* The same price rules apply to stock with an unrecognized model label. */ }
  const service=partService(part),grade=partGrade(part),price=source==='stock'?(part.saleKopeks??part.unitCost):part.price;
  if(!Number.isSafeInteger(price)||price<0)throw new Error('Цена детали не подтверждена.');
  const delivery=source==='stock'||service==='glass'?0:15000,policy=policyCharge(model,service,price,grade,defaultLaborKopeks);
  let samples=history.filter(h=>h.model===model&&h.serviceId===service&&Number.isSafeInteger(h.partCostKopeks)&&h.partCostKopeks>=0&&h.repairKopeks>h.partCostKopeks);
  const frame=partFrame(part);samples=samples.filter(h=>frame==='unknown'||h.frame==='unknown'||h.frame===frame);
  const sameGrade=samples.filter(h=>h.grade===grade);if(sameGrade.length)samples=sameGrade;
  samples.sort((a,b)=>String(b.at).localeCompare(String(a.at)));const anchor=samples[0];
  let laborCharge=policy.charge,total,basis='Правила сервиса',explanation='Работа зависит от модели, вида ремонта и цены детали.';
  if(Number.isSafeInteger(manualLaborKopeks)&&manualLaborKopeks>=0){total=price+manualLaborKopeks+delivery;basis='Цена работы задана вручную';}
  else if(anchor){
    laborCharge=anchor.repairKopeks-anchor.partCostKopeks;
    if(price>anchor.partCostKopeks||grade!==anchor.grade)laborCharge=Math.max(laborCharge,policy.charge);
    total=price===anchor.partCostKopeks&&grade===anchor.grade?anchor.repairKopeks:Math.max(policy.minimum,price+laborCharge);
    basis='По прошлому ремонту';explanation=`Та же модель и работа: деталь ${anchor.partCostKopeks/100} ₽, ремонт ${anchor.repairKopeks/100} ₽. Учтена разница закупки.`;
  }else{total=Math.max(policy.minimum,price+laborCharge)+(service==='battery'?delivery:0);}
  const labor=Math.max(0,total-price-delivery);
  const subtotal=total+otherPartsKopeks+otherWorkKopeks;
  const repairKopeks=roundRepairQuote(subtotal);
  return {partKopeks:price,laborKopeks:labor,deliveryKopeks:Math.min(delivery,total-price),roundingKopeks:repairKopeks-subtotal,repairKopeks,otherPartsKopeks,otherWorkKopeks,basis,explanation,historyAt:anchor?.at||null,grade,blocked:blockedPart(part,device)};
}
