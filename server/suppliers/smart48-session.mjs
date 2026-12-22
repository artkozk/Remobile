import {createHash} from 'node:crypto';

const origin='https://smart-48.ru';
const login=origin+'/login';
// The guest template also contains a hidden logout dialog and order-history link.
const hasAccount=html=>/<a\b[^>]*\bhref=["'](?:https:\/\/smart-48\.ru)?\/my-account\/?["']/i.test(html)
  &&!/<a\b[^>]*\bhref=["'](?:https:\/\/smart-48\.ru)?\/login\/?["']/i.test(html);
const sessionError=()=>Object.assign(new Error('Smart48 не подтвердил вход. Цены кабинета недоступны.'),{code:'smart48_auth'});
const networkError=()=>Object.assign(new Error('Нет ответа от каталога Smart48.'),{code:'network_error'});
const waitMs=5*60*1000;

export function createSmart48Session({email,password,requireAccount=false,fetcher=fetch,now=Date.now}={}){
  if(!requireAccount&&!email&&!password)return null;
  const configured=Boolean(email?.trim()&&password?.trim());
  const scope='account-'+createHash('sha256').update(String(email||'').trim().toLowerCase()).digest('hex').slice(0,20);
  let cookies=null,pending=null,retryAfter=0,retryError=sessionError,authFailed=false;
  function invalidate(){
    cookies=null;
    authFailed=true;
    retryError=sessionError;
    retryAfter=now()+waitMs;
  }
  function collect(jar,response){
    for(const entry of response.headers.getSetCookie()){
      const [pair]=entry.split(';'),index=pair.indexOf('=');
      if(index<1)continue;
      const name=pair.slice(0,index),value=pair.slice(index+1);
      if(!['OCSESSID','PHPSESSID','language','currency','prmn_fias'].includes(name))continue;
      if(!value||/Max-Age=0\b/i.test(entry))jar.delete(name);
      else jar.set(name,value);
    }
  }
  function headers(jar){
    return {Accept:'text/html','Accept-Language':'ru-RU,ru;q=0.9',Cookie:[...jar].map(([key,value])=>key+'='+value).join('; ')};
  }
  async function readLogin(response){
    const chunks=[];
    let size=0;
    for await(const chunk of response.body){
      size+=chunk.byteLength;
      if(size>1000000)throw sessionError();
      chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
  }
  async function connect(){
    if(!configured)throw sessionError();
    const jar=new Map(),signal=AbortSignal.timeout(12000);
    const options={redirect:'manual',signal,cache:'no-store',credentials:'omit'};
    const form=await fetcher(login,{...options,headers:headers(jar)});
    if(form.status>=500||form.status===429)throw networkError();
    collect(jar,form);
    if(!form.ok||!jar.has('OCSESSID')||!/<form\b[^>]*action=["']https:\/\/smart-48\.ru\/login["'][^>]*method=["']post["']/i.test(await readLogin(form)))throw sessionError();
    const response=await fetcher(login,{...options,method:'POST',headers:{...headers(jar),Origin:origin,Referer:login},
      body:new URLSearchParams({email,password})});
    if(response.status>=500||response.status===429)throw networkError();
    collect(jar,response);
    if([302,303].includes(response.status)){
      const target=new URL(response.headers.get('location')||'',login);
      await response.body?.cancel();
      if(target.origin!==origin||target.pathname!=='/my-account'||target.username||target.password)throw sessionError();
    }else if(!response.ok||!hasAccount(await readLogin(response)))throw sessionError();
    cookies=jar;
    return jar;
  }
  async function getJar(){
    if(cookies)return cookies;
    if(now()<retryAfter)throw Object.assign(retryError(),{retrySeconds:Math.ceil((retryAfter-now())/1000)});
    if(!pending)pending=connect().catch(error=>{
      if(error?.code==='smart48_auth')invalidate();
      else {retryAfter=now()+30000;retryError=networkError;}
      throw retryError();
    }).finally(()=>{pending=null;});
    return pending;
  }
  async function request(url,options){
    const target=new URL(url);
    if(target.origin!==origin||target.username||target.password||options.method!=='GET'||
      !(target.pathname==='/search'||target.pathname==='/index.php'&&target.searchParams.get('route')==='product/search'))throw sessionError();
    const jar=await getJar();
    const response=await fetcher(target.href,{...options,redirect:'manual',headers:{...options.headers,...headers(jar)}});
    collect(jar,response);
    const redirect=response.status>=300&&response.status<400&&response.headers.get('location');
    if(response.status===401||response.status===403||redirect&&/^\/login\/?$/.test(new URL(redirect,target).pathname)){
      if(jar===cookies)invalidate();
      await response.body?.cancel();
      throw sessionError();
    }
    return response;
  }
  function verify(html){
    if(cookies&&hasAccount(html)){authFailed=false;return;}
    if(cookies)invalidate();
    throw sessionError();
  }
  return {scope,request,verify,configured,get cacheAllowed(){return configured&&!authFailed;}};
}

// Keep the policy separate from the optional credentials file. A missing file
// must not select guest prices when the installation expects account prices.
export const smart48Session=createSmart48Session({
  email:process.env.REMOBILE_SMART48_EMAIL,password:process.env.REMOBILE_SMART48_PASSWORD,
  requireAccount:!['0',undefined].includes(process.env.REMOBILE_SMART48_REQUIRE_ACCOUNT),
});
export function smart48Scope(session=smart48Session){return session?.scope||'public';}
