import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright-core';
import {balance,dueFor,rub} from '../public/remobile/shared.js';

// Real self-host routes, disposable storage, synthetic owner and a fresh browser profile.
const host='127.0.0.1',probe=createServer().listen(0,host);
await once(probe,'listening');
const {port}=probe.address(),origin='http://'+host+':'+port;
await new Promise(resolve=>probe.close(resolve));
for(const key of Object.keys(process.env))if(key.startsWith('REMOBILE_'))delete process.env[key];
process.env.REMOBILE_LOCAL_ONLY='1';
const username='launch-owner',password=randomUUID(),errors=[];
const temp=await mkdtemp(join(tmpdir(),'remobile-first-launch-')),dbPath=join(temp,'first.sqlite');
const originalFetch=globalThis.fetch;
globalThis.fetch=(input,init)=>{
  if(new URL(input?.url||input).origin===origin)return originalFetch(input,{...init,redirect:'error'});
  errors.push('Server attempted an external request');
  throw new Error('External requests are disabled');
};
let browser,server;
try{
  const {startServer}=await import('../server/self-host/index.mjs');
  const {passwordHash}=await import('../server/self-host/auth.mjs');
  server=startServer({dbPath,origin,port,host,username,hash:passwordHash(password),secret:randomUUID()});
  await once(server,'listening');
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking','--no-proxy-server']});
  const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1366,height:840}});
  context.setDefaultTimeout(7500);
  await context.addInitScript(()=>{window.print=()=>{};});
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin||url.searchParams.get('mode')==='demo'||url.pathname==='/api/procurement'||
      (url.pathname==='/api/suppliers/smart48/status'&&route.request().method()!=='GET')){
      errors.push('Unexpected vendor, demo or external request');
      return route.abort();
    }
    if(url.pathname==='/api/suppliers')return route.fulfill({json:{offers:[],suppliers:[]}});
    return route.continue();
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  const headers=async()=>({origin,'x-remobile-client':await page.evaluate(()=>localStorage.getItem('remobile.client')||'')});
  async function get(path){
    const response=await page.request.get(origin+path,{headers:await headers()});
    assert.equal(response.status(),200,path);
    return response.json();
  }
  const workspace=()=>get('/api/workspace?mode=real');
  const nav=name=>page.click('nav [data-page="'+name+'"]');
  const tab=name=>page.click('[data-settings-tab="'+name+'"]');
  async function choose(selector,value){
    const option=page.locator(selector+' option[value="'+value+'"]');
    const name=await option.textContent();
    await page.click(selector+' + .choice-trigger');
    await page.getByRole('option',{name,exact:true}).click();
  }
  const fill=async(form,values)=>{
    for(const [name,value] of Object.entries(values))await page.fill('#'+form+' [name="'+name+'"]',value);
  };
  async function save(action){
    const [response]=await Promise.all([
      page.waitForResponse(r=>new URL(r.url()).pathname==='/api/workspace'&&r.request().method()==='POST'),
      typeof action==='function'?action():page.click(action),
    ]);
    assert.equal(response.status(),200);
    await response.finished();
    return response.request().postDataJSON();
  }
  const send=async(data,status)=>{
    const response=await page.request.post(origin+'/api/workspace?mode=real',{headers:await headers(),data});
    assert.equal(response.status(),status,data.command.type);
    return response.json();
  };
  async function overview(){
    await nav('overview');
    await page.waitForSelector('#month-overview[aria-busy=false] .stat-value');
    assert.deepEqual(await page.locator('.shift-stage strong').allTextContents(),['0','0','0','0']);
    assert.equal(await page.locator('.shift-ring strong').textContent(),'0');
    assert.equal(await page.locator('[data-order-status=due] strong').textContent(),rub(0));
    assert.deepEqual(await page.locator('#month-overview .stat-value').allTextContents(),['0','0',rub(0),rub(0)]);
    assert.equal(await page.locator('.queue-empty,.queue-order,.overview-log').count(),0);
    assert.equal(await page.locator('.overview-supplier .money').textContent(),rub(0));
  }
  async function onlyOwner(){
    assert.deepEqual((await get('/api/staff')).users.map(u=>[u.username,u.role]),[[username,'owner']]);
    assert.deepEqual((await get('/api/staff/invitations')).invitations,[]);
  }
  async function denyManualLogin(name){
    // Independent HTTP request without the signed-in browser's cookies or client key.
    const response=await fetch(origin+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},
      body:JSON.stringify({username:name,password})});
    assert.equal(response.status,401);
    assert.equal(response.headers.has('set-cookie'),false);
    assert.equal((await response.json()).client,undefined);
  }
  await page.goto(origin+'/');
  await page.evaluate(()=>localStorage.setItem('remobile.mode','demo'));
  await fill('login-form',{username,password});
  await page.click('#login-form [type=submit]');
  await page.waitForSelector('#enter-office');
  assert.equal(await page.locator('.app-shell').count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('remobile.mode')),'demo');
  await page.click('#enter-office');
  await page.waitForSelector('.staff-logout');
  assert.equal(await page.locator('[data-action=mode],.desk-demo').count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('remobile.mode')),null);
  assert.equal(await page.locator('.desk-session [data-action=refresh]').count(),1);
  const initial=await workspace();
  assert.equal(initial.revision,0);
  for(const key of ['orders','catalog','stock','purchases','transactions','movements'])assert.deepEqual(initial.state[key],[]);
  await onlyOwner();
  await overview();
  await nav('settings');
  await tab('transfer');
  await page.waitForSelector('[data-transfer=import]');
  await page.waitForSelector('[data-transfer=export]');
  await tab('integrations');
  await page.waitForSelector('#smart48-status');
  await tab('staff');
  await page.waitForSelector('.staff-row[data-account=owner]');
  assert.equal(await page.locator('.staff-row').count(),1);
  await page.waitForSelector('[data-staff=invite]');
  await page.waitForSelector('[data-staff=create]');
  await tab('service');
  const defaults=initial.state.settings.manualEmployees;
  assert.ok(defaults.length>0);
  for(const name of defaults)await denyManualLogin(name);
  assert.equal(await page.inputValue('#settings-form [name=employees]'),defaults.join(', '));
  const master='Учебный мастер';
  const config={name:'Мастерская запуска',city:'Тестовый город',address:'Тестовая, 1',phone:'+70000000023',
    defaultLabor:'1550.55',employees:master,warrantyText:'30 дней',warrantyTerms:'Учебная гарантия',intakeTerms:'Условия приёмки'};
  await fill('settings-form',config);
  await save('#settings-form [type=submit]');
  await page.reload();
  await nav('settings');
  await tab('service');
  for(const [key,value] of Object.entries(config))assert.equal(await page.inputValue('#settings-form [name="'+key+'"]'),value,key);
  const settings=(await workspace()).state.settings;
  assert.equal(settings.defaultLabor,155055);
  assert.deepEqual(settings.manualEmployees,[master]);
  await onlyOwner();
  console.log('Empty real dashboard, saved service details and manual technician names without accounts passed.');

  await tab('launch');
  for(const [account,amount] of [['cash','2500.01'],['bank','0']]){
    await choose('#opening-balance-form [name=account]',account);
    await fill('opening-balance-form',{amount,reason:'Стартовая сверка'});
    const packet=await save('#opening-balance-form [type=submit]');
    await page.locator('#opening-balance-form option[value="'+account+'"]').waitFor({state:'detached'});
    const before=await workspace();
    assert.equal((await send(packet,200)).replayed,true);
    const duplicate={...packet,revision:before.revision,requestId:randomUUID()};
    assert.equal((await send(duplicate,400)).code,'already_initialized');
    assert.deepEqual(await workspace(),before);
    await page.reload();
    await nav('settings');
    await tab('launch');
    assert.equal(await page.locator('#opening-balance-form option[value="'+account+'"]').count(),0);
  }
  await page.getByText('Начальные остатки обеих касс сохранены.').waitFor();
  assert.equal(await page.locator('#opening-balance-form').count(),0);
  const opened=await workspace(),{openingBalances,transactions}=opened.state;
  assert.deepEqual([openingBalances.cash.amount,openingBalances.bank.amount],[250001,0]);
  assert.equal(openingBalances.bank.transactionId,null);
  assert.deepEqual(transactions.map(t=>[t.id,t.account,t.kind,t.amount]),[[openingBalances.cash.transactionId,'cash','opening',250001]]);
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('[data-action=download-backup]')]);
  const backup=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.equal(backup.mode,'real');
  assert.equal(backup.workspace.revision,opened.revision);
  assert.deepEqual(backup.workspace.state.openingBalances,openingBalances);
  assert.deepEqual(backup.workspace.state.orders,[]);
  assert.deepEqual(backup.records,[]);
  await overview();
  console.log('One positive opening, one zero opening, replay, rejection of duplicates and first JSON backup passed.');

  await nav('orders');
  await page.click('[data-action=intake]');
  await fill('intake-form',{customer:'Учебный клиент',device:'iPhone 11',fault:'Нет звука',repairTotalKopeks:'2300',deposit:'300'});
  await save('[form=intake-form]');
  await page.waitForSelector('.order-card');
  await save(()=>choose('#order-card-master',master));
  await save('[data-action=order-next][data-status=repair]');
  await save('[data-action=order-next][data-status=ready]');
  await page.click('#drawer [data-action=issue]');
  const due=200000;
  assert.equal(await page.locator('.issue-summary strong').last().textContent(),rub(due));
  const confirm=page.locator('[form=order-issue-form]');
  assert.ok(await confirm.isDisabled());
  await choose('#order-issue-form [name=paymentMethod]','split');
  await fill('order-issue-form',{cash:'1000',bank:'999.99'});
  assert.equal(await page.locator('[data-issue-message]').textContent(),'Осталось распределить '+rub(1));
  assert.ok(await confirm.isDisabled());
  await page.click('#drawer [data-action=close]');
  const ready=await workspace(),order=ready.state.orders[0];
  assert.equal(order.status,'ready');
  assert.equal(order.master,master);
  assert.equal(dueFor(ready.state,order),due);
  await onlyOwner();
  await denyManualLogin(master);
  // Deferral is an explicit API contract. A failed split is never a deferral.
  const issue=extra=>({requestId:randomUUID(),revision:ready.revision,command:{type:'order.issue',payload:{
    orderId:order.id,expectedStatus:'ready',expectedDueKopeks:due,paymentMethod:'deferred',payments:[],paymentDeferred:true,...extra}}});
  const shortSplit={paymentMethod:'split',paymentDeferred:false,
    payments:[{account:'cash',amount:100000},{account:'bank',amount:99999}]};
  for(const invalid of [shortSplit,{paymentDeferred:false,expectedDebtKopeks:due},{},{expectedDebtKopeks:due-1}]){
    const rejection=await send(issue(invalid),400);
    assert.match(rejection.error,/подтверждённым остатком/);
    assert.deepEqual(await workspace(),ready);
  }
  await send(issue({expectedDebtKopeks:due}),200);
  const issued=(await workspace()).state;
  assert.equal(issued.orders[0].status,'issued');
  assert.equal(issued.orders[0].paymentDeferred,true);
  assert.deepEqual(issued.transactions,ready.state.transactions);
  await page.reload();
  await nav('orders');
  await page.click('.orders-tab[data-status=issued]');
  await page.click('.order-link[data-id="'+order.id+'"]');
  assert.equal(await page.locator('.order-amount-due strong').textContent(),rub(due));
  await page.click('#drawer [data-action=order-pay]');
  await choose('#order-payment-form [name=paymentMethod]','bank');
  await fill('order-payment-form',{bank:'2000'});
  await save('[form=order-payment-form]');
  const paid=(await workspace()).state;
  assert.equal(paid.orders[0].paymentDeferred,false);
  assert.equal(dueFor(paid,paid.orders[0]),0);
  assert.deepEqual([balance(paid,'cash'),balance(paid,'bank')],[280001,200000]);
  await onlyOwner();
  const sqlite=new DatabaseSync(dbPath,{readOnly:true});
  try{
    assert.deepEqual(sqlite.prepare('SELECT id FROM remobile_workspaces').all().map(row=>row.id),['real']);
    assert.equal(sqlite.prepare('SELECT count(*) AS n FROM remobile_staff').get().n,0);
  }finally{sqlite.close();}
  assert.deepEqual(errors,[]);
  console.log('Underpayment warning, exact confirmation of deferred debt, card settlement and sole real workspace passed.');
}finally{
  try{await browser?.close();}
  finally{
    if(server)await new Promise(resolve=>server.remobileShutdown(resolve));
    globalThis.fetch=originalFetch;
    await rm(temp,{recursive:true,force:true});
  }
}
