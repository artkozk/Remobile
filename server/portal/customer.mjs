import {randomUUID} from 'node:crypto';
import {json,readJSON,portalOrigins} from '../http.mjs';
import {CustomerError,accountsFor,fail,limitAttempts,migrate,timestamp,transaction} from './customer-store.mjs';
import {ordersFor} from './customer-orders.mjs';
import {identifiersFor} from './customer-identifiers.mjs';

export {customerCookieName} from './customer-store.mjs';

const guest={user:null,devices:[]};
const invalid=()=>fail(400,'Проверьте поля запроса.');
const missing=()=>fail(404,'Действие не найдено.');
const denied=()=>fail(403,'Недостаточно прав для этого действия.');
async function fields(request,allowed){
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json'){
    fail(415,'Передайте данные в формате JSON.');
  }
  let body;
  try{body=await readJSON(request,16000);}catch{invalid();}
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!allowed.includes(k)))invalid();
  return body;
}
function validateSource(request,origin,url){
  const source=request.headers.get('origin');
  if(url.origin!==origin||((source!==null||request.method==='POST')&&source!==origin)||
      ['cross-site','same-site'].includes(request.headers.get('sec-fetch-site'))){
    fail(403,'Откройте форму на сайте сервиса и повторите действие.');
  }
}
function safe(handler){
  return async (...args)=>{
    try{return await handler(...args);}
    catch(error){
      if(error instanceof CustomerError)return json({error:error.message},error.status);
      return json({error:'Сервис временно недоступен. Повторите позже.'},503);
    }
  };
}
function feedbackFor(sqlite,limit){
  function send(body,ip){
    limit('feedback-ip:'+ip,5,600);
    const clean=value=>typeof value==='string'?value.trim():'';
    const name=clean(body.name),contact=clean(body.contact),message=clean(body.message);
    if(body.consent!==true)fail(400,'Для отправки подтвердите согласие на обработку данных.');
    if(body.website!==undefined&&body.website!=='')invalid();
    if(name.length<2||name.length>80||/[\p{C}\r\n]/u.test(name)||!/[\p{L}]/u.test(name)){
      fail(400,'Введите имя от 2 до 80 символов.');
    }
    const phone=contact.replace(/[ ()\-]/g,'');
    const email=/^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(contact);
    if(contact.length>160||/\p{C}/u.test(contact)||!email&&!/^\+?\d{7,15}$/.test(phone)){
      fail(400,'Укажите номер телефона или электронную почту.');
    }
    if(message.length<5||message.length>2000||/\p{C}/u.test(message.replace(/[\t\r\n]/g,''))){
      fail(400,'Введите сообщение от 5 до 2 000 символов.');
    }
    const key=email?contact.toLowerCase():phone.replace(/^\+/,'');
    limit('feedback-contact:'+key,3,600);
    return transaction(sqlite,()=>{
      // Only a committed message should block a retry as a duplicate.
      limit('feedback-duplicate:'+JSON.stringify([key,message]),1,300);
      const at=timestamp(Date.now());
      sqlite.prepare(`INSERT INTO customer_feedback (id,name,contact,message,created_at,consent_at)
        VALUES (?,?,?,?,?,?)`).run(randomUUID(),name,contact,message,at,at);
      return {ok:true};
    });
  }
  function list(value){
    const offset=Number(value||0);
    if(!Number.isSafeInteger(offset)||offset<0)invalid();
    const items=sqlite.prepare(`SELECT id,name,contact,message,created_at AS createdAt,processed_at AS processedAt
      FROM customer_feedback ORDER BY processed_at IS NOT NULL,created_at DESC,id LIMIT 50 OFFSET ?`).all(offset);
    const {total}=sqlite.prepare('SELECT COUNT(*) AS total FROM customer_feedback').get();
    return {items,total,offset};
  }
  function processMessage(id,user){
    if(typeof id!=='string'||id.length!==36)invalid();
    // Repeated clicks preserve the original operator and processing time.
    const result=sqlite.prepare(`UPDATE customer_feedback
      SET processed_at=COALESCE(processed_at,?),processed_by=COALESCE(processed_by,?) WHERE id=?`)
      .run(timestamp(Date.now()),user.id,id);
    if(!result.changes)fail(404,'Обращение не найдено.');
    return {ok:true};
  }
  return {send,list,processMessage};
}

