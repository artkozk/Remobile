import {estimateRepair} from './pricing.js';
import {serviceTariff,screenTariffs} from './service-tariffs.js';
import {componentLabels,partComponent} from './service-components.js';
import {partGroup,partMarking,matchesGrade} from './part-comparison.js';
import {SERVICE_TYPES} from './shared.js';

const removed=part=>/снят|разборк|\bpull(?:ed)?\b/iu.test(part.name+' '+part.quality);
export const sourceGroup=part=>removed(part)?1:partGroup(part);
export const sourceGrade=(part,grade)=>!(['original','servicepack'].includes(grade)&&removed(part))&&matchesGrade(part,grade);
export function sourceQuality(part){
  if(removed(part))return 'Снятая деталь';
  return partComponent(part)==='display'&&!partMarking(part)?'Качество не указано':'';
}
export function screenVariant(part){
  if(removed(part))return '';
  const mark=partMarking(part);
  return mark==='original'||mark==='servicepack'?'original':mark==='copy'?'copy':'';
}
const named={
  frontGlass:'Переклейка стекла дисплея',backGlass:'Замена заднего стекла',cameraGlass:'Замена стекла камеры',
  microphone:'Замена микрофона',hdmi:'Замена разъёма HDMI',ssd:'Замена SSD',keyboard:'Замена клавиатуры',
};
// A card price is for the job INCLUDING this material. Existing unrelated
// lines remain part of the total. Do not round a published fixed price.
export function serviceQuote(options){
  const {part,device,manualLaborKopeks}=options;
  const base=estimateRepair(options);
  if(Number.isSafeInteger(manualLaborKopeks))return base;
  const component=partComponent(part),work=named[component]||SERVICE_TYPES[component];
  const variant=component==='display'?screenVariant(part):'';
  const tariff=serviceTariff(device,work)||(variant?screenTariffs(device)[variant]:null);
  const unpriced=reason=>({...base,repairKopeks:null,basis:reason,laborKopeks:0,roundingKopeks:0,deliveryKopeks:0});
  if(!tariff){
    // The general display/charging rates do not describe lens separation,
    // a camera cover or an HDMI socket even if the vendor filed them there.
    return Object.hasOwn(componentLabels,component)?unpriced('Нет точного тарифа'):base;
  }
  if(base.partKopeks>tariff.priceKopeks)return unpriced('Деталь дороже тарифа сайта');
  return {...base,tariff,variant,basis:tariff.source,deliveryKopeks:0,roundingKopeks:0,
    laborKopeks:tariff.priceKopeks-base.partKopeks,
    repairKopeks:tariff.priceKopeks+base.otherPartsKopeks+base.otherWorkKopeks};
}
