import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState} from '../server/domain.mjs';
import {estimateRepair} from '../public/remobile/pricing.js';
import {partSummary,partLabel,partReference,comparisonNote} from '../public/remobile/part-comparison.js';
import {modelCatalog} from '../public/remobile/repair-flow.js';
import {rub} from '../public/remobile/shared.js';

const model='Samsung Galaxy A52';
const title='Дисплей для Samsung Galaxy A52 / SM-A525F / A526B / SM-A528B (GH82-25455A, GH82-25281A)';
const at='2026-01-21T11:00:00.000Z';
const offers=['XJE HD+ в рамке чёрный','Incell чёрный','OLED синий','OLED Full Size чёрный'].map((suffix,i)=>({
  id:'screen-'+i,sku:'TEST-0'+i,name:title+' '+suffix,price:[109900,129900,220000,290000][i],
  source:'public-live',model,serviceId:'display',availability:'in_stock',stock:i?5:null,
  supplier:i<2?'Либерти':'Smart-48',supplierId:i<2?'liberti':'smart48',
  priceScope:i<2?'Публичная оптовая цена':'Цена кабинета Smart48',checkedAt:at,region:'Липецк',
}));
const state=emptyState();
state.orders.push({id:'repair',number:1,customer:'Учебный клиент',device:model,deviceType:'Смартфон',
  status:'repair',serviceId:'display',parts:[],createdAt:at,priceConfirmed:false});
const session={id:'tester',role:'manager',name:'Приёмщик',permissions:['orders','parts','clients','stock','sales','purchases']};
const expected=['XJE HD+ · с рамкой · чёрный','InCell · чёрный','OLED · синий','OLED Full Size · чёрный'];
assert.deepEqual(offers.map(partSummary),expected);
const display=(name,fields={})=>({serviceId:'display',name,...fields});
assert.equal(partSummary(display('LCD Дисплей SM-A525F')),'');
assert.equal(partSummary(display('LCD Дисплей Samsung Soft OLED без рамки + тачскрин (черный)')),
  'Soft OLED · без рамки · с сенсором · чёрный');
assert.equal(partSummary(display('A52',{color:'Black',grade:'incell',frame:'with'})),'InCell · с рамкой · чёрный');
assert.equal(partSummary(display('Дисплей не оригинал',{grade:'original'})),'');
assert.equal(partSummary(display('Дисплей (неоригинал)')),'');
assert.equal(partSummary(display('Super AMOLED в сборе')),'Super AMOLED · в сборе');
assert.match(partSummary(display('Дисплей Original')),/по прайсу «оригинал»/);
assert.match(partLabel(display('Дисплей без уточнений')),/Уточните характеристики/);
assert.equal(partReference({sku:'001',productCode:'002'},'Либерти'),'Либерти · Арт. 001 · Код 002');
assert.equal(partSummary({name:'Аккумулятор 4000 мАч'}),'4000 мА·ч');
assert.doesNotMatch(partLabel(display('<b>OEM</b>',{color:'<img>'})),/<b>|<img>/);
const duplicate={...offers[0],id:'different',sku:'TEST-05',price:200000};
assert.match(comparisonNote([offers[0],duplicate].map(part=>({part,summary:partSummary(part)}))),/Сверьте/);
const mixed=modelCatalog(state,model,'',{publicResult:{offers:[
  ...offers,duplicate,{...offers[1],id:'missing',availability:'in_transit'},
],suppliers:[]},order:state.orders[0]});
assert.match(mixed,/Краткие описания дисплеев совпадают/);
assert.match(mixed,/data-id="missing"[^>]+disabled/);
assert.match(mixed,/В пути/);
const errors=[];
const origin='https://parts.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};

