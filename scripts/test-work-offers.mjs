// Real drawer and pricing. Synthetic HTML from both vendors, no listeners or external requests.
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {searchPublicCatalog,resolvePublicOffer} from '../server/suppliers/catalog.mjs';
import {syntheticCatalog} from './preview-suppliers.mjs';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const session=userSession({id:'owner',name:'Тест',role:'owner',scope:'all'},{masters:()=>[]});
const origin='https://work-offers.invalid';
const deps={fetcher:syntheticCatalog,session:null};
async function run(browser,width,height){
  let state=emptyState(),revision=1;
  state.orders.push({id:'test-order',number:1101,status:'repair',createdAt:'2026-01-05T13:00:00Z',customer:'Учебный клиент',
    device:'Samsung Galaxy A34',deviceType:'Смартфон',master:'Тест',fault:'Экран',pricingMode:'included',priceConfirmed:true,
    agreedKopeks:1000000,laborKopeks:1000000,workName:'Замена дисплейного модуля',serviceId:'display',parts:[],workLines:[],notes:[]});
  const get=()=>state.orders[0];
  const hits=[],errors=[],posts=[];
  const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,serviceWorkers:'block',locale:'ru-RU',reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));
  let release;
  const late=new Promise(resolve=>{release=resolve;});
  await page.route('**/*',async r=>{
    try{
      const req=r.request(),url=new URL(req.url());
      assert.equal(url.origin,origin);
      if(url.pathname==='/api/workspace'){
        if(req.method()==='POST'){
          const {command}=req.postDataJSON();
          assert(['order.workSave','order.addPart'].includes(command.type));
          posts.push(structuredClone(command));
          if(command.type==='order.addPart'){
            const p=command.payload;
            assert.equal(p.source,'supplier');
            const part=await resolvePublicOffer({...p,offerId:p.partId},deps);
            state.catalog.push(part);
            p.source='catalog';
          }
          state=executeCommand(state,command,'Тест').state;
          revision++;
        }
        return r.fulfill({json:workspaceResponse({state,revision},session)});
      }
      assert.equal(req.method(),'GET');
      if(url.pathname==='/api/suppliers'){
        const [query,supplier,component]=['q','supplier','component'].map(x=>url.searchParams.get(x));
        const result=await searchPublicCatalog({query,supplier,component},deps);
        hits.push({query,supplier,component});
        if(component==='frontGlass'){
          await late;
          try{await r.fulfill({json:result});}catch{/* Previous job was cancelled. */}
          return;
        }
        return r.fulfill({json:result});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return r.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return r.abort();}
  });
  const click=selector=>page.locator(selector).first().click();
  const geometry=()=>page.locator('#order-work-form').evaluate(form=>{
    const rect=form.getBoundingClientRect();
    return [rect.height,form.querySelector('#work-price').getBoundingClientRect().top-rect.top,
      form.closest('.order-card').querySelector('.order-card-footer').getBoundingClientRect().top,
      form.scrollWidth-form.clientWidth];
  });
  await page.goto(origin);
  await click('[data-action=status-filter][data-status=all]');
  await click('.order-link[data-id=test-order]');
  await click('#order-tab-items');
  await click('[data-action=order-work]:not([data-line])');
  const title=page.locator('#work-title');
  await title.fill('переклейка');
  const requested=page.waitForRequest(req=>req.url().includes('component=frontGlass'));
  await click('[data-work-name="Переклейка стекла дисплея"]');
  await requested;
  await title.fill('диагностика');
  assert(!await page.locator('.work-offers').isVisible());
  await title.fill('заднего стекла');
  if(width>600){
    await title.press('ArrowDown');
    await title.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'work-price');
  }else await click('[data-work-name="Замена заднего стекла"]');
  const before=await geometry();
  const offers=page.locator('.work-offer-list');
  await offers.getByText(/Задняя крышка Samsung/).waitFor();
  release();
  await offers.getByText(/Liberty Parts.*нет совпадений/).waitFor();
  assert.equal(await offers.locator('.work-offer-row').count(),1);
  assert.match(await offers.textContent(),/TEST-94003/);
  assert.doesNotMatch(await offers.textContent(),/TEST-94002|TEST-94001/);
  assert.deepEqual(await geometry(),before);
  assert.equal(before[3],0);
  assert.deepEqual(hits.filter(h=>h.component==='backGlass').map(h=>h.supplier).sort(),['liberti','smart48']);
  assert.equal(await page.locator('#work-price').inputValue(),'2500');
  assert.equal(posts.length,0);
  await click('[data-work-choose]');
  await page.locator('.quote-row [data-work-line]:not([data-work-line=separate])').first().waitFor();
  assert.equal(get().workLines.length,1);
  assert.equal(get().agreedKopeks,1250000);
  assert.equal(get().parts.length,0);
  assert.equal(state.purchases.length,0);
  assert.equal(await page.locator('#picker-component').inputValue(),'backGlass');
  assert.equal(await page.locator('.quote-row').count(),1);
  const target=page.locator('.quote-row [data-work-line="'+get().workLines[0].id+'"]');
  assert.equal(await target.getAttribute('data-total'),'1250000');
  await target.click();
  await page.locator('.order-card').waitFor();
  assert.deepEqual(posts.map(command=>command.type),['order.workSave','order.addPart']);
  assert.equal(get().workLines.length,1);
  assert.equal(get().parts.length,1);
  assert.equal(get().parts[0].saleKopeks,58000);
  assert.equal(get().agreedKopeks,1250000);
  assert.equal(state.purchases.length,1);
  assert.equal(state.stock.length,0);
  assert.equal(state.transactions.length,0);
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height,'form/price/footer/overflow',before,'auto preview, cancellation, component, single included material passed');
  await page.close();
}
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  await run(browser,1366,768);
  await run(browser,390,844);
}finally{await browser.close();}
