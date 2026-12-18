import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {constants,closeSync,fstatSync,lstatSync,openSync,readFileSync} from 'node:fs';
import {dirname,isAbsolute} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {DomainError} from '../server/domain.mjs';
import {importBatch} from '../server/legacy.mjs';
import {ACTIVE,total} from '../public/remobile/shared.js';

const actor='Служебный перенос LiveSklad';
const limit=40_000_000;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
class CutoverError extends Error {}
function requireCheck(ok,message){
  if(!ok)throw new CutoverError(message);
}
function optionsValid({apply,revision,sha256}){
  requireCheck(apply===false?revision===undefined&&sha256===undefined:
    apply===true&&Number.isSafeInteger(revision)&&revision>=0&&typeof sha256==='string'&&/^[a-f0-9]{64}$/.test(sha256),
    'Для записи вместе нужны --apply, --revision и --sha256. Для предпросмотра опустите все три параметра.');
}
export function parseCutoverArgs(args){
  const options={apply:false};
  for(let i=0;i<args.length;i++){
    const flag=args[i];
    if(flag==='--apply'&&!options.apply){options.apply=true;continue;}
    requireCheck(['--db','--archive','--revision','--sha256'].includes(flag)&&!Object.hasOwn(options,flag.slice(2)),
      'Неизвестный или повторный аргумент.');
    const value=args[++i];
    requireCheck(value&&!value.startsWith('--'),'Пропущено значение аргумента.');
    if(flag==='--revision')requireCheck(/^(0|[1-9]\d*)$/.test(value),'Ревизия должна быть целым числом.');
    options[flag.slice(2)]=flag==='--revision'?Number(value):value;
  }
  requireCheck(options.db&&options.archive&&isAbsolute(options.db)&&isAbsolute(options.archive),
    'Укажите абсолютные пути в --db и --archive.');
  optionsValid(options);
  return options;
}

function readPrivateArchive(path){
  const folder=lstatSync(dirname(path));
  const privateMode=stats=>process.platform==='win32'||(stats.uid===process.getuid()&&(stats.mode&0o077)===0);
  requireCheck(folder.isDirectory()&&privateMode(folder),'Архиву требуется собственный закрытый каталог.');
  requireCheck(lstatSync(path).isFile(),'Нужен обычный файл архива.');
  const fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW||0));
  try{
    const file=fstatSync(fd);
    requireCheck(file.isFile()&&file.nlink===1&&privateMode(file),'Проверьте владельца, режим и тип файла архива.');
    requireCheck(file.size>0&&file.size<=limit,'Допустим непустой архив до 40 МБ.');
    return readFileSync(fd);
  }finally{closeSync(fd);}
}

// Only a compact fingerprint of protected CRM data is retained. The importer
// can append stock, increase nextOrder and write one archive event, nothing else.
function inspectState(sqlite){
  const real=sqlite.prepare("SELECT revision,data FROM remobile_workspaces WHERE id='real'").get();
  requireCheck(real&&Number.isSafeInteger(real.revision),'Требуется существующая рабочая база Remobile.');
  const {stock,activity,nextOrder,...rest}=JSON.parse(real.data);
  const archives=sqlite.prepare(`SELECT kind,COUNT(*) n FROM remobile_legacy
    WHERE run_id IN (SELECT id FROM remobile_imports WHERE completed=1) GROUP BY kind`).all();
  const archive={orders:0,stock:0,transactions:0};
  for(const row of archives)if(Object.hasOwn(archive,row.kind))archive[row.kind]=row.n;
  return {revision:real.revision,archive,orders:rest.orders.length,stock:stock.length,
    stockUnits:stock.reduce((n,item)=>n+BigInt(item.quantity),0n).toString(),
    transactions:rest.transactions.length,nextOrder,
    protectedHash:sha(JSON.stringify(rest)),stockHash:sha(JSON.stringify(stock)),activityHash:sha(JSON.stringify(activity))};
}

function review(bytes,summary,nextOrder){
  const sets=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)).datasets;
  const sections=summary.map(({kind,count,inserted,duplicates})=>{
    const report={kind,count,inserted,duplicates};
    const rows=sets.find(set=>set.kind===kind).records.map(row=>row.data);
    if(kind==='orders'){
      const active=rows.filter(o=>ACTIVE.includes(o.status));
      const issued=rows.filter(o=>o.status==='issued');
      if(inserted)for(const o of rows)if(/^\d+$/.test(o.number))nextOrder=Math.max(nextOrder,Number(o.number)+1);
      report.active=active.length;
      report.closed=count-active.length;
      report.unpriced=active.filter(o=>o.priceConfirmed===false).length;
      report.missingPayments=active.filter(o=>!Object.hasOwn(o.sourceFields||{},'Оплачено по заказу')).length;
      report.advances=active.filter(o=>o.paidKopeks>0).length;
      report.advanceKopeks=active.reduce((n,o)=>n+(o.paidKopeks||0),0);
      report.issuedDebtKopeks=issued.reduce((n,o)=>n+total(o)-o.paidKopeks-(o.refundedAfterIssue||0),0);
    }else if(kind==='stock'){
      report.units=rows.reduce((n,o)=>n+BigInt(o.quantity),0n).toString();
      report.costKopeks=rows.reduce((n,o)=>n+BigInt(o.quantity)*BigInt(o.unitCost),0n).toString();
    }else{
      report.incomeKopeks=rows.reduce((n,t)=>n+Math.max(0,t.signedKopeks),0);
      report.expenseKopeks=rows.reduce((n,t)=>n+Math.max(0,-t.signedKopeks),0);
    }
    return report;
  });
  return {sections,nextOrder};
}

