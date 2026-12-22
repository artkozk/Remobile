// Standalone preview entry. Never import this file into the workshop service.
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {Readable} from 'node:stream';

if(!import.meta.main)throw new Error('Тестовый стенд запускается отдельной командой Node.js 24.');
const host='127.0.0.2',port=process.argv[2]??'12189';
if(!/^\d{1,5}$/.test(port)||Number(port)>65535||(Number(port)!==0&&Number(port)<1024)||process.argv.length>3){
  console.error('Укажите один номер локального порта, например 12189.');
  process.exit(1);
}
// This process owns only the synthetic workspace. Drop inherited configuration
// before importing the service modules, including supplier session constructors.
process.env={};
const {syntheticCatalog,previewPartId}=await import('./preview-suppliers.mjs');
globalThis.fetch=syntheticCatalog;
const {searchPublicCatalog}=await import('../server/suppliers/catalog.mjs');
const {openDatabase}=await import('../server/self-host/database.mjs');
const {createApplication}=await import('../server/self-host/index.mjs');
const {passwordHash}=await import('../server/self-host/auth.mjs');
const {readJSON,json}=await import('../server/http.mjs');
const {previewData,previewStaff}=await import('./preview-data.mjs');

const commands=new Set([
  'order.create','order.intakeWithPart','order.edit','order.editWithPart','order.status','order.note','order.workSave','order.workRemove',
  'order.addPart','order.removePart','order.receivePart','order.reserveRestoredPart','order.issue','order.refund','order.returnUnrepaired',
  'order.payment','order.reopen','order.delete','order.restore','order.payroll','payroll.pay',
  'stock.receive','stock.writeoff','purchase.receive','order.receiveSelectedPart','sale.create','sale.refund',
  'finance.transfer','finance.contribution','finance.expense','finance.reverse',
]);
const reads=new Set(['/api/session','/api/workspace','/api/pricing','/api/reports','/api/staff','/api/staff/invitations','/api/migration']);
const disabled=()=>json({error:'Действие отключено в тестовой версии.'},403);
const mime={'.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2'};
const assets=new Map([
  ...['model-codes.apple.js','model-codes.pixel.js','model-codes.android.json'].map(name=>['/remobile/'+name,'../public/remobile/'+name]),
  ['/remobile/advertising-sources.json','../public/remobile/advertising-sources.json'],
  ['/remobile/http-client.js','preview-client.js'],
  ['/preview-controls.js','preview-controls.js'],
  ['/preview.css','preview.css'],
]);
const index=(await readFile(new URL('../public/remobile/index.html',import.meta.url),'utf8'))
  .replace(/<title>.*?<\/title>/,'<title>Тестовая версия · Remobile</title>')
  .replace('<script type="module" src="/remobile/app.js"></script>',
    '<link rel="stylesheet" href="/preview.css"><script type="module" src="/preview-controls.js"></script>');
if(!index.includes('src="/preview-controls.js"'))throw new Error('Проверьте точку входа тестовой версии.');

async function file(path){
  if(path==='/'||path==='/remobile/index.html')return new Response(index,{headers:{'Content-Type':'text/html; charset=utf-8'}});
  let name=assets.get(path);
  if(!name&&/^\/(?:remobile|fonts)\/[a-z0-9_-]+\.(?:js|css|svg|woff2?)$/i.test(path)&&path!=='/remobile/login.js')name='../public'+path;
  if(!name)return json({error:'Страница недоступна.'},404);
  try{
    const data=await readFile(new URL(name,import.meta.url));
    return new Response(data,{headers:{'Content-Type':mime[extname(name)]}});
  }catch{return json({error:'Файл не найден.'},404);}
}

function localRequest(path,session,body){
  const headers={origin,...session};
  const init={headers};
  if(body!==undefined){
    headers['content-type']='application/json';
    init.method='POST';
    init.body=JSON.stringify(body);
  }
  return new Request(origin+path,init);
}

async function startShift(){
  const db=openDatabase(':memory:');
  try{
    const owner={username:'preview-owner',password:randomUUID(),role:'owner'};
    const handle=createApplication({db,origin,username:owner.username,hash:passwordHash(owner.password),secret:randomUUID(),localOnly:true});
    const roles=new Map(),sessions=new Map();
    const login=async({username,role,password})=>{
      const response=await handle(localRequest('/api/login',null,{username,password}));
      if(!response.ok)throw Error('Не удалось создать тестовую сессию.');
      const ticket=randomUUID(),{client}=await response.json();
      const session={'x-remobile-client':client,cookie:response.headers.get('set-cookie').split(';',1)[0]};
      roles.set(role,ticket);
      sessions.set(ticket,session);
      return session;
    };
    const ownerSession=await login(owner);
    for(const entry of previewStaff){
      const worker={...entry,password:randomUUID()};
      const added=await handle(localRequest('/api/staff',ownerSession,{action:'create',...worker}));
      if(!added.ok)throw Error('Не удалось создать сотрудника.');
      await login(worker);
    }
    const state=previewData();
    db.sqlite.prepare('INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES(?,?,?,?)')
      .run('real',1,JSON.stringify(state),new Date().toISOString());
    return {db,handle,roles,sessions,inFlight:0};
  }catch(error){db.close();throw error;}
}

