import {randomUUID} from 'node:crypto';
import {json} from './http.mjs';
import {hydrateLegacy} from './legacy.mjs';
import {exportCSV,prepareRows,addRows,TransferError} from './transfer-rows.mjs';
import {chunkSize,maxBytes,transfers} from '../public/remobile/transfer-data.js';

const sessions=new Map();
const ttl=10*60*1000;
const expired=()=>new TransferError('Срок проверки истёк. Проверьте файл ещё раз.',409);
const changed=()=>new TransferError('База изменилась. Проверьте файл ещё раз.',409);
function purge(){
  for(const [ticket,item] of sessions)if(item.expires<=Date.now())sessions.delete(ticket);
}
setInterval(purge,60000).unref();

function readWorkspace(db,mode){
  const row=db.sqlite.prepare('SELECT revision,data FROM remobile_workspaces WHERE id=?').get(mode);
  if(!row)throw new TransferError('Откройте базу перед обменом данными.',409);
  return {state:JSON.parse(row.data),revision:row.revision};
}
function archiveStamp(db,mode){
  if(mode==='demo')return '';
  // Closing an archived batch does not necessarily advance the workspace revision.
  const row=db.sqlite.prepare("SELECT COUNT(*) AS n,MAX(rowid) AS last FROM remobile_legacy WHERE kind='orders' AND run_id IN (SELECT id FROM remobile_imports WHERE completed=1)").get();
  return JSON.stringify(row);
}
async function withArchive(db,mode,kind,current){
  if(mode==='demo'||!['orders','clients'].includes(kind))return current.state;
  const copy={...current.state,orders:structuredClone(current.state.orders)};
  return (await hydrateLegacy(db,{state:copy})).state;
}
async function download(db,mode,kind,action){
  const source=action==='export'?await withArchive(db,mode,kind,readWorkspace(db,mode)):null;
  const {count,csv}=exportCSV(kind,source);
  const filename='Remobile-'+mode+'-'+kind+'-'+action+'.csv';
  return new Response(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="'+filename+'"',
    'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Transfer-Count':String(count)}});
}
async function readChunk(request){
  const reader=request.body?.getReader();
  if(!reader)throw new TransferError('Выберите непустой файл.');
  const parts=[];
  let size=0;
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>chunkSize){
      await reader.cancel();
      throw new TransferError('Часть файла превышает 768 КБ.',413);
    }
    parts.push(value);
  }
  if(!size)throw new TransferError('Выберите непустой файл.');
  return Buffer.concat(parts);
}
function getSession({db,mode,actor,kind,request},phase){
  purge();
  const ticket=request.headers.get('x-transfer-id');
  const current=sessions.get(ticket);
  if(!current||current.db!==db||current.mode!==mode||current.actor!==actor||current.kind!==kind||current.phase!==phase)throw expired();
  return current;
}
function decode(item){
  try{return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(item.parts));}
  catch{throw new TransferError('Сохраните файл в UTF-8. Для таблиц Excel выберите CSV UTF-8.');}
}
async function planImport(item){
  const {db,kind,mode,actor}=item;
  const current=readWorkspace(db,mode),stamp=archiveStamp(db,mode);
  if(item.phase==='checked'&&(item.stamp!==stamp||item.revision!==current.revision))throw changed();
  const visible=await withArchive(db,mode,kind,current);
  const now=new Date().toISOString();
  const {added,summary}=prepareRows(kind,visible,decode(item),now);
  if(added.length&&!summary.errors)addRows(kind,current.state,added,actor,now);
  return {...current,stamp,summary};
}
async function preview(context){
  const {db,kind,mode,request,actor,url}=context;
  const bytes=await readChunk(request);
  context.beforeCommit?.();
  const offset=Number(url.searchParams.get('offset')||0);
  purge();
  let item;
  if(request.headers.has('x-transfer-id')){
    item=getSession(context,'uploading');
    if(item.size!==offset)throw new TransferError('Нарушена последовательность загрузки. Выберите файл заново.',409);
  }else{
    if(offset!==0)throw expired();
    // Bound abandoned previews, including tabs closed before confirmation.
    for(const [key,session] of sessions)if(session.db===db&&session.actor===actor&&session.mode===mode)sessions.delete(key);
    item={ticket:randomUUID(),phase:'uploading',db,kind,mode,actor,size:0,parts:[],expires:Date.now()+ttl};
  }
  if(item.parts.length>=64||item.size+bytes.length>maxBytes)throw new TransferError('Разделите файл на части до 32 МБ.',413);
  let held=0;
  for(const session of sessions.values())if(session!==item)held+=session.size;
  if(held+item.size+bytes.length>2*maxBytes||(!item.size&&sessions.size>=16))throw new TransferError('Сервер уже проверяет другие файлы. Повторите позже.',429);
  item.parts.push(bytes);item.size+=bytes.length;
  sessions.set(item.ticket,item);
  if(url.searchParams.get('more')==='1')return json({ticket:item.ticket});
  item.phase='checking';
  try{
    const {summary,stamp,revision}=await planImport(item);
    if(!summary.errors&&summary.inserted){
      Object.assign(item,{phase:'checked',stamp,revision,expires:Date.now()+ttl});
      return json({...summary,ticket:item.ticket});
    }
    return json(summary);
  }finally{if(item.phase!=='checked')sessions.delete(item.ticket);}
}
async function apply(context){
  const item=getSession(context,'checked');
  sessions.delete(item.ticket);
  const {db,mode,beforeCommit}=context;
  const {summary,stamp,revision,state}=await planImport(item);
  if(summary.errors||!summary.inserted)throw changed();
  const data=JSON.stringify(state);
  // No await while the write lock is held. The original workspace and the
  // completed archive must both match the file the operator just reviewed.
  db.sqlite.exec('BEGIN IMMEDIATE');
  try{
    beforeCommit?.();
    if(archiveStamp(db,mode)!==stamp)throw changed();
    const result=db.sqlite.prepare('UPDATE remobile_workspaces SET data=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?')
      .run(data,new Date().toISOString(),mode,revision);
    if(result.changes!==1)throw changed();
    db.sqlite.exec('COMMIT');
  }catch(error){db.sqlite.exec('ROLLBACK');throw error;}
  return json({inserted:summary.inserted,duplicates:summary.duplicates,revision:revision+1});
}

export async function handleTransfer({db,mode,request,actor,beforeCommit}){
  const url=new URL(request.url),kind=url.searchParams.get('kind');
  if(!actor||typeof actor!=='string')return json({error:'Войдите заново.'},401);
  if(!['demo','real'].includes(mode)||!Object.hasOwn(transfers,kind))return json({error:'Выберите базу и раздел для обмена данными.'},400);
  const context={db,mode,actor,kind,request,url,beforeCommit};
  try{
    if(request.method==='GET'&&['/api/transfer/export','/api/transfer/template'].includes(url.pathname)){
      return await download(db,mode,kind,url.pathname.split('/').pop());
    }
    if(request.method==='POST'&&url.pathname==='/api/transfer/preview')return await preview(context);
    if(request.method==='POST'&&url.pathname==='/api/transfer/apply')return await apply(context);
    return json({error:'Действие недоступно.'},405);
  }catch(error){
    if(error instanceof TransferError)return json({error:error.message},error.status);
    if(error?.code==='sign_in_required'||error?.code==='forbidden')throw error;
    return json({error:'Операция прервана. Обновите базу и проверьте файл ещё раз.'},500);
  }
}
