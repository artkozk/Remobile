import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {DomainError,emptyState} from './domain.mjs';
import {STATUS,partsAmount,total} from '../public/remobile/shared.js';

const labels={orders:'Заказы',transactions:'Транзакции',stock:'Склад'};
const fail=message=>{throw new DomainError(message);};
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const nonempty=value=>typeof value==='string'&&value.trim().length>0;
const validId=value=>nonempty(value)&&value.length<=150&&value.trim()===value&&!/[\x00-\x1f\x7f]/.test(value);
const amount=value=>Number.isSafeInteger(value)&&value>=0&&value<=10000000000;
const fold=value=>String(value??'').trim().normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
const date=value=>nonempty(value)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?(Z|[+-]\d\d:\d\d)$/.test(value)&&Number.isFinite(Date.parse(value))
  &&Number.isFinite(Date.parse(value.slice(0,10)))&&new Date(value.slice(0,10)).toISOString().slice(0,10)===value.slice(0,10);
const keyFor=order=>JSON.stringify([fold(order.location),fold(order.number)]);
const stockKey=item=>JSON.stringify([fold(item.location||'Основной склад'),fold(item.sku),fold(item.supplier||'Ручное поступление')]);
const rowIssue=(set,index,message)=>fail(labels[set.kind]+', запись '+(index+1)+'. '+message);

// Match the converter's decimal notation without rounding a floating-point
// number of rubles. Missing, malformed and negative values cannot pass as 0.
function sourceKopeks(raw){
  if(typeof raw!=='string')return null;
  const value=raw.replace(/\s*(?:₽|руб\.?)$/iu,'');
  const fields=/^\+?(\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.](\d{1,2}))?$/.exec(value);
  if(!fields)return null;
  const result=Number(fields[1].replace(/\s/g,'')+(fields[2]||'').padEnd(2,'0'));
  return amount(result)?result:null;
}

function reviewedLostPayment(item){
  const fields=item.sourceFields;
  return item.legacy===true&&item.status==='lost'&&item.archivedUnallocatedPayment===true&&
    item.priceConfirmed===true&&item.agreedKopeks===0&&item.laborKopeks===0&&
    item.paymentDeferred===false&&item.paidKopeks>0&&amount(item.paidKopeks)&&
    !item.refundedAfterIssue&&!item.parts.length&&Array.isArray(item.workLines)&&!item.workLines.length&&
    fold(fields?.['Статус'])==='слился'&&sourceKopeks(fields['Сумма заказа'])===0&&
    sourceKopeks(fields['Оплачено по заказу'])===item.paidKopeks;
}

