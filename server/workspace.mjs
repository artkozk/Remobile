import { emptyState, executeCommand, DomainError } from './domain.mjs';
import {dueFor,isClosed} from '../public/remobile/shared.js';
import {editableLegacyOrder,hydrateLegacy,projectImportedReceipts} from './legacy.mjs';
import {resolvePublicOffer,SupplierError} from './suppliers/catalog.mjs';

const requestWindow=300;
const importedOrderActions=new Set([
  'order.edit','order.editWithPart','order.status','order.issue','order.payment','order.refund','order.returnUnrepaired',
  'order.note','order.addPart','order.receivePart','order.delete','order.workSave','order.workRemove',
]);
const stateCollections=new Set(['orders','deletedOrders','catalog','stock','purchases','transactions','movements','activity','sales']);
function workspaceChanges(before,after){
  const values={},collections={};
  for(const [key,value] of Object.entries(after)){
    if(key==='requestIds'||key==='requestResults')continue;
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
  if(mode!=='real')throw new DomainError('Неизвестная база.');
  let row=await db.prepare('SELECT revision,data FROM remobile_workspaces WHERE id=?').bind(mode).first();
  if(!row){const state=emptyState();await db.prepare('INSERT INTO remobile_workspaces (id,revision,data,updated_at) VALUES (?,0,?,?) ON CONFLICT(id) DO NOTHING').bind(mode,JSON.stringify(state),new Date().toISOString()).run();row=await db.prepare('SELECT revision,data FROM remobile_workspaces WHERE id=?').bind(mode).first();}
  const result={revision:row.revision,state:JSON.parse(row.data)};
  return mode==='real'&&includeLegacy?hydrateLegacy(db,result,{activeOnly:includeLegacy==='active'}):result;
}
// Require a reviewed amount at the workspace boundary, including from old tabs.
// The domain is also used directly by trusted offline migrations and fixtures.
function confirmedIssue(state,p){
  const order=state.orders.find(row=>row.id===p?.orderId);
  if(!order||isClosed(order))throw new DomainError('Заказ не найден или уже закрыт.');
  const due=dueFor(state,order);
  if(order.priceConfirmed===false||due<0)throw new DomainError('Проверьте итоговую стоимость ремонта и внесённые платежи.');
  if(p.expectedStatus!==order.status||p.expectedDueKopeks!==due||order.status!=='ready'&&p.confirmStage!==true){
    throw new DomainError('Откройте выдачу заново и подтвердите этап и сумму.');
  }
  if(p.collectInCash!==undefined||p.amount!==undefined||p.finalTotalKopeks!==undefined){
    throw new DomainError('Перед выдачей отдельно сохраните стоимость и выберите способ расчёта.');
  }
  const lines=p.payments,method=p.paymentMethod;
  if(!Array.isArray(lines)||lines.length>2||lines.some(line=>!Number.isSafeInteger(line?.amount)||line.amount<=0||!['cash','bank'].includes(line.account))){
    throw new DomainError('Проверьте суммы оплаты по кассам.');
  }
  const accounts=new Set(lines.map(line=>line.account));
  const settled=lines.reduce((sum,line)=>sum+line.amount,0);
  const deferred=p.paymentDeferred===true;
  const matches=lines.length===0?method===(deferred?'deferred':'paid')
    :lines.length===1?method===lines[0].account:accounts.size===2&&method==='split';
  if(!matches||(deferred?due<=settled||p.expectedDebtKopeks!==due-settled:settled!==due)){
    throw new DomainError('Способ расчёта или сумма не совпадают с подтверждённым остатком.');
  }
  return {type:'order.issue',payload:{orderId:order.id,payments:lines,paymentDeferred:deferred}};
}

export async function mutateWorkspace(db,mode,body,actor,{compact=false,authorize,beforeCommit}={}){
  const current=await loadWorkspace(db,mode,false);
  if(typeof body.requestId!=='string'||!/^[-\w]{16,100}$/.test(body.requestId))throw new DomainError('Не удалось распознать действие. Обновите страницу.');
  if(current.state.requestIds.includes(body.requestId)){
    const saved=current.state.requestResults?.find(row=>row.requestId===body.requestId&&
      row.actor===actor&&row.type===body.command?.type);
    const workspace=await loadWorkspace(db,mode);
    beforeCommit?.();
    return {...workspace,replayed:true,...(saved?{resultId:saved.resultId}:{})};
  }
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
  if(command?.type==='order.issue')command=confirmedIssue(current.state,command.payload);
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
  const result=executeCommand(current.state,command,actor);
  result.state.requestIds=[body.requestId,...current.state.requestIds].slice(0,requestWindow);
  // Keep the document ID in the same atomic write and retention window as
  // the deduplication key. Never persist the request body or a second receipt.
  const results=current.state.requestResults||[];
  const expired=current.state.requestIds[requestWindow-1];
  if(expired)result.state.requestResults=results.filter(row=>row.requestId!==expired);
  if(result.resultId&&['order.create','order.intakeWithPart','sale.create'].includes(command.type)){
    (result.state.requestResults??=[]).unshift({requestId:body.requestId,actor,type:command.type,resultId:result.resultId});
  }
  const changes=compact?workspaceChanges(before,result.state):null;
  const changed=changes?.collections.orders?.upsert;
  if(changed){
    for(const entry of changed)if(entry.row.importSource==='LiveSklad')entry.row={...entry.row};
    await projectImportedReceipts(db,changed.map(entry=>entry.row));
  }
  beforeCommit?.();
  const updated=await db.prepare('UPDATE remobile_workspaces SET data=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?').bind(JSON.stringify(result.state),new Date().toISOString(),mode,current.revision).run();
  if(updated.meta.changes!==1)return {...await loadWorkspace(db,mode),conflict:true};
  if(compact)return {revision:current.revision+1,resultId:result.resultId,changes};
  return {...await loadWorkspace(db,mode),resultId:result.resultId};
}
