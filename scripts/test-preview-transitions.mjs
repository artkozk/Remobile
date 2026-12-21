import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';

await testPreview(async origin=>{
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking','--no-proxy-server'],
  });
  const errors=[];
  try{
    const context=await browser.newContext({
      locale:'ru-RU',serviceWorkers:'block',viewport:{width:1440,height:900},reducedMotion:'reduce',
    });
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).origin===origin)return route.continue();
      errors.push('external request');return route.abort();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.name));
    page.on('response',r=>{if(r.status()>=400)errors.push([new URL(r.url()).pathname,r.status()]);});
    const nav=section=>page.locator('nav [data-page="'+section+'"]').first().click();
    const figures=async selector=>{
      const values=page.locator(selector+'[aria-busy=false] .stat-value');
      await values.first().waitFor();
      const result=(await values.allInnerTexts()).map(s=>s.replace(/\s+/g,' '));
      assert.equal(result.length,4);
      return result;
    };
    const overview=async()=>{await nav('overview');return figures('#month-overview');};
    await page.goto(origin+'/');
    await page.waitForSelector('.order-link');
    assert.equal(await page.evaluate(async()=>{
      const {apiFetch}=await import('/remobile/http-client.js');
      return (await (await apiFetch('/api/workspace')).json()).session.role;
    }),'owner');

    // A06. Escape belongs to the inner disclosure before the dialog.
    await page.locator('.order-link').filter({hasText:'12560'}).first().click();
    const dialog=page.locator('#drawer');
    const comment=dialog.locator('.order-card textarea').first();
    await comment.fill('Проверить дисплей');
    for(const kind of ['doc','add']){
      const menu=dialog.locator('.order-'+kind+'-menu'),summary=menu.locator('summary');
      await summary.press('Enter');
      assert.ok(await menu.evaluate(n=>n.open));
      await page.keyboard.press('Escape');
      assert.ok(await dialog.evaluate(n=>n.open),'Escape closed the order for '+kind);
      assert.equal(await menu.evaluate(n=>n.open),false);
      assert.ok(await summary.evaluate(n=>document.activeElement===n));
      assert.equal(await comment.inputValue(),'Проверить дисплей');
    }
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    console.log('A06: each inner menu closes first. Focus, order and comment survive. Next Escape closes the order.');

    // E04. A deliberately different period must not leak into the monthly shortcut.
    await nav('reports');
    await figures('#report-results');
    const range=page.locator('.period-controls .choice-trigger').first();
    await range.press('Enter');
    await page.getByRole('option',{name:'Выбранный период'}).click();
    await page.fill('#report-from','2000-01-01');
    await page.fill('#report-to','2000-01-31');
    assert.deepEqual(await figures('#report-results'),['0','0','0 ₽','0 ₽']);
    const monthly=await overview();
    await page.locator('#month-overview [data-page=reports]').click();
    assert.equal(await page.inputValue('#report-range'),'month');
    assert.equal(await page.locator('#report-from,#report-to').count(),0);
    assert.deepEqual(await figures('#report-results'),monthly);
    console.log('E04: monthly totals after leaving an empty custom period:',monthly.join(' / '));

    // E05. An identical draft price is deliberately present in the seed.
    await nav('purchases');
    const list=page.locator('tr[data-action=purchase-detail]');
    await list.first().waitFor();
    assert.equal(await list.count(),2);
    await page.locator('[data-action=purchase-filter][data-status=draft]').click();
    assert.match(await list.first().innerText(),/З-0121/);
    await page.fill('#main-search','нет-совпадений-123');
    await page.getByText('Закупки не найдены',{exact:true}).waitFor();
    await overview();
    const due=page.locator('.overview-supplier');
    assert.match(await due.innerText(),/950\s*₽/);
    assert.equal(await due.getAttribute('data-page'),'purchases');
    await due.click();
    await list.first().waitFor();
    assert.equal(await page.inputValue('#main-search'),'');
    assert.equal(await page.locator('[data-action=purchase-filter][aria-pressed=true]').innerText(),'К оплате');
    assert.equal(await list.count(),1);
    assert.match(await list.first().innerText(),/З-0120/);
    assert.deepEqual((await list.locator('td.money').allInnerTexts()).map(s=>s.replace(/\s/g,'')),['950₽','0₽']);
    await list.locator('button[data-action=purchase-detail]').first().click();
    await dialog.locator('[data-action=order]').first().click();
    assert.match(await dialog.locator('.order-heading').innerText(),/12546/);
    console.log('E05: 950 ₽ due maps to З-0120 and order 12546. З-0121 is only a draft.');
    await dialog.locator('[data-action=close]').first().click();
    await nav('parts');
    await page.fill('#main-search','iPhone 13 Pro Max');
    await page.waitForSelector('#picker-component');
    await page.selectOption('#picker-component','display',{force:true});
    const quote=page.locator('#repair-results tr').filter({hasText:'TEST-001'}).first();
    await quote.waitFor();
    assert.match(await quote.innerText(),/Замена дисплейного модуля/);
    await nav('orders');
    await page.getByRole('button',{name:'Открыть заказ 12560',exact:true}).click();
    const lines=await dialog.locator('.order-items-table').innerText();
    assert.match(lines,/Замена дисплейного модуля/);
    assert.ok(lines.includes('TEST-001'));
    assert.match(lines,/4\s*400/);assert.match(lines,/2\s*100/);
    assert.ok(!lines.replace(/\s/g,'').includes('3750₽'));
    console.log('E05: same display service and TEST-001 in price list and repair, client line 4400, work 2100');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
