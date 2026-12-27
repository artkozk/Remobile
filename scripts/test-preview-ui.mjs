import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';

await testPreview(async origin=>{
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking','--no-proxy-server'],
  });
  const errors=[],fonts=new Map();
  try{
    const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',viewport:{width:1440,height:900}});
    await context.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url()),headers=await req.allHeaders();
      if(url.origin!==origin){
        errors.push('external request');return route.abort();
      }
      if(headers.cookie||headers['x-remobile-client']||headers.authorization)errors.push('unexpected credentials');
      return route.continue();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('response',response=>{
      const path=new URL(response.url()).pathname;
      if(response.status()>=400)errors.push(path+' '+response.status());
      if(path.endsWith('.woff')||path.endsWith('.woff2'))fonts.set(path,response.headers()['content-type']);
    });
    page.on('pageerror',error=>errors.push('JavaScript error '+error.name));
    page.on('popup',()=>errors.push('external window'));
    page.on('download',()=>errors.push('download'));
    const click=selector=>page.locator(selector).first().click();
    const marker=()=>click('.preview-marker:visible');
    const card=()=>page.locator('.order-link').filter({hasText:'12560'}).first().click();
    const workspace=()=>page.evaluate(async()=>{
      const {apiFetch}=await import('/remobile/http-client.js');
      return (await apiFetch('/api/workspace')).json();
    });
    const change=async role=>{
      await marker();
      await Promise.all([page.waitForEvent('load'),click('[data-preview-role="'+role+'"]')]);
      await page.waitForSelector('.order-link');
      assert.equal((await workspace()).session.role,role);
    };
    await page.goto(origin+'/');
    await page.waitForSelector('.order-link,.error-screen');
    if(await page.locator('.error-screen').count())throw new Error('Preview failed to load '+errors.join(', '));
    assert.equal((await workspace()).session.role,'owner');
    assert.equal(await page.locator('.orders-table tbody tr').count(),20);
    const typography=await page.evaluate(async()=>{
      await document.fonts.ready;
      return {family:getComputedStyle(document.querySelector('.order-link')).fontFamily,
        loaded:[...document.fonts].filter(font=>font.status==='loaded').map(font=>font.family)};
    });
    assert.ok(fonts.size>0);
    for(const [name,type] of fonts)assert.equal(type,name.endsWith('.woff2')?'font/woff2':'font/woff');
    const preloaded=await page.locator('link[as=font]').evaluateAll(nodes=>nodes.map(node=>new URL(node.href).pathname));
    for(const name of preloaded)assert.equal(fonts.get(name),'font/woff');
    const cdp=await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const {root}=await cdp.send('DOM.getDocument');
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'.order-link'});
    const actual=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
    console.log('Rendered number:',actual.map(font=>font.familyName+' ('+font.glyphCount+' glyphs)').join(', '));
    if(preloaded.some(name=>name.includes('pt-root')))assert.ok(actual.some(font=>font.familyName.startsWith('PT Root UI')&&font.glyphCount>0));
    await cdp.detach();
    console.log('Order font:',typography.family,'Loaded:',typography.loaded.join(', '),'MIME checked:',...fonts.keys());
    assert.ok(typography.loaded.some(face=>typography.family.replaceAll('"','').startsWith(face.replaceAll('"',''))));
    for(const [width,height] of [[1440,900],[1366,768],[1280,720],[1280,520],[1024,768],[768,1024],[390,844],[360,800],[320,640]]){
      await page.setViewportSize({width,height});
      assert.equal(await page.locator('.preview-marker:visible').count(),1,'Preview indicator at '+width);
      // Check before clicking. Playwright can scroll a clipped desktop button into view.
      const reachable=await page.locator('.preview-marker:visible').evaluate(button=>{
        const rect=button.getBoundingClientRect(),sidebar=button.closest('.desk-sidebar')?.getBoundingClientRect();
        return rect.left>=(sidebar?.left??0)&&rect.right<=(sidebar?.right??innerWidth)&&rect.bottom<=innerHeight&&
          button.scrollWidth<=button.clientWidth+1&&button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
      });
      assert.ok(reachable,'Clipped preview role control at '+width+'x'+height);
      if(process.env.PREVIEW_VISUAL){
        await mkdir(process.env.PREVIEW_VISUAL,{recursive:true});
        const label=width===1280&&height===720?'1280x720':String(width);
        await page.screenshot({path:join(process.env.PREVIEW_VISUAL,'preview-'+label+'.png'),animations:'disabled'});
      }
      await marker();
      await page.waitForSelector('#preview-controls[open]');
      if(process.env.PREVIEW_VISUAL&&width===320)await page.screenshot({path:join(process.env.PREVIEW_VISUAL,'controls-320.png')});
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('html,#preview-controls,.preview-content,.preview-actions,.preview-marker,.preview-roles')]
        .filter(node=>node.clientWidth&&node.scrollWidth>node.clientWidth+1).map(node=>node.className||node.tagName));
      assert.deepEqual(overflow,[],'Preview controls at '+width);
      await click('[data-preview-close]');
    }
    await card();
    await page.waitForSelector('.order-card');
    await click('#order-tab-info');
    assert.equal(await page.locator('a[href^="tel:"]').count(),0);
    await click('#order-tab-items');
    await click('.order-add-menu summary');
    await click('[data-action=order-parts]');
    await page.locator('#drawer').getByText(/TEST-001/).first().waitFor();
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:1440,height:900});
    await page.reload();
    await page.waitForSelector('.order-link');
    await click('nav [data-page=stock]');
    await page.fill('#main-search','TEST-001');
    await page.locator('tr[data-action=stock-detail]').filter({hasText:'TEST-001'}).first().waitFor();
    await click('nav [data-page=purchases]');
    await page.locator('[data-action=purchase-checkout]').first().waitFor();
    assert.ok(await page.locator('[data-action=purchase-checkout]').first().isDisabled());
    await click('tr[data-action=purchase-detail] button[data-action=purchase-detail]');
    await click('#drawer [data-action=order]');
    await page.waitForSelector('.order-card');
    await click('#drawer [data-action=close]');
    await change('technician');
    await card();
    assert.equal(await page.locator('#drawer [data-action=issue]').count(),0);
    await click('#drawer [data-action=close]');
    await change('manager');
    await card();
    await click('#drawer [data-action=issue]');
    const confirm=page.locator('[form=order-issue-form]');
    await page.waitForSelector('#order-issue-form');
    assert.ok(await confirm.isDisabled());
    await page.check('[name=confirmStage]');
    assert.ok(await confirm.isDisabled());
    await page.selectOption('#order-issue-form [name=paymentMethod]','split',{force:true});
    await page.fill('#order-issue-form [name=cash]','2000');
    await page.fill('#order-issue-form [name=bank]','3000');
    await page.uncheck('[name=confirmStage]');
    assert.ok(await confirm.isDisabled());
    await page.check('[name=confirmStage]');
    await confirm.click();
    await page.waitForSelector('.order-card');
    assert.equal((await workspace()).state.orders.find(o=>o.number===12560).status,'issued');
    await page.waitForSelector('#preview-paper[open] .order-print-warranty');
    assert.equal(await page.locator('#preview-paper article').count(),1);
    await click('#preview-paper button');
    await click('#drawer [data-action=close]');
    await marker();
    await click('[data-preview-reset]');
    await click('[data-preview-back]');
    assert.equal((await workspace()).state.orders.find(o=>o.number===12560).status,'issued');
    await click('[data-preview-reset]');
    await Promise.all([page.waitForEvent('load'),click('[data-preview-apply]')]);
    await page.waitForSelector('.order-link');
    const reset=await workspace();
    assert.equal(reset.state.orders[0].status,'approval');
    assert.equal(reset.revision,1);
    assert.equal(reset.session.role,'manager');
    assert.equal((await context.cookies()).length,0);
    assert.ok(await page.evaluate(()=>!localStorage.getItem('remobile.client')&&!sessionStorage.getItem('remobile.client')));
    assert.deepEqual(errors,[]);
    console.log('Preview UI: 320–1440, roles, stock, price picker, purchase link, early issue guard, split payment and reset.');
  }finally{await browser.close();}
});
