import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';

await testPreview(async origin=>{
  const browser=await chromium.launch({args:['--disable-background-networking','--no-proxy-server']});
  try{
    const context=await browser.newContext({locale:'ru-RU',viewport:{width:1280,height:720},reducedMotion:'reduce'});
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const errors=[];
    const page=await context.newPage();page.setDefaultTimeout(4800);
    page.on('pageerror',e=>errors.push(e.message));
    const hit=action=>page.click('[data-action="'+action+'"]');
    const wait=n=>page.waitForFunction(n=>document.querySelectorAll('.orders-table tbody tr').length===n,n);
    const choose=async(id,label)=>{
      await page.click('#'+id+' + .choice-trigger');
      await page.getByRole('option',{name:label,exact:true}).click();
    };
    const role=async name=>{
      await page.click('.preview-marker:visible');
      await Promise.all([page.waitForEvent('load'),page.click('[data-preview-role="'+name+'"]')]);
      await page.waitForSelector('.order-link');
    };
    const edit=async()=>{if(!await page.isVisible('#order-preset-name'))await hit('edit-order-filter');};
    const save=async name=>{await edit();await page.fill('#order-preset-name',name);await hit('save-order-filter');};
    await page.goto(origin);await wait(20);
    await hit('order-filters');
    await page.check('#order-overdue');await wait(2);
    await choose('master-filter','Алексей Мастеров');
    await choose('location-filter','Мастерская');
    await page.fill('#main-search','12560');await wait(1);
    await save('Срок · цех');
    const stored=await page.evaluate(()=>Object.entries(localStorage).find(([key])=>key.startsWith('remobile.orders.filters.v2.'))[1]);
    assert.ok(!stored.includes('12560'));
    await page.reload();await wait(2);
    assert.ok(await page.isChecked('#order-overdue'));
    assert.equal(await page.inputValue('#master-filter'),'Алексей Мастеров');
    assert.equal(await page.inputValue('#location-filter'),'Мастерская');
    await hit('reset-order-filter');await wait(25);
    await choose('order-stage-filter','В ремонте');await wait(5);
    await save('Ремонт');assert.equal(await page.locator('#order-preset option').count(),3);
    await save(' СРОК   · цех ');await page.waitForSelector('.preset-error');
    assert.equal(await page.locator('#order-preset option').count(),3);
    await choose('order-preset','Срок · цех');await wait(2);
    await choose('order-preset','Ремонт');await wait(5);
    await choose('master-filter','Игорь Тестов');await wait(4);
    await edit();await page.fill('#order-preset-name','Цех <2>');await hit('update-order-filter');
    await page.reload();await wait(4);
    assert.equal(await page.inputValue('#order-preset-name'),'Цех <2>');
    await edit();await hit('move-preset-left');
    assert.equal(await page.locator('#order-preset option').nth(1).textContent(),'Цех <2>');
    await page.reload();await wait(4);
    await hit('order-filters');
    assert.equal(await page.locator('[data-preset-id]').first().textContent(),'Цех <2>');
    await page.setViewportSize({width:360,height:800});
    await page.locator('.orders-scroll').waitFor({state:'visible'});
    const quickTop=()=>page.locator('.orders-scroll').evaluate(n=>n.getBoundingClientRect().top+scrollY);
    const top=await quickTop();
    for(const [name,n] of [['Срок · цех',2],['Цех <2>',4]]){
      await page.getByRole('button',{name,exact:true}).click();
      await wait(n);assert.equal(await quickTop(),top);
      assert.equal(await page.locator('.order-quick [aria-pressed=true]').textContent(),name);
    }
    await hit('order-filters');
    const tops=[];
    for(const [width,height] of [[1280,720],[1104,720],[900,540],[768,1024],[390,844],[360,800],[320,640]]){
      await page.setViewportSize({width,height});
      const result=await page.evaluate(()=>({
        overflow:[document.documentElement,...document.querySelectorAll('.orders-extra-filters :is(.btn,label,.choice-trigger)')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.outerHTML.slice(0,100)),
        height:document.querySelector('.orders-scroll').clientHeight,
        top:document.querySelector('.orders-scroll').getBoundingClientRect().top+scrollY,
      }));
      assert.deepEqual(result.overflow,[],width+'px');
      assert.ok(result.height>90,width+'px empty viewport, '+result.height);
      tops.push([width,Math.round(result.top)]);
      if(process.env.ORDER_CAPTURE)await page.screenshot({path:process.env.ORDER_CAPTURE+'/filters-'+width+'.png',fullPage:false});
      await choose('order-preset','Срок · цех');await wait(2);
      assert.equal(await page.locator('.orders-scroll').evaluate(n=>n.getBoundingClientRect().top+scrollY),result.top);
      await choose('order-preset','Цех <2>');await wait(4);
    }
    await page.setViewportSize({width:1280,height:720});
    await edit();page.once('dialog',d=>d.dismiss());await hit('delete-order-filter');
    assert.equal(await page.locator('#order-preset option').count(),3);
    page.once('dialog',d=>d.accept());await hit('delete-order-filter');
    assert.equal(await page.locator('#order-preset option').count(),2);
    await choose('order-preset','Срок · цех');await wait(2);
    await role('technician');await hit('order-filters');
    assert.equal(await page.locator('#order-preset option').count(),1);
    assert.equal(await page.inputValue('#order-preset-name'),'');
    await save('Мастерская');await role('owner');await wait(2);
    assert.equal(await page.inputValue('#order-preset-name'),'Срок · цех');
    assert.equal(await page.locator('#order-preset option').count(),2);
    const other=await context.newPage();await other.goto(origin);await other.click('[data-action=edit-order-filter]');
    await other.fill('#order-preset-name','Новая смена');await other.click('[data-action=save-order-filter]');
    await save('Устаревший набор');assert.match(await page.innerText('.preset-error'),/другой вкладке/);
    await page.reload();await wait(2);
    assert.equal(await page.inputValue('#order-preset-name'),'Новая смена');
    const key=await page.evaluate(()=>Object.keys(localStorage).find(k=>k.startsWith('remobile.orders.filters.v2.')&&k.includes('owner')));
    assert.ok(key);
    await page.evaluate(key=>{
      localStorage.setItem(key.replace('filters.v2.','filter.v1.'),JSON.stringify({stage:'repair',overdue:false}));
      localStorage.removeItem(key);
    },key);
    await page.reload();await wait(5);
    assert.equal(await page.inputValue('#order-stage-filter'),'repair');
    await hit('reset-order-filter');await page.reload();await wait(20);
    await page.evaluate(key=>{
      const data=JSON.parse(localStorage.getItem(key));
      data.items[0].master='Отсутствует';data.active=data.items[0].id;
      localStorage.setItem(key,JSON.stringify(data));
    },key);
    await page.reload();await page.waitForSelector('.preset-error');await wait(0);
    assert.match(await page.innerText('.preset-error'),/недоступны/);
    await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}});});
    await page.reload();await wait(20);await hit('order-filters');await save('Без хранения');
    assert.match(await page.innerText('.preset-error'),/не разрешил/);
    assert.deepEqual(errors,[]);
    console.log('C02 presets: two distinct queries, restore, update/rename, cancel/delete, duplicate, roles, stale tab and layout',JSON.stringify(tops));
  }finally{await browser.close();}
});
