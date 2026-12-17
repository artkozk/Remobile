import { emptyState, demoState, executeCommand, DomainError } from './domain.mjs';
import {editableLegacyOrder,hydrateLegacy} from './legacy.mjs';
import {resolvePublicOffer,SupplierError} from './suppliers/catalog.mjs';

const importedOrderActions=new Set([
  'order.edit','order.editWithPart','order.status','order.issue','order.payment','order.refund','order.returnUnrepaired',
  'order.note','order.addPart','order.receivePart','order.delete','order.workSave','order.workRemove',
]);
const stateCollections=new Set(['orders','deletedOrders','catalog','stock','purchases','transactions','movements','activity','sales']);
function workspaceChanges(before,after){
  const values={},collections={};
  for(const [key,value] of Object.entries(after)){
    if(key==='requestIds')continue;
    if(stateCollections.has(key)){
      const prior=new Map((before[key]||[]).map(row=>[row.id,row])),upsert=[];
      value.forEach((row,index)=>{
        if(JSON.stringify(prior.get(row.id))!==JSON.stringify(row))upsert.push({index,row});
        prior.delete(row.id);
      });
      if(upsert.length||prior.size)collections[key]={upsert,remove:[...prior.keys()]};
    }else if(JSON.stringify(value)!==JSON.stringify(before[key]))values[key]=value;
  }
  return {values,collections};
}
export async function loadWorkspace(db,mode,includeLegacy=true){
  if(!['real','demo'].includes(mode))throw new DomainError('Неизвестная база.');
  let row=await db.prepare('SELECT revision,data FROM remobile_workspaces WHERE id=?').bind(mode).first();
  if(!row){const state=mode==='demo'?demoState():emptyState();await db.prepare('INSERT INTO remobile_workspaces (id,revision,data,updated_at) VALUES (?,0,?,?) ON CONFLICT(id) DO NOTHING').bind(mode,JSON.stringify(state),new Date().toISOString()).run();row=await db.prepare('SELECT revision,data FROM remobile_workspaces WHERE id=?').bind(mode).first();}
  const result={revision:row.revision,state:JSON.parse(row.data)};
  return mode==='real'&&includeLegacy?hydrateLegacy(db,result,{activeOnly:includeLegacy==='active'}):result;
}
export async function mutateWorkspace(db,mode,body,actor,{compact=false,authorize,beforeCommit}={}){
  const current=await loadWorkspace(db,mode,false);
  if(typeof body.requestId!=='string'||!/^[-\w]{16,100}$/.test(body.requestId))throw new DomainError('Не удалось распознать действие. Обновите страницу.');
  if(current.state.requestIds.includes(body.requestId))return {...await loadWorkspace(db,mode),replayed:true};
  if(body.revision!==current.revision)return {...await loadWorkspace(db,mode),conflict:true};
  const before=compact?{...current.state,orders:[...current.state.orders],catalog:[...current.state.catalog]}:null;
  let command=body.command;
  const orderId=command?.type==='order.editWithPart'?command.payload?.order?.orderId:command?.payload?.orderId;
  if(mode==='real'&&orderId&&importedOrderActions.has(command.type)&&!current.state.orders.some(o=>o.id===orderId)){
    if(current.state.deletedOrders?.some(o=>o.id===orderId))throw new DomainError('Сначала восстановите удалённый заказ.');
    const restored=await editableLegacyOrder(db,orderId,command.type);
    if(restored)current.state.orders.unshift(restored);
  }
  authorize?.(command,current.state);
  const combined=['order.intakeWithPart','order.editWithPart'].includes(command?.type);
  const selection=combined?command.payload?.selection:command?.type==='order.addPart'?command.payload:null;
  const selectedOffer=selection?.source==='catalog'?current.state.catalog.find(x=>x.id===selection.partId):null;
  if(selection?.source==='supplier'||selectedOffer?.source==='public-live'){
    if(mode!=='real')throw new DomainError('Публичные предложения добавляются только в рабочей базе. Демо использует учебные цены.');
    const p=selection;let resolved;try{resolved=await resolvePublicOffer({query:p.query||selectedOffer?.query,supplierId:p.supplierId||selectedOffer?.supplierId,offerId:p.partId,expectedPriceKopeks:p.expectedPriceKopeks});}catch(error){if(error instanceof SupplierError){const domainError=new DomainError(error.message,error.code);if(error.latestOffer)domainError.latestOffer=error.latestOffer;if(error.latestPriceKopeks!==undefined)domainError.latestPriceKopeks=error.latestPriceKopeks;throw domainError;}throw error;}const offer={...resolved,query:p.query||selectedOffer?.query};
    const at=current.state.catalog.findIndex(x=>x.id===offer.id);if(at>=0)current.state.catalog[at]=offer;else current.state.catalog.push(offer);
    const resolvedPart={...p,source:'catalog',partId:offer.id};
    command={...command,payload:combined?{...command.payload,selection:resolvedPart}:resolvedPart};
  }
  const result=executeCommand(current.state,command,actor);result.state.requestIds=[body.requestId,...current.state.requestIds].slice(0,300);
  beforeCommit?.();
  const updated=await db.prepare('UPDATE remobile_workspaces SET data=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?').bind(JSON.stringify(result.state),new Date().toISOString(),mode,current.revision).run();
  if(updated.meta.changes!==1)return {...await loadWorkspace(db,mode),conflict:true};
  if(compact)return {revision:current.revision+1,resultId:result.resultId,changes:workspaceChanges(before,result.state)};
  return {...await loadWorkspace(db,mode),resultId:result.resultId};
}
