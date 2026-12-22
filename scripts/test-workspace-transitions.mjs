import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { server,state,owner } from './visual-fixture.mjs';
import { rub } from '../public/remobile/shared.js';

const baseline=process.env.MEASURE_ONLY==='1';
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,
  ignoreDefaultArgs:['--hide-scrollbars'],args:['--disable-background-networking']});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1280,height:520},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const nav=async key=>page.locator('nav [data-page="'+key+'"]').click();
  const anchors=()=>page.evaluate(()=>{
    const top=selector=>document.querySelector(selector).getBoundingClientRect().top;
    return {logo:top('.desk-brand'),end:top('.staff-logout'),body:top('#workspace-view'),scroll:document.querySelector('.desk-sidebar').scrollTop};
  });
  const at=new Date(Date.now()+2000).toISOString();
  for(const [account,direction] of [['cash','out'],['bank','in']])state.transactions.unshift({
    kind:'transfer',account,direction,description:'Перевод между кассами',amount:70000,at,transferId:'t',
  });
  await page.goto(origin);
  await page.waitForSelector('.orders-table');
  const start=await anchors();
  await page.mouse.move(72,240);
  await page.mouse.wheel(0,800);
  await page.waitForTimeout(150);
  const scrolled=await anchors();
  await nav('settings');
  const selected=await anchors();
  console.log('1280x520 before wheel, after wheel, after settings',start,scrolled,selected);
  if(!baseline){
    assert.deepEqual(scrolled,start);
    assert.deepEqual(selected,start);
    await page.click('[data-settings-tab=service]');
    await page.fill('#settings-form [name=name]','Тестовый сервис, временное имя');
    await page.click('[data-settings-tab=staff]');
    await page.click('[data-settings-tab=service]');
    assert.equal(await page.inputValue('#settings-form [name=name]'),'Тестовый сервис, временное имя');
    let confirmed=false;
    page.once('dialog',async dialog=>{confirmed=dialog.message().includes('несохранённые');await dialog.accept();});
    await nav('parts');
    assert.ok(confirmed);
    await page.click('[data-action=quote-model]');
    await page.waitForSelector('#parts-model .quote-row');
    assert.notEqual(await page.locator('#main-search').getAttribute('aria-expanded'),'true');
    await nav('finance');
    assert.equal(await page.locator('.cash-workspace table').count(),0);
    assert.equal(await page.locator('.cash-total dd').textContent(),rub(590000));
    await page.click('.cash-workspace [data-action=ledger-all]');
    await page.waitForSelector('#transaction-list tbody tr');
    const amounts=await page.locator('#transaction-list tbody tr td.money').allTextContents();
    assert.deepEqual(amounts.slice(0,2).sort(),['+'+rub(70000),'−'+rub(70000)]);
    assert.equal(await page.locator('nav [data-tab=transactions][aria-current=page]:visible').count(),1);
    await nav('orders');
    await page.setViewportSize({width:390,height:700});
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    assert.ok(await page.evaluate(()=>scrollY>0));
    const mobile=page.locator('.desk-mobile-menu');
    assert.equal(await mobile.evaluate(el=>Math.round(el.getBoundingClientRect().y)),0);
    await mobile.click();
    assert.equal(await page.locator('main').evaluate(el=>el.inert),true);
    await page.keyboard.press('Escape');
    assert.equal(await mobile.evaluate(el=>document.activeElement===el),true);
    await mobile.click();
    await nav('clients');
    assert.equal(await page.evaluate(()=>scrollY),0);
    await mobile.click();
    await page.setViewportSize({width:1366,height:768});
    await page.waitForFunction(()=>!document.querySelector('main').inert);
    await nav('stock');
    await page.click('[data-tab=movements]');
    assert.equal(await page.locator('#low-filter').count(),0);
    // Empty role-filtered data after reload must not bring hidden modules back.
    Object.assign(owner,{role:'technician',scope:'own',permissions:['orders','stock','parts']});
    state.orders=[];state.stock=[];state.movements=[];
    await page.reload();
    await page.waitForSelector('.app-shell');
    for(const key of ['stock','parts','orders']){
      await nav(key);
      const visible=await page.locator('nav [data-page]:visible').evaluateAll(nodes=>nodes.map(el=>el.dataset.page));
      assert.deepEqual(visible,owner.permissions);
      assert.equal(await page.locator('[data-action=stock-intake],[data-action=intake],[data-action=catalog-import]').count(),0);
    }
    assert.deepEqual(errors,[]);
    console.log('Verified short menu, settings draft, model shortcut, transfer ledger, mobile navigation, role and empty state.');
  }
} finally {
  await browser.close();server.close();
}