function validateRecord(set,row,index){
  const item=row.data;
  const bad=message=>rowIssue(set,index,message);
  if(item.id!==row.id)bad('Идентификаторы записи и данных должны совпадать.');
  if(row.location&&item.location&&fold(row.location)!==fold(item.location))bad('Локация строки отличается от локации в данных.');
  if(row.sortAt&&!date(row.sortAt))bad('Проверьте дату сортировки.');
  if(item.sourceFields!==undefined&&!object(item.sourceFields))bad('Проверьте исходные поля.');
  if(set.kind==='orders'){
    const marked=Object.hasOwn(item,'archivedUnallocatedPayment');
    if(item.legacy!==true||!nonempty(item.customer)||!date(item.createdAt)||!Object.hasOwn(STATUS,item.status))
      bad('Проверьте признак архива, клиента, дату приёма и статус.');
    if(!(Number.isSafeInteger(item.number)&&item.number>=0||nonempty(item.number))||String(item.number).length>60||
      /^\d+$/.test(item.number)&&Number(item.number)>999999999)bad('Проверьте номер заказа.');
    if(!Array.isArray(item.parts)||!Array.isArray(item.notes))bad('Детали и заметки должны быть списками.');
    if(item.parts.some(p=>!object(p)||!amount(p.saleKopeks)||!Number.isSafeInteger(p.quantity)||p.quantity<1||p.status==='reserved'))
      bad('Проверьте стоимость и количество деталей. Резервы оформите в рабочем заказе.');
    const issued=item.status==='issued',cancelled=['cancelled','lost'].includes(item.status);
    const unknown=item.priceConfirmed===false;
    if(item.priceConfirmed!=null&&typeof item.priceConfirmed!=='boolean'||unknown&&(issued||cancelled||item.agreedKopeks!=null))
      bad('Проверьте согласованную сумму и статус. Для закрытого заказа нужна итоговая сумма.');
    const missingPayment=item.paidKopeks==null||item.paidKopeks==='';
    if(missingPayment&&(issued||cancelled))bad('Укажите оплату в копейках или явный 0, если оплаты не было.');
    if(!missingPayment&&!amount(item.paidKopeks)||item.laborKopeks!=null&&!amount(item.laborKopeks)||
      !unknown&&!amount(item.agreedKopeks??item.laborKopeks)||!amount(item.refundedAfterIssue??0))
      bad('Проверьте сумму и внесённую оплату в копейках.');
    const price=total(item),refund=item.refundedAfterIssue||0;
    if(!amount(price)||!amount(partsAmount(item))||!unknown&&partsAmount(item)>price)
      bad('Сверьте стоимость деталей и сумму заказа.');
    if(marked&&!reviewedLostPayment(item))
      bad('Сверьте статус «Слился», нулевую сумму и фактическую оплату с исходной строкой.');
    if(refund&&!issued||!marked&&!unknown&&(item.paidKopeks||0)+refund>price)
      bad('Проверьте статус, оплату и возврат после выдачи. Внесённая сумма с учётом возврата превышает цену или возврат указан до выдачи.');
    if(item.issuedAt&&(!issued||!date(item.issuedAt)||Date.parse(item.issuedAt)<Date.parse(item.createdAt))||
      item.cancelledAt&&(!cancelled||!date(item.cancelledAt)||Date.parse(item.cancelledAt)<Date.parse(item.createdAt)))
      bad('Дата закрытия должна соответствовать статусу и не может быть раньше приёма.');
    if(item.workLines!=null&&(!Array.isArray(item.workLines)||item.workLines.some(line=>!object(line)||!amount(line.price)||!Number.isSafeInteger(line.quantity)||line.quantity<1)))
      bad('Проверьте работы, их цены и количество.');
  }else if(set.kind==='transactions'){
    if(!date(item.at)||!nonempty(item.category)||!Number.isSafeInteger(item.signedKopeks)||!amount(Math.abs(item.signedKopeks)))
      bad('Нужны дата, категория и сумма операции в копейках со знаком.');
  }else{
    if(!nonempty(item.name)||!nonempty(item.sku)||!Number.isSafeInteger(item.quantity)||item.quantity<0||!amount(item.unitCost)||
      item.saleKopeks!=null&&!amount(item.saleKopeks)||item.retailKopeks!=null&&!amount(item.retailKopeks))
      bad('Проверьте название, артикул, остаток и цены в копейках.');
  }
}

// A single in-process batch is still used by recovery tests. Only checked
// whole bundles are accepted via the authenticated HTTP path.
export function validateBatch(set,whole=false,allowArchivedUnallocatedPayment=false){
  if(!object(set)||!Object.hasOwn(labels,set.kind)||typeof set.runId!=='string'||!/^[-a-z0-9]{10,100}$/i.test(set.runId)
    ||!Number.isInteger(set.expected)||set.expected<1||set.expected>30000)fail('Некорректный раздел архива LiveSklad.');
  if(!Array.isArray(set.records)||(whole?set.records.length!==set.expected:set.records.length>80))
    fail(labels[set.kind]+'. Проверьте число строк и размер пакета.');
  for(const [index,row] of set.records.entries()){
    if(!object(row)||!validId(row.id)||!object(row.data)||JSON.stringify(row).length>50000)rowIssue(set,index,'Проверьте идентификатор, размер и данные строки.');
    if(Object.hasOwn(row.data,'archivedUnallocatedPayment')&&(!whole||set.kind!=='orders'||allowArchivedUnallocatedPayment!==true))
      rowIssue(set,index,'Платёж без стоимости допускается только при сверке полного архива заказов.');
    if(whole)validateRecord(set,row,index);
  }
  return set;
}

function readState(sqlite){
  const saved=sqlite.prepare("SELECT data,revision FROM remobile_workspaces WHERE id='real'").get();
  return saved?{state:JSON.parse(saved.data),revision:saved.revision}:{state:emptyState(),revision:null};
}

function knownOrders(sqlite,state){
  const ids=new Set(),numbers=new Set();
  for(const order of [...state.orders,...(state.deletedOrders||[])]){
    ids.add(order.id);
    if(order.externalId)ids.add(order.externalId);
    numbers.add(keyFor(order));
  }
  const archived=sqlite.prepare(`SELECT json_extract(data,'$.number') AS number,
    COALESCE(json_extract(data,'$.location'),location) AS location FROM remobile_legacy
    WHERE kind='orders' AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)`);
  for(const row of archived.iterate())numbers.add(keyFor(row));
  return {ids,numbers};
}

