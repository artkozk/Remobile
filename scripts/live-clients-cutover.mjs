import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {constants,closeSync,fstatSync,lstatSync,openSync,readFileSync} from 'node:fs';
import {dirname,isAbsolute} from 'node:path';
import {handleTransfer} from '../server/transfer.mjs';
import {chunkSize,maxBytes} from '../public/remobile/transfer-data.js';

const actor='Служебный перенос LiveSklad · Клиенты';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const isHash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
class ClientsError extends Error {
  constructor(message,lines=[]){super(message);this.lines=lines;}
}
function check(condition,message){if(!condition)throw new ClientsError(message);}
function validate({apply,revision,sha256,archiveSha256}){
  check(apply===false?[revision,sha256,archiveSha256].every(x=>x===undefined):
    apply===true&&Number.isSafeInteger(revision)&&revision>=0&&isHash(sha256)&&isHash(archiveSha256),
    'Для записи вместе нужны --apply, --revision, --sha256 и --archive-sha256. Для предпросмотра опустите все четыре параметра.');
}
export function parseClientArgs(args){
  const options={apply:false};
  for(let i=0;i<args.length;i++){
    const flag=args[i];
    if(flag==='--apply'&&!options.apply){options.apply=true;continue;}
    const key=flag==='--archive-sha256'?'archiveSha256':flag.slice(2);
    check(['--db','--csv','--revision','--sha256','--archive-sha256'].includes(flag)&&!Object.hasOwn(options,key),
      'Неизвестный или повторный аргумент.');
    const value=args[++i];
    check(value&&!value.startsWith('--'),'Пропущено значение аргумента.');
    if(key==='revision')check(/^(0|[1-9]\d*)$/.test(value),'Ревизия должна быть целым числом.');
    options[key]=key==='revision'?Number(value):value;
  }
  check(options.db&&options.csv&&isAbsolute(options.db)&&isAbsolute(options.csv)&&/\.csv$/i.test(options.csv),
    'Нужны абсолютные пути в --db и --csv. Укажите файл клиентов с расширением .csv.');
  validate(options);
  return options;
}

function readPrivateCsv(path){
  const folder=lstatSync(dirname(path));
  const privateMode=stats=>process.platform==='win32'||(stats.uid===process.getuid()&&(stats.mode&0o077)===0);
  check(folder.isDirectory()&&privateMode(folder),'CSV требуется собственный закрытый каталог.');
  check(lstatSync(path).isFile(),'Нужен обычный файл CSV.');
  const fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW||0));
  try{
    const file=fstatSync(fd);
    check(file.isFile()&&file.nlink===1&&privateMode(file),'Проверьте владельца, режим и тип файла клиентов.');
    check(file.size>0&&file.size<=maxBytes,'Допустим непустой CSV до 32 МиБ.');
    return readFileSync(fd);
  }finally{closeSync(fd);}
}

// Include unfinished runs and the contents of every row. Count and max(rowid)
// alone cannot detect an in-place correction or a changed completion flag.
function archiveState(sqlite){
  const hash=createHash('sha256');
  let imports=0,records=0;
  for(const row of sqlite.prepare('SELECT * FROM remobile_imports ORDER BY id').iterate()){
    hash.update(JSON.stringify(row)+'\n');imports++;
  }
  hash.update('\n');
  for(const row of sqlite.prepare('SELECT * FROM remobile_legacy ORDER BY id').iterate()){
    hash.update(JSON.stringify(row)+'\n');records++;
  }
  return {archiveSha256:hash.digest('hex'),imports,records};
}
function workspace(sqlite){
  const row=sqlite.prepare("SELECT revision,data FROM remobile_workspaces WHERE id='real'").get();
  check(row&&Number.isSafeInteger(row.revision),'Требуется существующая рабочая база Remobile.');
  const {clients=[],activity,...rest}=JSON.parse(row.data);
  return {clients,activity,revision:row.revision,dataHash:sha(row.data),protectedHash:sha(JSON.stringify(rest))};
}

// The transfer handler calls hydrateLegacy with the same all().results shape
// as the self-hosted database adapter. Opening a live DB must not run migrations.
const adapters=new WeakMap();
function transferDb(sqlite){
  if(!adapters.has(sqlite))adapters.set(sqlite,{
    sqlite,prepare(sql){return {async all(){return {results:sqlite.prepare(sql).all()};}};},
  });
  return adapters.get(sqlite);
}
async function transfer(sqlite,phase,{ticket,body,offset=0,more=false,beforeCommit}){
  const request=new Request('https://remobile.invalid/api/transfer/'+phase+'?kind=clients&offset='+offset+'&more='+Number(more),{
    method:'POST',headers:ticket?{'x-transfer-id':ticket}:{},body,
  });
  const response=await handleTransfer({db:transferDb(sqlite),mode:'real',actor,request,beforeCommit});
  const result=await response.json();
  if(!response.ok){
    // A transfer response can include CSV examples. Never forward the body.
    const line=/^(?:Строка |Начиная со строки )(\d+)\b/.exec(result.error);
    if(phase==='apply')throw new ClientsError('Запись клиентов не подтверждена. Проверьте состояние базы через предпросмотр.');
    throw new ClientsError('Проверьте формат CSV клиентов, кодировку UTF-8, заголовок и ограничения размера.',line?[Number(line[1])]:[]);
  }
  return result;
}
async function preview(sqlite,bytes){
  let ticket;
  for(let offset=0;offset<bytes.length;offset+=chunkSize){
    const body=bytes.subarray(offset,offset+chunkSize),more=offset+body.length<bytes.length;
    const result=await transfer(sqlite,'preview',{ticket,body,offset,more});
    if(!more)return result;
    ticket=result.ticket;
    check(ticket,'Сервер не подтвердил часть CSV.');
  }
}
function counters({count,inserted,duplicates,errors,issues}){
  const lines=error=>issues.filter(issue=>!!issue.error===error).map(issue=>issue.line);
  const errorLines=lines(true),duplicateLines=lines(false);
  return {count,inserted,duplicates,errors,errorLines,duplicateLines,issuesTruncated:errors+duplicates>issues.length};
}
async function inspect(sqlite,bytes){
  sqlite.exec('BEGIN');
  try{
    const state=workspace(sqlite);
    const archive=archiveState(sqlite);
    const result=await preview(sqlite,bytes);
    sqlite.exec('COMMIT');
    return {state,archive,result};
  }catch(error){sqlite.exec('ROLLBACK');throw error;}
}