async function preview(db,bytes,context){
  let ticket;
  try{
    for(let offset=0;offset<bytes.length;offset+=480000){
      const chunk=bytes.subarray(offset,offset+480000);
      const result=await importBatch(db,{phase:'preview',offset,ticket,chunk:chunk.toString('base64'),
        more:offset+chunk.length<bytes.length},context);
      ticket=result.ticket;
      if(result.summary)return result;
    }
    throw new CutoverError('Не завершена проверка архива.');
  }catch(error){
    if(ticket)await importBatch(db,{phase:'cancel',ticket},context).catch(()=>{});
    throw error;
  }
}
function verifyState(sqlite,before,after,{sections,nextOrder}){
  const added=kind=>sections.find(s=>s.kind===kind)?.inserted||0;
  const stock=sections.find(s=>s.kind==='stock');
  const current=JSON.parse(sqlite.prepare("SELECT data FROM remobile_workspaces WHERE id='real'").get().data);
  return {
    revision:after.revision===before.revision+1,
    protectedData:before.protectedHash===after.protectedHash,
    activity:current.activity[0]?.actor===actor&&sha(JSON.stringify(current.activity.slice(1)))===before.activityHash,
    originalStock:sha(JSON.stringify(current.stock.slice(0,before.stock)))===before.stockHash,
    stock:after.stock===before.stock+added('stock')&&
      BigInt(after.stockUnits)===BigInt(before.stockUnits)+(stock?.inserted?BigInt(stock.units):0n),
    numbering:after.nextOrder===nextOrder,
    archive:Object.keys(before.archive).every(kind=>after.archive[kind]===before.archive[kind]+added(kind)),
  };
}

export async function cutover(sqlite,bytes,{apply=false,revision,sha256}={}){
  optionsValid({apply,revision,sha256});
  requireCheck(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=limit,'Допустим непустой архив до 40 МБ.');
  const checksum=sha(bytes);
  if(apply)requireCheck(sha256===checksum,'Контрольная сумма изменилась. Подготовьте новый предпросмотр.');
  const db={sqlite},context={mode:'real',actor,beforeCommit(){
    const row=sqlite.prepare("SELECT revision FROM remobile_workspaces WHERE id='real'").get();
    requireCheck(row?.revision===revision,'Ревизия изменилась до записи. Повторите предпросмотр.');
  }};
  let ticket,report,before,expected,committed=false;
  try{
    sqlite.exec('BEGIN');
    try{
      requireCheck(sqlite.prepare('PRAGMA quick_check(1)').get().quick_check==='ok','Проверьте целостность базы.');
      before=inspectState(sqlite);
      const result=await preview(db,bytes,context);
      ticket=result.ticket;
      expected=review(bytes,result.summary,before.nextOrder);
      report={status:'preview',sha256:checksum,bytes:bytes.length,revision:before.revision,
        existing:{archive:before.archive,orders:before.orders,stock:before.stock,stockUnits:before.stockUnits,
          transactions:before.transactions},sections:expected.sections};
      sqlite.exec('COMMIT');
    }catch(error){sqlite.exec('ROLLBACK');throw error;}
    if(!ticket)return {...report,status:'unchanged'};
    if(!apply)return report;
    requireCheck(before.revision===revision,'Ревизия изменилась. Повторите предпросмотр.');
    const result=await importBatch(db,{phase:'apply',ticket},context);
    ticket=undefined;
    committed=true;
    requireCheck(result.completed===true,'Не получено подтверждение завершения.');
    // Re-preview only. Never apply the same ticket or the archive a second time.
    sqlite.exec('BEGIN');
    try{
      const after=inspectState(sqlite);
      const replay=await preview(db,bytes,context);
      ticket=replay.ticket;
      const checks=verifyState(sqlite,before,after,expected);
      checks.replay=!ticket&&replay.summary.every(s=>s.inserted===0&&s.duplicates===s.count);
      checks.unchangedAfterReplay=isDeepStrictEqual(after,inspectState(sqlite));
      requireCheck(Object.values(checks).every(Boolean),'Проверьте результат записи.');
      sqlite.exec('COMMIT');
      return {...report,status:'applied',previousRevision:before.revision,revision:after.revision,
        checks,replay:replay.summary.map(({kind,duplicates})=>({kind,duplicates}))};
    }catch(error){sqlite.exec('ROLLBACK');throw error;}
  }catch(error){
    if(committed)return {...report,status:'applied-needs-review',committed:true,
      error:'Запись уже выполнена. Не повторяйте загрузку. Проверьте ревизию, архив и операции после записи.'};
    throw error;
  }finally{
    if(ticket)await importBatch(db,{phase:'cancel',ticket},context).catch(()=>{});
  }
}

export function safeFailure(error){
  if(error instanceof CutoverError||error instanceof DomainError)return {status:'rejected',error:error.message};
  return {status:'error',error:'Проверьте доступ, наличие файлов, версию базы и свободное место. Перед повтором откройте предпросмотр.'};
}

if(import.meta.main){
  let sqlite;
  try{
    const options=parseCutoverArgs(process.argv.slice(2));
    const bytes=readPrivateArchive(options.archive);
    const file=lstatSync(options.db);
    requireCheck(file.isFile()&&file.size>0&&file.nlink===1,'Нужен существующий файл рабочей базы.');
    sqlite=new DatabaseSync(options.db,{readOnly:!options.apply});
    sqlite.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA temp_store=MEMORY');
    if(!options.apply)sqlite.exec('PRAGMA query_only=ON');
    const report=await cutover(sqlite,bytes,options);
    console.log(JSON.stringify(report));
    if(report.status==='applied-needs-review')process.exitCode=2;
  }catch(error){
    console.error(JSON.stringify(safeFailure(error)));
    process.exitCode=1;
  }finally{sqlite?.close();}
}
