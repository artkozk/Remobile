// Offline, owner-operated reconciliation of complete LiveSklad snapshots.
// No web endpoint, migrations, session, opening balances or cash postings.
import {createHash,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {constants,closeSync,fstatSync,lstatSync,openSync,readFileSync} from 'node:fs';
import {dirname,isAbsolute} from 'node:path';
import {isDeepStrictEqual as equal} from 'node:util';
import {validateBatch} from '../server/legacy-import.mjs';
import {ACTIVE,total} from '../public/remobile/shared.js';
import {projectHistory} from '../public/remobile/finance-history.js';

const limit=40_000_000;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const isHash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
class RefreshError extends Error {}
function check(ok,message){if(!ok)throw new RefreshError(message);}
function validateOptions({apply,revision,sha256,archiveSha256,workspaceSha256}){
  const hashes=[sha256,archiveSha256,workspaceSha256];
  check(apply===false?revision===undefined&&hashes.every(h=>h===undefined):
    apply===true&&Number.isSafeInteger(revision)&&revision>=0&&hashes.every(isHash),
    'Для записи укажите вместе --apply, --revision, --sha256, --archive-sha256 и --workspace-sha256.');
}
export function parseRefreshArgs(args){
  const options={apply:false};
  const flags={'--db':'db','--archive':'archive','--revision':'revision','--sha256':'sha256',
    '--archive-sha256':'archiveSha256','--workspace-sha256':'workspaceSha256'};
  for(let i=0;i<args.length;i++){
    const flag=args[i];
    if(flag==='--apply'&&!options.apply){options.apply=true;continue;}
    check(Object.hasOwn(flags,flag)&&!Object.hasOwn(options,flags[flag]),'Неизвестный или повторный аргумент.');
    const key=flags[flag],value=args[++i];
    check(value&&!value.startsWith('--'),'Пропущено значение аргумента.');
    if(key==='revision')check(/^(0|[1-9]\d*)$/.test(value),'Проверьте номер ревизии.');
    options[key]=key==='revision'?Number(value):value;
  }
  check(options.db&&options.archive&&isAbsolute(options.db)&&isAbsolute(options.archive),
    'Нужны абсолютные пути в --db и --archive.');
  validateOptions(options);
  return options;
}

function readArchive(path){
  const folder=lstatSync(dirname(path));
  const privateMode=stats=>process.platform==='win32'||(stats.uid===process.getuid()&&(stats.mode&0o077)===0);
  check(folder.isDirectory()&&privateMode(folder),'Архиву требуется отдельный закрытый каталог.');
  check(lstatSync(path).isFile(),'Нужен обычный файл архива.');
  const fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW||0));
  try{
    const file=fstatSync(fd);
    check(file.isFile()&&file.nlink===1&&privateMode(file),'Проверьте тип, владельца и права доступа к архиву.');
    check(file.size>0&&file.size<=limit,'Допустим непустой архив до 40 МБ.');
    return readFileSync(fd);
  }finally{closeSync(fd);}
}

