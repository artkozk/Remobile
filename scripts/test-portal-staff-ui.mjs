// Two in-memory SQLite databases. All browser requests go directly to the
// application handler. No listening sockets, system clipboard, site or device.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright-core';
import {createApplication} from '../server/self-host/index.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {createStaff} from '../server/self-host/staff.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {createCustomerApi} from '../server/portal/customer.mjs';
import {canManagePortal} from '../public/remobile/portal-staff.js';
import {state as example} from './visual-fixture.mjs';

const origin='https://crm.example.test',site='https://service.example.test';
const db=openDatabase(':memory:'),sqlite=new DatabaseSync(':memory:');
const portal=createCustomerApi({origin:site,db,sqlite});
const username='owner-test',password=randomUUID();
const options={db,origin,username,hash:passwordHash(password),secret:randomUUID(),localOnly:true};
const app=createApplication({...options,portal}),offline=createApplication(options);
const staff=createStaff(db.sqlite,username);
for(const role of ['manager','technician']){
  staff.change({role:'owner',username},{action:'create',username:role,password,name:'Тест '+role,scope:'all',role});
}
await loadWorkspace(db,'real',false);
const setOrders=orders=>db.sqlite.prepare("UPDATE remobile_workspaces SET data=? WHERE id='real'")
  .run(JSON.stringify({...example,orders}));
const getWorkspace=()=>db.sqlite.prepare("SELECT data,revision FROM remobile_workspaces WHERE id='real'").get();
const customer=(action,body,cookie='')=>portal.handle(new Request(site+'/api/customer/'+action,{
  method:body?'POST':'GET',headers:{origin:site,cookie,'content-type':'application/json'},body:JSON.stringify(body),
}));
const signed=await customer('register',{login:'qa-client',password:randomUUID(),consent:true});
assert.equal(signed.status,200);
const clientCookie=signed.headers.get('set-cookie').split(';')[0];
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server']});
let portalCalls=0,unexpected=0;
async function session(operator,handler=app){
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1280,height:720}});
  page.setDefaultTimeout(5000);
  page.on('pageerror',()=>unexpected++);
  page.on('console',message=>{if(message.text().includes('example.invalid'))unexpected++;});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
      if(window.rejectCopy)throw new Error();
      window.copied=text===document.querySelector('#portal-code')?.value;
    }}});
  });
  await page.route('**/*',async route=>{
    const r=route.request(),url=new URL(r.url());
    if(url.origin!==origin||url.pathname.startsWith('/api/suppliers')){
      unexpected++;return route.abort();
    }
    if(url.pathname.startsWith('/api/portal/'))portalCalls++;
    const response=await handler(new Request(r.url(),{method:r.method(),headers:await r.allHeaders(),body:r.postDataBuffer()}));
    await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  });
  await page.goto(origin+'/login');
  await page.fill('#login-form [name=username]',operator);
  await page.fill('#login-form [name=password]',password);
  await page.click('#login-form [type=submit]');
  await page.waitForSelector('.orders-titlebar');
  await page.waitForSelector('.order-archive-status:empty',{state:'attached'});
  await page.evaluate(()=>document.fonts.ready);
  return page;
}

const sizes=[[1280,720],[720,390],[390,844],[375,800],[320,640]];
async function layout(page,view){
  const positions=[];
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const result=await page.evaluate(()=>{
      const all=selector=>Array.from(document.querySelectorAll(selector)).filter(el=>el.clientWidth);
      const overflow=all('html,.orders-titlebar,.orders-titlebar button,.drawer-content,.portal-access,.portal-inbox,.portal-request,.portal-buttons,.portal-message,#portal-code')
        .filter(el=>el.scrollWidth>el.clientWidth+1);
      const small=innerWidth<=600?all('[data-action=portal-feedback],.portal-access button,.portal-access summary,.portal-inbox button,.portal-request summary')
        .filter(el=>el.offsetWidth<44||el.offsetHeight<44):[];
      const visibleButtons=all('.orders-titlebar .btn');
      const header=document.querySelector('.orders-titlebar h1').getBoundingClientRect();
      const stacked=visibleButtons.some(b=>b.getBoundingClientRect().top>=header.bottom);
      const queue=document.querySelector('.orders-tools').getBoundingClientRect();
      return {failures:[...overflow,...small].map(el=>el.className||el.id),stacked,geometry:[header.x,header.y,queue.x,queue.y]};
    });
    assert.deepEqual(result.failures,[],view+' '+width+'px');
    assert.equal(result.stacked,false,'Header wrapped '+view+' '+width);
    positions.push(result.geometry);
  }
  await page.setViewportSize({width:1280,height:720});
  return positions;
}
const openOrder=async page=>{
  await page.locator('.order-link[data-id=o0]').click();
  await page.click('#order-tab-info');
};
const status=(page,text)=>page.locator('.portal-status').filter({hasText:text}).waitFor();
const action=(page,key)=>page.locator('[data-portal="'+key+'"]:visible').first().click();
const close=async page=>{
  await page.keyboard.press('Escape');
  await page.locator('#drawer[open]').waitFor({state:'detached'});
};
const inviteButton='[data-portal=invite]';
const inbox='[data-action=portal-feedback]';

