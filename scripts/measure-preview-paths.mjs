// Local synthetic comparison only. One practice and three measured attempts.
// Use on another checkout only with exactly the same preview*.{mjs,js,css} files.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {testPreview} from './test-preview-host.mjs';
import {balance,available,paid,dueFor} from '../public/remobile/shared.js';

const browser=await chromium.launch({args:['--disable-background-networking','--no-proxy-server']});
const records=[];
try{
 for(let i=0;i<4;i++)await testPreview(async origin=>{
  const page=await browser.newPage({locale:'ru-RU',viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const workspace=()=>page.evaluate(async()=>{const {apiFetch}=await import('/remobile/http-client.js');return (await (await apiFetch('/api/workspace')).json()).state});
  const setup=async()=>{await page.goto(origin);await page.waitForSelector('.order-link');await page.waitForSelector('.order-archive-status:empty',{state:'attached'})};
  let actions=0;
  const click=async selector=>{actions++;await page.locator(selector).first().click()};
  const fill=async(sel,value)=>{actions++;await page.fill(sel,value)};
  const run=async(task,fn)=>{
    actions=0;
    const start=performance.now();
    await fn();
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    const ms=Math.round(performance.now()-start);
    records.push({i,task,ms,actions});
  };
  await setup();
  const seed=await workspace(),o=seed.orders[[0,0,9,16][i]];
  // Choose only orders with agreed positive outstanding amounts.
  const target=i===2?seed.orders[1]:o;
  assert.ok(dueFor(seed,target)>0&&target.priceConfirmed!==false);
  await run('find',async()=>{
    await fill('#main-search',String(target.number));
    await page.waitForFunction(()=>document.querySelectorAll('tbody .order-link').length===1);
    const balanceCell=page.locator('.order-balance');
    const due=dueFor(seed,target);
    if(!(await balanceCell.count())&&paid(seed,target.id)){
      await click('.order-link');await page.waitForSelector('.order-amount-due');
    }
    const result=await page.locator(await page.isVisible('.order-amount-due')?'.order-amount-due':'.orders-table td.money').first().innerText();
    assert.ok(result.replace(/\s/g,'').includes(String(due/100).replace('.',',')));
  });
  await setup();
  await run('cash',async()=>{
    await click('nav [data-page=finance]');await page.waitForSelector('.cash-total');
    const cash=(await page.locator('#workspace-view').innerText()).replace(/\s/g,'');
    assert.ok(cash.includes('5900')&&cash.includes('4400')&&cash.includes('1500'));
    assert.equal(balance(seed,'cash'),590000);
  });
  await setup();
  await run('stock',async()=>{
    const part=seed.stock[5*i];
    await click('nav [data-page=stock]');await fill('#main-search',part.sku);
    await page.waitForFunction(()=>document.querySelectorAll('tr[data-action=stock-detail]').length===1);
    const row=page.locator('tr[data-action=stock-detail]');
    assert.ok((await row.innerText()).includes(part.sku));
    assert.equal(Number(await row.locator('.numeric').nth(2).innerText()),available(seed,part));
  });
  await setup();
  const customer=seed.orders[i+1];
  await run('intake',async()=>{
    await click('[data-action=intake]');await fill('[name=customer]',customer.customer);
    const choice=page.locator('#existing-clients option').first();
    await fill('[name=customer]',await choice.getAttribute('value'));
    assert.ok(await page.inputValue('[name=phone]'));
    await fill('#intake-device',customer.device);
    await fill('[name=fault]',customer.fault);
    await fill('[name=serial]','SAMPLE-'+i);
    if(await page.inputValue('[name=appearance]'))await fill('[name=appearance]','');
    await click('[form=intake-form]');await page.waitForSelector('.order-card');
  });
  const created=(await workspace()).orders[0];
  assert.ok(created.serial==='SAMPLE-'+i&&!created.appearance);
  await setup();
  const ready=seed.orders.filter(o=>o.status==='ready')[i%2];
  await page.click('[data-action=status-filter][data-status=ready]');
  await page.getByRole('button',{name:'Открыть заказ '+ready.number,exact:true}).click();
  await page.waitForSelector('.order-card');
  await run('issue',async()=>{
    await click('#drawer [data-action=issue]');
    await click('#order-issue-form .choice-trigger');await click('.choice-menu [role=option]:text-is("Наличные")');
    await click('[form=order-issue-form]');await page.waitForSelector('.order-card');
  });
  const result=await workspace();assert.equal(result.orders.find(o=>o.id===ready.id).status,'issued');
  assert.equal(balance(result,'cash'),590000+dueFor(seed,ready));
  await page.close();
 });
 console.log(JSON.stringify(records));
 for(const task of new Set(records.map(r=>r.task))){
   const sample=records.filter(r=>r.i&&r.task===task);
   console.log(task,'median ms',sample.map(r=>r.ms).sort((a,b)=>a-b)[1],'actions',sample.map(r=>r.actions));
 }
}finally{await browser.close()}
