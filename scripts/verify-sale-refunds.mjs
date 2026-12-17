// Exercise the real authenticated API and UI against synthetic, in-memory records only.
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

const db=openDatabase(':memory:'),username='operator',password=randomUUID();
const dir=process.env.REFUND_VISUAL_DIR||'test-results/refunds';
await mkdir(dir,{recursive:true});
const server=createServer(async(req,res)=>{
  const body=req.method==='POST'?{body:Readable.toWeb(req),duplex:'half'}:{};
  const response=await app(new Request(base+req.url,{method:req.method,headers:req.headers,...body}));
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const app=createApplication({db,origin:base,username,hash:passwordHash(password),secret:randomUUID()});
const act=async(type,payload)=>{
  const {revision}=await loadWorkspace(db,'real',false);
  return mutateWorkspace(db,'real',{requestId:randomUUID(),revision,command:{type,payload}},'Тест');
};
const {resultId:stockId}=await act('stock.receive',{name:'Защитное стекло',quantity:3,unitCost:1200,sku:'TEST'});
await act('sale.create',{cashKopeks:29999,discountKopeks:1,lines:[{kind:'stock',stockId,unitPriceKopeks:10000,quantity:3}]});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-background-networking']});
  const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  const click=selector=>page.locator(selector).first().click();
  const button=page.locator('button[type="submit"][form="sale-refund-form"]');
  const hint=page.locator('#sale-refund-hint');
  const qty=page.locator('#sale-refund-form [name^="qty-"]');
  const reason=page.locator('#sale-refund-form [name="reason"]');
  const amount=()=>page.locator('#sale-refund-amount').innerText();
  const open=async()=>{
    await click('[data-action="sale-refund"]');
    await qty.waitFor();
    assert(await button.isDisabled());
    assert.match(await hint.innerText(),/количество/);
  };
  await page.goto(base);
  await page.fill('[name="username"]',username);
  await page.fill('[name="password"]',password);
  await click('#login-form button');
  await click('nav [data-page="sales"]');
  await click('[data-action="sale-detail"]');
  await open();
  await qty.fill('1');
  assert.match(await amount(),/99,99/);
  assert.match(await hint.innerText(),/причину/);
  assert(await button.isDisabled());
  await reason.fill('Проверка');
  await reason.press('Enter');
  assert.ok(await button.evaluate(button=>document.activeElement===button));
  assert.equal((await loadWorkspace(db,'real',false)).state.sales[0].refunds.length,0);
  assert(await button.isEnabled());
  await qty.fill('4');
  assert(await button.isDisabled());
  await qty.fill('1');
  for(const [width,height] of [[1440,900],[320,640]]){
    await page.setViewportSize({width,height});
    await page.locator('#drawer').screenshot({path:join(dir,'refund-'+width+'.png')});
    assert(await page.locator('#sale-refund-form').evaluate(form=>form.scrollWidth<=form.clientWidth+1));
  }
  // Another operator commits between preview and confirmation. A stale
  // request must not refund anything, and reopening requires fresh consent.
  await act('finance.contribution',{amount:100,account:'bank',description:'Параллельное изменение'});
  await button.click();
  await page.waitForSelector('#drawer .form-error:not(:empty)');
  assert.equal((await loadWorkspace(db,'real',false)).state.sales[0].refunds.length,0);
  assert(await button.isDisabled());
  assert.equal(await qty.inputValue(),'0');
  await qty.fill('1');
  await reason.fill('Повторная проверка');
  assert(await button.isEnabled());
  await button.click();
  await open();
  await qty.fill('1');
  assert.match(await amount(),/100/);
  await qty.fill('2');
  assert.match(await amount(),/200/);
  await reason.fill('Оставшиеся две единицы');
  await button.click();
  await page.waitForSelector('[data-action="sale-print"]');
  assert.equal(await page.locator('[data-action="sale-refund"]').count(),0);
  const {state}=await loadWorkspace(db,'real',false);
  assert.deepEqual(state.sales[0].refunds.map(r=>r.amountKopeks),[9999,20000]);
  assert.equal(state.stock[0].quantity,3);
  assert.deepEqual(errors,[]);
  console.log('Refund UI OK: zero and invalid counts blocked, revision conflict reset, discount and previous returns reflected, stock restored, no third refund.');
}finally{
  await browser?.close();
  server.close();
  db.close();
}