try{
  const ownerSession={portal:true,role:'owner',scope:'all'};
  assert(canManagePortal(ownerSession,'real'));
  assert(canManagePortal({...ownerSession,role:'admin'},'real'));
  for(const patch of [{portal:'true'},{portal:false},{role:'technician'},{scope:'own'}]){
    assert.equal(canManagePortal({...ownerSession,...patch},'real'),false);
  }
  assert.equal(canManagePortal(ownerSession,'demo'),false);
  setOrders(example.orders);
  const inactive=await session(username,offline);
  const baseline=await layout(inactive,'disconnected');
  for(const page of [inactive,await session('technician')]){
    assert.equal(await page.locator(inbox).count(),0);
    await openOrder(page);
    assert.equal(await page.locator('.portal-access').count(),0);
    await page.close();
  }
  assert.equal(portalCalls,0);
  setOrders([]);
  const empty=getWorkspace();
  const page=await session('manager');
  assert.equal(await page.locator('.order-link,[data-action=export-orders]').count(),0);
  await page.click(inbox);
  await page.getByText('Пока нет заявок').waitFor();
  const message='Разбит дисплей.\n<img src=x onerror=alert(1)> '+'А'.repeat(250);
  const contact='inbox@example.invalid';
  assert.equal((await customer('feedback',{name:'Ирина',message,contact,consent:true})).status,200);
  await action(page,'reload');
  await page.locator('.portal-request summary').click();
  assert.equal(await page.locator('.portal-message img,.portal-message a').count(),0);
  assert.equal(await page.locator('.portal-message p').textContent(),message);
  await layout(page,'incoming');
  await page.setViewportSize({width:320,height:640});
  await action(page,'process');
  await page.getByText('Заявка обработана',{exact:true}).waitFor();
  await page.locator('.portal-request summary').click();
  assert.equal(await page.locator('[data-portal=process]').count(),0);
  assert(sqlite.prepare('SELECT processed_by FROM customer_feedback').get().processed_by);
  const seed=sqlite.prepare('INSERT INTO customer_feedback (id,name,contact,message,created_at,consent_at) VALUES (?,?,?,?,?,?)');
  for(let n=0;n<50;n++)seed.run(randomUUID(),'Проверка '+n,contact,'Диагностика экрана',new Date().toISOString(),new Date().toISOString());
  await action(page,'reload');
  await page.getByText('1–50 из 51').waitFor();
  await action(page,'next');
  await page.getByText('51 из 51',{exact:true}).waitFor();
  await action(page,'prev');
  await page.getByText('1–50 из 51').waitFor();
  await page.route('**/api/portal/feedback*',r=>r.fulfill({status:403,json:{error:contact}}),{times:1});
  await action(page,'reload');
  await page.getByText(/Доступ закрыт/).waitFor();
  assert(!await page.locator('body').evaluate((node,key)=>node.textContent.includes(key),contact));
  await close(page);
  assert.deepEqual(getWorkspace(),empty);
  setOrders(example.orders);
  const initial=getWorkspace();
  await page.reload();
  await openOrder(page);
  await status(page,'Не выдан');
  await page.locator('.portal-access summary').focus();
  await page.keyboard.press('Enter');
  await action(page,'invite');
  const field=page.locator('#portal-code');
  const first=await field.inputValue();
  assert(/^[a-zA-Z0-9_-]{24}$/.test(first));
  assert.equal(await page.locator('.order-card .btn.primary').count(),1);
  assert(!await page.evaluate(code=>[location.href,document.documentElement.outerHTML,JSON.stringify(history.state),
    JSON.stringify(localStorage),JSON.stringify(sessionStorage)].some(x=>x?.includes(code)),first));
  await layout(page,'issued');
  await action(page,'copy');
  await page.waitForFunction(()=>window.copied);
  await page.evaluate(()=>window.rejectCopy=true);
  await action(page,'copy');
  await page.getByText('Скопируйте выделенный код вручную.').waitFor();
  assert(await field.evaluate(node=>node.selectionEnd-node.selectionStart===node.value.length));
  await action(page,'revoke');
  await action(page,'cancel');
  assert(first===await field.inputValue());
  await action(page,'hide');
  assert.equal(await field.count(),0);
  await action(page,'replace');
  await action(page,'cancel');
  await action(page,'replace');
  await action(page,'invite');
  const code=await field.inputValue();
  assert(code!==first);
  await close(page);
  assert.equal(await field.count(),0);
  assert.equal((await customer('claim',{code:first},clientCookie)).status,400);
  const claim=await customer('claim',{code},clientCookie);
  assert.equal(claim.status,200);
  assert.deepEqual((await claim.json()).devices.flatMap(d=>d.orders.map(o=>o.number)),['12560']);
  await openOrder(page);
  await status(page,'Подключён');
  await page.click('.portal-access summary');
  assert.equal(await page.locator(inviteButton).count(),0);
  await action(page,'revoke');
  await action(page,'cancel');
  assert.equal((await (await customer('session',undefined,clientCookie)).json()).devices.length,1);
  await action(page,'revoke');
  await action(page,'confirm-revoke');
  await status(page,'Не выдан');
  assert.equal((await (await customer('session',undefined,clientCookie)).json()).devices.length,0);
  assert.deepEqual(getWorkspace(),initial);
  const owner=await session(username);
  assert.deepEqual(await layout(owner,'enabled'),baseline,'Title and order actions moved');
  await openOrder(owner);
  await status(owner,'Не выдан');
  await owner.click('.portal-access summary');
  await action(owner,'invite');
  await owner.locator('#portal-code').waitFor();
  await owner.click('.portal-access summary');
  await owner.locator('#portal-code').waitFor({state:'detached'});
  await action(page,'invite');
  await page.getByText(/Данные изменились/).waitFor();
  assert.equal(await field.count(),0);
  await action(page,'reload');
  await status(page,'Код выдан');
  assert.equal(await field.count(),0);
  await close(page);
  await owner.close();
  // An old single-page tab still has the previous name. Detect a mismatch
  // even when the first status response already belongs to the new client.
  const changed=structuredClone(example.orders);changed[0].customer='Другой клиент';
  setOrders(changed);
  await openOrder(page);
  await status(page,'Клиент изменился');
  assert.equal(await page.locator('.portal-access button').count(),0);
  await page.reload();
  await openOrder(page);
  await status(page,'Данные изменились');
  await page.click('.portal-access summary');
  assert.equal(await page.locator(inviteButton).count(),0);
  await action(page,'revoke');
  await action(page,'confirm-revoke');
  await status(page,'Не выдан');
  await page.route('**/api/portal/invite',r=>r.abort(),{times:1});
  await action(page,'invite');
  await page.getByText(/Нет подтверждения/).waitFor();
  assert.equal(await page.locator(inviteButton).count(),0);
  await action(page,'reload');
  await status(page,'Не выдан');
  // Two rapid taps cannot issue two different codes. A response for this
  // order must not show up in the next tab after the drawer is repainted.
  let release,received,sendCount=0;
  const delayed=new Promise(resolve=>{release=resolve;});
  const pending=new Promise(resolve=>{received=resolve;});
  await page.route('**/api/portal/invite',async route=>{
    sendCount++;
    const r=route.request();
    const response=await app(new Request(r.url(),{method:r.method(),headers:await r.allHeaders(),body:r.postDataBuffer()}));
    received(response.status);
    await delayed;
    await route.fulfill({status:response.status,json:await response.json()});
  });
  await page.locator(inviteButton).evaluate(b=>{b.click();b.click();});
  assert.equal(await pending,200);
  await page.click('#order-tab-items');
  release();
  await page.click('#order-tab-info');
  await status(page,'Код выдан');
  assert.equal(sendCount,1);
  assert.equal(await field.count(),0);
  await page.close();
  assert.equal(unexpected,0);
  console.log('Portal staff UI passed: empty queue, feedback, roles, one-time code, claim, revoke, stale client, conflict, failed write. Widths:',sizes.map(([w])=>w).join(', '));
}finally{await browser.close();sqlite.close();db.close();}
