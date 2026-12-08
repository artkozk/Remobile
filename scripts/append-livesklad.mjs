import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ACTIVE} from '../public/remobile/shared.js';

const [dbPath,bundlePath,flag]=process.argv.slice(2);
if(!dbPath||!bundlePath||![undefined,'--apply'].includes(flag))throw new Error('Usage: append-livesklad <db> <bundle> [--apply]');
const apply=flag==='--apply';
const incoming=JSON.parse(readFileSync(bundlePath,'utf8'));
const db=new DatabaseSync(dbPath,{readOnly:!apply});
db.exec('PRAGMA busy_timeout=12000');
const norm=v=>String(v??'').normalize('NFKC').toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' ').trim();
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const minute=v=>Number.isFinite(Date.parse(v))?Math.floor(Date.parse(v)/60000):norm(v);
const signature=values=>JSON.stringify(values);
const orderKey=o=>signature([norm(o.location),norm(o.number)]);
const orderTime=o=>signature([norm(o.number),minute(o.createdAt)]);
const txBase=t=>signature([norm(t.location),norm(t.document),minute(t.at),norm(t.method),norm(t.cashbox),t.signedKopeks]);
const txExact=t=>signature([txBase(t),norm(t.category),norm(t.description),norm(t.recipient)]);
const counter=()=>new Map();
const inc=(map,key)=>map.set(key,(map.get(key)||0)+1);
function consume(map,key){
  const count=map.get(key)||0;
  if(count){map.set(key,count-1);return true;}
  return false;
}
const normalizeCode=v=>norm(v).replace(/\.0+$/,'');

function rows(kind){
  return db.prepare('SELECT id,external_id,data FROM remobile_legacy WHERE kind=?').all(kind).map(o=>({
    id:o.id,externalId:o.external_id,record:JSON.parse(o.data),
  }));
}
function plan(state){
  const existingOrders=rows('orders').map(row=>row.record).concat(state.orders);
  const orderKeys=new Set(existingOrders.map(orderKey)),orderTimes=new Set(existingOrders.map(orderTime));
  const orders=[];
  for(const o of incoming.orders){
    if(!norm(o.number)||typeof minute(o.createdAt)!=='number')throw new Error('Order lacks a number or date');
    if(orderKeys.has(orderKey(o))||orderTimes.has(orderTime(o)))continue;
    const id='ls-order-'+digest(['incremental',orderKey(o)]);
    orders.push({...o,id,legacy:true});
    orderKeys.add(orderKey(o));orderTimes.add(orderTime(o));
  }
  const strict=counter(),loose=counter();
  for(const {record} of rows('transactions')){inc(strict,txExact(record));inc(loose,txBase(record));}
  const unmatched=[],transactions=[];
  let exact=0,possible=0;
  for(const t of incoming.transactions){
    if(typeof minute(t.at)!=='number'||!Number.isSafeInteger(t.signedKopeks))throw new Error('Transaction lacks a date or an amount');
    if(consume(strict,txExact(t))){consume(loose,txBase(t));exact++;}
    else unmatched.push(t);
  }
  const occurrences=counter();
  for(const t of unmatched){
    if(consume(loose,txBase(t))){possible++;continue;}
    const key=txExact(t);inc(occurrences,key);
    transactions.push({...t,id:'ls-tx-'+digest(['incremental',key])+'-'+occurrences.get(key),legacy:true});
  }

  const stocks=rows('stock');
  const byCode=new Map(stocks.map(row=>[normalizeCode(row.externalId||row.record.sourceCode),row.record]));
  for(const part of state.stock)if(part.sourceCode||part.externalId)byCode.set(normalizeCode(part.sourceCode||part.externalId),part);
  const identity=new Set(state.stock.map(p=>signature([norm(p.name),norm(p.sku)])));
  const stock=[];
  let quantityDifferences=0;
  for(const p of incoming.stock){
    const code=normalizeCode(p.sourceCode);
    if(!code||!Number.isSafeInteger(p.quantity)||p.quantity<0)throw new Error('Stock row lacks a code or a valid quantity');
    const previous=byCode.get(code);
    if(previous){if(previous.quantity!==p.quantity)quantityDifferences++;continue;}
    if(identity.has(signature([norm(p.name),norm(p.sku)])))continue;
    stock.push({...p,id:'ls-stock-'+code,legacy:true});
    byCode.set(code,p);identity.add(signature([norm(p.name),norm(p.sku)]));
  }
  return {orders,transactions,stock,exact,possible,quantityDifferences};
}
function legacyInfo(kind,record){
  if(kind==='orders')return [record.number,record.updatedAt,record.location,[record.number,record.customer,record.device,record.phone]];
  if(kind==='transactions')return [record.document,record.at,record.location,[record.document,record.description,record.category,record.recipient]];
  return [record.sourceCode,'',record.location,[record.name,record.sku,record.sourceCode,record.category]];
}
function storeImport(kind,records,now){
  if(!records.length)return;
  const runId='ls-append-'+kind+'-'+digest(records.map(r=>r.id)).slice(0,24);
  db.prepare('INSERT INTO remobile_imports(id,kind,expected,completed,created_at) VALUES(?,?,?,1,?)').run(runId,kind,records.length,now);
  const insert=db.prepare('INSERT INTO remobile_legacy(id,run_id,kind,location,external_id,sort_at,search_text,data) VALUES(?,?,?,?,?,?,?,?)');
  for(const record of records){
    const [external,at,location,search]=legacyInfo(kind,record);
    insert.run(record.id,runId,kind,location,external,at,search.join(' ').toLocaleLowerCase('ru-RU'),JSON.stringify(record));
  }
}
try{
  if(apply)db.exec('BEGIN IMMEDIATE');
  const current=db.prepare("SELECT revision,data FROM remobile_workspaces WHERE id='real'").get();
  if(!current)throw new Error('Working workspace missing');
  const state=JSON.parse(current.data),next=plan(state);
  const editable=next.orders.filter(order=>ACTIVE.includes(order.status));
  const summary={
    dryRun:!apply,ordersAdded:next.orders.length,editableOrders:editable.length,
    transactionsAdded:next.transactions.length,matchingTransactions:next.exact,possibleMatchesHeld:next.possible,
    stockAdded:next.stock.length,existingStockDifferencesHeld:next.quantityDifferences,
    importedCreditsKopeks:next.transactions.filter(r=>r.signedKopeks>0).reduce((sum,r)=>sum+r.signedKopeks,0),
    importedDebitsKopeks:-next.transactions.filter(r=>r.signedKopeks<0).reduce((sum,r)=>sum+r.signedKopeks,0),
  };
  if(apply){
    const now=new Date().toISOString();
    for(const kind of ['orders','transactions','stock'])storeImport(kind,next[kind],now);
    if(editable.length||next.stock.length){
      for(const order of editable){
        const {sourceFields,paidKopeks,...rest}=order;
        state.orders.unshift({...rest,legacy:false,importedPaidKopeks:paidKopeks,importSource:'LiveSklad'});
      }
      for(const part of next.stock){
        const {sourceFields,...rest}=part;state.stock.push(rest);
      }
      db.prepare("UPDATE remobile_workspaces SET data=?,revision=revision+1,updated_at=? WHERE id='real' AND revision=?")
        .run(JSON.stringify(state),now,current.revision);
    }
    db.exec('COMMIT');
  }
  console.log(JSON.stringify(summary));
}catch(error){if(apply)db.exec('ROLLBACK');throw error;}
finally{db.close();}
