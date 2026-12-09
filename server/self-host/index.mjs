import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
import {Readable,pipeline} from 'node:stream';
import {createGzip} from 'node:zlib';
import {openDatabase} from './database.mjs';
import {createAuth} from './auth.mjs';
import {loadWorkspace,mutateWorkspace} from '../workspace.mjs';
import {DomainError} from '../domain.mjs';
import {readLegacy,readLegacyTransactions,importBatch} from '../legacy.mjs';
import {createBackupResponse} from '../launch.mjs';
import {resolveFreshPublicOffer} from '../suppliers/catalog.mjs';
import {searchRememberedSuppliers} from '../suppliers/snapshots.mjs';
import {loadPricingHistory} from '../pricing-history.mjs';
import {canonicalDevice} from '../../public/remobile/device-model.js';
import {periodFor,summarizePeriods} from '../../public/remobile/report-data.js';
import {preparePurchase} from '../procurement.mjs';
import {readJSON,json} from '../http.mjs';
import {startBridge} from './bridge.mjs';
const root=fileURLToPath(new URL('../../public/',import.meta.url));
const loginPage=`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Вход · Remobile</title><link rel="stylesheet" href="/remobile/styles.css"><link rel="stylesheet" href="/remobile/workspace.css"><body><main class="login-shell"><form id="login-form"><h1><img class="brand-mark" src="/remobile/logo.svg" alt="" width="24" height="24">Remobile</h1><label class="field"><span>Имя пользователя</span><input name="username" autocomplete="username" required></label><label class="field"><span>Пароль</span><input name="password" type="password" autocomplete="current-password" required></label><p id="login-error" role="alert"></p><button class="btn primary" type="submit">Войти</button></form></main><script type="module" src="/remobile/login.js"></script></body></html>`;
export function createApplication({db,origin,username,hash,secret,getOrigin=()=>origin}){
  const auth=createAuth({username,hash,secret,secure:origin.startsWith('https:')});
  return async function handle(request,{ip='local',trustedStaff=false}={}){
    const origin=getOrigin();
    const url=new URL(request.url),path=url.pathname,mode=url.searchParams.get('mode')||'real';
    if(request.method==='POST'&&request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
    if(path==='/health')return json({ok:true,app:'Remobile'});
    if(path==='/api/login'&&request.method==='POST'){const body=await readJSON(request,5000),result=auth.login(body.username,body.password,ip);return new Response(JSON.stringify({ok:result.status===200,error:result.error}),{status:result.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(result.cookie?{'Set-Cookie':result.cookie}:{})}});}
    if(path==='/api/logout'&&request.method==='POST')return new Response('{}',{headers:{'Set-Cookie':auth.logoutCookie,'Cache-Control':'no-store','Content-Type':'application/json'}});
    const publicAsset=['/remobile/styles.css','/remobile/workspace.css','/remobile/login.js','/remobile/logo.svg',
      '/fonts/inter-latin.woff2','/fonts/inter-latin-ext.woff2','/fonts/inter-cyrillic.woff2'].includes(path);
    if(path==='/login')return new Response(loginPage,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
    if(!publicAsset&&!trustedStaff&&!auth.authenticated(request))return path.startsWith('/api/')?json({error:'Войдите в рабочую платформу.',code:'sign_in_required'},401):Response.redirect(origin+'/login',302);
    try{
      if(path==='/api/workspace'){
        const view=url.searchParams.get('view');
        if(request.method==='GET'){
          const data=await loadWorkspace(db,mode,view==='active'?'active':true);
          return json(view==='history'?{revision:data.revision,orders:data.state.orders,legacyCounts:data.state.legacyCounts}:data);
        }
        if(request.method==='POST'){const result=await mutateWorkspace(db,mode,await readJSON(request),username,{compact:view==='changes'});return json(result,result.conflict?409:200);}
      }
      if(path==='/api/reports'&&request.method==='GET'){
        const preset=url.searchParams.get('period')||'month';
        const period=periodFor(preset,url.searchParams.get('from'),url.searchParams.get('to'));
        if(!period.valid)throw new DomainError('Укажите корректные границы периода.');
        const {state}=await loadWorkspace(db,mode);
        const legacy=mode==='real'?await readLegacyTransactions(db,period):[];
        return json({period,...summarizePeriods(state,legacy,period)});
      }
      if(path==='/api/suppliers'&&request.method==='GET')return json(await searchRememberedSuppliers(db,{query:url.searchParams.get('q')||'',supplier:url.searchParams.get('supplier')||'all',component:url.searchParams.get('component')||'',detail:url.searchParams.get('detail')||'',fresh:url.searchParams.get('fresh')==='1',preview:url.searchParams.get('preview')==='1'}));
      if(path==='/api/pricing'&&request.method==='GET'){const model=canonicalDevice(url.searchParams.get('model')||''),{state}=await loadWorkspace(db,mode,false);return json({model,samples:mode==='real'?await loadPricingHistory(db,state,model):[]});}
      if(path==='/api/procurement'&&request.method==='POST'){const body=await readJSON(request,20000),current=await loadWorkspace(db,mode,false);if(body.revision!==current.revision)return json({error:'Корзина изменилась. Обновите базу.'},409);if(mode!=='real')return json({error:'Учебные товары не отправляются поставщикам.'},400);return json({prepared:await preparePurchase(current.state,body.purchaseId,{freshResolver:resolveFreshPublicOffer}),revision:current.revision});}
      if(path==='/api/backup'&&request.method==='GET')return createBackupResponse(db,mode);
      if(path==='/api/migration'){if(request.method==='POST')return json(await importBatch(db,await readJSON(request)));return json(await readLegacy(db,Object.fromEntries(url.searchParams)));}
      if(path.startsWith('/api/'))return json({error:'Действие не поддерживается.'},404);
      if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
      const relative=path==='/'?'remobile/index.html':decodeURIComponent(path).replace(/^\/+/,''),file=resolve(root,relative);
      if(!file.startsWith(resolve(root)+'/')&&!file.startsWith(resolve(root)+'\\'))return new Response('Not found',{status:404});
      const body=await readFile(file),type=({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'})[extname(file)]||'application/octet-stream';return new Response(body,{headers:{'Content-Type':type,'Cache-Control':'no-store'}});
    }catch(error){if(error?.code==='ENOENT')return new Response('Not found',{status:404});return json({error:error instanceof DomainError||error?.code?error.message:'Не удалось выполнить действие.',code:error.code||'operation_failed',...(error.latestOffer?{latestOffer:error.latestOffer,latestPriceKopeks:error.latestPriceKopeks}:{})},400);}
  };
}
export function startServer({dbPath=process.env.REMOBILE_DB||'/opt/remobile/data/remobile.sqlite',port=Number(process.env.PORT||2160),host=process.env.HOST||'127.0.0.1',origin=process.env.APP_ORIGIN||'http://127.0.0.1:'+port,username=process.env.REMOBILE_USER,hash=process.env.REMOBILE_PASSWORD_HASH,secret=process.env.REMOBILE_SESSION_SECRET}={}){
  const getOrigin=()=>{try{return process.env.REMOBILE_ORIGIN_FILE?readFileSync(process.env.REMOBILE_ORIGIN_FILE,'utf8').trim():origin;}catch{return origin;}};
  const db=openDatabase(dbPath),handle=createApplication({db,origin,username,hash,secret,getOrigin});
  const server=createServer(async(req,res)=>{
    try{
      const request=new Request(getOrigin()+(req.url||'/'),{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});
      const peer=req.socket.remoteAddress||'unknown',forwarded=req.headers['x-real-ip'];
      const loopback=peer==='127.0.0.1'||peer==='::1';
      const ip=process.env.REMOBILE_TRUST_PROXY==='1'&&loopback&&typeof forwarded==='string'&&isIP(forwarded)?forwarded:peer;
      const response=await handle(request,{ip});
      const headers=Object.fromEntries(response.headers);
      const compressible=response.status===200&&req.method==='GET'&&/^(text\/|application\/json)/i.test(headers['content-type']||'');
      const gzip=compressible&&String(req.headers['accept-encoding']||'').split(',').some(v=>/^\s*gzip(?:\s*;|\s*$)/i.test(v)&&! /;\s*q=0(?:\.0+)?\s*$/i.test(v));
      if(compressible)headers.vary=headers.vary?headers.vary+', Accept-Encoding':'Accept-Encoding';
      if(gzip){headers['content-encoding']='gzip';delete headers['content-length'];}
      res.writeHead(response.status,headers);
      if(response.body&&req.method!=='HEAD'){
        const body=Readable.fromWeb(response.body);
        if(gzip)pipeline(body,createGzip({level:4}),res,()=>{});
        else pipeline(body,res,()=>{});
      }else res.end();
    }catch{if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'});res.end('{"error":"Сервер временно недоступен."}');}
  });
  const bridge=process.env.REMOBILE_BRIDGE_KEY?startBridge({key:process.env.REMOBILE_BRIDGE_KEY,handle,getOrigin,port:Number(process.env.REMOBILE_BRIDGE_PORT||2162)}):null;
  server.listen(port,host,()=>console.log('Remobile is listening on '+host+':'+port));
  server.remobileShutdown=callback=>{let pending=bridge?2:1;const done=()=>{if(--pending===0){db.close();callback?.();}};server.close(done);bridge?.close(done);};return server;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){const server=startServer();process.on('SIGTERM',()=>server.remobileShutdown(()=>process.exit(0)));process.on('SIGINT',()=>server.remobileShutdown(()=>process.exit(0)));}
