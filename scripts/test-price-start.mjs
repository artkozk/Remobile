// Check purchasing and parts prices against a synthetic, GET-only workspace. No HTTP listener.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';

const origin='https://prices.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff'};
const state=emptyState();
state.orders=['approval','ready','issued'].map((status,i)=>({
  status,id:'test-'+status,number:100+i,createdAt:'2026-01-15T10:00:00Z',customer:'Учебный клиент',
  device:'Тестовый телефон',deviceType:'Смартфон',fault:'Нет изображения',master:'Мастер',
  parts:[],workLines:[],notes:[],agreedKopeks:350000,priceConfirmed:true,importedPaidKopeks:i===2?350000:40000,
}));
state.stock=Array.from({length:10},(_,i)=>({id:'s'+i,sku:'SAMPLE-'+i,model:'',name:'Дисплей Samsung Galaxy A52 OLED '+i+' '+('Я'.repeat(43)),quantity:i===0?1:3,unitCost:38200,minStock:0,saleKopeks:i===2?0:89500}));
state.orders[0].parts=[{stockId:'s0',status:'reserved',quantity:1}];
const errors=[],suppliers=[];
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  page.on('pageerror',error=>errors.push(error.message));
  let session;
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    try{
      assert.equal(url.origin,origin);
      assert.equal(request.method(),'GET');
      if(url.pathname==='/api/workspace')return route.fulfill({json:workspaceResponse(
        {state:structuredClone(state),revision:1},session,url.searchParams.get('view')==='history')});
      if(url.pathname==='/api/suppliers'){
        const supplierId=url.searchParams.get('supplier');
        suppliers.push(supplierId);
        return route.fulfill({json:{offers:[],suppliers:[{supplierId,status:'ok'}]}});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const click=selector=>page.locator(selector).click();
  for(const role of ['owner','manager','technician']){
    session=userSession({id:role,name:'Мастер',role,scope:'all'},{masters:()=>[]});
    await page.setViewportSize({width:1366,height:720});
    await page.goto(origin);
    await click('.sidebar [data-page=parts]');
    await page.locator('.price-example[data-id=s1]').waitFor();
    assert.equal(await page.locator('.price-stock button.price-example').count(),6);
    assert.equal(await page.locator('.price-example[data-id=s0]').count(),0);
    assert.match(await page.innerText('.price-example[data-id=s2]'),/Нет цены/);
    assert.match(await page.innerText('.price-example[data-id=s1]'),/895/);
    assert.equal(await page.locator('[data-action=catalog-import]').count(),role==='owner'?1:0);
    await page.evaluate(()=>document.fonts.ready);
    for(const width of [1366,390,320]){
      await page.setViewportSize({width,height:720});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||
        [...document.querySelectorAll('.price-example,.price-example > *')].some(el=>el.scrollWidth>el.clientWidth+1)),false);
    }
    await page.setViewportSize({width:1366,height:720});
    await click('.price-example[data-id=s1]');
    await page.locator('#drawer [data-view=stock]').waitFor();
    assert.equal(await page.locator('[data-action=stock-writeoff]').count(),role==='technician'?0:1);
    await page.keyboard.press('Escape');
    await page.fill('#main-search','Samsung Galaxy A52');
    await page.waitForSelector('#repair-results');
    await page.waitForFunction(()=>!!document.querySelector('[data-action=supplier-search]'));
    assert.deepEqual(suppliers.splice(0).sort(),['liberti','smart48']);
    if(role==='technician')continue;
    await click('.sidebar [data-page=purchases]');
    await click('.empty [data-action=stock-intake]');
    await page.waitForSelector('#stock-intake-form');
    assert.equal(await page.locator('#stock-intake-form [name=payNow]').count(),role==='owner'?1:0);
    await page.keyboard.press('Escape');
    await click('#workspace-view [data-page=parts]');
    await page.waitForSelector('.price-stock');
    await click('.price-stock [data-page=stock]');
    await page.waitForSelector('.inventory-page');
  }
  assert.deepEqual(errors,[]);
  console.log('Prices, search, stock detail, receipt, permissions and reservations passed.');
}finally{await browser.close();}
