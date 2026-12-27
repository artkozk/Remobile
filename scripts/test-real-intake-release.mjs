// Run from the repository with Playwright and Node 24. Real office, portal,
// operator binding and SQLite stores. Only synthetic provider HTML and print
// interception are used. No listener is exposed beyond this machine.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {request} from 'node:http';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {syntheticCatalog} from './preview-suppliers.mjs';

const origin='https://service.invalid',host='service.invalid',loop='127.0.0.1';
const owner={login:'owner-'+randomUUID(),password:randomUUID()};
const manager={login:'clerk-'+randomUUID(),password:randomUUID(),name:'Приёмщик Примеров',role:'manager'};
const master={login:'tech-'+randomUUID(),password:randomUUID(),name:'Мастер Тестов',role:'technician'};
const executablePath=process.env.BROWSER_PATH||undefined;
const browser=await chromium.launch({executablePath,args:['--disable-background-networking','--no-proxy-server']});
const folder=mkdtempSync(join(tmpdir(),'real-intake-'));
const dbPath=join(folder,'crm.sqlite'),portalDbPath=join(folder,'customer.sqlite');
const errors=[],loaded=new Set(),actions=[],requests={login:0,smart:0,liberty:0};
let crm,portal,officePort,changed=false,expired=false;
const fakeEmail='fixture-'+randomUUID()+'@example.invalid',fakePassword=randomUUID();
process.env={REMOBILE_LOCAL_ONLY:'1',REMOBILE_SMART48_EMAIL:fakeEmail,
  REMOBILE_SMART48_PASSWORD:fakePassword,REMOBILE_SMART48_REQUIRE_ACCOUNT:'1'};
globalThis.fetch=async (input,params)=>{
  const url=new URL(input);
  if(url.origin==='https://liberti.ru'&&params.method==='GET'){
    requests.liberty++;
    return syntheticCatalog(input);
  }
  if(url.origin==='https://smart-48.ru'){
    if(url.pathname==='/login'){
      if(params.method==='POST'&&params.body.get('email')===fakeEmail&&params.body.get('password')===fakePassword){
        requests.login++;
        return new Response(null,{status:302,headers:{Location:url.origin+'/my-account','Set-Cookie':'OCSESSID=member; Secure; HttpOnly'}});
      }
      if((params.method||'GET')==='GET')return new Response('<form action="'+url.origin+'/login" method="post"></form>',
        {headers:{'content-type':'text/html','Set-Cookie':'OCSESSID=guest; Secure; HttpOnly'}});
    }
    if(url.pathname==='/index.php'&&params.method==='GET'&&params.headers.Cookie==='OCSESSID=member'){
      requests.smart++;
      const raw=await (await syntheticCatalog(input)).text();
      const session=expired?'<a href="/login">Вход</a>':'<a href="/my-account/">Кабинет</a>';
      return new Response(session+(changed?raw.replace('6500 ₽','6600 ₽'):raw),
        {headers:{'content-type':'text/html'}});
    }
  }
  errors.push('Unexpected vendor request');
  throw Error('External requests disabled');
};

async function relay(incoming){
  const url=new URL(incoming.url()),method=incoming.method(),path=url.pathname+url.search;
  assert.equal(url.origin,origin);
  const fromPortal=/^\/(cabinet|portal|api\/customer)\//.test(url.pathname);
  const port=fromPortal?portal.address().port:officePort;
  const source=await incoming.allHeaders(),headers={host};
  for(const field of ['content-type','origin','sec-fetch-site','cookie','x-remobile-client'])
    if(source[field])headers[field]=source[field];
  const body=incoming.postDataBuffer();
  return new Promise((resolve,reject)=>{
    const task=request({hostname:loop,port,path,method,headers,timeout:6000},async response=>{
      try{
        const chunks=[];
        for await(const part of response)chunks.push(part);
        const status=response.statusCode,bytes=Buffer.concat(chunks);
        const quoteChange=status===400&&url.pathname==='/api/workspace'&&method==='POST'&&JSON.parse(bytes).code==='price_changed';
        if(status>=400&&![401,403].includes(status)&&!quoteChange)errors.push([method,url.pathname,status]);
        if(status===200&&url.pathname.startsWith('/remobile/'))loaded.add(url.pathname.slice(10));
        if(status===200&&url.pathname==='/api/workspace'&&method==='POST')actions.push(JSON.parse(body).command.type);
        if(url.pathname.startsWith('/api/')){
          for(const privateText of [fakeEmail,fakePassword,'OCSESSID'])assert(!bytes.includes(privateText));
        }
        const forwarded={};
        for(const [key,value] of Object.entries(response.headers)){
          if(['connection','transfer-encoding','keep-alive'].includes(key))continue;
          forwarded[key]=Array.isArray(value)?value.join('\n'):value;
        }
        resolve({status,headers:forwarded,body:bytes});
      }catch(err){reject(err);}
    });
    task.on('error',reject);task.on('timeout',()=>task.destroy(Error('Loopback timeout')));
    task.end(body);
  });
}