export function createCustomerApi({db,sqlite,origin,alias=''}){
  const site=new URL(origin);
  const local=['localhost','[::1]'].includes(site.hostname)||/^127(?:\.\d+){3}$/.test(site.hostname);
  if(site.origin!==origin||site.protocol!=='https:'&&!(site.protocol==='http:'&&local)){
    throw new Error('Для кабинета нужен точный HTTPS origin или локальный адрес предпросмотра.');
  }
  if(!db?.sqlite||db.sqlite===sqlite||sqlite.prepare("SELECT 1 FROM sqlite_schema WHERE name='remobile_workspaces'").get()){
    throw new Error('Для кабинета требуется отдельная база.');
  }
  const bases=portalOrigins(origin,alias);
  migrate(sqlite);
  const limit=limitAttempts(sqlite);
  // Session digests include the original HTTPS origin. Keep the existing
  // accounts, invite codes, rate limits and connection shared across hosts.
  const byOrigin=new Map(bases.map(base=>[base.origin,accountsFor(sqlite,base.origin,limit)]));
  function accountsAt(request,url){
    const accounts=byOrigin.get(url.origin);
    if(!accounts)denied();
    validateSource(request,url.origin,url);
    return accounts;
  }
  const identifiers=identifiersFor(sqlite);
  const orders=ordersFor(db.sqlite,sqlite,limit,identifiers);
  const feedback=feedbackFor(sqlite,limit);
  function profile(user,cookie,extra={}){
    const customerId=user&&identifiers.main(user.id);
    const response=json(user?{...extra,user:{login:user.login,...(customerId?{customerId}:{})},devices:orders.devices(user.id)}:guest);
    if(cookie)response.headers.set('Set-Cookie',cookie);
    return response;
  }
  // Called in process by the HTTPS office listener only. No password is
  // forwarded to a second HTTP service. Use the same ID aliases, limits,
  // session rotation and projection as the original customer login.
  async function signIn(request,body,ip){
    const accounts=accountsAt(request,new URL(request.url));
    const signed=await accounts.signIn(false,body,ip,accounts.session(request));
    return profile(signed,signed.cookie,{ok:true,scope:'customer'});
  }
  async function handle(request,ip='unknown'){
    const url=new URL(request.url);
    const accounts=accountsAt(request,url);
    if(url.search||!url.pathname.startsWith('/api/customer/'))missing();
    const action=url.pathname.slice('/api/customer/'.length);
    if(request.method==='GET'&&action==='signed-in')return json({signedIn:Boolean(accounts.session(request))});
    if(request.method==='GET'&&action==='session')return profile(accounts.session(request));
    if(request.method!=='POST')missing();
    if(action==='feedback'){
      const body=await fields(request,['name','contact','message','consent','website']);
      return json(feedback.send(body,ip));
    }
    if(action==='activate'){
      const body=await fields(request,['customerId','code','password','consent']);
      const signed=await accounts.activate(body,ip,accounts.session(request),orders);
      return profile(signed,signed.cookie);
    }
    if(action==='login'||action==='register'){
      const body=await fields(request,action==='register'?['login','password','consent']:['login','password']);
      const signed=await accounts.signIn(action==='register',body,ip,accounts.session(request));
      return profile(signed,signed.cookie);
    }
    if(action==='logout'){
      await fields(request,[]);
      return profile(null,accounts.logout(accounts.session(request)));
    }
    if(!['claim','password'].includes(action))missing();
    const body=await fields(request,action==='claim'?['code']:['oldPassword','password']);
    const user=accounts.session(request);
    if(!user)fail(401,'Сначала войдите в личный кабинет.');
    if(action==='claim'){
      orders.claim(user,body.code,ip);
      return profile(user);
    }
    return profile(user,await accounts.changePassword(user,body,ip));
  }
  async function staff(request,user,beforeCommit=()=>{}){
    const url=new URL(request.url);
    validateSource(request,url.origin,url);
    if(!user?.id||user.enabled===false||user.scope!=='all'||!['owner','admin','manager'].includes(user.role))denied();
    if(url.searchParams.getAll('mode').some(mode=>mode!=='real'))denied();
    const verify=()=>{
      try{beforeCommit();}catch{fail(401,'Войдите в рабочую платформу заново.');}
    };
    if(!url.pathname.startsWith('/api/portal/'))missing();
    const action=url.pathname.slice('/api/portal/'.length);
    if(action==='feedback'){
      if(request.method==='GET')return json(feedback.list(url.searchParams.get('offset')));
      if(request.method==='POST'){
        const {id}=await fields(request,['id']);
        verify();
        return json(feedback.processMessage(id,user));
      }
    }
    if(request.method==='GET'&&action==='order'){
      return json(orders.manage(action,url.searchParams.get('orderId'),user,verify));
    }
    if(request.method==='POST'&&action==='ensure-id'){
      const {orderId}=await fields(request,['orderId']);
      return json(orders.manage(action,orderId,user,verify));
    }
    if(request.method==='POST'&&['invite','revoke'].includes(action)){
      const allowed=action==='invite'?['orderId','revision','archiveSummary']:['orderId','revision'];
      const {orderId,revision,archiveSummary}=await fields(request,allowed);
      return json(orders.manage(action,orderId,user,verify,revision,archiveSummary));
    }
    missing();
  }
  return {handle:safe(handle),staff:safe(staff),signIn:safe(signIn)};
}