function inspect(sqlite,sets,whole){
  const {state,revision}=readState(sqlite);
  const known=knownOrders(sqlite,state),stockIds=new Set(state.stock.map(p=>p.id)),stockKeys=new Set(state.stock.map(stockKey));
  const run=sqlite.prepare('SELECT kind,expected,completed FROM remobile_imports WHERE id=?');
  const lookup=sqlite.prepare('SELECT * FROM remobile_legacy WHERE id=?');
  const count=sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_legacy WHERE run_id=?');
  const ids=new Set(),runs=new Set(),sections=new Set(),pending=[],summary=[];
  for(const set of sets){
    validateBatch(set,whole);
    const {runId,kind,expected}=set,complete=whole||set.complete===true;
    if(runs.has(runId)||sections.has(kind))fail('Раздел или идентификатор загрузки повторяется.');
    runs.add(runId);sections.add(kind);
    const current=run.get(runId);
    if(current&&(current.kind!==kind||current.expected!==expected))fail('Параметры раздела отличаются от предыдущей загрузки.');
    const saved=count.get(runId).n;
    const additions=[];
    for(const [index,row] of set.records.entries()){
      if(ids.has(row.id))rowIssue(set,index,'В пакете повторяется идентификатор.');
      ids.add(row.id);
      const old=lookup.get(row.id);
      const location=String(row.location||''),external=String(row.externalId||''),sort=String(row.sortAt||''),search=String(row.searchText||'').toLowerCase();
      if(old){
        if(old.run_id!==runId)rowIssue(set,index,'Запись уже есть в другом архиве. Сверьте пересечение файлов.');
        if(old.kind!==kind||old.location!==location||old.external_id!==external||old.sort_at!==sort||old.search_text!==search||
          !isDeepStrictEqual(JSON.parse(old.data),row.data))rowIssue(set,index,'Содержимое уже загруженной записи отличается.');
      }else{
        if(current?.completed)rowIssue(set,index,'Нельзя дополнять завершённую загрузку.');
        additions.push([row.id,runId,kind,location,external,sort,search,JSON.stringify(row.data)]);
      }
      if(!whole||current?.completed)continue;
      if(kind==='orders'){
        const key=keyFor({...row.data,location:row.data.location||location});
        if(known.ids.has(row.id)||known.ids.has(external)||known.numbers.has(key))rowIssue(set,index,'Заказ уже существует или был удалён. Сверьте номер и локацию.');
        known.numbers.add(key);
      }else if(kind==='stock'){
        const key=stockKey({...row.data,location:row.data.location||location});
        if(stockIds.has(row.id)||stockKeys.has(key))rowIssue(set,index,'На складе уже есть этот идентификатор или артикул того же поставщика и места хранения.');
        stockKeys.add(key);
      }
    }
    const size=saved+additions.length;
    if(size>expected||complete&&size!==expected)fail(labels[kind]+'. Число уникальных записей не совпадает с заявленным.');
    if(!current?.completed)pending.push({set,additions,complete});
    summary.push({kind,count:expected,inserted:current?.completed?0:expected,duplicates:current?.completed?expected:0,saved:size});
  }
  return {pending,summary,state,revision};
}

function commit(sqlite,plan,actor){
  const {state,revision,pending}=plan;
  if(!pending.length)return;
  const now=new Date().toISOString();
  const begin=sqlite.prepare('INSERT INTO remobile_imports(id,kind,expected,completed,created_at) VALUES(?,?,?,0,?) ON CONFLICT(id) DO NOTHING');
  const insert=sqlite.prepare('INSERT INTO remobile_legacy(id,run_id,kind,location,external_id,sort_at,search_text,data) VALUES(?,?,?,?,?,?,?,?)');
  const close=sqlite.prepare('UPDATE remobile_imports SET completed=1 WHERE id=?');
  const records=sqlite.prepare('SELECT id,data,location FROM remobile_legacy WHERE run_id=?');
  let changed=false;
  for(const {set,additions,complete} of pending){
    begin.run(set.runId,set.kind,set.expected,now);
    for(const values of additions)insert.run(...values);
    if(!complete)continue;
    if(set.kind==='stock'||set.kind==='orders'){
      const stock=new Set(state.stock.map(p=>p.id));
      for(const row of records.iterate(set.runId)){
        const item=JSON.parse(row.data);
        if(set.kind==='stock'&&!stock.has(row.id)){
          state.stock.push({...item,id:row.id,legacy:true,location:item.location||row.location||'Основной склад'});
          changed=true;
        }
        if(set.kind==='orders'&&/^\d+$/.test(item.number)&&Number(item.number)>=state.nextOrder){
          state.nextOrder=Number(item.number)+1;
          changed=true;
        }
      }
    }
    close.run(set.runId);
  }
  if(actor){
    const summary=pending.map(({set})=>labels[set.kind]+' '+set.expected).join(' · ');
    state.activity.unshift({id:'ev_'+randomUUID(),entityId:'archive',actor,at:now,message:'Импорт LiveSklad · '+summary});
    changed=true;
  }
  if(!changed)return;
  if(revision===null)sqlite.prepare("INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES('real',1,?,?)").run(JSON.stringify(state),now);
  else sqlite.prepare("UPDATE remobile_workspaces SET revision=revision+1,data=?,updated_at=? WHERE id='real'").run(JSON.stringify(state),now);
}

