// Local synthetic owner. Import and repeat inside an isolated in-memory SQLite instance.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {chromium} from 'playwright-core';
import {openDatabase} from '../server/self-host/database.mjs';
import {createApplication} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {printMarkup} from '../public/remobile/print.js';
import {balance} from '../public/remobile/shared.js';

const dir=process.argv[2]||process.env.VISUAL_DIR;
if(dir)await mkdir(dir,{recursive:true});
const db=openDatabase(':memory:'),username='test-owner',password=randomUUID();
const server=createServer(async(req,res)=>{
  const body=req.method==='POST'?{body:Readable.toWeb(req),duplex:'half'}:{};
  const reply=await app(new Request(origin+req.url,{method:req.method,headers:req.headers,...body}));
  res.writeHead(reply.status,Object.fromEntries(reply.headers));
  res.end(Buffer.from(await reply.arrayBuffer()));
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const app=createApplication({db,origin,username,hash:passwordHash(password),secret:randomUUID()});
const current=()=>loadWorkspace(db,'real',false);
const errors=[];
const at='2024-01-15T12:00:00.000Z';
const orderId='archive-test-order';
const records=[
  ['orders',{id:orderId,number:72190,legacy:true,customer:'Тестовый клиент',device:'iPhone 13 Pro Max',
    createdAt:at,status:'issued',parts:[],notes:[],laborKopeks:650000,paidKopeks:650000,
    sourceFields:{'Основание':'Тестовый ремонт'}}],
  ['transactions',{id:'archive-test-transaction',at,category:'Архив',signedKopeks:650000}],
  ['stock',{id:'archive-test-stock',name:'Тестовый дисплей',sku:'TEST-ARCHIVE',quantity:2,unitCost:440000}],
];
const bundle={format:'remobile-livesklad-v1',datasets:records.map(([kind,data])=>({
  kind,runId:'test-archive-'+kind,expected:1,records:[{id:data.id,sortAt:at,searchText:String(data.number||data.id),data}],
}))};
let browser;
try{
  const snapshot=await current();
  await mutateWorkspace(db,'real',{requestId:randomUUID(),revision:snapshot.revision,command:{type:'finance.contribution',
    payload:{amount:45001,account:'cash',description:'Контрольный остаток'}}},username);
  const initial=(await current()).state;
  assert.equal(balance(initial,'cash'),45001);
  browser=await chromium.launch({headless:true,args:['--disable-background-networking']});
  const page=await browser.newPage({viewport:{width:360,height:800},serviceWorkers:'block',reducedMotion:'reduce',
    hasTouch:true,isMobile:true,locale:'ru-RU'});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin||url.pathname==='/api/suppliers')return route.abort();
    return route.continue();
  });
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',reply=>{if(reply.status()>=400)errors.push(new URL(reply.url()).pathname+' '+reply.status());});
  page.setDefaultTimeout(5000);
  const screenshot=async name=>{if(dir)await page.screenshot({path:join(dir,name+'.png')});};
  const click=selector=>page.locator(selector).first().click();
  const nav=async section=>{
    if(await page.locator('.desk-mobile-menu').isVisible())await click('[data-action=mobile]');
    await click('nav [data-page="'+section+'"]');
  };
  await page.goto(origin);

  // F02. Check labels, autocomplete hints and returning without persisting passwords.
  const login=page.locator('#login-form'),register=page.locator('#register-form');
  assert.equal(await login.locator('[name=username]').getAttribute('autocomplete'),'username');
  assert.equal(await login.locator('[name=password]').getAttribute('autocomplete'),'current-password');
  assert.equal(await register.locator('[name=password]').getAttribute('autocomplete'),'new-password');
  assert.equal(await register.locator('[name=code]').getAttribute('autocomplete'),'one-time-code');
  await click('.login-recovery summary');
  assert.match(await login.innerText(),/Лайвсклада/);
  assert.match(await login.innerText(),/Сотруднику.*владелец/);
  assert.match(await login.innerText(),/доверенный компьютер с Windows/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await screenshot('recovery');
  await login.locator('[name=username]').fill(username);
  await login.locator('[name=password]').fill(randomUUID());
  await click('[data-auth=register]');
  assert(await register.isVisible());
  assert.equal(await login.locator('[name=password]').inputValue(),'');
  await register.locator('[name=code]').fill(randomUUID());
  await click('[data-auth=login]');
  assert.equal(await register.locator('[name=code]').inputValue(),'');
  assert.equal(await login.locator('[name=username]').inputValue(),username);
  assert(await login.locator('[name=username]').evaluate(n=>n===document.activeElement));
  await login.locator('[name=password]').fill(password);
  await click('#login-form button[type=submit]');
  await page.locator('.order-archive-status:empty').waitFor({state:'attached'});

  // F06. Switch between every settings panel, then verify the saved value after a fresh load.
  await nav('settings');
  const warranty=page.locator('#settings-form [name=warrantyText]');
  const tab=key=>click('[data-settings-tab='+key+']');
  await tab('service');
  const term='45 календарных дней';
  await warranty.fill(term);
  for(const key of ['integrations','launch','staff','transfer','service']){
    await tab(key);
    assert(await page.locator('#settings-panel-'+key).isVisible());
    assert.equal(await warranty.inputValue(),term);
  }
  assert.notEqual((await current()).state.settings.warrantyText,term);
  await click('#settings-form [type=submit]');
  await page.getByText('Настройки сохранены',{exact:true}).waitFor();
  await page.reload();
  await page.locator('.order-archive-status:empty').waitFor({state:'attached'});
  await nav('settings');
  await tab('service');
  assert.equal(await warranty.inputValue(),term);
  const loaded=(await current()).state;
  const sample={id:'warranty-preview',number:51001,device:'Контрольный телефон',customer:'Учебный клиент',createdAt:new Date().toISOString(),parts:[],workLines:[],agreedKopeks:0};
  assert.ok(printMarkup(loaded,sample,'warranty').includes(term));
  await click('[data-shift-help]');
  const guidance=await page.locator('#drawer').innerText();
  for(const label of ['Создать','Выдать','Сотрудники','Подключения','Импорт и экспорт'])assert(guidance.includes(label),label);
  await click('#drawer [data-action=close]');

  // E06. Feed the exact same archive twice. Importing initial stock is allowed once.
  await page.setViewportSize({width:1280,height:720});
  await nav('archive');
  const upload=async(action)=>{
    const rows=()=>db.sqlite.prepare('SELECT count(*) AS n FROM remobile_legacy').get().n;
    const before=rows();
    const loaded=page.waitForResponse(r=>r.url().includes('/api/workspace')&&r.request().method()==='GET');
    await page.locator('#migration-bundle').setInputFiles({name:'sample.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify(bundle))});
    if(action!=='repeat'){
      await page.waitForSelector('[data-archive-apply]');
      assert.equal(rows(),before);
      assert.match(await page.locator('#migration-review').innerText(),/Склад · добавить 1/);
      if(action==='cancel')await page.setViewportSize({width:320,height:780});
      assert(await page.locator('[data-archive-cancel]').evaluate(button=>button===document.activeElement));
      for(const name of ['apply','cancel']){
        const box=await page.locator('[data-archive-'+name+']').boundingBox();
        assert(box&&box.x>=0&&box.x+box.width<=page.viewportSize().width,'Confirmation should fit the viewport.');
      }
      await screenshot(action==='cancel'?'archive-review-mobile':'archive-review');
      await click(action==='cancel'?'[data-archive-cancel]':'[data-archive-apply]');
    }
    assert.equal((await loaded).status(),200);
    if(action==='cancel'){assert.equal(rows(),0);await page.setViewportSize({width:1280,height:720});return;}
    await page.locator('.archive-toolbar').getByText(/Заказы 1.*Транзакции 1.*Остатки 1/).waitFor();
  };
  await upload('cancel');
  await upload('apply');
  await page.locator('#archive-kind').selectOption('orders',{force:true});
  await page.locator('#archive-results [data-id="'+orderId+'"]').waitFor();
  await page.locator('#main-search').fill('72191');
  await page.locator('#archive-results').getByText('Нет записей в выбранном разделе.').waitFor();
  await page.locator('#main-search').fill('72190');
  await page.locator('#archive-results [data-action=archive-record]').waitFor();
  await click('#archive-results [data-action=archive-record]');
  await page.locator('.legacy-fields').getByText('Тестовый ремонт').waitFor();
  assert.match(await page.locator('#drawer').innerText(),/Историческая запись из LiveSklad/);
  await screenshot('archive-source');
  await click('#drawer [data-action=order]');
  await page.locator('#drawer .order-card').waitFor();
  assert.match(await page.locator('#drawer').innerText(),/72190/);
  await click('#order-tab-info');
  assert(await page.getByText('Исходные данные LiveSklad',{exact:true}).isVisible());
  await click('#drawer [data-action=close]');
  await nav('orders');
  await click('[data-action=status-filter][data-status=all]');
  await page.locator('.orders-table tbody tr[data-id="'+orderId+'"]').waitFor();
  await nav('archive');
  await upload('repeat');
  const {state:live}=await current(),{state:combined}=await loadWorkspace(db,'real',true);
  assert.deepEqual(live.transactions,initial.transactions);
  assert.deepEqual(live.movements,initial.movements);
  assert.deepEqual(live.orders,initial.orders);
  assert.equal(balance(live,'cash'),45001);
  assert.equal(balance(live,'bank'),0);
  assert.equal(live.stock.length,1);
  assert.equal(live.stock[0].quantity,2);
  assert.equal(combined.orders.filter(o=>o.id===orderId).length,1);
  assert.deepEqual(combined.legacyCounts,{orders:1,transactions:1,stock:1});
  assert.deepEqual([...new Set(errors)],[]);
  console.log('F02, F06, E06 OK: recovery, settings, source fields and duplicate archive.');
}finally{
  await browser?.close();
  server.close();
  db.close();
}