// Same compact, sorted-key JSON as prepare_livesklad.stringify for the
// converter's strings, booleans, nulls and integer amounts. Keep records
// ordered by their ASCII IDs, independently of locale and insertion order.
function canonical(value){
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  if(value!==null&&typeof value==='object'){
    return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  }
  return JSON.stringify(value);
}
const prefix=kind=>'ls-'+kind+'-';
function runId(kind,rows){
  const hash=createHash('sha256').update('[');
  for(const [i,row] of rows.entries()){
    if(i)hash.update(',');
    hash.update(canonical(row));
  }
  return prefix(kind)+hash.update(']').digest('hex');
}
const folded=value=>String(value??'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
const crmKey=(...values)=>JSON.stringify(values.map(v=>folded(String(v??'').normalize('NFKC'))));
const orderKey=o=>crmKey(o.location,o.number);
const stockKey=p=>crmKey(p.location||'Основной склад',p.sku,p.supplier||'Ручное поступление');
function baseId(kind,row){
  const identity=[kind,folded(row.location),folded(row.externalId)],item=row.data;
  if(kind==='transactions')identity.push(row.sortAt,item.signedKopeks,folded(item.cashbox),folded(item.method));
  return prefix(kind)+sha(canonical(identity));
}
function validateSet(set){
  // Only the offline refresh accepts explicitly reviewed lost payments.
  // Recheck the same invariants for the incoming, persisted and replayed rows.
  try{validateBatch(set,true,true);}
  catch{throw new RefreshError('Раздел не прошёл штатную проверку Remobile. Сверьте его в конвертере.');}
  const {kind,records}=set;
  let previous='';
  for(const row of records){
    const o=row.data;
    const external=kind==='orders'?o.number:kind==='stock'?o.sourceCode:o.document;
    const sortAt=kind==='orders'?o.createdAt:kind==='stock'?'':o.at;
    check(row.id>previous&&row.id.startsWith(prefix(kind))&&isHash(row.id.slice(prefix(kind).length))&&
      typeof row.externalId==='string'&&row.externalId===external&&row.location===o.location&&typeof row.location==='string'&&
      row.sortAt===sortAt&&typeof row.searchText==='string'&&row.searchText===row.searchText.toLowerCase()&&
      o.sourceFields&&Object.values(o.sourceFields).every(value=>typeof value==='string'),
      'Проверьте исходные поля, порядок, уникальность и ключи конвертера.');
    previous=row.id;
    if(kind!=='transactions')check(row.id===baseId(kind,row),'Идентификатор не соответствует локации и номеру или коду.');
    if(kind==='orders'){
      check(o.sourceFields['Номер заказа']===o.number&&o.sourceFields['Имя']===o.customer&&
        (o.sourceFields['Телефон']||'')===o.phone&&Number.isSafeInteger(o.paidKopeks)&&
        !o.parts.length&&!o.notes.length&&!o.workLines?.length&&!o.refundedAfterIssue&&
        o.paymentDeferred===(o.status==='issued'&&total(o)>o.paidKopeks),
        'Сверьте поля заказа, оплату и долг с конвертером.');
    }
    if(kind==='stock')check(o.sourceCode&&o.sourceFields['Код']===o.sourceCode,'Проверьте код складской позиции.');
  }
  check(runId(kind,records)===set.runId,'Содержимое партии не соответствует её контрольной сумме.');
}
export function decode(bytes){
  let bundle;
  try{bundle=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}
  catch{throw new RefreshError('Проверьте формат JSON и кодировку UTF-8.');}
  const sets=bundle?.datasets;
  check(bundle?.format==='remobile-livesklad-v1'&&Array.isArray(sets)&&sets.length>=1&&sets.length<=3,
    'Требуется полный срез в формате remobile-livesklad-v1.');
  const kinds=new Set();
  for(const set of sets){
    validateSet(set);
    check(!kinds.has(set.kind),'Раздел повторяется.');
    kinds.add(set.kind);
  }
  return sets;
}

export function snapshot(sqlite){
  const workspace=sqlite.prepare("SELECT * FROM remobile_workspaces WHERE id='real'").get();
  check(workspace&&Number.isSafeInteger(workspace.revision)&&workspace.revision>=0,'Нужна существующая рабочая база Remobile.');
  const state=JSON.parse(workspace.data);
  check(Number.isSafeInteger(state.nextOrder)&&['orders','stock','transactions','activity','movements'].every(k=>Array.isArray(state[k])),
    'Проверьте версию рабочего пространства.');
  const hash=createHash('sha256');
  const imports=new Map(),rows=new Map();
  for(const row of sqlite.prepare('SELECT * FROM remobile_imports ORDER BY id').iterate()){
    check(row.completed===1,'Есть незавершённый импорт. Сначала разберите его отдельно.');
    hash.update(JSON.stringify(row)+'\n');
    imports.set(row.id,{...row,records:[]});
  }
  hash.update('\n');
  for(const row of sqlite.prepare('SELECT * FROM remobile_legacy ORDER BY id').iterate()){
    const run=imports.get(row.run_id);
    check(run&&run.kind===row.kind,'Нарушена связь записей с партиями.');
    hash.update(JSON.stringify(row)+'\n');
    rows.set(row.id,row);
    run.records.push(row);
  }
  for(const run of imports.values())check(run.records.length===run.expected,'Не сходится число записей прежней партии.');
  return {workspace,state,imports,rows,revision:workspace.revision,workspaceSha256:sha(JSON.stringify(workspace)),
    archiveSha256:hash.digest('hex')};
}
function fromDb(row){
  return {id:row.id,externalId:row.external_id,location:row.location,sortAt:row.sort_at,searchText:row.search_text,data:JSON.parse(row.data)};
}
export const workingStock=row=>({...row.data,legacy:true,location:row.location||'Основной склад'});
function totals(kind,rows){
  if(kind==='orders'){
    let active=0,advances=0,advanceKopeks=0,issuedDebts=0,issuedDebtKopeks=0,unpriced=0,missingPayments=0;
    let unallocatedPayments=0,unallocatedKopeks=0;
    for(const {data:o} of rows){
      if(o.archivedUnallocatedPayment===true){unallocatedPayments++;unallocatedKopeks+=o.paidKopeks;}
      if(ACTIVE.includes(o.status)){
        active++;
        if(!o.priceConfirmed)unpriced++;
        if(!Object.hasOwn(o.sourceFields,'Оплачено по заказу'))missingPayments++;
        if(o.paidKopeks>0){advances++;advanceKopeks+=o.paidKopeks;}
      }else if(o.status==='issued'){
        const due=total(o)-o.paidKopeks-(o.refundedAfterIssue||0);
        if(due>0){issuedDebts++;issuedDebtKopeks+=due;}
      }
    }
    return {active,closed:rows.length-active,advances,advanceKopeks,issuedDebts,issuedDebtKopeks,unpriced,missingPayments,
      unallocatedPayments,unallocatedKopeks};
  }
  if(kind==='stock'){
    let units=0n,cost=0n;
    for(const {data:p} of rows){units+=BigInt(p.quantity);cost+=BigInt(p.quantity)*BigInt(p.unitCost);}
    return {units:String(units),costKopeks:String(cost)};
  }
  let incomeKopeks=0,expenseKopeks=0;
  for(const {data:t} of rows){
    if(t.signedKopeks>0)incomeKopeks+=t.signedKopeks;
    else expenseKopeks-=t.signedKopeks;
  }
  return {incomeKopeks,expenseKopeks};
}

// The same account mapping and Moscow dates as the finance UI. These numbers
// include internal transfers. They are never used as an opening balance.
function ledgerReview(records,added){
  const bucket=()=>({count:0,incomeKopeks:0,expenseKopeks:0,transfers:0});
  const group=()=>({cash:bucket(),bank:bucket(),other:bucket()});
  const all=group(),inserted=group(),lastDay=group(),ids=new Set(added.map(r=>r.id));
  const history=projectHistory(records.map(({id,data:{at,method,category,signedKopeks}})=>
    ({id,at,method,category,signedKopeks})));
  const day=history[0]?.day||'';
  function count(group,t){
    const row=group[t.account];
    row.count++;
    if(t.kind==='transfer')row.transfers++;
    const key=t.direction==='in'?'incomeKopeks':'expenseKopeks';
    row[key]+=t.amount;
    check(Number.isSafeInteger(row[key]),'Превышена точность итогов по способу оплаты.');
  }
  for(const entry of history){
    count(all,entry);
    if(ids.has(entry.id))count(inserted,entry);
    if(entry.day===day)count(lastDay,entry);
  }
  return {all,inserted,day,lastDay};
}

export function inspectSection(before,set){
  const {kind,records}=set;
  const {state}=before;
  const runs=[...before.imports.values()].filter(r=>r.kind===kind);
  check(runs.length>0,'Для первичного переноса раздела используйте live-cutover.mjs.');
  const old=new Map();
  for(const run of runs){
    const previous=run.records.map(fromDb);
    validateSet({kind,runId:run.id,expected:run.expected,records:previous});
    for(const row of previous)old.set(row.id,row);
  }
  const incoming=new Map(records.map(row=>[row.id,row]));
  const conflicts={};
  function block(reason){conflicts[reason]=(conflicts[reason]||0)+1;}
  for(const id of old.keys())if(!incoming.has(id))block('missing');

  const additions=[],updates=new Map();
  const report={kind,previousRuns:runs.length,previous:old.size,count:records.length,
    before:totals(kind,[...old.values()]),after:totals(kind,records),conflicts};
  for(const row of records){
    const stored=old.get(row.id);
    if(!stored){
      if(before.rows.has(row.id))block('duplicateId');
      additions.push(row);
    }else if(!equal(stored,row))updates.set(row.id,row);
  }
  Object.assign(report,{inserted:additions.length,changed:updates.size,unchanged:records.length-additions.length-updates.size});
  const changes=[...updates.values(),...additions];

  if(kind==='orders'){
    const local=[...state.orders,...(state.deletedOrders||[])];
    const touched=new Set(local.flatMap(o=>[o.id,o.externalId]).filter(Boolean));
    for(const row of [...state.transactions,...state.movements])if(row.orderId)touched.add(row.orderId);
    for(const purchase of state.purchases||[])for(const line of purchase.lines)if(line.orderId)touched.add(line.orderId);
    const localKeys=new Set(local.map(orderKey));
    const numbers=new Set();
    Object.assign(report,{statusChanges:0,priceChanges:0,paymentChanges:0,paymentDecreases:0,reopened:0,localOverrides:0});
    for(const row of records){
      const o=row.data,key=orderKey(o),prior=old.get(row.id)?.data;
      if(numbers.has(key))block('duplicateNumber');
      numbers.add(key);
      const localMatch=touched.has(row.id)||touched.has(row.externalId)||localKeys.has(key);
      if(prior&&!updates.has(row.id)){
        if(localMatch)report.localOverrides++;
        continue;
      }
      if(localMatch)block('localOrder');
      if(!prior)continue;
      // The portal's identity digest binds exactly these fields. Never
      // automatically transfer a repair or customer access to another person.
      if(['id','number','createdAt','customer','phone','location'].some(k=>prior[k]!==o[k]))block('identity');
      if(prior.status!==o.status)report.statusChanges++;
      if(prior.agreedKopeks!==o.agreedKopeks)report.priceChanges++;
      if(prior.paidKopeks!==o.paidKopeks)report.paymentChanges++;
      if(prior.paidKopeks>o.paidKopeks)report.paymentDecreases++;
      if(prior.paidKopeks>0&&!Object.hasOwn(o.sourceFields,'Оплачено по заказу'))block('lostPaymentField');
      if(!ACTIVE.includes(prior.status)&&ACTIVE.includes(o.status))report.reopened++;
    }
  }else if(kind==='transactions'){
    // A changed key can resemble a new transfer. Require EVERY old key and
    // all its contents first. A collision group is accepted only verbatim.
    if(updates.size)conflicts.changedTransaction=updates.size;
    const keys=new Map();
    for(const row of records){
      const key=baseId(kind,row);
      keys.set(key,(keys.get(key)||0)+1);
    }
    for(const row of additions){
      const key=baseId(kind,row);
      if(row.id!==key||keys.get(key)!==1)block('ambiguousTransaction');
    }
    report.addedTotals=totals(kind,additions);
    report.ledger=ledgerReview(records,additions);
  }else{
    const live=new Map(state.stock.map(p=>[p.id,p]));
    const other=state.stock.filter(p=>!old.has(p.id));
    report.localOverrides=0;
    for(const row of old.values())if(!equal(live.get(row.id),workingStock(row)))report.localOverrides++;
    const keys=new Set(other.map(stockKey));
    if(changes.length){
      if(live.size!==state.stock.length)block('localStockDuplicate');
      if(state.movements.length)block('localMovements');
      if(state.orders.some(o=>o.parts?.some(p=>p.status==='reserved'||p.status==='needs-stock')))block('localReservations');
      if(report.localOverrides)conflicts.localStock=report.localOverrides;
    }
    for(const row of records){
      const key=stockKey(workingStock(row));
      if(keys.has(key)||(!old.has(row.id)&&live.has(row.id)))block('duplicateStock');
      keys.add(key);
    }
  }

  // Keep the original grouping of old rows. Only the digest of a run with
  // changed contents and its row references are replaced. No row is deleted.
  const batches=[];
  if(!Object.keys(conflicts).length){
    for(const run of runs){
      if(!run.records.some(r=>updates.has(r.id)))continue;
      const revised=run.records.map(r=>incoming.get(r.id));
      batches.push({prior:run.id,id:runId(kind,revised),records:revised});
    }
    if(additions.length)batches.push({id:runId(kind,additions),records:additions});
    for(const batch of batches){
      check(!before.imports.has(batch.id),'Пересечение идентификаторов партий.');
      validateSet({kind,runId:batch.id,records:batch.records,expected:batch.records.length});
    }
  }
  return {kind,batches,report,updates,additions};
}

function commit(sqlite,before,plans){
  const now=new Date().toISOString();
  const state=structuredClone(before.state);
  const names={orders:'Заказы',stock:'Склад',transactions:'История касс'};
  const start=sqlite.prepare('INSERT INTO remobile_imports(id,kind,expected,completed,created_at) VALUES(?,?,?,1,?)');
  const rekey=sqlite.prepare('UPDATE remobile_imports SET id=? WHERE id=? AND kind=? AND completed=1');
  const relink=sqlite.prepare('UPDATE remobile_legacy SET run_id=? WHERE run_id=? AND kind=?');
  const change=sqlite.prepare('UPDATE remobile_legacy SET location=?,external_id=?,sort_at=?,search_text=?,data=? WHERE id=? AND kind=? AND run_id=?');
  const insert=sqlite.prepare('INSERT INTO remobile_legacy(location,external_id,sort_at,search_text,data,id,kind,run_id) VALUES(?,?,?,?,?,?,?,?)');
  const expectedRuns=new Map(before.imports);
  const expectedRows=new Map(before.rows);
  const touched=[];
  for(const {kind,batches,report,updates,additions} of plans){
    if(!batches.length)continue;
    touched.push(names[kind]+' +'+report.inserted+' / '+report.changed);
    for(const batch of batches){
      const {id,prior,records}=batch;
      const expected=records.length;
      const run={id,kind,expected,completed:1,created_at:now};
      if(prior){
        run.created_at=before.imports.get(prior).created_at;
        check(rekey.run(id,prior,kind).changes===1&&relink.run(id,prior,kind).changes===expected,
          'Не подтверждён состав обновляемой партии.');
        expectedRuns.delete(prior);
      }else check(start.run(id,kind,expected,now).changes===1,'Не удалось создать партию.');
      expectedRuns.set(id,run);
      for(const row of records){
        if(prior&&!updates.has(row.id)){
          expectedRows.set(row.id,{...before.rows.get(row.id),run_id:id});
          continue;
        }
        const data=JSON.stringify(row.data);
        const args=[row.location,row.externalId,row.sortAt,row.searchText,data,row.id,kind,id];
        check((prior?change:insert).run(...args).changes===1,'Не подтверждена запись строки архива.');
        expectedRows.set(row.id,{id:row.id,run_id:id,kind,location:row.location,external_id:row.externalId,
          sort_at:row.sortAt,search_text:row.searchText,data});
      }
    }
    if(kind==='orders'){
      for(const {data:o} of additions)if(/^\d+$/.test(o.number))state.nextOrder=Math.max(state.nextOrder,Number(o.number)+1);
    }else if(kind==='stock'){
      state.stock=state.stock.map(item=>updates.has(item.id)?workingStock(updates.get(item.id)):item);
      for(const row of additions)state.stock.push(workingStock(row));
    }
  }
  state.activity.unshift({id:'ev_'+randomUUID(),actor:'Служебное обновление LiveSklad',entityId:'archive',at:now,
    message:'Полная сверка LiveSklad · добавлено / изменено · '+touched.join(' · ')});
  const data=JSON.stringify(state);
  const result=sqlite.prepare("UPDATE remobile_workspaces SET revision=revision+1,data=?,updated_at=? WHERE id='real' AND revision=?")
    .run(data,now,before.revision);
  check(result.changes===1,'Ревизия изменилась во время записи.');
  // Check all stored columns, including unselected sections, before COMMIT.
  // This catches unexpected triggers, silent ignores and incomplete writes.
  const after=snapshot(sqlite);
  check(after.revision===before.revision+1&&after.workspace.data===data&&after.workspace.updated_at===now,
    'Контрольная проверка рабочего пространства не пройдена.');
  const protectedFields=s=>Object.fromEntries(Object.entries(s).filter(([k])=>!['stock','nextOrder','activity'].includes(k)));
  const stockPlan=plans.find(p=>p.kind==='stock');
  const expectedStock=before.state.stock.map(p=>stockPlan?.updates.has(p.id)?workingStock(stockPlan.updates.get(p.id)):p);
  for(const row of stockPlan?.additions||[])expectedStock.push(workingStock(row));
  check(equal(protectedFields(before.state),protectedFields(after.state))&&equal(after.state.stock,expectedStock)&&
    equal(before.state.activity,after.state.activity.slice(1))&&after.state.nextOrder>=before.state.nextOrder,
    'Изменились защищённые рабочие данные.');
  check(expectedRuns.size===after.imports.size&&expectedRows.size===after.rows.size,'Нарушена численность архива.');
  for(const [id,run] of expectedRuns){
    const saved=after.imports.get(id);
    check(saved&&['kind','expected','completed','created_at'].every(k=>saved[k]===run[k]),'Изменены параметры партии.');
  }
  for(const [id,row] of expectedRows){
    const saved=after.rows.get(id);
    check(saved&&equal({...row},{...saved}),'Контрольная проверка данных архива не пройдена.');
  }
  check(!sqlite.prepare('PRAGMA foreign_key_check').get()&&sqlite.prepare('PRAGMA quick_check(1)').get().quick_check==='ok',
    'Проверьте целостность SQLite.');
  return after;
}

export function refresh(sqlite,bytes,options={}){
  const {apply=false,revision,sha256,archiveSha256,workspaceSha256}=options;
  validateOptions({apply,revision,sha256,archiveSha256,workspaceSha256});
  check(Buffer.isBuffer(bytes)&&bytes.length&&bytes.length<=limit,'Допустим непустой архив до 40 МБ.');
  const checksum=sha(bytes);
  if(apply)check(checksum===sha256,'Контрольная сумма файла изменилась.');
  const sets=decode(bytes);
  sqlite.exec(apply?'BEGIN IMMEDIATE':'BEGIN');
  try{
    check(sqlite.prepare('PRAGMA quick_check(1)').get().quick_check==='ok','Проверьте целостность SQLite.');
    const before=snapshot(sqlite);
    const plans=sets.map(set=>inspectSection(before,set));
    const report={status:'preview',sha256:checksum,bytes:bytes.length,revision:before.revision,
      archiveSha256:before.archiveSha256,workspaceSha256:before.workspaceSha256,sections:plans.map(p=>p.report)};
    if(plans.some(p=>Object.keys(p.report.conflicts).length)){
      report.status='rejected';
      report.error='Есть конфликты. Сверьте полный срез с исходными документами. Ничего не записано.';
    }else if(!plans.some(p=>p.batches.length)){
      report.status='unchanged';
    }else if(apply){
      check(before.revision===revision&&before.workspaceSha256===workspaceSha256&&before.archiveSha256===archiveSha256,
        'Рабочая база или архив изменились. Повторите предпросмотр.');
      const after=commit(sqlite,before,plans);
      for(const set of sets){
        const replay=inspectSection(after,set);
        check(!replay.batches.length&&!Object.keys(replay.report.conflicts).length&&replay.report.unchanged===set.expected,
          'Контрольный повтор не подтвердил полное совпадение.');
      }
      Object.assign(report,{status:'applied',previousRevision:before.revision,revision:after.revision,
        archiveSha256:after.archiveSha256,workspaceSha256:after.workspaceSha256,verified:true});
    }
    sqlite.exec('COMMIT');
    return report;
  }catch(error){sqlite.exec('ROLLBACK');throw error;}
}

export function safeRefreshFailure(error){
  if(error instanceof RefreshError)return {status:'rejected',error:error.message};
  return {status:'error',error:'Проверьте файлы, доступ, версию базы и свободное место. Сначала повторите предпросмотр.'};
}

if(import.meta.main){
  let sqlite;
  try{
    const options=parseRefreshArgs(process.argv.slice(2));
    const bytes=readArchive(options.archive);
    const file=lstatSync(options.db);
    check(file.isFile()&&file.size>0&&file.nlink===1,'Нужен существующий файл рабочей базы.');
    sqlite=new DatabaseSync(options.db,{readOnly:!options.apply});
    sqlite.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA temp_store=MEMORY');
    if(!options.apply)sqlite.exec('PRAGMA query_only=ON');
    const report=refresh(sqlite,bytes,options);
    console.log(JSON.stringify(report));
    if(report.status==='rejected')process.exitCode=1;
  }catch(error){
    console.error(JSON.stringify(safeRefreshFailure(error)));
    process.exitCode=1;
  }finally{sqlite?.close();}
}