const sessions=new Map(),lifetime=10*60*1000,maxBytes=40000000;
function purge(){
  for(const [key,item] of sessions)if(Date.now()>=item.expires)sessions.delete(key);
}
setInterval(purge,60000).unref();

function readBundle(item){
  let bundle;
  try{bundle=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(item.parts)));}
  catch{fail('Проверьте формат JSON и кодировку UTF-8.');}
  if(bundle?.format!=='remobile-livesklad-v1'||!Array.isArray(bundle.datasets)||!bundle.datasets.length||bundle.datasets.length>3)
    fail('Нужен подготовленный архив remobile-livesklad-v1 с разделами заказов, транзакций или склада.');
  return bundle.datasets;
}

function preview(db,actor,input){
  const {chunk,offset,more}=input;
  if(typeof chunk!=='string'||chunk.length>640000||!chunk||!Number.isSafeInteger(offset)||typeof more!=='boolean')
    fail('Неверные параметры загрузки архива.');
  const bytes=Buffer.from(chunk,'base64');
  if(bytes.toString('base64')!==chunk)fail('Повреждена часть файла.');
  const item=input.ticket?sessions.get(input.ticket):{
    db,actor,ticket:randomUUID(),parts:[],size:0,expires:Date.now()+lifetime,
  };
  if(!item||item.db!==db||item.actor!==actor||item.summary||item.size!==offset)fail('Нарушена последовательность загрузки. Выберите файл заново.');
  if(item.size+bytes.length>maxBytes||item.parts.length>=100)fail('Предел архива — 40 МБ.');
  if(!input.ticket){
    for(const [key,session] of sessions)if(session.db===db&&session.actor===actor)sessions.delete(key);
    if(sessions.size>=4)fail('Завершите другие загрузки и повторите проверку.');
  }
  let held=bytes.length;
  for(const session of sessions.values())held+=session.size;
  if(held>2*maxBytes)fail('Сервер уже проверяет другие файлы. Повторите позже.');
  item.parts.push(bytes);
  item.size+=bytes.length;
  if(more){
    sessions.set(item.ticket,item);
    return {ticket:item.ticket};
  }
  sessions.delete(item.ticket);
  const {summary,revision}=inspect(db.sqlite,readBundle(item),true);
  if(!summary.some(section=>section.inserted))return {summary};
  Object.assign(item,{revision,summary,expires:Date.now()+lifetime});
  sessions.set(item.ticket,item);
  return {summary,ticket:item.ticket};
}

function transaction(sqlite,run){
  sqlite.exec('BEGIN IMMEDIATE');
  try{
    const result=run();
    sqlite.exec('COMMIT');
    return result;
  }catch(error){sqlite.exec('ROLLBACK');throw error;}
}

export async function importBatch(db,input,context){
  const {sqlite}=db;
  if(context===undefined){
    // Internal compatibility for fixtures and archived, unfinished legacy runs.
    return transaction(sqlite,()=>{
      const plan=inspect(sqlite,[input],false);
      commit(sqlite,plan);
      return {saved:plan.summary[0].saved,expected:input.expected,completed:!!input.complete};
    });
  }
  const {mode,actor,beforeCommit}=context;
  if(mode!=='real'||!nonempty(actor))fail('Архив доступен только в рабочей базе авторизованному сотруднику.');
  purge();
  if(input?.phase==='preview')return preview(db,actor,input);
  const item=sessions.get(input?.ticket);
  if(!item||item.db!==db||item.actor!==actor)fail('Выберите архив заново и проверьте его перед загрузкой.');
  sessions.delete(item.ticket);
  if(input.phase==='cancel')return {cancelled:true};
  if(input.phase!=='apply'||!item.summary)fail('Подтвердите проверенный файл.');
  const sets=readBundle(item);
  // No await inside this transaction. Recheck all sets before making any
  // visible, and invalidate a checked file whenever the workspace changed.
  return transaction(sqlite,()=>{
    const plan=inspect(sqlite,sets,true);
    if(item.revision!==plan.revision||!isDeepStrictEqual(item.summary,plan.summary))
      fail('База изменилась. Выберите архив и проверьте его заново.');
    beforeCommit?.();
    commit(sqlite,plan,actor);
    return {summary:plan.summary,completed:true};
  });
}