async function login(account){
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1440,height:900}});
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>errors.push(err.name));
  await page.addInitScript(()=>{
    window.jobs=[];
    window.print=()=>{
      window.jobs.push(Array.from(document.querySelectorAll('#print-area article'),node=>({
        title:node.querySelector('h2')?.textContent,
        text:node.textContent.replace(/\s+/g,' '),
        id:node.querySelector('.receipt-cabinet strong')?.textContent,
      })));
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await page.route('**/*',async route=>{
    try{await route.fulfill(await relay(route.request()));}
    catch(err){errors.push([new URL(route.request().url()).pathname,err.name]);await route.abort();}
  });
  await page.goto(origin+'/cabinet/#login');
  const form=page.locator('#auth[action="/api/sign-in"]');
  await form.locator('[name=login]').fill(account.login);
  await form.locator('[name=password]').fill(account.password);
  await form.getByRole('button',{name:'Войти',exact:true}).click();
  await page.waitForURL(origin+'/office/');
  await page.locator('#workspace-view').waitFor();
  assert.equal((await api(page,'/api/session')).session.role,account.role||'owner');
  return page;
}
async function api(page,path,body,expected=200){
  const result=await page.evaluate(async({path,body})=>{
    const {apiFetch}=await import('/remobile/http-client.js');
    const res=await apiFetch(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
    return {status:res.status,data:await res.json()};
  },{path,body});
  assert.equal(result.status,expected,path);
  return result.data;
}
const state=async page=>(await api(page,'/api/workspace?mode=real')).state;
const deny=async(page,type,payload)=>api(page,'/api/workspace',{command:{type,payload},revision:0,requestId:randomUUID()},403);

try{
  const {passwordHash}=await import('../server/self-host/auth.mjs');
  const {startServer}=await import('../server/self-host/index.mjs');
  const {startPortal}=await import('../server/portal/index.mjs');
  const probe=createServer();
  probe.listen(0,loop);await once(probe,'listening');
  officePort=probe.address().port;
  await new Promise(done=>probe.close(done));
  crm=startServer({dbPath,portalDbPath,portalOrigin:origin,officePort,host:loop,port:0,
    username:owner.login,hash:passwordHash(owner.password),secret:randomUUID(),origin:'http://127.0.0.3:12161'});
  await once(crm,'listening');
  portal=startPortal({dbPath,portalDbPath,origin,staffLogin:true,trustProxy:true,port:0});
  await once(portal,'listening');
  const admin=await login(owner);
  for(const user of [manager,master]){
    await api(admin,'/api/staff',{action:'create',username:user.login,password:user.password,name:user.name,role:user.role});
  }
  const page=await login(manager);
  const el=selector=>page.locator(selector).first(),click=selector=>el(selector).click();
  await api(page,'/api/suppliers/smart48/status',undefined,403);
  await click('[data-action=intake]:visible');
  await el('[name=customer]').fill('Пробный заказ');
  await el('[name=phone]').fill('+70000000021');
  await el('#intake-device').fill('Samsung Galaxy A34');
  await el('#intake-device').press('Tab');
  assert.equal(await el('#intake-brand').inputValue(),'Samsung');
  await el('#intake-work').selectOption('display',{force:true});
  const options=page.locator('[data-action=intake-part-choose]');
  await options.nth(2).waitFor();
  const offer=el('.intake-stock-row');
  assert.match(await offer.innerText(),/TEST-94001/);
  assert.match(await offer.innerText(),/Цена кабинета Smart48/);
  assert(requests.smart>0&&requests.liberty>0);
  await options.first().click();
  assert.equal(await el('[name=repairTotalKopeks]').inputValue(),'10000');
  await el('[name=master]').selectOption({label:master.name},{force:true});
  await el('[name=deposit]').fill('1500');
  await click('.intake-print summary');
  await el('.intake-print input[value="2"]').check();
  await page.keyboard.press('Escape');
  const calls=requests.smart;
  changed=true;
  await click('[form=intake-form]');
  await page.locator('.form-error').filter({hasText:'Поставщик обновил'}).waitFor();
  assert.match((await el('#intake-supplier-choices').textContent()).replace(/\s/g,''),/Было6500₽,сейчас6600₽/);
  const untouched=await state(admin);
  assert.deepEqual([untouched.orders.length,untouched.purchases.length,untouched.transactions.length],[0,0,0]);
  assert.equal(await page.evaluate(()=>window.jobs.length),0);
  assert.equal(await el('[name=repairTotalKopeks]').inputValue(),'10000');
  await click('[form=intake-form]');
  await page.waitForFunction(()=>window.jobs.length===1);
  const [receipts]=await page.evaluate(()=>window.jobs);
  assert.equal(receipts.length,2);
  assert.deepEqual(receipts[0],receipts[1]);
  assert.match(receipts[0].text.replace(/\s/g,''),/10000,00/);
  assert.match(receipts[0].id,/^\d{8}$/);
  assert(requests.smart>calls,'Missing fresh supplier lookup on save');
  const saved=await state(admin),order=saved.orders[0];
  assert.deepEqual([saved.orders.length,saved.purchases.length,saved.transactions.length,order.parts.length,order.parts[0].sku,
    order.parts[0].status,order.laborKopeks,order.master,saved.transactions[0].amount],
    [1,1,1,1,'TEST-94001','pending',340000,master.name,150000]);
  console.log('Manager: real login, account + Liberty offers, original and fresh price, one purchase, two receipt copies with linked customer ID.');
  await click('[data-action=order-part-receive]');
  await click('[form=order-part-receive-form]');
  await el('[data-action=order-next][data-status=ready]').waitFor();
  assert.equal((await state(admin)).orders[0].parts[0].status,'reserved');
  const tech=await login(master);
  await tech.locator('.order-link').first().click();
  await tech.locator('.order-card').waitFor();
  const techState=await state(tech);
  assert.equal(techState.orders.length,1);
  assert.equal(techState.orders[0].customer,undefined);
  assert.deepEqual(techState.purchases,[]);
  for(const key of ['purchaseId','offerId','sourceFields','credentialScope'])assert(!Object.hasOwn(techState.orders[0].parts[0],key));
  assert.equal(techState.orders[0].parts[0].unitCost,660000);
  assert.equal(await tech.locator('.order-card [data-action=issue]:visible').count(),0);
  assert.equal(await tech.locator('.order-doc-menu:visible').count(),0);
  await deny(tech,'order.issue',{orderId:order.id});
  await api(tech,'/api/suppliers/smart48/status',undefined,403);
  await tech.locator('[data-action=order-next][data-status=ready]').click();
  await tech.waitForFunction(()=>document.querySelector('#status-select')?.selectedOptions[0].textContent==='Готов'||document.querySelector('.order-stage')?.textContent.trim()==='Готов');
  assert.equal((await state(admin)).orders[0].status,'ready');
  await page.reload();
  await click('[data-action=status-filter][data-status=ready]');
  await click('.order-link');
  await click('.order-card-footer [data-action=issue]');
  const confirm=el('button[form=order-issue-form]');
  assert(await confirm.isDisabled());
  assert.deepEqual((await page.locator('.issue-summary strong').allTextContents()).map(s=>s.replace(/\D/g,'')),['10000','1500','8500']);
  await click('#order-issue-form [name=paymentMethod] + .choice-trigger');
  await page.locator('.choice-menu').getByRole('option',{name:'Безналичная оплата',exact:true}).click();
  await confirm.click();
  await page.waitForFunction(()=>window.jobs.length===1);
  const [warranty]=await page.evaluate(()=>window.jobs);
  assert.equal(warranty.length,1);
  assert.match(warranty[0].text,/Гарантийный талон/i);
  assert.equal(warranty[0].id,receipts[0].id);
  await click('.order-doc-menu summary');
  await click('[data-action=print][data-kind=package]');
  await page.waitForFunction(()=>window.jobs.length===2);
  const documents=await page.evaluate(()=>window.jobs[1]);
  assert.equal(documents.length,3);
  assert.match(documents[0].title,/Акт/i);
  assert.match(documents[1].title,/Гарантийный талон/i);
  assert.match(documents[2].title,/Расчёт/i);
  for(const record of documents){
    assert.equal(record.id,receipts[0].id);
    assert.match(record.text.replace(/\s/g,''),/10000,00/);
  }
  const done=await state(admin);
  assert.equal(done.orders[0].status,'issued');
  assert.equal(done.orders[0].parts[0].status,'consumed');
  assert.deepEqual(done.transactions.map(o=>[o.account,o.amount]).sort(),[['bank',850000],['cash',150000]]);
  assert.equal(done.stock.reduce((n,item)=>n+item.quantity,0),0);
  expired=true;
  const url='/api/suppliers?supplier=smart48&q=Samsung%20Galaxy%20A34&component=display&fresh=1';
  const unavailable=await api(admin,url);
  assert.equal(unavailable.offers.length,0);
  assert.equal(unavailable.suppliers[0].status,'error');
  assert.equal(unavailable.suppliers[0].errors[0].code,'smart48_auth');
  // Do not force this request. A cached result must become unusable after losing the account.
  const restricted=await api(page,url.replace('&fresh=1',''));
  assert.equal(restricted.offers.length,0);
  assert.equal(restricted.suppliers[0].errors[0].code,'supplier_check_failed');
  assert.equal(requests.login,1);
  assert.deepEqual(actions,['order.intakeWithPart','order.receiveSelectedPart','order.status','order.issue']);
  const employee=(await api(admin,'/api/staff')).users.find(user=>user.username===master.login);
  await api(admin,'/api/staff',{id:employee.id,revision:employee.revision,action:'disable'});
  const attempt=tech.waitForResponse(r=>new URL(r.url()).pathname==='/api/workspace'&&r.request().method()==='POST');
  await tech.evaluate(async orderId=>{
    const {apiFetch}=await import('/remobile/http-client.js');
    await apiFetch('/api/workspace',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({command:{type:'order.note',payload:{orderId,text:'Старая вкладка'}},revision:4,requestId:crypto.randomUUID()})});
  },order.id);
  assert.equal((await attempt).status(),401);
  await tech.waitForURL(origin+'/cabinet/#login');
  assert.deepEqual((await state(admin)).orders[0].notes,done.orders[0].notes);
  assert.deepEqual(errors,[]);
  for(const file of ['http-client.js','app.js','desk.css','service-tariffs-data.js','work-offers.js','intake-print.js','print.js','issue.js'])
    assert(loaded.has(file),file);
  console.log('Roles and issue passed. One cash advance, one bank payment, one stock consumption, warranty and package with matching ID.');
  console.log('Repricing, lost account and revoked operator checked. Production assets:',loaded.size);
}catch(err){
  console.error('Stage diagnostics',requests,actions,errors);
  throw err;
}finally{
  await browser.close();
  if(portal?.listening)await new Promise(done=>portal.close(done));
  if(crm?.listening)await new Promise(done=>crm.remobileShutdown(done));
  rmSync(folder,{recursive:true,force:true});
}
