export {importBatch,validateBatch} from './legacy-import.mjs';
import {DomainError} from './domain.mjs';
import {total} from '../public/remobile/shared.js';

const intakeFieldNames={
  orderType:'Тип заказа',deviceType:'Тип устройства',brand:'Марка',deviceModel:'Модель',
  color:'Цвет',kit:'Комплектация',appearance:'Внешний вид',
  advertisingSource:'Источник рекламы заказа',
};

function orderIntakeDetails(order,fields){
  const result={};
  // Keep the original estimate, including ranges. Employee comments and
  // unstructured source fields must stay out of public receipts.
  const privateNote=fields?.['Комментарий приемщика'];
  // Older builds materialised the employee's note as a customer comment.
  // Hide only the identical text, leaving separate public notes untouched.
  if(typeof privateNote==='string'&&privateNote.trim()&&typeof order.comment==='string'&&order.comment.trim()===privateNote.trim())result.comment='';
  const raw=fields?.['Ориентировочная цена'];
  const estimate=(typeof raw==='string'||typeof raw==='number')?String(raw).trim():'';
  const amounts=estimate.replace(/\s*(?:₽|руб\.?)$/iu,'').split(/\s*[-–—+]\s*/u);
  if(estimate.length<=64&&amounts.length<=2&&amounts.every(v=>/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d{1,2})?$/.test(v))){
    result.intakeEstimate=estimate;
  }
  for(const [name,heading] of Object.entries(intakeFieldNames)){
    if(order[name]===undefined&&typeof fields?.[heading]==='string'&&fields[heading].trim())result[name]=fields[heading].trim();
  }
  return result;
}

// The immutable source stays in the archive. Compute the operational balance
// from the actual figures, even if an old file omitted the deferred flag.
function workingOrder(row){
  const order=JSON.parse(row.data);
  if(!order.location&&row.location)order.location=row.location;
  if(order.paidKopeks==null||order.paidKopeks==='')order.paidKopeks=0;
  order.paymentDeferred=order.status==='issued'&&total(order)>order.paidKopeks+(order.refundedAfterIssue||0);
  return order;
}

// The fast initial load can omit the source row of a closed order. A compact
// mutation reply also has no archive to merge. Project only the changed rows.
export async function projectImportedReceipts(db,orders){
  const imported=new Map(orders.filter(o=>o.importSource==='LiveSklad').map(o=>[o.id,o]));
  if(!imported.size)return;
  const rows=await db.prepare("SELECT id,data FROM remobile_legacy WHERE kind='orders' AND id IN (SELECT value FROM json_each(?)) AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)")
    .bind(JSON.stringify([...imported.keys()])).all();
  for(const row of rows.results){
    const live=imported.get(row.id);
    Object.assign(live,orderIntakeDetails(live,JSON.parse(row.data).sourceFields));
  }
}

export async function hydrateLegacy(db,workspace,{activeOnly=false}={}){
  const filter=activeOnly?" AND json_extract(data,'$.status') IN ('new','diagnostics','approval','waiting','repair','ready')":'';
  const rows=await db.prepare("SELECT data,location FROM remobile_legacy WHERE kind='orders' AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)"+filter+' ORDER BY sort_at DESC').all();
  const current=new Map(workspace.state.orders.map(order=>[order.id,order]));
  const deleted=new Set((workspace.state.deletedOrders||[]).map(order=>order.id));
  for(const row of rows.results){
    const {sourceFields,...order}=workingOrder(row);
    const live=current.get(order.id);
    if(live){
      Object.assign(live,orderIntakeDetails(live,sourceFields));
      if(live.advertisingSource===undefined&&typeof order.advertisingSource==='string')live.advertisingSource=order.advertisingSource;
    }
    else if(!deleted.has(order.id))workspace.state.orders.push({...order,...orderIntakeDetails(order,sourceFields)});
  }
  if(activeOnly)await projectImportedReceipts(db,[...current.values()]);
  const counts=await db.prepare('SELECT kind,COUNT(*) AS n FROM remobile_legacy WHERE run_id IN (SELECT id FROM remobile_imports WHERE completed=1) GROUP BY kind').all();
  workspace.state.legacyCounts=Object.fromEntries(counts.results.map(r=>[r.kind,r.n]));
  return workspace;
}
export async function readLegacyTransactions(db,{from='',to=''}={}){
  const filters=["kind='transactions'","run_id IN (SELECT id FROM remobile_imports WHERE completed=1)"];
  const values=[];
  // Imported timestamps are ISO. The extra UTC day covers the Moscow date boundary.
  if(from){filters.push("sort_at>=date(?,'-1 day')");values.push(from);}
  if(to){filters.push("sort_at<date(?,'+2 day')");values.push(to);}
  const rows=await db.prepare('SELECT data,sort_at FROM remobile_legacy WHERE '+filters.join(' AND ')).bind(...values).all();
  return rows.results.map(r=>{const t=JSON.parse(r.data);return {at:t.at||r.sort_at,category:t.category,signedKopeks:t.signedKopeks};});
}
// Separate projection for financial readers only. Never hydrate the writable
// workspace with these rows, or an import would post the same payments again.
export async function financeHistory(db){
  const rows=await db.prepare(`SELECT id,sort_at,data FROM remobile_legacy
    WHERE kind='transactions' AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)
    ORDER BY sort_at DESC,id`).all();
  return rows.results.map(({id,sort_at,data})=>{
    const {at,method,cashbox,document,category,description,recipient,signedKopeks}=JSON.parse(data);
    if(!Number.isSafeInteger(signedKopeks))throw new DomainError('Проверьте суммы в архиве операций.');
    return {id,at:at||sort_at,method,cashbox,document,category,description,recipient,signedKopeks};
  });
}
export async function editableLegacyOrder(db,id,action){
  const row=await db.prepare("SELECT data,location FROM remobile_legacy WHERE id=? AND kind='orders' AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)").bind(id).first();
  if(!row)return null;
  const {sourceFields,paidKopeks,...order}=workingOrder(row);
  const closed=['issued','cancelled','lost'].includes(order.status);
  const settle=action==='order.payment'&&order.paymentDeferred;
  if(closed&&!settle&&!['order.edit','order.note','order.refund'].includes(action))return null;
  return {...order,...orderIntakeDetails(order,sourceFields),parts:order.parts||[],notes:order.notes||[],legacy:false,importSource:'LiveSklad',importedPaidKopeks:paidKopeks||0};
}
export async function readLegacy(db,{kind='transactions',offset=0,q='',id=''}={}){
  if(id){const row=await db.prepare('SELECT data FROM remobile_legacy WHERE id=? AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)').bind(id).first();return {record:row?JSON.parse(row.data):null};}
  if(!['orders','transactions','stock'].includes(kind))throw new DomainError('Неизвестный раздел архива.');
  const filter="kind=? AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1) AND search_text LIKE ? ESCAPE '\\'";
  const term='%'+q.toLowerCase().replace(/[\\%_]/g,'\\$&')+'%';
  const total=(await db.prepare('SELECT COUNT(*) AS n FROM remobile_legacy WHERE '+filter).bind(kind,term).first()).n;
  const rows=await db.prepare('SELECT id,data FROM remobile_legacy WHERE '+filter+' ORDER BY sort_at DESC,id LIMIT 100 OFFSET ?').bind(kind,term,Math.max(0,Math.min(30000,Number(offset)||0))).all();
  return {total,offset,records:rows.results.map(r=>({id:r.id,...JSON.parse(r.data)}))};
}