async function check(browser,width){
  const page=await browser.newPage({viewport:{width,height:width<600?800:900},locale:'ru-RU',
    serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',error=>errors.push(error.message));
  // No listener or outside requests. Showing a part and previewing the price are read-only.
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    try{
      assert.equal(req.method(),'GET');
      assert.equal(url.origin,origin);
      if(url.pathname==='/api/workspace')return route.fulfill({json:{session,state,orders:[],revision:1}});
      if(url.pathname==='/api/suppliers'){
        const supplierId=url.searchParams.get('supplier');
        return route.fulfill({json:{offers:offers.filter(p=>p.supplierId===supplierId),
          suppliers:[{supplierId,status:'ok',completeSearch:true,checkedAt:at}]}});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
      const body=await readFile(new URL('../public'+path,import.meta.url));
      return route.fulfill({contentType:mime[path.split('.').at(-1)],body});
    }catch(error){
      errors.push(error.message);
      return route.abort();
    }
  });
  await page.goto(origin);
  await page.locator('[data-action=intake]:visible').first().click();
  await page.locator('#intake-brand').fill('Samsung');
  await page.locator('#intake-device').fill('Galaxy A52');
  await page.locator('#intake-work').selectOption('display',{force:true});
  const quick=page.locator('#intake-supplier-choices');
  await quick.locator('[data-id="supplier:screen-3"]').waitFor({state:'attached'});
  await page.evaluate(()=>document.fonts.ready);
  await page.locator('#intake-supplier-title').evaluate(el=>el.scrollIntoView({block:'start'}));
  await quick.locator('summary').click();
  const candidates=quick.locator('.intake-stock-row');
  assert.equal(await candidates.count(),4);
  for(const [i,offer] of offers.entries()){
    const row=candidates.filter({hasText:offer.sku});
    const quote=estimateRepair({device:model,part:offer});
    assert.equal(await row.locator('.part-features').innerText(),expected[i]);
    assert.equal(await row.locator('.part-original').textContent(),offer.name);
    assert((await row.locator('.part-origin').innerText()).includes(offer.supplier));
    assert.deepEqual(await row.locator('.intake-quote-price b').allTextContents(),[rub(offer.price),rub(quote.repairKopeks)]);
    if(width<600)assert((await row.locator('button').boundingBox()).height>=44);
  }
  assert.match(await quick.innerText(),/количество неизвестно/);
  const selected=quick.locator('[data-id="supplier:screen-3"]');
  await selected.click();
  assert.equal(await selected.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#intake-form [name=repairTotalKopeks]').inputValue(),'5500');
  assert.equal(await page.locator('#intake-form [name=partId]').inputValue(),'','Supplier offer must not become stock');
  assert(await quick.evaluate(el=>el.scrollWidth<=el.clientWidth+1));

  let discarded=false;
  page.once('dialog',async dialog=>{
    discarded=dialog.type()==='confirm'&&dialog.message().includes('несохранённые');
    await dialog.accept();
  });
  await page.locator('#drawer .drawer-header [data-action=close]').click();
  assert.ok(discarded);
  await page.locator('#drawer').waitFor({state:'hidden'});
  if(width<600)await page.locator('[data-action=mobile]:visible').first().click();
  await page.locator('nav [data-page=parts]:visible').first().click();
  await page.locator('#main-search').fill(model);
  const rows=page.locator('#repair-results .quote-row');
  await rows.nth(3).waitFor();
  await page.locator('#repair-results').evaluate(el=>el.scrollIntoView({block:'start'}));
  for(const [i,offer] of offers.entries()){
    const row=rows.filter({hasText:offer.sku});
    assert.equal(await row.locator('.part-features').innerText(),expected[i]);
    assert.equal(await row.locator('.part-original').textContent(),offer.name);
    assert.equal(await row.locator('button').getAttribute('data-part-price'),String(offer.price));
  }
  assert(await page.locator('#repair-results .quotes-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await rows.filter({hasText:'TEST-03'}).locator('button').click();
  await page.locator('#attach-form').waitFor();
  assert.equal(await page.locator('#drawer .part-features').innerText(),expected[3]);
  assert.equal(await page.locator('#drawer .part-original').textContent(),offers[3].name);
  assert.match(await page.locator('#drawer .part-origin').innerText(),/Smart-48 · Арт. TEST-03/);
  assert.equal(await page.locator('#attach-form [name=repairTotalKopeks]').inputValue(),'5500');
  assert.equal(await page.locator('#attach-form [name=saleKopeks]').inputValue(),'2900');
  assert(await page.locator('#drawer').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.close();
  console.log(width+'px: intake choices, full list, attachment and prices passed');
}

const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server']});
try{
  for(const width of [1440,360,320])await check(browser,width);
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  if(errors.length)console.error(errors);
}
