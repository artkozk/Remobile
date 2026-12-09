import {loadWorkspace} from './workspace.mjs';
import {DomainError} from './domain.mjs';

const intakeFieldNames={
  orderType:'Тип заказа',deviceType:'Тип устройства',brand:'Марка',deviceModel:'Модель',
  color:'Цвет',kit:'Комплектация',appearance:'Внешний вид',comment:'Комментарий приемщика',
  advertisingSource:'Источник рекламы заказа',
};

function orderIntakeDetails(order,fields){
  const result={};
  for(const [name,heading] of Object.entries(intakeFieldNames)){
    if(order[name]===undefined&&typeof fields?.[heading]==='string'&&fields[heading].trim())result[name]=fields[heading].trim();
  }
  return result;
}

export function validateBatch(body){
  if(!body||!['orders','transactions','stock'].includes(body.kind)||!/^[-a-z0-9]{10,100}$/i.test(body.runId)||!Number.isInteger(body.expected)||body.expected<1||body.expected>30000)throw new DomainError('Некорректный пакет импорта.');
  if(!Array.isArray(body.records)||body.records.length>80)throw new DomainError('Пакет должен содержать не более 80 строк.');
  for(const r of body.records)if(!r||typeof r.id!=='string'||r.id.length>150||typeof r.data!=='object'||!r.data||JSON.stringify(r).length>50000)throw new DomainError('Некорректная строка импорта.');
  return body;
}
export async function importBatch(db,input){
  const b=validateBatch(input),now=new Date().toISOString();
  const existing=await db.prepare('SELECT * FROM remobile_imports WHERE id=?').bind(b.runId).first();
  if(existing&&(existing.kind!==b.kind||existing.expected!==b.expected))throw new DomainError('Параметры импорта не совпадают с начатой загрузкой.');
  if(b.records.length){const placeholders=b.records.map(()=>'?').join(',');const overlaps=await db.prepare(`SELECT id FROM remobile_legacy WHERE id IN (${placeholders}) AND run_id<>? LIMIT 1`).bind(...b.records.map(r=>r.id),b.runId).first();if(overlaps)throw new DomainError('Эта выгрузка перекрывается с ранее загруженным файлом. Исходные записи сохранены; требуется отдельная сверка изменённой выгрузки.');}
  await db.prepare('INSERT INTO remobile_imports(id,kind,expected,completed,created_at) VALUES(?,?,?,0,?) ON CONFLICT(id) DO NOTHING').bind(b.runId,b.kind,b.expected,now).run();
  const statements=b.records.map(r=>db.prepare('INSERT INTO remobile_legacy(id,run_id,kind,location,external_id,sort_at,search_text,data) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(r.id,b.runId,b.kind,String(r.location||''),String(r.externalId||''),String(r.sortAt||''),String(r.searchText||'').toLowerCase(),JSON.stringify(r.data)));
  if(statements.length)await db.batch(statements);
  const count=(await db.prepare('SELECT COUNT(*) AS n FROM remobile_legacy WHERE run_id=?').bind(b.runId).first()).n;
  if(b.complete){
    if(count!==b.expected)throw new DomainError(`Импорт не завершён: сохранено ${count} из ${b.expected}. Повторите загрузку того же файла.`);
    if(b.kind==='stock')await mergeStock(db,b.runId);
    await db.prepare('UPDATE remobile_imports SET completed=1 WHERE id=?').bind(b.runId).run();
  }
  return {saved:count,expected:b.expected,completed:!!b.complete};
}
async function mergeStock(db,runId){
  const rows=await db.prepare('SELECT id,data FROM remobile_legacy WHERE run_id=?').bind(runId).all();
  for(let retry=0;retry<4;retry++){
    const {state,revision}=await loadWorkspace(db,'real',false);let added=0;
    for(const row of rows.results){const p=JSON.parse(row.data);if(!state.stock.some(x=>x.id===row.id)){state.stock.push({...p,id:row.id,legacy:true});added++;}}
    if(!added)return;
    const update=await db.prepare('UPDATE remobile_workspaces SET data=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?').bind(JSON.stringify(state),new Date().toISOString(),'real',revision).run();
    if(update.meta.changes===1)return;
  }
  throw new DomainError('База обновляется другим сотрудником. Повторите завершение импорта.');
}
export async function hydrateLegacy(db,workspace,{activeOnly=false}={}){
  const filter=activeOnly?" AND json_extract(data,'$.status') IN ('new','diagnostics','approval','waiting','repair','ready')":'';
  const rows=await db.prepare("SELECT data FROM remobile_legacy WHERE kind='orders' AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)"+filter+' ORDER BY sort_at DESC').all();
  const current=new Map(workspace.state.orders.map(order=>[order.id,order]));
  const deleted=new Set((workspace.state.deletedOrders||[]).map(order=>order.id));
  for(const row of rows.results){
    const {sourceFields,...order}=JSON.parse(row.data);
    const live=current.get(order.id);
    if(live){
      Object.assign(live,orderIntakeDetails(live,sourceFields));
      if(live.advertisingSource===undefined&&typeof order.advertisingSource==='string')live.advertisingSource=order.advertisingSource;
    }
    else if(!deleted.has(order.id))workspace.state.orders.push({...order,...orderIntakeDetails(order,sourceFields)});
  }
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
export async function editableLegacyOrder(db,id,action){
  const row=await db.prepare("SELECT data FROM remobile_legacy WHERE id=? AND kind='orders' AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)").bind(id).first();
  if(!row)return null;
  const {sourceFields,paidKopeks,...order}=JSON.parse(row.data);
  const closed=['issued','cancelled','lost'].includes(order.status);
  if(closed&&!['order.edit','order.note','order.refund'].includes(action))return null;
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
