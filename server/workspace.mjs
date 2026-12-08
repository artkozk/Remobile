import { emptyState, demoState, executeCommand, DomainError } from './domain.mjs';
import {editableLegacyOrder,hydrateLegacy} from './legacy.mjs';
import {resolvePublicOffer,SupplierError} from './suppliers/catalog.mjs';
export async function loadWorkspace(db,mode,includeLegacy=true){
  if(!['real','demo'].includes(mode))throw new DomainError('Неизвестная база.');
  let row=await db.prepare('SELECT revision,data FROM remobile_workspaces WHERE id=?').bind(mode).first();
  if(!row){const state=mode==='demo'?demoState():emptyState();await db.prepare('INSERT INTO remobile_workspaces (id,revision,data,updated_at) VALUES (?,0,?,?) ON CONFLICT(id) DO NOTHING').bind(mode,JSON.stringify(state),new Date().toISOString()).run();row=await db.prepare('SELECT revision,data FROM remobile_workspaces WHERE id=?').bind(mode).first();}
  const result={revision:row.revision,state:JSON.parse(row.data)};
  return mode==='real'&&includeLegacy?hydrateLegacy(db,result,{activeOnly:includeLegacy==='active'}):result;
}
export async function mutateWorkspace(db,mode,body,actor){
  const current=await loadWorkspace(db,mode,false);
  if(typeof body.requestId!=='string'||!/^[-\w]{16,100}$/.test(body.requestId))throw new DomainError('Не удалось распознать действие. Обновите страницу.');
  if(current.state.requestIds.includes(body.requestId))return {...await loadWorkspace(db,mode),replayed:true};
  if(body.revision!==current.revision)return {...await loadWorkspace(db,mode),conflict:true};
  let command=body.command;
  if(mode==='real'&&['order.issue','order.refund'].includes(command?.type)&&!current.state.orders.some(o=>o.id===command.payload?.orderId)){
    const restored=await editableLegacyOrder(db,command.payload?.orderId||'',command.type);
    if(restored)current.state.orders.unshift(restored);
  }
  const selectedOffer=command?.type==='order.addPart'&&command.payload?.source==='catalog'?current.state.catalog.find(x=>x.id===command.payload.partId):null;
  if(command?.type==='order.addPart'&&(command.payload?.source==='supplier'||selectedOffer?.source==='public-live')){
    if(mode!=='real')throw new DomainError('Публичные предложения добавляются только в рабочей базе. Демо использует учебные цены.');
    const p=command.payload;let resolved;try{resolved=await resolvePublicOffer({query:p.query||selectedOffer?.query,supplierId:p.supplierId||selectedOffer?.supplierId,offerId:p.partId,expectedPriceKopeks:p.expectedPriceKopeks});}catch(error){if(error instanceof SupplierError){const domainError=new DomainError(error.message,error.code);if(error.latestOffer)domainError.latestOffer=error.latestOffer;if(error.latestPriceKopeks!==undefined)domainError.latestPriceKopeks=error.latestPriceKopeks;throw domainError;}throw error;}const offer={...resolved,query:p.query||selectedOffer?.query};
    const at=current.state.catalog.findIndex(x=>x.id===offer.id);if(at>=0)current.state.catalog[at]=offer;else current.state.catalog.push(offer);
    command={...command,payload:{...p,source:'catalog',partId:offer.id}};
  }
  const result=executeCommand(current.state,command,actor);result.state.requestIds=[body.requestId,...current.state.requestIds].slice(0,300);
  const updated=await db.prepare('UPDATE remobile_workspaces SET data=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?').bind(JSON.stringify(result.state),new Date().toISOString(),mode,current.revision).run();
  if(updated.meta.changes!==1)return {...await loadWorkspace(db,mode),conflict:true};
  return {...await loadWorkspace(db,mode),resultId:result.resultId};
}
