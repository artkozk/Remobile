// Isolated preview, synthetic supplier pages. No external traffic or business mutations.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';
import {modelCatalog} from '../public/remobile/repair-flow.js';

const directory=process.env.PARTS_SNAPSHOTS;
const baseline=process.env.PARTS_BASELINE==='1';
const model='iPhone 13 Pro Max';
const stamp='2026-01-21T09:10:00.000Z';
const manual=Array.from({length:28},(_,i)=>({
  id:'manual-'+i,sku:'CSV-'+i,supplier:'Тестовый прайс',source:'manual',priceScope:'Оптовая цена',price:390000,
  stock:i?1:0,updatedAt:stamp,model:i<2?model:i===27?'':'Samsung Galaxy S21',
  name:i===27?'Позиция без модели':'Дисплей Soft OLED '+(i<2?model:'Samsung Galaxy S21'),
}));
function response(id,full,fail){
  const smart=id==='smart48',supplier=smart?'Smart48':'Либерти';
  const base={name:'Дисплей '+model+' Soft OLED с рамкой',serviceId:'display',id,supplierId:id,supplier,model,
    sku:smart?'SP-456':'LP-123',price:519900,stock:1,availability:'in_stock',productCode:smart?'071920':'00666',
    priceScope:smart?'Цена кабинета Smart48':'Публичная розничная цена',color:'Black',checkedAt:stamp};
  if(fail&&smart)return {offers:[],suppliers:[{supplierId:id,supplier,status:'error',errors:[{code:'smart48_auth'}]}]};
  const offers=smart?[base,{...base,id:'transit',sku:'SP-007',stock:0,availability:'in_transit',productCode:'90011'},
    ...(full?[{...base,id:'extra',sku:'SP-008',price:400000,stock:null,productCode:'99887'}]:[])]:[{...base,stock:null}];
  const partial=smart&&!full;
  return {offers,suppliers:[{supplierId:id,supplier,status:partial?'partial':'ok',completeSearch:!partial,
    fetchedPages:smart&&full?2:1,totalPages:smart?2:1,totalItems:smart?5:null,returnedItems:offers.length+(smart?2:0),
    matchedItems:offers.length,checkedAt:stamp,skippedItems:0}]};
}
function verifyMetadata(){
  const result=response('smart48',true,false);
  Object.assign(result.suppliers[0],{status:'partial',completeSearch:false,skippedItems:1,snapshot:true});
  const first=result.offers[0];
  Object.assign(first,{snapshot:true,productUrl:'https://example.invalid/blocked',color:'<template>'});
  result.offers.push({...first,id:'wrong-model',model:'iPhone 13 Pro',name:'Дисплей iPhone 13 Pro'});
  const state={
    settings:{defaultLabor:150000},
    stock:[{id:'reserved',sku:'R-1',name:'Дисплей '+model,model,quantity:1,saleKopeks:440000}],
    orders:[{parts:[{stockId:'reserved',status:'reserved',quantity:1}]}],
    catalog:[{...first,source:'public-live',id:'previous-live'}],
  };
  const page=modelCatalog(state,model,'',{publicResult:result,quoteLaborKopeks:120000});
  assert.match(page,/Проверены не все позиции/);
  assert.match(page,/ошибок чтения 1/);
  assert.match(page,/сохранённый прайс от/);
  assert.match(page,/работа вручную/);
  assert.match(page,/Всё в резерве/);
  assert.match(page,/Нет свободных/);
  assert.match(page,/&lt;template&gt;/);
  assert.doesNotMatch(page,/wrong-model|previous-live|example.invalid/);
  assert.equal((page.match(/class="quote-row /g)||[]).length,4);
}
if(!baseline)verifyMetadata();
if(directory)await mkdir(directory,{recursive:true});
await testPreview(async origin=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-background-networking','--no-proxy-server']});
  try{
    for(const [width,height] of [[1440,900],[1280,720],[768,1024],[390,844],[360,800],[320,640]]){
      const size=width+'x'+height;
      const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',viewport:{width,height},reducedMotion:'reduce'});
      const errors=[],requests=[];
      let fail=false;
      await context.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!==origin||route.request().method()!=='GET'&&url.pathname!=='/preview/connect'){
          errors.push('Unexpected request '+url.pathname);
          return route.abort();
        }

        if(url.pathname==='/api/suppliers'){
          const {supplier,preview,fresh,component}=Object.fromEntries(url.searchParams);
          requests.push({supplier,preview,fresh,component});
          return route.fulfill({json:response(supplier,preview==='0',fail)});
        }
        return route.continue();
      });
      const page=await context.newPage();
      page.setDefaultTimeout(7500);
      await page.addInitScript(rows=>{
        const localFetch=window.fetch;
        window.fetch=async(...args)=>{
          const response=await localFetch(...args);
          if(response.ok&&new URL(response.url).pathname==='/api/workspace'){
            const data=await response.json();
            if(data.state?.catalog){
              // Replace preview display examples with our deterministic available/zero pair.
              const examples=['training-display-available','training-display-empty'];
              data.state.catalog=data.state.catalog.filter(p=>!examples.includes(p.id)).concat(rows);
            }
            return Response.json(data);
          }
          return response;
        };
      },manual);
      page.on('pageerror',error=>errors.push(error.message));
      const click=selector=>page.locator(selector).first().click();
      const navigate=async name=>{
        if(await page.locator('.desk-mobile-menu').isVisible())await click('.desk-mobile-menu');
        await click('nav [data-page='+name+']');
      };
      const shoot=async name=>{
        await page.evaluate(()=>document.fonts.ready);
        if(directory)await page.screenshot({path:join(directory,size+'-'+name+'.png')});
        const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll(
          '.quote-workspace,.catalog-ledger,.quotes-scroll,.detail-section-head,.drawer-content'
        )].filter(el=>el.clientWidth&&el.scrollWidth-el.clientWidth>1).map(el=>el.className));
        if(!baseline)assert.deepEqual(overflow,[],size+' '+name);
      };
      const wait=async token=>{
        await page.waitForSelector('#repair-results[aria-busy=false] .quote-row button[data-id="'+token+'"]');
      };
      const byId=id=>page.locator('.quote-row').filter({has:page.locator('button[data-id="'+id+'"]')});
      try{
        await page.goto(origin);
        await page.waitForSelector('.order-link');
        await page.waitForSelector('.order-archive-status:empty',{state:'attached'});
        await navigate('parts');
        await page.waitForSelector('.quote-start');
        await shoot('start');
        if(!baseline)await inspectFile();
        if(baseline)await page.fill('#main-search',model);
        await wait('smart48');
        await page.locator('#main-search').blur();
        await shoot('results');
        const count=await page.locator('.quote-row').count();
        if(!baseline){
          assert.equal(count,10);
          assert.equal(await page.getByRole('button',{name:'Обновить цены',exact:true}).count(),1);
          assert.equal(await byId('manual-0').locator('button').isDisabled(),true);
          assert.equal(await byId('manual-1').locator('button').isEnabled(),true);
          assert.equal(await byId('transit').locator('button').isDisabled(),true);
          assert.match(await byId('transit').innerText(),/В пути/);
          assert.match(await byId('liberti').innerText(),/количество неизвестно/);
          assert.match(await byId('smart48').locator('.quote-source').innerText(),/Цена кабинета Smart48/);
          assert.match(await byId('liberti').locator('.quote-source').innerText(),/Публичная розничная цена/);
          await click('.quote-coverage summary');
          assert.match(await page.locator('.quote-coverage').innerText(),/Страницы 1 из 2/);
          await shoot('coverage');
          await click('.quote-coverage summary');
        }
        await click('[data-action=supplier-more]');
        await wait('extra');
        await click('[data-action=supplier-search]');
        await wait('smart48');
        const retained=await byId('extra').count();
        await page.fill('#picker-search','071920');
        await page.waitForFunction(()=>document.querySelectorAll('.quote-row').length<=1);
        const codes=await byId('smart48').count();
        console.log(size,'rows',count,'extra retained',retained,'code matches',codes);
        if(!baseline)await inspectResults();
        await navigate('orders');
        await page.getByRole('button',{name:'Открыть заказ 12560',exact:true}).first().click();
        await click('.order-add-menu summary');await click('[data-action=order-parts]');
        await wait('smart48');
        await shoot('picker');
        if(!baseline)await inspectOrder();
        // File uploads are disabled on preview. Render the template only.
        await page.evaluate(async()=>{
          const {importForm}=await import('/remobile/forms.js');
          document.querySelector('#drawer-body').innerHTML=importForm();
        });
        await page.waitForSelector('#catalog-csv',{state:'attached'});
        if(!baseline){
          assert(await page.locator('#catalog-csv').isHidden());
          assert(await page.locator('[form=catalog-import-form][type=submit]').isDisabled());
          await page.click('#catalog-import-form .file-source summary');
        }
        await page.waitForSelector('#catalog-csv');
        await shoot('import');
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
      async function source(value){
        if(await page.locator('#picker-source').isVisible())await page.selectOption('#picker-source',value);
        else await click('[data-action=catalog-source][data-filter="'+value+'"]');
      }
      async function inspectFile(){
        await click('.file-prices > summary');
        const table=page.locator('#catalog-ledger tbody');
        assert.equal(await table.locator('tr').count(),25);
        await click('[data-action=file-page][data-page="1"]');
        assert.equal(await table.locator('tr').count(),5);
        assert.match(await table.innerText(),/Модель не указана/);
        await page.fill('#file-query','CSV-27');
        assert.equal(await table.locator('tr').count(),1);
        await page.fill('#file-query',model);
        assert.equal(await table.locator('tr').count(),2);
        assert.match(await table.innerText(),/Нет в наличии/);
        await shoot('file');
        await click('#catalog-ledger [data-action=quote-model]');
      }
      async function inspectResults(){
        assert.equal(requests.filter(r=>r.supplier==='smart48').at(-1).preview,'0');
        assert.equal(requests.filter(r=>r.supplier==='smart48').at(-1).fresh,'1');
        assert.equal(await byId('smart48').count(),1);
        assert.match(await byId('smart48').innerText(),/SP-456.*071920/);
        assert.equal(await byId('smart48').locator('button').getAttribute('data-total'),'900000');
        await shoot('by-code');
        await click('[data-action=picker-reset]');
        await source('smart48');
        assert.equal(await page.locator('.quote-row').count(),3);
        assert.equal(await byId('extra').count(),1);
        await shoot('smart');
        await page.fill('#picker-search','чёрный');
        await page.waitForFunction(()=>JSON.parse(document.querySelector('#repair-results').dataset.catalog)[1]==='чёрный');
        assert.equal(await page.locator('.quote-row').count(),3);
        await click('[data-action=picker-reset]');
        await source('catalog');
        assert.equal(await page.locator('.quote-row').count(),2);
        await source('');
        fail=true;
        const response=page.waitForResponse(r=>r.url().includes('supplier=smart48'));
        await click('[data-action=supplier-search]');await response;await wait('liberti');
        assert.equal(await byId('smart48').count(),0);
        assert.match(await page.locator('#repair-results').innerText(),/Smart48 не подтвердил вход/);
        assert.doesNotMatch(await page.locator('#repair-results').innerText(),/Цена кабинета Smart48/);
        await shoot('error');
        fail=false;
      }
      async function inspectOrder(){
        assert.equal(await page.locator('#picker-component').inputValue(),'display');
        assert.equal(await byId('smart48').locator('button').getAttribute('data-total'),'1350000');
        assert.equal(await byId('smart48').locator('button').innerText(),'В заказ и корзину');
        assert.equal(await page.locator('.quote-row').count(),6);
        const all=page.waitForRequest(r=>r.url().includes('supplier=smart48')&&!new URL(r.url()).searchParams.get('component'));
        await click('[data-action=picker-reset]');await all;await wait('smart48');
        assert.equal(await page.locator('#picker-component').inputValue(),'');
        assert.equal(await page.locator('.quote-row').count(),10);
        assert.match(await page.locator('.quotes-scroll').innerText(),/Аккумулятор/);
        await source('liberti');
        assert.equal(await page.locator('.quote-row').count(),1);
        await shoot('picker-source');
      }
    }
  }finally{await browser.close();}
});
