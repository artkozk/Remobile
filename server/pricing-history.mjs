import {canonicalDevice,sameDevice} from '../public/remobile/device-model.js';
import {partGrade,partFrame} from '../public/remobile/pricing.js';
import {partService} from '../public/remobile/shared.js';
import {adaptiveMatch} from '../public/remobile/adaptive-search.js';
const money=value=>Math.round(Number(String(value??'').replace(/\s/g,'').replace(',','.'))*100);
function lines(value){return String(value||'').split(/;\s*\n?|\n+/).map(line=>{const m=/^\s*(\d+)\s*[xх×]\s+(.+)\s+\(([\d\s.,]+)\s*руб\.?\)\s*$/iu.exec(line);return m?{quantity:Number(m[1]),name:m[2],price:money(m[3])}:null;}).filter(Boolean);}
export function derivePricingHistory(records,device){
  const model=canonicalDevice(device),samples=[];
  for(const o of records){
    if(o.status!=='issued'||!sameDevice(o.device,model))continue;
    if(o.legacy){
      const f=o.sourceFields||{},works=lines(f['Выполненные работы']||o.workName),parts=lines(f['Установленные запчасти']);
      for(const work of works){
        if(work.quantity!==1||!/^замена\s/iu.test(work.name)||work.price<=0)continue;
        const serviceId=partService(work),matching=parts.filter(p=>partService(p)===serviceId);
        // Only a single priced, model-compatible component can explain this work.
        if(serviceId==='other'||matching.length!==1||parts.length!==1||matching[0].quantity!==1)continue;
        const part=matching[0];let partModel;try{partModel=canonicalDevice(part.name);}catch{continue;}
        if(/^(?:iphone|samsung)\b/.test(model)?!sameDevice(part.name,model):!adaptiveMatch(model,part.name,{protectModel:true}))continue;
        const actual=money(f['Себестоимость запчастей']);if(!Number.isSafeInteger(actual)||actual<=0)continue;
        const sale=part.price;if(!Number.isSafeInteger(sale)||sale<0)continue;
        samples.push({model,serviceId,partName:part.name,partCostKopeks:actual,repairKopeks:work.price+sale,grade:partGrade(part),frame:partFrame(part),at:o.issuedAt||o.createdAt,source:'LiveSklad: выгрузка'});
      }
    }else{
      const parts=(o.parts||[]).filter(p=>p.status==='consumed');
      if(parts.length!==1||parts[0].quantity!==1||!o.priceConfirmed)continue;
      const p=parts[0],repair=o.agreedKopeks??o.laborKopeks+p.saleKopeks;
      if(repair<=p.unitCost)continue;
      samples.push({model,serviceId:o.serviceId||partService(p),partName:p.name,partCostKopeks:p.unitCost,repairKopeks:repair,grade:partGrade(p),frame:partFrame(p),at:o.issuedAt||o.updatedAt,source:'Remobile'});
    }
  }
  return samples.sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,100);
}
export async function loadPricingHistory(db,state,device){
  const rows=await db.prepare("SELECT data FROM remobile_legacy WHERE kind='orders' AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)").all();
  return derivePricingHistory([...(state.orders||[]),...rows.results.map(r=>JSON.parse(r.data))],device);
}