let origin,active,resetting=false;
async function api(req,url){
  const {pathname:path}=url,method=req.method;
  if(!active||resetting)return json({error:'Тестовая смена запускается. Повторите через секунду.'},503);
  if(url.searchParams.getAll('mode').some(mode=>mode!=='real'))return disabled();
  const shift=active;
  const body=async()=>readJSON(new Request(url,{method,body:Readable.toWeb(req),duplex:'half'}),64000);
  if(path==='/preview/connect'&&method==='POST'){
    const {role}=await body();
    const ticket=shift.roles.get(role);
    return ticket?json({ticket}):disabled();
  }
  const session=shift.sessions.get(req.headers['x-preview-session']);
  if(!session)return json({error:'Тестовая смена завершена. Обновите страницу.'},401);
  if(path==='/preview/reset'&&method==='POST'){
    const data=await body();
    if(data?.confirm!==true||active!==shift||resetting)return disabled();
    resetting=true;
    try{
      active=await startShift();
      if(!shift.inFlight)shift.db.close();
      return json({ok:true});
    }finally{resetting=false;}
  }
  let payload;
  if(method==='POST'&&path==='/api/workspace'){
    payload=await body();
    const command=payload?.command;
    if(!commands.has(command?.type))return disabled();
    // Only the fixed examples are resolvable in the isolated process.
    const selection=command.type==='order.addPart'?command.payload:command.payload?.selection;
    if(selection&&!['stock','receive','catalog'].includes(selection.source)
      &&!(selection.source==='supplier'&&previewPartId(selection.partId)))return disabled();
  }else if(method==='GET'&&path==='/api/suppliers'){
    const q=url.searchParams.get('q')||'';
    if(!/\b(?:a34|a56|s26|iphone 13 pro max)\b/i.test(q))return json({offers:[],suppliers:[]});
    const result=await searchPublicCatalog({query:q,supplier:url.searchParams.get('supplier')||'all',
      component:url.searchParams.get('component')||'',detail:url.searchParams.get('detail')||''});
    return json({...result,warnings:['Учебные цены и остатки'],offers:result.offers.map(({productUrl,...offer})=>
      ({...offer,priceScope:'Учебная цена',stockScope:'Учебный остаток'}))});
  }else if(method==='GET'&&path==='/api/suppliers/smart48/status'){
    return shift.roles.get('owner')===req.headers['x-preview-session']?json({channel:'public',status:'unavailable'}):disabled();
  }else if(method!=='GET'||!reads.has(path))return disabled();
  if(shift!==active||resetting)return json({error:'Смена обновлена. Перезагрузите страницу.'},409);
  shift.inFlight++;
  try{
    // Forward only the in-memory credentials. Never forward a browser cookie,
    // a supplied CRM proof, a host override or other incoming headers.
    return await shift.handle(localRequest(path+url.search,session,payload));
  }finally{
    shift.inFlight--;
    if(active!==shift&&!shift.inFlight)shift.db.close();
  }
}

async function route(req){
  if(!origin||req.headers.host!==new URL(origin).host||!/^\/(?![\/\\])/.test(req.url))return disabled();
  const url=new URL(req.url,origin);
  if(url.origin!==origin||!['GET','POST'].includes(req.method))return disabled();
  if((req.method==='POST'||req.headers.origin!==undefined)&&req.headers.origin!==origin)return disabled();
  if(req.headers['sec-fetch-site']==='cross-site'&&url.pathname!=='/')return disabled();
  if(url.pathname==='/health'&&req.method==='GET')return json({ok:Boolean(active),preview:true},active?200:503);
  if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/preview/'))return api(req,url);
  return req.method==='GET'?file(url.pathname):disabled();
}

const server=createServer(async(req,res)=>{
  let response;
  try{response=await route(req);}
  catch{response=json({error:'Проверьте данные тестовой операции.'},400);}
  const headers={
    'Content-Type':response.headers.get('content-type'),
    'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY',
    'Permissions-Policy':'payment=(), clipboard-read=(), clipboard-write=(), camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self'; font-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
  };
  res.writeHead(response.status,headers);
  res.end(Buffer.from(await response.arrayBuffer()));
});
server.on('error',error=>{
  console.error(error.code==='EADDRINUSE'?'Порт занят. Выберите другой номер порта.':'Не удалось запустить локальный стенд.');
  process.exitCode=1;
});
server.listen(Number(port),host,async()=>{
  origin='http://'+host+':'+server.address().port;
  try{
    active=await startShift();
    console.log('Remobile · Тестовая версия · '+origin+'/');
    console.log('Только учебные данные. Для остановки нажмите Ctrl+C.');
  }catch{
    console.error('Стенд не запустился. Проверьте Node.js 24 и полноту архива.');
    server.close();process.exitCode=1;
  }
});