export async function clientsCutover(sqlite,bytes,{apply=false,revision,sha256,archiveSha256}={}){
  validate({apply,revision,sha256,archiveSha256});
  check(Buffer.isBuffer(bytes)&&bytes.length&&bytes.length<=maxBytes,'Допустим непустой CSV до 32 МиБ.');
  const checksum=sha(bytes);
  if(apply)check(checksum===sha256,'Контрольная сумма CSV изменилась. Повторите предпросмотр.');
  check(sqlite.prepare('PRAGMA quick_check(1)').get().quick_check==='ok','Проверьте целостность базы.');
  const {state:before,archive,result}=await inspect(sqlite,bytes);
  const report={sha256:checksum,bytes:bytes.length,revision:before.revision,...archive,
    existingClients:before.clients.length,...counters(result)};
  if(apply)check(archive.archiveSha256===archiveSha256,'Архив изменился. Повторите предпросмотр.');
  if(result.errors)return {...report,status:'rejected',error:'Проверьте проблемные строки CSV. Ничего не добавлено.'};
  if(!result.inserted)return {...report,status:'unchanged'};
  check(result.ticket,'Сервер не подтвердил результат проверки.');
  if(!apply)return {...report,status:'preview'};
  check(before.revision===revision,'Ревизия изменилась. Повторите предпросмотр.');
  // The hook runs synchronously under BEGIN IMMEDIATE in handleTransfer.
  const saved=await transfer(sqlite,'apply',{ticket:result.ticket,beforeCommit(){
    const current=workspace(sqlite);
    check(current.revision===revision&&current.dataHash===before.dataHash&&archiveState(sqlite).archiveSha256===archiveSha256,
      'Состояние изменилось перед записью.');
  }});
  try{
    const {state:after,archive:finalArchive,result:replay}=await inspect(sqlite,bytes);
    const checks={
      revision:saved.revision===revision+1&&after.revision===saved.revision,
      archive:archiveSha256===finalArchive.archiveSha256,
      protectedData:before.protectedHash===after.protectedHash,
      originalClients:JSON.stringify(before.clients)===JSON.stringify(after.clients.slice(result.inserted)),
      clients:saved.inserted===result.inserted&&after.clients.length===before.clients.length+result.inserted,
      activity:after.activity[0]?.actor===actor&&after.activity[0]?.entityId==='clients'&&
        JSON.stringify(after.activity.slice(1))===JSON.stringify(before.activity),
      replay:!replay.ticket&&!replay.errors&&!replay.inserted&&replay.duplicates===result.count&&replay.count===result.count,
    };
    check(Object.values(checks).every(Boolean),'Проверьте результат переноса.');
    return {...report,status:'applied',previousRevision:revision,revision:after.revision,checks,replayDuplicates:replay.duplicates};
  }catch{
    return {...report,status:'applied-needs-review',committed:true,
      error:'Запись уже выполнена. Не повторяйте загрузку. Проверьте архив и состояние базы.'};
  }
}
export function safeClientFailure(error){
  if(error instanceof ClientsError)return {status:'rejected',error:error.message,errorLines:error.lines};
  return {status:'error',error:'Проверьте доступ, наличие файлов, версию базы и свободное место. Сначала повторите предпросмотр.'};
}

if(import.meta.main){
  let sqlite;
  try{
    const options=parseClientArgs(process.argv.slice(2));
    const bytes=readPrivateCsv(options.csv);
    const file=lstatSync(options.db);
    check(file.isFile()&&file.size>0&&file.nlink===1,'Нужен существующий файл рабочей базы.');
    sqlite=new DatabaseSync(options.db,{readOnly:!options.apply});
    sqlite.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA temp_store=MEMORY');
    if(!options.apply)sqlite.exec('PRAGMA query_only=ON');
    const report=await clientsCutover(sqlite,bytes,options);
    console.log(JSON.stringify(report));
    if(report.status==='rejected')process.exitCode=1;
    if(report.status==='applied-needs-review')process.exitCode=2;
  }catch(error){
    console.error(JSON.stringify(safeClientFailure(error)));
    process.exitCode=1;
  }finally{sqlite?.close();}
}
