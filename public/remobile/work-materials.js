import {partComponent,orderPartComponent} from './service-components.js';
import {serviceTariff} from './service-tariffs.js';
import {screenVariant} from './service-quote.js';
import {workMaterial,SERVICE_TYPES} from './shared.js';

// A price typed by the operator is never evidence of a published bundle,
// even if it happens to be the exact same number.
export function confirmedWorkTariff(order,line){
  const tariff=serviceTariff(order.device,line.name);
  return tariff?.includesParts&&tariff.priceKopeks===line.price?tariff:null;
}

// Only stored operation identities participate. Do not match old imports or
// handwritten labels by similarity. Both browser and server use this list.
export function workMaterialPlan(order,part,cost){
  if(!order?.workLines?.length||!part)return null;
  const component=partComponent(part);
  if(!component||component==='other')return null;
  const matches=order.workLines.filter(line=>line.component===component&&line.operationId);
  if(!matches.length)return null;
  const screen=component==='display'&&screenVariant(part);
  const choices=matches.map(line=>{
    const tariff=confirmedWorkTariff(order,line);
    const variant=component==='display'&&line.name.match(/\((оригинал|аналог)\)$/iu)?.[1];
    const reason=workMaterial(order,line)?'Деталь уже учтена':
      line.quantity!==1?'Для включения нужна отдельная строка с количеством 1':
      variant&&screen!==(variant==='оригинал'?'original':'copy')?'Не совпадает качество экрана':
      !Number.isSafeInteger(cost)||cost<0||cost>line.price?'Деталь дороже работы':
      order.priceConfirmed===false?'Сначала согласуйте итог заказа':'';
    return {line,reason,fromSite:!!tariff&&line.tariffModel===tariff.model};
  });
  const first=choices[0];
  const automatic=choices.length===1&&!first.reason&&first.fromSite&&
    orderPartComponent({...order,workLines:[]})!==component?first.line:null;
  // A separately ordered copy must not inherit "original" from a prior job.
  let separate=first.line;
  if(component==='display'&&matches.some(line=>/\((оригинал|аналог)\)$/iu.test(line.name))){
    const name=screen==='original'?'Замена экрана (оригинал)':screen==='copy'?'Замена экрана (аналог)':SERVICE_TYPES.display;
    separate={component,name,operationId:screen?'named:'+name:'display'};
  }
  return {component,choices,automatic,separate};
}
