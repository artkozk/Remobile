import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {testPreview} from './test-preview-host.mjs';
import {mkdir} from 'node:fs/promises';

const dir=process.env.PREVIEW_VISUAL;
if(dir)await mkdir(dir,{recursive:true});
await testPreview(async origin=>{
 const browser=await chromium.launch({args:['--disable-background-networking','--no-proxy-server']});
 try{
  for(const [width,height,deviceScaleFactor] of [[1280,720,1],[1152,720,1.25],[720,450,2],[360,800,1],[320,640,1]]){
    const page=await browser.newPage({locale:'ru-RU',viewport:{width,height},deviceScaleFactor,reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const fail=()=>page.route('**/api/workspace?*',r=>r.abort(),{times:1});
    if(width===1280)await fail();
    await page.goto(origin);
    if(width===1280){
      await page.click('.error-screen [data-action=refresh]');
    }
    await page.waitForSelector('.order-link');
    await page.waitForSelector('.order-archive-status:empty',{state:'attached'});
    const exact=()=>page.getByRole('button',{name:'Открыть заказ 12560',exact:true});
    const overflow=async()=>{
      const issues=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],.orders-workspace .btn,.drawer-footer,.orders-scroll,.order-balance,.orders-titlebar,.mobile-order-device,.stage-trigger,.columns-editor,.orders-extra-filters,.desk-cell-value')]
       .filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.className||n.tagName));
      assert.deepEqual(issues,[],width+' overflow: '+issues.join(','));
    };
    await overflow();
    if(dir)await page.screenshot({path:dir+'/orders-'+width+'.png'});
    await page.click('#orders-filter-toggle');await overflow();await page.click('#orders-filter-toggle');
    await page.click('.columns-menu summary');await overflow();await page.click('.columns-menu summary');
    const ratios=await page.evaluate(()=>{
      const luminance=rgb=>{
        const values=rgb.match(/\d+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        return .2126*values[0]+.7152*values[1]+.0722*values[2];
      };
      return [...document.querySelectorAll('h1,.desk-nav-item,.order-link,.order-client,.stage-trigger,.orders-table th,.order-cell-meta,.mobile-order-client,.mobile-order-due,[data-action=intake],.orders-tab,.orders-footer')].filter(n=>n.offsetWidth).map(n=>{
        // A desktop label paints its own background inside a stable target. On phones the hit area paints it.
        const label=n.matches('.stage-trigger')?n.querySelector('span'):null;
        let bg=label&&getComputedStyle(label).backgroundColor!=='rgba(0, 0, 0, 0)'?label:n;
        while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;
        const layer=getComputedStyle(n,'::before');
        const fill=layer.content!=='none'&&layer.backgroundColor!=='rgba(0, 0, 0, 0)'?layer.backgroundColor:bg&&getComputedStyle(bg).backgroundColor;
        const a=luminance(getComputedStyle(n).color),b=fill?luminance(fill):1;
        return [n.className,Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*100)/100];
      });
    });
    const low=[...new Set(ratios.filter(([,v])=>v<4.5).map(String))];
    console.log(width,'lowest default contrast',Math.min(...ratios.map(([,v])=>v)),low);
    assert.deepEqual(low,[]);
    await page.keyboard.press('/');
    assert.ok(await page.locator('#main-search:focus').count());
    await page.keyboard.type('zznone');await page.waitForSelector('.empty');
    await page.fill('#main-search','12560');await exact().waitFor();
    await exact().focus();await page.keyboard.press('Enter');await page.waitForSelector('#note-form');await overflow();
    await page.focus('#order-tab-info');
    await page.keyboard.press('Enter');
    assert.ok(await page.locator('#order-tab-info[aria-selected=true]:focus').count());
    await page.keyboard.press('ArrowRight');
    assert.ok(await page.locator('#order-tab-items[aria-selected=true]:focus').count());
    await page.click('#drawer [data-action=issue]');
    assert.ok(await page.locator('#drawer h2:focus').count(),width+' issue title');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.closest('dialog')?.id),'drawer');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement?.classList.contains('order-link'));
    await page.click('[data-action=intake]');await page.waitForSelector('#intake-form');
    await page.fill('#intake-form [name=dueAt]','2030-05-04');
    assert.match(await page.locator('.intake-date-hint').innerText(),/4 мая 2030/);
    await page.click('[form=intake-form]');
    await page.waitForSelector('.field-error');
    const visible=await page.evaluate(()=>{
      const field=document.activeElement,box=field.getBoundingClientRect(),error=document.querySelector('.field-error').getBoundingClientRect();
      return field.name==='customer'&&field.closest('label').getBoundingClientRect().top>=document.querySelector('.drawer-header').getBoundingClientRect().bottom-1&&error.bottom<=document.querySelector('.drawer-footer').getBoundingClientRect().top+1;
    });
    assert.ok(visible,width+' error clipped');await overflow();
    if(dir)await page.screenshot({path:dir+'/intake-'+width+'.png'});
    await page.fill('[name=customer]','Проверка формы');
    if(width===1280){
      await page.route('**/api/workspace?*',r=>r.fulfill({status:403,json:{error:'Действие недоступно.'}}),{times:1});
      await page.click('[form=intake-form]');await page.waitForSelector('.form-error:not(:empty)');
      assert.equal(await page.inputValue('[name=customer]'),'Проверка формы');
      await fail();await page.click('[form=intake-form]');
      await page.getByText(/Нет связи. Сохранение/).waitFor();
      assert.equal(await page.inputValue('[name=customer]'),'Проверка формы');
    }
    let attempts=0;
    page.once('dialog',async dialog=>{attempts++;await dialog.dismiss();});
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.querySelector('#drawer').open);
    assert.equal(await page.inputValue('[name=customer]'),'Проверка формы');
    page.once('dialog',async dialog=>{attempts++;await dialog.accept();});
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement?.dataset.action==='intake');
    assert.equal(attempts,2);
    assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close()}
});
