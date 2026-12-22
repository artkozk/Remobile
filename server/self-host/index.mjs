import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
import {Readable,pipeline} from 'node:stream';
import {createGzip} from 'node:zlib';
import {openDatabase} from './database.mjs';
import {openPortal} from '../portal/storage.mjs';
import {customerCookieName} from '../portal/customer.mjs';
import {attemptLimit,createAuth} from './auth.mjs';
import {createStaff,privileged,StaffError} from './staff.mjs';
import {checkRoute,checkCommand,checkOrder,userSession,workspaceResponse} from './access.mjs';
import {loadWorkspace,mutateWorkspace} from '../workspace.mjs';
import {DomainError} from '../domain.mjs';
import {readLegacy,readLegacyTransactions,financeHistory,importBatch} from '../legacy.mjs';
import {createBackupResponse} from '../launch.mjs';
import {resolveFreshPublicOffer} from '../suppliers/catalog.mjs';
import {searchRememberedSuppliers,supplierSearchView} from '../suppliers/snapshots.mjs';
import {checkSmart48,smart48Status} from '../suppliers/smart48-status.mjs';
import {loadPricingHistory} from '../pricing-history.mjs';
import {canonicalDevice} from '../../public/remobile/device-model.js';
import {periodFor,summarizePeriods} from '../../public/remobile/report-data.js';
import {preparePurchase} from '../procurement.mjs';
import {readJSON,json,matchesHost,portalOrigins,portalRequestOrigin} from '../http.mjs';
import {startBridge} from './bridge.mjs';
import {createInvitations} from './invitations.mjs';
import {loginPage,invitationPage} from './login-page.mjs';
const root=fileURLToPath(new URL('../../public/',import.meta.url));
export function createApplication({db,origin,username,hash,secret,getOrigin=()=>origin,localOnly=false,portal=null,portalOrigin='',office=false,portalAlias=''}){
  const staff=createStaff(db.sqlite,username);
  // The client marker is tied to the exact origin. Reuse the same account
  // registry and attempt limit so switching hosts cannot reset failed logins.
  const attempts=attemptLimit();
  const authAt=base=>createAuth({username,hash,secret,staff,sqlite:db.sqlite,attempts,
    clientOrigin:localOnly||office?base:'',secure:base.startsWith('https:')});
  const primaryAuth=authAt(origin);
  const aliasAuth=office&&portalAlias?authAt(portalOrigins(origin,portalAlias)[1].origin):null;
  const invitations=createInvitations({sqlite:db.sqlite,staff,username,hash,secret});
  return async function handle(request,{ip='local'}={}){
    const url=new URL(request.url),path=url.pathname,mode=url.searchParams.get('mode')||'real';
    const useAlias=aliasAuth&&url.origin===portalAlias;
    const origin=useAlias?portalAlias:getOrigin(),auth=useAlias?aliasAuth:primaryAuth;
    if(office&&url.origin!==origin||(request.method==='POST'||(localOnly||office)&&request.headers.has('origin'))&&request.headers.get('origin')!==origin)
      return json({error:'Недопустимый источник запроса.'},403);
    if(path==='/health')return json({ok:true,app:'Remobile'});
    try{
      if(office&&path==='/api/sign-in'&&request.method==='POST'){
        const source=request.headers.get('sec-fetch-site');
        if(url.origin!==origin||source&&source!=='same-origin')return json({error:'Недопустимый источник запроса.'},403);
        if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
          return json({error:'Передайте данные в формате JSON.'},415);
        const body=await readJSON(request,5000);
        if(url.search||typeof body?.login!=='string'||typeof body.password!=='string'||
            Object.keys(body).some(k=>k!=='login'&&k!=='password'))return json({error:'Проверьте поля запроса.'},400);
        const result=auth.login(body.login,body.password,ip,{shared:true});
        if(result.status===200){
          const response=json({ok:true,scope:'staff',client:result.client});
          response.headers.set('Set-Cookie',result.cookie);
          return response;
        }
        if(result.status===429)return json({error:result.error},429);
        if(!portal)return json({error:'Сервис временно недоступен. Повторите позже.'},503);
        const customer=await portal.signIn(request,body,ip);
        if(customer.ok)result.release?.();
        if(customer.status===400||customer.status===401)return json({error:'Проверьте логин или ID клиента и пароль.'},401);
        return customer;
      }
      if(path==='/api/login'&&request.method==='POST'){
        const body=await readJSON(request,5000),result=auth.login(body?.username,body?.password,ip);
        const response=json({ok:result.status===200,error:result.error,client:result.client},result.status);
        if(result.cookie)response.headers.set('Set-Cookie',result.cookie);
        return response;
      }
      if(path==='/api/register'&&request.method==='POST'){
        if(url.search&&url.search!=='?mode=real')throw new StaffError('Регистрация доступна только в рабочей базе.');
        return json(invitations.register(await readJSON(request,5000),ip));
      }
      if(path==='/api/logout'&&request.method==='POST'){
        if(!auth.logout(request)&&localOnly)return json({error:'Войдите заново.',code:'sign_in_required'},401);
        const response=json({ok:true});
        response.headers.set('Set-Cookie',auth.logoutCookie);
        return response;
      }
      const publicAsset=['/remobile/login.css','/remobile/styles.css','/remobile/workspace.css','/remobile/http-client.js','/remobile/login.js','/remobile/logo.svg',
        '/remobile/roboto-cyrillic.woff2','/remobile/roboto-latin.woff2','/remobile/roboto-latin-ext.woff2',
        '/fonts/inter-latin.woff2','/fonts/inter-latin-ext.woff2','/fonts/inter-cyrillic.woff2'].includes(path);
      if(path==='/login')return new Response(office?invitationPage:loginPage,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
      // The static application shell has no workspace data. API routes,
      // including backup downloads, always require the full client context.
      const user=auth.identify(request,{staticAsset:!path.startsWith('/api/')});
      if(!publicAsset&&!user)return path.startsWith('/api/')?json({error:'Войдите в рабочую платформу.',code:'sign_in_required'},401):Response.redirect(origin+(office?'/cabinet/#login':'/login'),302);
      // A stale tab must never submit a training action to the production workspace.
      const modes=url.searchParams.getAll('mode');
      if(path.startsWith('/api/')&&(modes.length>1||modes.length===1&&modes[0]!=='real')){
        const restricted=path.startsWith('/api/portal/')||path==='/api/finance/history';
        return json({error:'Эта база недоступна. Обновите страницу для работы в Remobile.'},restricted?403:400);
      }
      const beforeCommit=()=>{
        if(!auth.authenticated(request))throw new StaffError('Войдите в рабочую платформу.',401,'sign_in_required');
      };
      const readBody=async limit=>{
        const body=await readJSON(request,limit);
        beforeCommit();
        return body;
      };
      const clientAccess=Boolean(portal&&mode==='real'&&user?.scope==='all'&&['owner','admin','manager'].includes(user.role));
      if(path.startsWith('/api/portal/')){
        if(!clientAccess)return json({error:'Доступ к кабинету клиента закрыт.'},403);
        const confirmAccess=()=>{
          const actor=auth.identify(request);
          if(actor?.id!==user.id||actor.role!==user.role||actor.scope!=='all')throw new StaffError('Нет доступа.',403);
        };
        return await portal.staff(request,user,confirmAccess);
      }
      const sessionForPage=()=>({...userSession(user,staff),...(clientAccess?{portal:true,...(portalOrigin?{portalOrigin}:{})}:{})});
      if(path.startsWith('/api/'))checkRoute(user,path);
      if(path==='/api/session'&&request.method==='GET')return json({session:sessionForPage()});
      if(path==='/api/suppliers/smart48/status'){
        if(request.method==='GET')return json(smart48Status(db));
        if(request.method==='POST'){
          const body=await readBody(64);
          if(url.search||!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length){
            return json({error:'Проверка доступна только без параметров в рабочей базе.'},400);
          }
          const result=await checkSmart48(db);
          beforeCommit();
          return json(result);
        }
        return json({error:'Действие не поддерживается.'},405);
      }
      if(path==='/api/staff/invitations'){
        if(url.search&&url.search!=='?mode=real')throw new StaffError('Приглашения доступны только в рабочей базе.');
        if(request.method==='GET')return json(invitations.list(user));
        if(request.method==='POST')return json(invitations.change(user,await readBody(5000)));
        return json({error:'Действие не поддерживается.'},405);
      }
      if(path==='/api/staff'){
        if(request.method==='GET')return json(staff.list(user));
        if(request.method==='POST'){
          if(mode!=='real')throw new StaffError('Изменение доступа возможно только из рабочей базы.');
          return json(staff.change(user,await readBody(12000)));
        }
      }
      if(path.startsWith('/api/transfer/')){
        const {handleTransfer}=await import('../transfer.mjs');
        return await handleTransfer({db,mode,request,url,actor:user.username,beforeCommit});
      }
      if(path==='/api/workspace'){
        const view=url.searchParams.get('view');
        if(request.method==='GET'){
          const data=await loadWorkspace(db,mode,view==='active'?'active':true);
          return json(workspaceResponse(data,sessionForPage(),view==='history'));
        }
        if(request.method==='POST'){
          const body=await readBody();
          checkCommand(user,body?.command);
          const result=await mutateWorkspace(db,mode,body,user.username,{
            compact:privileged(user)&&view==='changes',
            authorize:(command,state)=>checkOrder(user,command,state),
            beforeCommit,
          });
          return json(workspaceResponse(result,sessionForPage()),result.conflict?409:200);
        }
      }
      if(path==='/api/finance/history'&&request.method==='GET'){
        if(!privileged(user)||mode!=='real')return json({error:'История доступна только в рабочих финансах.'},403);
        const records=await financeHistory(db);
        beforeCommit();
        return json({records});
      }
      if(path==='/api/reports'&&request.method==='GET'){
        const preset=url.searchParams.get('period')||'month';
        const period=periodFor(preset,url.searchParams.get('from'),url.searchParams.get('to'));
        if(!period.valid)throw new DomainError('Укажите корректные границы периода.');
        const {state}=await loadWorkspace(db,mode);
        const legacy=mode==='real'?await readLegacyTransactions(db,period):[];
        const daily=preset==='month'&&url.searchParams.get('daily')==='1';
        return json({period,...summarizePeriods(state,legacy,period,{daily})});
      }
      if(path==='/api/suppliers'&&request.method==='GET')return json(supplierSearchView(await searchRememberedSuppliers(db,{query:url.searchParams.get('q')||'',supplier:url.searchParams.get('supplier')||'all',component:url.searchParams.get('component')||'',detail:url.searchParams.get('detail')||'',fresh:url.searchParams.get('fresh')==='1',preview:url.searchParams.get('preview')==='1'}),user));
      if(path==='/api/pricing'&&request.method==='GET'){const model=canonicalDevice(url.searchParams.get('model')||''),{state}=await loadWorkspace(db,mode,false);return json({model,samples:mode==='real'&&user.scope==='all'?await loadPricingHistory(db,state,model):[]});}
      if(path==='/api/procurement'&&request.method==='POST'){const body=await readBody(20000),current=await loadWorkspace(db,mode,false);if(body.revision!==current.revision)return json({error:'Корзина изменилась. Обновите базу.'},409);if(mode!=='real')return json({error:'Учебные товары не отправляются поставщикам.'},400);return json({prepared:await preparePurchase(current.state,body.purchaseId,{freshResolver:resolveFreshPublicOffer}),revision:current.revision});}
      if(path==='/api/backup'&&request.method==='GET')return await createBackupResponse(db,mode);
      if(path==='/api/migration'){
        if(request.method==='POST'){
          if(url.search&&url.search!=='?mode=real')throw new DomainError('Импорт архива доступен только в рабочей базе.');
          return json(await importBatch(db,await readBody(),{actor:user.username,mode,beforeCommit}));
        }
        if(request.method!=='GET')return json({error:'Действие не поддерживается.'},405);
        return json(await readLegacy(db,Object.fromEntries(url.searchParams)));
      }
      if(path.startsWith('/api/'))return json({error:'Действие не поддерживается.'},404);
      if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
      const relative=path==='/'||(office&&['/office','/office/'].includes(path))?'remobile/index.html':decodeURIComponent(path).replace(/^\/+/,''),file=resolve(root,relative);
      // Local preview seed files under public/data must never be served here.
      if(!/^(?:remobile|fonts)\/[a-zA-Z0-9._-]+$|^favicon\.svg$/.test(relative))return new Response('Not found',{status:404});
      if(!file.startsWith(resolve(root)+'/')&&!file.startsWith(resolve(root)+'\\'))return new Response('Not found',{status:404});
      const body=await readFile(file),type=({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff':'font/woff','.woff2':'font/woff2'})[extname(file)]||'application/octet-stream';return new Response(body,{headers:{'Content-Type':type,'Cache-Control':'no-store'}});
    }catch(error){
      if(error?.code==='ENOENT')return new Response('Not found',{status:404});
      if(error instanceof StaffError)return json({error:error.message,code:error.code},error.status);
      const known=error instanceof DomainError||['SupplierError','ProcurementError','LaunchError'].includes(error?.name)||error?.code==='smart48_auth';
      if(!known)return json({error:'Не удалось выполнить действие. Проверьте данные запроса.',code:'operation_failed'},400);
      return json({error:error.message,code:error.code,...(error.latestOffer?{latestOffer:error.latestOffer,latestPriceKopeks:error.latestPriceKopeks}:{})},400);
    }
  };
}
export function startServer({dbPath=process.env.REMOBILE_DB||'/opt/remobile/data/remobile.sqlite',port=Number(process.env.PORT||2160),host=process.env.HOST||'127.0.0.1',origin=process.env.APP_ORIGIN||'http://127.0.0.1:'+port,username=process.env.REMOBILE_USER,hash=process.env.REMOBILE_PASSWORD_HASH,secret=process.env.REMOBILE_SESSION_SECRET,portalDbPath=process.env.REMOBILE_PORTAL_DB,portalOrigin=process.env.REMOBILE_PORTAL_ORIGIN,portalAlias=process.env.REMOBILE_PORTAL_ALIAS||'',officePort=Number(process.env.REMOBILE_OFFICE_PORT||0)}={}){
  const localOnly=process.env.REMOBILE_LOCAL_ONLY==='1';
  if(localOnly)host='127.0.0.1';
  const getOrigin=()=>{try{return !localOnly&&process.env.REMOBILE_ORIGIN_FILE?readFileSync(process.env.REMOBILE_ORIGIN_FILE,'utf8').trim():origin;}catch{return origin;}};
  if(officePort&&(!portalOrigin||new URL(portalOrigin).protocol!=='https:'||new URL(portalOrigin).origin!==portalOrigin||
    !Number.isInteger(officePort)||officePort<1||officePort>65535||port===officePort))throw Error('Separate internal office port and public HTTPS origin required');
  const officeBases=officePort||portalAlias?portalOrigins(portalOrigin,portalAlias):[];
  const db=openDatabase(dbPath);
  let portal=null;
  try{
    if(portalDbPath&&portalOrigin)portal=openPortal({db,dbPath,portalDbPath,origin:portalOrigin,alias:portalAlias});
  }catch{
    // Staff must still be able to receive devices during a portal outage.
    console.error('Customer portal unavailable. Check its storage and configuration.');
  }
  const shared={db,username,hash,secret,portal,portalOrigin};
  const handle=createApplication({...shared,origin,getOrigin,localOnly});
  // Both entry points require their own browser-bound session and Host check.
  // Never infer an origin from an untrusted forwarded header.
  const listener=(handler,baseFor,restricted,office=false)=>createServer({headersTimeout:12000,requestTimeout:60000},async(req,res)=>{
    try{
      const base=office?portalRequestOrigin(req,officeBases):baseFor();
      if(!base||(restricted&&!office&&!matchesHost(req.headers.host,new URL(base)))||!/^\/(?!\/)/.test(req.url)||req.url.includes('\\')||
        (office&&req.headers['sec-fetch-site']==='cross-site'&&req.url.startsWith('/api/'))){
        res.writeHead(403,{'Cache-Control':'no-store'});res.end('Forbidden');return;
      }
      const selected=new Headers();
      for(const key of ['origin','content-type','x-transfer-id','x-remobile-client','sec-fetch-site']){
        if(typeof req.headers[key]==='string')selected.set(key,req.headers[key]);
      }
      const sessionKey=restricted?(base.startsWith('https:')?'__Host-remobile_office=':'remobile_session_'+(new URL(base).port||'default')+'='):'remobile_session=';
      // Only the customer session needs rotating on a shared sign-in.
      // All other office routes continue to see the office cookie alone.
      const selectedKey=office&&req.method==='POST'&&req.url==='/api/sign-in'?customerCookieName(base)+'=':sessionKey;
      const cookies=(req.headers.cookie||'').split(';').map(pair=>pair.trim()).filter(pair=>pair.startsWith(selectedKey));
      if(cookies.length===1)selected.set('cookie',cookies[0]);
      const request=new Request(base+(req.url||'/'),{method:req.method,headers:selected,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});
      const peer=req.socket.remoteAddress||'unknown',forwarded=req.headers['x-real-ip'];
      const loopback=peer==='127.0.0.1'||peer==='::1';
      const ip=(office||(!restricted&&process.env.REMOBILE_TRUST_PROXY==='1'))&&loopback&&typeof forwarded==='string'&&isIP(forwarded)?forwarded:peer;
      const response=await handler(request,{ip});
      const headers=Object.fromEntries(response.headers);
      headers['referrer-policy']='no-referrer';
      headers['x-content-type-options']='nosniff';
      headers['cross-origin-resource-policy']='same-origin';
      headers['x-frame-options']='DENY';
      if(office){
        headers['x-robots-tag']='noindex, nofollow';
        headers['content-security-policy']="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
      }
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
  const server=listener(handle,getOrigin,localOnly);
  const office=officePort?listener(createApplication({...shared,origin:portalOrigin,portalAlias,localOnly:true,office:true}),null,true,true):null;
  office?.listen(officePort,'127.0.0.1');
  const bridge=!localOnly&&process.env.REMOBILE_BRIDGE_KEY?startBridge({key:process.env.REMOBILE_BRIDGE_KEY,handle,getOrigin,port:Number(process.env.REMOBILE_BRIDGE_PORT||2162)}):null;
  server.listen(port,host,()=>console.log('Remobile is listening on '+host+':'+port));
  server.remobileShutdown=callback=>{let pending=1+Number(Boolean(bridge))+Number(Boolean(office));const done=()=>{if(--pending===0){portal?.close();db.close();callback?.();}};server.close(done);bridge?.close(done);office?.close(done);};return server;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){const server=startServer();process.on('SIGTERM',()=>server.remobileShutdown(()=>process.exit(0)));process.on('SIGINT',()=>server.remobileShutdown(()=>process.exit(0)));}
