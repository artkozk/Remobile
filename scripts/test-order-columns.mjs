import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';
import {normalizeColumns,nestedFields} from '../public/remobile/order-columns.js';

// Persist only valid layout metadata. A stale preference cannot request another
// field from the order, move the status control, hide the number or make a cycle.
const malformed=normalizeColumns({
  number:{shown:false,parent:'date'},date:{parent:'amount'},status:{parent:'number'},
  privateNote:{parent:'number'},device:{shown:false},fault:{parent:'device'},
});
assert.equal(malformed.number.shown,true);
assert.deepEqual(nestedFields(malformed),{});
assert(!JSON.stringify(malformed).includes('privateNote'));

await testPreview(async origin=>{
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking','--no-proxy-server'],
  });
  const dir=process.env.COLUMNS_DIR;
  if(dir)await mkdir(dir,{recursive:true});
  try{
    const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',viewport:{width:1440,height:900},reducedMotion:'reduce'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const errors=[];
    const page=await context.newPage();
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(5000);
    const ready=async()=>{
      await page.waitForSelector('.order-link');
      await page.waitForSelector('.order-archive-status:empty',{state:'attached'});
      await page.evaluate(()=>document.fonts.ready);
    };
    const snap=async name=>{if(dir)await page.screenshot({path:join(dir,name+'.png')});};
    const toggle=()=>page.click('.desk-column-menu summary');
    const child=key=>page.locator('[data-order-child='+key+']');
    const visible=key=>page.locator('[data-order-column='+key+']');
    const width=key=>page.locator('[data-order-width='+key+']');
    const cell=key=>page.locator('.orders-table tbody tr').first().locator('[data-column='+key+']');
    const heading=key=>page.locator('.orders-table th[data-heading='+key+']');
    const part=(parent,key)=>cell(parent).locator('[data-order-field='+key+']');
    const switchRole=async role=>{
      await page.locator('.preview-marker:visible').first().click();
      await Promise.all([page.waitForEvent('load'),page.click('[data-preview-role='+role+']')]);
      await ready();
    };
    const fit=async(width,height)=>{
      await page.setViewportSize({width,height});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow at '+width);
    };
    await page.goto(origin);await ready();
    assert.equal(await page.locator('thead th:visible').count(),10);
    const description=await cell('fault').locator('.desk-cell-value').innerText();
    await toggle();
    await snap('editor');
    await width('fault').fill('246');await page.keyboard.press('Tab');
    for(const key of ['date','master','kind','deviceType','fault']){
      await child(key).check();
      assert.equal(await heading(key).count(),0);
      assert(await width(key).isDisabled());
      assert.equal(await page.evaluate(()=>document.activeElement?.dataset.orderChild),key);
    }
    assert((await part('device','fault').innerText()).includes(description));
    assert.equal(await width('number').inputValue(),'204');
    assert((await cell('number').boundingBox()).width>=200);
    assert.equal(await part('number','date').count(),1);
    assert.equal(await cell('number').locator('[data-order-field]').count(),3);
    await page.uncheck('[data-order-detail=customer]');
    assert.equal(await cell('customer').locator('.order-cell-meta').count(),0);
    await page.click('[data-column-key=master][data-step="-1"]');
    await toggle();await snap('desktop');
    await page.reload();await ready();
    const keys=await cell('number').locator('[data-order-field]').evaluateAll(nodes=>nodes.map(node=>node.dataset.orderField));
    assert.deepEqual(keys,['master','date','kind']);
    assert.equal(await cell('customer').locator('.order-cell-meta').count(),0);
    const saved=await page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.startsWith('remobile.orders.columns.v4.')));
    assert.equal(saved.length,1);
    assert(!saved[0][1].includes(description));
    assert.deepEqual(JSON.parse(saved[0][1]),normalizeColumns(JSON.parse(saved[0][1])));
    for(const [w,h] of [[1280,720],[1280,520],[1024,576],[768,1024],[640,360],[390,844],[360,800],[320,640]]){
      await fit(w,h);
      assert.equal(await part('number','master').isVisible(),w>=768,'manual group '+w);
      if(w<680)assert(await page.locator('.mobile-order-device').first().isVisible());
      if([768,390].includes(w))await snap('grouped-'+w);
      await toggle();
      const bounds=await page.locator('.columns-editor').boundingBox();
      assert(bounds.x>=0&&bounds.x+bounds.width<=w+1,'editor width '+w+' '+JSON.stringify(bounds));
      const overflow=await page.locator('.columns-editor').evaluate(node=>node.scrollWidth-node.clientWidth);
      assert(overflow<=1,'editor overflow '+w+' '+overflow);
      if(w===320)await snap('mobile-editor');
      await toggle();
    }
    await fit(1280,720);
    await toggle();
    await width('number').fill('104');await page.keyboard.press('Tab');
    await child('kind').uncheck();
    assert(await heading('kind').isVisible());
    assert(!await page.isChecked('[data-order-group=kind]'));
    await child('fault').uncheck();
    assert.equal(await width('fault').inputValue(),'246');
    assert(await width('fault').isEnabled());
    assert(await heading('fault').isVisible());
    await child('fault').check();
    await visible('device').uncheck();
    assert(await child('fault').isDisabled());
    assert(!await child('fault').isChecked());
    assert(await heading('fault').isVisible());
    await visible('device').check();
    await visible('fault').uncheck();
    assert.equal(await cell('fault').count(),0);
    await child('fault').check();
    assert(await visible('fault').isChecked());
    await toggle();
    await switchRole('technician');
    const roleView=await page.evaluate(async()=>{
      const {apiFetch}=await import('/remobile/http-client.js');
      const {state,session}=await (await apiFetch('/api/workspace')).json();
      const allowed=new Set(state.orders.map(order=>String(order.id)));
      const keys=[...document.querySelectorAll('.orders-table tbody tr')].map(row=>row.dataset.id);
      return {role:session.role,visible:keys.length,scoped:keys.every(id=>allowed.has(id))};
    });
    assert.equal(roleView.role,'technician');
    assert(roleView.visible>0&&roleView.scoped);
    assert(!await child('master').isChecked());
    assert(!await child('fault').isChecked());
    assert.equal(await width('fault').inputValue(),'178');
    await toggle();await child('kind').focus();await page.keyboard.press('Space');
    assert(await child('kind').isChecked());await toggle();
    await switchRole('owner');
    assert(await child('master').isChecked());
    assert.equal(await width('number').inputValue(),'104');
    assert(await child('fault').isChecked());
    assert(!await child('kind').isChecked());
    assert(await heading('kind').isVisible());
    await toggle();await page.click('[data-action=reset-order-columns]');await toggle();
    assert.equal(await page.locator('thead th:visible').count(),8);
    assert(await page.isChecked('[data-order-group=kind]'));
    assert.equal(await page.locator('.orders-table [data-order-field]').count(),0);
    await fit(768,1024);
    assert(await page.locator('.orders-table.tablet-queue').isVisible());
    await fit(1440,900);
    assert.equal(await page.locator('thead th:visible').count(),10);
    assert.deepEqual(errors,[]);
    console.log('C02 · manual groups, automatic layout, separate fields, width, rank, reset and isolated roles passed.');
  }finally{await browser.close();}
});
