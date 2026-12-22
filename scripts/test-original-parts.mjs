// No listener or real suppliers. Test the actual catalogue, intake and sale controls.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {modelCatalog} from '../public/remobile/repair-flow.js';
import {matchesGrade,partGroup} from '../public/remobile/part-comparison.js';
import {saleSuggestions} from '../public/remobile/sale-suggest.js';
import {SERVICE_TYPES} from '../public/remobile/shared.js';
import {estimateRepair} from '../public/remobile/pricing.js';

const model='Samsung Galaxy A52';
const state={orders:[],settings:{defaultLabor:150000},stock:[],catalog:[]};
const part=(id,name,price=350000,extra={})=>({
  id,sku:id,name:name+' '+model,model,serviceId:'battery',grade:'component',stock:1,
  availability:'in_stock',supplier:'Тест',price,...extra
});
const inStock=p=>({...p,quantity:1,saleKopeks:p.price,unitCost:5000,price:undefined});
const ids=html=>[...html.matchAll(/data-action="quote-select"[^>]+data-id="([^"]+)"/g)].map(hit=>hit[1]);
const copy=part('aftermarket','АКБ копия',65000);
const orig=part('factory','Оригинальный аккумулятор');
const pack=part('pack','АКБ Service Pack',550000);
for(const serviceId of Object.keys(SERVICE_TYPES)){
  const catalog=[copy,orig,pack].map(p=>({...p,serviceId}));
  const html=modelCatalog({...state,catalog},model,'',{component:serviceId});
  assert.deepEqual(ids(html).slice(0,2).sort(),['factory','pack'],serviceId);
  assert.deepEqual(ids(modelCatalog({...state,catalog},model,'',{grade:'original'})),['factory']);
  assert.deepEqual(ids(modelCatalog({...state,catalog},model,'',{grade:'servicepack'})),['pack']);
}
for(const name of ['оригинальная','Ориг.','оригинальное','оригинальные','Original','Service-Pack','сервисный пакет','100% OR']){
  assert.equal(partGroup(part('good',name)),0,name);
}
for(const name of ['not genuine','не оригинальный','неоригинальная','под оригинал','не Service Pack','копия оригинала','оригинал REF','ORIGINAL refurbished','реплика','original quality','аналог','оригинал переклейка']){
  const p=part('bad',name,900000,{grade:'original'});
  assert.equal(partGroup(p),1,name);
  assert.equal(matchesGrade(p,'original'),false,name);
}
for(const name of ['Премиум','OLED','OEM','AAA','High Copy','без указания качества']){
  assert.equal(partGroup(part('unknown',name)),1,name);
}
const stock=[inStock(copy),inStock({...orig,id:'local'})];
assert.deepEqual(ids(modelCatalog({...state,stock,catalog:[pack]},model)),['local','pack','aftermarket']);
const stockOnly={...state,stock:Array.from({length:15},(_,i)=>({...stock[0],id:'copy'+i,sku:'TEST-'+i})).concat(stock[1])};
const session={permissions:['sales','stock']};
assert.equal(saleSuggestions(stockOnly,session,'stock',model)[0].id,'local');
assert.equal(saleSuggestions(stockOnly,session,'stock','TEST-7')[0].id,'copy7');
assert.deepEqual(saleSuggestions(stockOnly,{permissions:['sales']},'stock',model),[]);

const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined,
  args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block'});
  page.setDefaultTimeout(4000);
  const hits=[];
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin!=='https://parts.invalid'||r.request().method()!=='GET')return r.abort();
    if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<form></form><main></main>'});
    if(url.pathname==='/api/suppliers'){
      const supplier=url.searchParams.get('supplier'),preview=url.searchParams.get('preview')==='1';
      hits.push([supplier,preview]);
      const more=supplier==='smart48'&&preview;
      const offers=supplier==='smart48'?preview?[copy]:[copy,orig]:[part('expired','Оригинал',50000,{expiresAt:'2000-01-01T00:00:00Z'})];
      return r.fulfill({json:{offers:offers.map(p=>({...p,source:'public-live',supplierId:supplier})),
        suppliers:[{status:more?'partial':'ok',completeSearch:!more,totalPages:2,fetchedPages:more?1:2}]}});
    }
    if(!/^\/[\w-]+\.(js|json)$/.test(url.pathname))return r.abort();
    return r.fulfill({contentType:url.pathname.endsWith('.js')?'text/javascript':'application/json',
      body:await readFile(new URL('../public/remobile'+url.pathname,import.meta.url))});
  });
  await page.goto('https://parts.invalid');
  await page.evaluate(async({state,copy,orig,model})=>{
    const {intakeStockSection,refreshIntakeStock}=await import('/linked-stock.js');
    const {modelCatalog,updateCatalogResults}=await import('/repair-flow.js');
    const main=document.querySelector('main');
    const html=catalog=>modelCatalog({...state,catalog},model,'',{resultsOnly:true});
    main.innerHTML=html([copy]);
    updateCatalogResults(main.firstElementChild,html([copy,orig]));
    if(main.querySelector('tbody button').dataset.id!=='factory')throw Error('Late battery order');
    const form=document.querySelector('form');
    form.innerHTML='<input name="brand" value="Samsung"><input name="device" value="Galaxy A52">'+
      '<input name="deviceType" value="Смартфон"><input name="serviceId" value="battery">'+
      '<input name="repairTotalKopeks">'+intakeStockSection();
    refreshIntakeStock(form,state,null,true);
  },{state:{...state,stock:[stock[0]]},copy,orig,model});
  await page.getByRole('button',{name:'Загрузить ещё'}).click();
  await page.locator('[data-id="supplier:factory"]').waitFor();
  assert.equal(hits.length,3);
  assert.deepEqual(hits.at(-1),['smart48',false]);
  assert.deepEqual(await page.locator('form button[data-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.id)),
    ['supplier:factory','supplier:aftermarket','stock:aftermarket']);
  assert.equal(await page.inputValue('[name=repairTotalKopeks]'),String(estimateRepair({device:model,part:orig}).repairKopeks/100));
  assert.equal(await page.inputValue('[name=partId]'),'');
  assert.equal(await page.evaluate(async()=>{
    const api=await import('/linked-stock.js');
    return api.selectedIntakePart(document.querySelector('form'));
  }),null);
  const chosen=await page.evaluate(async()=>{
    const api=await import('/linked-stock.js'),form=document.querySelector('form');
    api.chooseIntakePart(form,'stock:aftermarket');
    return [api.selectedIntakePart(form),form.elements.repairTotalKopeks.value];
  });
  assert.deepEqual(chosen,[{source:'stock',partId:copy.id,component:'battery'},String(estimateRepair({device:model,part:stock[0],source:'stock'}).repairKopeks/100)]);
  const free=await page.evaluate(async({state,orig})=>{
    const api=await import('/linked-stock.js');
    api.stopIntakeRecommendations();
    const form=document.querySelector('form');
    form.elements.repairTotalKopeks.defaultValue='0';
    form.elements.repairTotalKopeks.value='0';
    api.refreshIntakeStock(form,{...state,catalog:[orig]},{
      deviceType:'Смартфон',brand:'Samsung',deviceModel:'Galaxy A52',serviceId:'battery',
      status:'repair',priceConfirmed:true,parts:[],workLines:[]
    });
    return form.elements.repairTotalKopeks.value;
  },{state,orig});
  assert.equal(free,'0');
  console.log(Object.keys(SERVICE_TYPES).length,'repair groups, quality filters, exact SKU, second page, price and explicit selection passed');
}finally{await browser.close();}
