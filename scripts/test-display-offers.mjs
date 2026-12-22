// Synthetic offers, no workspace or HTTP listener. Every request is fulfilled in memory.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {modelCatalog} from '../public/remobile/repair-flow.js';
import {partGroup,partSummary} from '../public/remobile/part-comparison.js';

const model='Samsung Galaxy A52';
function screen(id,name,price,options={}){
  return {id,sku:id,name:'Дисплей '+model+' '+name,model,serviceId:'display',stock:1,
    price,supplier:'Тест',availability:'in_stock',...options};
}
const offers=[screen('plain','',90000),screen('copy','Копия',110000),screen('ref','Переклеенный оригинал',80000),
  screen('sp','Service Pack',100000),screen('orig','Ориг.',200000),screen('oled','OLED',500000)];
const ranked=['orig','sp','oled','copy','ref','plain'];
const state={orders:[],settings:{defaultLabor:150000},stock:[],catalog:offers};
const ids=html=>[...html.matchAll(/data-action="quote-select"[^>]+data-id="([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual(ids(modelCatalog(state,model)),ranked);
// Same rounded repair total for plain and copy. Keep the incoming order.
assert.deepEqual(ids(modelCatalog(state,model,'',{quoteLaborKopeks:0})),['orig','sp','oled','plain','copy','ref']);
assert.deepEqual(ids(modelCatalog(state,model,'',{grade:'copy'})),['copy']);
for(const name of ['Не оригинал','неоригинал','non-original','Копия оригинала','ORIG REF','Аналог Service Pack']){
  const part=screen('ambiguous',name,900000,{grade:'original'});
  assert.equal(partGroup(part),1,name);
  assert.doesNotMatch(partSummary(part),/«оригинал»|«Service Pack»/);
}
assert.equal(partGroup(screen('unknown','',123000,{grade:'unknown'})),1);
assert.equal(partGroup(screen('declared','',123000,{grade:'original'})),0);
const unavailable=screen('transit','Оригинал',600000,{availability:'in_transit'});
const stale=screen('expired','Оригинал',800000,{stale:true});
const stock=[screen('own','Копия',null,{quantity:1,saleKopeks:10000,unitCost:999999}),
  screen('reserved','Оригинал',null,{quantity:1,saleKopeks:800000})];
const mixed=modelCatalog({...state,stock,orders:[{parts:[{stockId:'reserved',status:'reserved',quantity:1}]}]},
  model,'',{publicResult:{offers:[unavailable,stale],suppliers:[]}});
assert.deepEqual(ids(mixed),['orig','sp','own',...ranked.slice(2),'expired','reserved','transit']);
for(const id of ['transit','reserved','expired'])assert.match(mixed,new RegExp('data-id="'+id+'"[^>]+disabled'));
const local=offers.map((offer,i)=>({...offer,quantity:1,saleKopeks:offer.price,unitCost:999999-i,price:undefined}));
assert.deepEqual(ids(modelCatalog({...state,stock:local,catalog:[]},model)),ranked);
const phone='iPhone 13 Pro Max';
const restricted=[screen('copy','Копия',700000),screen('allowed','OLED',50000),screen('missing','Original',null)]
  .map(part=>({...part,model:phone,name:part.name.replace(model,phone)}));
const iphone=modelCatalog({...state,catalog:restricted},phone);
assert.equal(ids(iphone)[0],'allowed');
assert.match(iphone,/data-id="copy"[^>]+disabled/);
assert.match(iphone,/data-id="missing"[^>]+disabled/);
assert.doesNotMatch(modelCatalog({...state,catalog:restricted},'iPhone 13 Pro'),/data-action="quote-select"/);
const batteries=[200000,100000].map(price=>screen(String(price),'',price,{serviceId:'battery',name:'Аккумулятор '+model}));
assert.deepEqual(ids(modelCatalog({...state,catalog:batteries},model)),['100000','200000']);

const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block'});
  const origin='https://offers.invalid';
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin||route.request().method()!=='GET')return route.abort();
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<form></form><main></main>'});
    if(!/^\/[\w-]+\.(js|json)$/.test(url.pathname))return route.abort();
    return route.fulfill({contentType:url.pathname.endsWith('.js')?'text/javascript':'application/json',
      body:await readFile(new URL('../public/remobile'+url.pathname,import.meta.url))});
  });
  await page.goto(origin);
  const result=await page.evaluate(async({state,model})=>{
    const {intakeStockSection,refreshIntakeStock,chooseIntakePart,selectedIntakePart}=await import('/linked-stock.js');
    const {modelCatalog,updateCatalogResults}=await import('/repair-flow.js');
    const form=document.querySelector('form'),main=document.querySelector('main');
    form.innerHTML='<input name="brand" value="Samsung"><input name="device" value="Galaxy A52">'+
      '<input name="deviceType" value="Смартфон"><input name="serviceId" value="display">'+
      '<input name="repairTotalKopeks">'+intakeStockSection();
    refreshIntakeStock(form,state);
    const price=form.elements.repairTotalKopeks;
    const visible=[...form.querySelectorAll('button[data-id]')].map(button=>button.dataset.id.split(':')[1]);
    const automatic=price.value;
    chooseIntakePart(form,'supplier:plain');
    const retained=form.querySelector('details').open&&selectedIntakePart(form)?.partId==='plain';
    chooseIntakePart(form,'supplier:orig');
    const selected=[price.value,form.elements.partId.value,selectedIntakePart(form)?.source];
    price.dataset.manual='true';price.value='7540';refreshIntakeStock(form,state);
    const partial=modelCatalog({...state,catalog:state.catalog.slice(0,2)},model,'',{resultsOnly:true,publicLoading:true});
    const complete=modelCatalog(state,model,'',{resultsOnly:true});
    function merge(focus){
      main.innerHTML=partial;
      if(focus)main.querySelector('tbody button').focus({preventScroll:true});
      updateCatalogResults(main.firstElementChild,complete);
      return [...main.querySelectorAll('tbody button')].map(button=>button.dataset.id);
    }
    return {visible,automatic,retained,selected,manual:price.value,merged:merge(false),locked:merge(true)};
  },{state,model});
  assert.deepEqual(result,{visible:ranked,automatic:'4500',retained:true,selected:['4500','','catalog'],manual:'7540',
    merged:ranked,locked:['copy','plain','orig','sp','oled','ref']});
  console.log('Display order OK: intake, list, customer prices, sources, availability, manual price, late replies and focused row.');
}finally{await browser.close();}
