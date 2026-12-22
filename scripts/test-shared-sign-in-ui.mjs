// Real Chromium form, same-origin cookies and both application handlers.
// All requests are intercepted in memory. There is no listener or persistent account.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright-core';
import {openDatabase} from '../server/self-host/database.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {createStaff} from '../server/self-host/staff.mjs';
import {createApplication} from '../server/self-host/index.mjs';
import {createCustomerApi} from '../server/portal/customer.mjs';
import {render} from '../server/portal/site.mjs';

const origin='https://service.invalid';
const db=openDatabase(':memory:'),sqlite=new DatabaseSync(':memory:');
const portal=createCustomerApi({origin,db,sqlite});
const username='owner-'+randomUUID();
const office=createApplication({db,origin,username,hash:passwordHash(randomUUID()),secret:randomUUID(),
  localOnly:true,office:true,portal,portalOrigin:origin});
const staff={login:'test-manager',password:randomUUID()};
const customer={login:'test-customer',password:randomUUID()};
const faults=[];
async function handle(request){
  const path=new URL(request.url).pathname;
  if(path==='/cabinet/')return new Response(render(path,origin,{staffLogin:true}),
    {headers:{'content-type':'text/html; charset=utf-8'}});
  if(/^\/portal\/(?:site\.css|site\.js|account\.js|media\/[\w.-]+)$/.test(path)){
    const types={js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg'};
    return new Response(await readFile(new URL('../public'+path,import.meta.url)),
      {headers:{'content-type':types[path.split('.').at(-1)]||'application/octet-stream'}});
  }
  if(path.startsWith('/api/customer/'))return portal.handle(request,'test');
  return office(request,{ip:'test'});
}

async function check(browser,credentials,isStaff){
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>faults.push(error.name));
  const posts=[],calls=[];
  await page.route('**/*',async route=>{
    const incoming=route.request(),url=new URL(incoming.url()),method=incoming.method();
    try{
      assert.equal(url.origin,origin);
      if(method==='POST'){
        posts.push(url.pathname);
        assert.equal(url.pathname,'/api/sign-in');
      }else assert.equal(method,'GET');
      const request=new Request(url,{method,headers:await incoming.allHeaders(),body:incoming.postDataBuffer()});
      const response=await handle(request);
      calls.push([method,url.pathname,response.status]);
      return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),
        body:Buffer.from(await response.arrayBuffer())});
    }catch(error){
      faults.push([method,url.pathname,error.name]);
      return route.abort();
    }
  });
  try{
    await page.goto(origin+'/cabinet/');
    const form=page.locator('#auth[action="/api/sign-in"]');
    await form.locator('[name=login]').fill(credentials.login);
    await form.locator('[name=password]').fill(credentials.password);
    await form.getByRole('button',{name:'Войти',exact:true}).click();
    if(isStaff){
      await page.waitForURL(origin+'/office/');
      await page.locator('#workspace-view').waitFor();
      const workspaceReady=([method,path,status])=>method==='GET'&&path==='/api/workspace'&&status===200;
      assert(calls.some(workspaceReady));
      const afterSignIn=calls.length;
      await page.reload();
      await page.locator('#workspace-view').waitFor();
      assert.equal(page.url(),origin+'/office/');
      assert(calls.slice(afterSignIn).some(workspaceReady));
      const session=await page.evaluate(async()=>{
        const {apiFetch}=await import('/remobile/http-client.js');
        const res=await apiFetch('/api/session');
        return [res.status,(await res.json()).session?.role];
      });
      assert.deepEqual(session,[200,'manager']);
      // A regular visit from the public header resumes the existing shift.
      await page.goto(origin+'/cabinet/');
      await page.waitForURL(origin+'/office/');
      await page.locator('#workspace-view').waitFor();
      assert.deepEqual(posts,['/api/sign-in']);
      // An explicit switch must remain available, even on a signed-in device.
      await page.goto(origin+'/cabinet/#login');
      await form.waitFor();
      assert.equal(await form.locator('[name=login]').getAttribute('autocomplete'),'username');
      assert.equal(await form.locator('[name=password]').getAttribute('autocomplete'),'current-password');
      // Keep the browser binding alone. It cannot grant access after the cookie expires.
      await page.context().clearCookies();
      await page.goto(origin+'/cabinet/');
      await form.waitFor();
      assert.equal(page.url(),origin+'/cabinet/');
      assert.deepEqual(calls.filter(([,,status])=>status===401),[['GET','/api/session',401]]);
      assert.equal(await page.evaluate(async()=>(await (await fetch('/api/customer/signed-in')).json()).signedIn),false);
    }else{
      await page.locator('#identity').waitFor();
      assert.equal(page.url(),origin+'/cabinet/');
      assert((await page.locator('#identity').innerText()).includes(customer.login));
      await page.reload();
      await page.locator('#identity').waitFor();
      assert((await page.locator('#identity').innerText()).includes(customer.login));
      const denied=await page.evaluate(async()=>Promise.all(['/api/session','/api/workspace']
        .map(async path=>(await fetch(path)).status)));
      assert.deepEqual(denied,[401,401]);
    }
    assert.deepEqual(posts,['/api/sign-in']);
    assert(!calls.some(([,path])=>path==='/login'));
    assert(!calls.some(([,path,status])=>status>=400&&
      (status!==401||!(isStaff?['/api/session']:['/api/session','/api/workspace']).includes(path))));
    assert.deepEqual(faults,[]);
  }catch(error){
    // Report routes only, never headers, responses, form contents or credentials.
    console.error('Sign-in check failed',calls.filter(([method,path,status])=>method==='POST'||status>=300||path.startsWith('/api/')),faults);
    throw new Error('Shared sign-in UI check failed ('+error.name+')');
  }finally{await page.close();}
}

let browser;
try{
  createStaff(db.sqlite,username).change({role:'owner',username},{action:'create',name:'Тестовый приёмщик',
    username:staff.login,password:staff.password,role:'manager'});
  const registered=await portal.handle(new Request(origin+'/api/customer/register',{method:'POST',
    headers:{origin,'content-type':'application/json'},body:JSON.stringify({...customer,consent:true})}),'test');
  assert.equal(registered.status,200);
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking','--no-proxy-server']});
  await check(browser,staff,true);
  await check(browser,customer,false);
  console.log('Single cabinet sign-in passed: manager workspace, customer profile reload and CRM isolation.');
}finally{
  await browser?.close();
  sqlite.close();
  db.close();
}
