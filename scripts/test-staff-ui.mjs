import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {startServer} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';

// Synthetic loopback service, temporary browser context, no real workspace or vendor traffic.
const probe=createServer().listen(0,'127.0.0.1');
await once(probe,'listening');
const {port}=probe.address(),origin='http://127.0.0.1:'+port;
await new Promise(resolve=>probe.close(resolve));
process.env.REMOBILE_LOCAL_ONLY='1';
const username='qa-owner',password=randomUUID(),masterPassword=randomUUID();
const server=startServer({dbPath:':memory:',origin,port,host:'127.0.0.1',username,hash:passwordHash(password),secret:randomUUID()});
let browser;
try{
  await once(server,'listening');
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-background-networking']});
  const page=await browser.newPage({viewport:{width:1366,height:840},locale:'ru-RU',serviceWorkers:'block'});
  const errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(new URL(response.url()).pathname+' '+response.status());});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin&&url.pathname==='/api/suppliers/smart48/status'){
      if(route.request().method()==='GET')return route.continue();
      assert.equal(route.request().postData(),'{}');
      const at='2026-12-18T00:01:02.000Z';
      return route.fulfill({json:{status:'verified',channel:'account',checkedAt:at,lastSuccessAt:at}});
    }
    if(url.origin!==origin||url.pathname==='/api/suppliers')return route.abort();
    return route.continue();
  });
  const click=selector=>page.locator(selector).first().click();
  async function checkLayout(name){
    for(const width of [1366,390,320]){
      await page.setViewportSize({width,height:840});
      const overflow=await page.evaluate(async()=>{
        await document.fonts.ready;
        return [...document.querySelectorAll('#smart48-status,#smart48-status .btn,#staff-panel,.staff-row,.staff-actions,.staff-editor,.staff-panel .btn,html')]
          .filter(node=>node.clientWidth&&node.scrollWidth>node.clientWidth+1).map(node=>node.className||node.tagName);
      });
      assert.deepEqual(overflow,[],name+' '+width+'px');
      if(process.env.VISUAL_DIR){
        await mkdir(process.env.VISUAL_DIR,{recursive:true});
        await page.locator('#staff-panel').screenshot({path:join(process.env.VISUAL_DIR,'staff-'+name+'-'+width+'.png')});
        if(name==='editor'){
          await click('[data-settings-tab=integrations]');
          await page.locator('#settings-panel-integrations').screenshot({path:join(process.env.VISUAL_DIR,'smart48-status-'+width+'.png')});
          await click('[data-settings-tab=staff]');
        }
      }
    }
    await page.setViewportSize({width:1366,height:840});
  }
  async function login(name,pass){
    await page.fill('#login-form [name=username]',name);
    await page.fill('#login-form [name=password]',pass);
    await click('#login-form button[type=submit]');
    await page.waitForSelector('.staff-logout');
  }
  await page.goto(origin+'/');
  await login(username,password);
  await click('nav [data-page=settings]');
  await click('[data-settings-tab=integrations]');
  await page.locator('#smart48-status').getByText(/Проверок пока не было|Настройка кабинета не завершена/).waitFor();
  await click('#smart48-status button');
  await page.locator('#smart48-status').getByText(/Цены подтверждены/).waitFor();
  assert.match(await page.locator('#smart48-status').innerText(),/Цены кабинета[\s\S]+03:01 МСК/);
  await click('[data-settings-tab=staff]');
  await click('[data-staff=create]');
  await page.fill('#staff-form [name=name]','Тестовый мастер');
  await page.fill('#staff-form [name=username]','technician');
  const scope=page.locator('#staff-form [name=scope]');
  assert.equal(await scope.inputValue(),'own');
  await page.selectOption('#staff-form [name=role]','manager');
  assert.equal(await scope.isVisible(),false);
  await page.selectOption('#staff-form [name=role]','technician');
  await checkLayout('editor');
  await page.fill('#staff-form [name=password]',masterPassword);
  await click('#staff-form [type=submit]');
  await page.waitForSelector('[data-staff=update]');
  await checkLayout('list');
  await click('[data-staff=update]');
  assert.equal(await page.inputValue('#staff-form [name=password]'),'');
  await checkLayout('edit');
  await click('[data-staff=disable]');
  await click('#staff-form [type=submit]');
  await page.getByText('Отключён',{exact:true}).waitFor();
  await click('[data-staff=update]');
  await click('[data-staff=enable]');
  await click('#staff-form [type=submit]');
  await page.locator('.staff-row:has-text("Тестовый мастер") .enabled').waitFor();
  const clientHeader=async()=>({'x-remobile-client':await page.evaluate(()=>localStorage.getItem('remobile.client')||'')});
  const workspace=await (await page.request.get(origin+'/api/workspace',{headers:await clientHeader()})).json();
  assert.ok(workspace.state.settings.employees.includes('Тестовый мастер'));
  let revision=workspace.revision;
  for(const master of ['Тестовый мастер','Другой мастер']){
    const response=await page.request.post(origin+'/api/workspace',{headers:{origin,...await clientHeader()},data:{
      revision,requestId:randomUUID(),command:{type:'order.create',payload:{master,customer:'Имя клиента',device:'Телефон',fault:'Диагностика'}},
    }});
    assert.equal(response.status(),200);
    revision++;
  }
  await click('.staff-logout');
  await login('technician',masterPassword);
  assert.equal(await page.locator('[data-action=intake]:visible').count(),0);
  assert.equal(await page.locator('nav [data-page=settings]:visible,nav [data-page=finance]:visible').count(),0);
  assert.equal(await page.locator('.order-link').count(),1);
  await click('.order-link');
  await page.waitForSelector('#note-form');
  assert.equal(await page.locator('#drawer [data-action=issue],#drawer [data-action=order-pay]').count(),0);
  assert.equal(await page.locator('#order-card-master').isDisabled(),true);
  await page.fill('#note-form textarea','Проверка комментария');
  await click('#note-form [type=submit]');
  await page.locator('.order-events').getByText(/Проверка комментария/).waitFor();
  await click('#drawer [data-action=close]');
  await click('.staff-logout');
  await page.waitForSelector('#login-form');
  assert.deepEqual(errors,[]);
  console.log('Проверено управление доступом, 1366/390/320 px, вход мастера, заказ, комментарий, выход.');
}finally{
  await browser?.close();
  await new Promise(resolve=>server.remobileShutdown(resolve));
}
