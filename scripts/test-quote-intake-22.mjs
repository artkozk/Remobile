// Real browser and real supplier parsers, synthetic HTML and in-memory orders only.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {searchPublicCatalog,resolvePublicOffer} from '../server/suppliers/catalog.mjs';
import {serviceTariff,serviceTariffReason} from '../public/remobile/service-tariffs.js';
import {serviceQuote,sourceQuality,sourceGroup} from '../public/remobile/service-quote.js';
import {componentMatches,orderPartComponent} from '../public/remobile/service-components.js';
import {modelCatalog} from '../public/remobile/repair-flow.js';
import {matchesQueryModel,composeSupplierQuery} from '../server/suppliers/query.mjs';

const a34='Samsung Galaxy A34',cleaning='Чистка с заменой термопасты',reglass='Переклейка стекла дисплея';
const named='named:'+reglass;
assert.equal(matchesQueryModel('samsung a34',{name:'Стекло дисплея SM-A346B'}),true);
assert.equal(matchesQueryModel('samsung a34',{name:'Стекло дисплея Samsung Galaxy A54 SM-A346B'}),false);
assert.equal(matchesQueryModel('samsung s26',{name:'Стекло дисплея SM-S948B'}),false);
assert.equal(composeSupplierQuery({query:'SM-S942B'}).normalizedQuery,'samsung s26');
for(const device of ['PS4','Sony PlayStation 4','PS4 Pro','PS4 Slim Pro']){
  assert.equal(serviceTariff(device,cleaning),null);
  assert.equal(serviceTariff(device,'Чистка устройства'),null);
}
assert.equal(serviceTariff('Sony PlayStation 4 Slim',cleaning).priceKopeks,150000);
assert.equal(serviceTariff('PS4 Slim','Чистка и замена термопасты').priceKopeks,150000);
assert.equal(serviceTariff('PS4 Slim','Чистка устройства'),null);
assert.equal(serviceTariff(a34,reglass),null);
assert.equal(serviceTariff('Samsung Galaxy S26',reglass),null);
assert.equal(serviceTariff('Samsung Galaxy A34 Ultra','Замена заднего стекла'),null);
assert.equal(serviceTariff(a34,'Замена дисплейного модуля'),null);
assert.equal(serviceTariff('iPhone 13','Замена экрана (оригинал)'),null);
assert.match(serviceTariffReason('iPhone 13','Замена экрана (оригинал)'),/от 2 500/);
assert.equal(orderPartComponent({serviceId:'other',workName:reglass}),'frontGlass');
assert.equal(orderPartComponent({workLines:[{component:'frontGlass'}]}),'frontGlass');
assert.equal(orderPartComponent({workLines:[{component:'frontGlass'},{component:'display'}]}),'');
const parts=[
  [101,'Дисплей Samsung Galaxy A34 аналог',2400],
  [102,'Дисплей Samsung Galaxy A34 оригинал',6500],
  [103,'Стекло дисплея Samsung Galaxy A34 с OCA',340],
  [104,'Задняя крышка Samsung Galaxy A34',580],
  [105,'Защитное стекло Samsung Galaxy A34',80],
  [106,'Плёнка Samsung Galaxy A34',45],
  [107,'Стекло камеры Samsung Galaxy A34',80],
  [108,'Стекло Samsung Galaxy A34',75],
  [109,'Стекло дисплея Samsung Galaxy A54',400],
  [110,'Стекло дисплея Samsung Galaxy S26 Ultra',500],
  [111,'Стекло дисплея Samsung Galaxy S26',400],
  [112,'Стекло дисплея Samsung Galaxy A56',200],
];
for(const [component,ids] of [['frontGlass',[103,109,110,111,112]],['backGlass',[104]],['glass',[105]],['display',[101,102]]]){
  assert.deepEqual(parts.filter(([,name])=>componentMatches({name},component)).map(([id])=>id),ids);
}
const original={name:parts[1][1],price:650000};
const used={...original,name:original.name+' снятый'};
assert.equal(sourceQuality(used),'Снятая деталь');
assert.equal(sourceGroup(used),1);
assert.equal(serviceQuote({device:a34,part:used}).tariff,undefined);
assert.equal(serviceQuote({device:a34,part:{...original,name:original.name+' REF'}}).tariff,undefined);
assert.equal(serviceQuote({device:a34,part:original,otherPartsKopeks:5555,otherWorkKopeks:12300}).repairKopeks,1017855);
assert.equal(serviceQuote({device:a34,part:{...original,price:1050000}}).repairKopeks,null);
assert.equal(serviceQuote({device:a34,part:{...original,name:parts[2][1]}}).repairKopeks,null);

const smartCard=([id,name,price])=>`<div id="prod${id}_wrap" class="product-layout"><h4 class="product-name">${name}</h4>
  <div class="product_model">Код: EXAMPLE-${id}</div><div class="product_sku">Артикул: T-${id}</div>
  <p class="regular-price">${price} ₽</p><p class="text-available">В наличии</p></div>`;
const libertyCard=([id,name,price])=>`<div class="product-list-item" data-id="${id}">
  <a class="product-list-item__name-link" href="/product/${id}/">${name}</a>
  <div class="product-list-item__props">Совместимость: ${name.match(/Samsung Galaxy [AS]\d+(?: Ultra)?/)?.[0]}; Цвет: Чёрный</div>
  <div class="product-list-item__article">Артикул: LIB-${id}</div>
  <div class="product-list-item__price"><div class="product-list-item__price-name">Розничная цена</div>
  <div class="product-list-item__price-value">${price} ₽</div></div>
  <div class="product-list-item__availability">В наличии 4 шт.</div></div>`;
const html=content=>new Response(content,{headers:{'content-type':'text/html'}});
let down='',expired=false;
const fakeSession={cacheAllowed:false,request:async()=>down==='smart48'?new Response(null,{status:503}):
  html(parts.map(smartCard).join('')+'Показано с 1 по 12 из 12 (всего 1 страниц)'),
  verify:()=>{if(expired)throw Object.assign(Error('Session expired'),{code:'smart48_auth'});}};
const fakeLiberty=async(url,init)=>{
  assert.equal(new URL(url).hostname,'liberti.ru');
  assert.match(init.headers.Cookie,/cityId=/);
  return down==='liberti'?new Response(null,{status:503}):html(
    '<div class="store-manager-confirm-popup__text">Ваш город — Липецк</div>'+parts.map(libertyCard).join(''));
};
const dependencies={fetcher:fakeLiberty,session:fakeSession,fresh:true};
const query=(device,supplier,component)=>searchPublicCatalog({supplier,query:device,component},dependencies);
for(const supplier of ['smart48','liberti']){
  for(const [device,component,ids] of [[a34,'frontGlass',[103]],[a34,'display',[101,102]],
    [a34,'backGlass',[104]],[a34,'glass',[105]],['Samsung Galaxy S26','frontGlass',[111]]]){
    const result=await query(device,supplier,component);
    assert.deepEqual(result.offers.map(p=>Number(p.supplierProductId)),ids,supplier+' '+device+' '+component);
    const offer=result.offers[0];
    assert.equal(offer.availability,'in_stock');
    assert.equal(offer.stock,supplier==='smart48'?null:4);
    if(supplier==='smart48')assert.match(offer.priceScope,/кабинета Smart48/);
    const check={query:offer.query,supplierId:supplier,offerId:offer.id,expectedPriceKopeks:offer.price};
    const verified=await resolvePublicOffer(check,dependencies);
    assert.equal(verified.price,offer.price);
    await assert.rejects(resolvePublicOffer({...check,expectedPriceKopeks:offer.price+1},dependencies),{code:'price_changed'});
  }
}
const state=emptyState();
const result=await query(a34,'smart48','frontGlass');
const filtered=modelCatalog(state,a34,'',{component:'frontGlass',publicResult:result});
assert.match(filtered,/T-103/);
assert.doesNotMatch(filtered,/T-10[1245]/);
assert.match(filtered,/Нет точного тарифа/);
const display=modelCatalog(state,a34,'',{component:'display',publicResult:await query(a34,'smart48','display')});
assert.match(display,/data-total="1000000"/);
assert.match(display,/data-total="600000"/);
console.log('Fixed, unknown and starting prices, two providers, parser, filtering, fresh price and card passed.');

const origin='https://quotes.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1366,height:768}});
  page.setDefaultTimeout(5000);
  const errors=[],hits=[];
  const staff=userSession({role:'owner',name:'Тест',id:'local',scope:'all'},{masters:()=>[]});
  let release,late,invalidStock=false,previewMiss=false;
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    if(url.origin===origin&&req.method()==='GET'){
      if(path==='/api/workspace')return route.fulfill({json:workspaceResponse({state,revision:0},staff)});
      if(path==='/api/suppliers'){
        const [device,supplier,component]=['q','supplier','component'].map(key=>url.searchParams.get(key));
        const preview=url.searchParams.get('preview')==='1';
        hits.push({device,supplier,component,preview});
        const data=await query(device,supplier,component);
        if(previewMiss&&preview&&supplier==='smart48'){
          data.offers=[];
          Object.assign(data.suppliers[0],{status:'partial',completeSearch:false,fetchedPages:1,totalPages:2});
        }
        if(/S26/i.test(device)&&late)await late;
        if(invalidStock&&data.offers.length){
          const offer=data.offers[0];
          data.offers=[{...offer,stock:0,availability:'out_of_stock'},
            {...offer,id:'in-transit',availability:'in_transit'},
            {...offer,id:'order',availability:'on_order'},
            {...offer,id:'stale',stale:true},{...offer,id:'unknown',availability:'unknown'}];
        }
        try{return await route.fulfill({json:data});}
        catch(error){if(!/S26/i.test(device))errors.push(error.message);return;}
      }
      if(/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/.test(path)){
        const body=await readFile(new URL('../public'+path,import.meta.url));
        return route.fulfill({body,contentType:mime[path.split('.').at(-1)]});
      }
    }
    errors.push(req.method()+' '+path);return route.abort();
  });
  const price=page.locator('#intake-form [name=repairTotalKopeks]'),model=page.locator('#intake-device');
  const field=page.locator('#intake-work'),note=page.locator('#intake-tariff'),status=page.locator('#intake-supplier-status');
  const own=page.locator('#intake-stock-choices'),offers=page.locator('#intake-supplier-choices');
  const selected=()=>page.evaluate(async()=>{const {selectedIntakePart}=await import('/remobile/linked-stock.js');return selectedIntakePart(document.querySelector('#intake-form'));});
  const device=async value=>{await model.fill(value);await model.press('Tab');};
  const job=async value=>field.selectOption(value,{force:true});
  async function create(value){
    await page.goto(origin+'/remobile/index.html');
    await page.locator('[data-action=intake]:visible').first().click();
    await device(value);
  }
  async function line(id,source='smart48'){
    const prefix=source==='smart48'?'account_smart48':'public_liberti';
    const target=offers.locator('[data-id="supplier:'+prefix+'_'+id+'"]');
    await target.waitFor();return target;
  }
  await create('PS4 Slim');
  await job('named:'+cleaning);
  assert.equal(await price.inputValue(),'1500');
  assert.match(await note.innerText(),/Прайс сайта/);
  assert(await note.isVisible());
  await device('PS4');
  await page.waitForFunction(()=>document.querySelector('[name=repairTotalKopeks]').value==='');
  await job('named:Чистка устройства');
  assert.match(await note.innerText(),/Цена не задана/);
  assert.equal(hits.length,0);

  await create(a34);
  down='liberti';
  await job('display');
  await line(102);
  await status.getByText(/Liberty Parts.*недоступен/).waitFor();
  assert.equal(await own.locator('button').count(),0);
  assert.equal(await offers.locator('button').first().getAttribute('data-id'),'supplier:account_smart48_102');
  assert.match(await offers.textContent(),/Цена кабинета Smart48/);
  assert.match(await offers.textContent(),/количество неизвестно/);
  assert.equal(await price.inputValue(),'');
  await (await line(102)).click();
  assert.equal(await price.inputValue(),'10000');
  const chosen=await selected();
  assert.equal(chosen.expectedPriceKopeks,650000);
  assert.equal(chosen.component,'display');
  // The actual supplier TTL passes before submit. Keep the chosen row for
  // server verification; a different, cheaper part must not replace it.
  const afterExpiry=await page.evaluate(async()=>{
    const api=await import('/remobile/linked-stock.js');
    const form=document.querySelector('#intake-form');
    const now=Date.now;
    try{
      Date.now=()=>now()+31000;
      api.refreshIntakeStock(form,{orders:[],stock:[],catalog:[],settings:{defaultLabor:150000}},null,true);
      return api.selectedIntakePart(form);
    }finally{Date.now=now;}
  });
  assert.deepEqual(afterExpiry,chosen);
  assert.equal(await price.inputValue(),'10000');
  assert.match(await status.textContent(),/проверим цену/i);
  const newPart=(await query(a34,'smart48','display')).offers.find(item=>item.id===chosen.partId);
  await page.evaluate(async part=>{
    const api=await import('/remobile/linked-stock.js');
    api.updateSelectedIntakeOffer(document.querySelector('#intake-form'),{...part,price:660000});
  },newPart);
  assert.match((await offers.textContent()).replace(/\s/g,''),/Было6500₽,сейчас6600₽/);
  assert.equal((await selected()).expectedPriceKopeks,660000);
  assert.equal(await price.inputValue(),'10000');
  await (await line(101)).click();
  assert.equal(await price.inputValue(),'6000');
  assert.equal((await selected()).partId,'account_smart48_101');
  assert.equal(await note.locator('[data-tariff]').count(),0,'A tariff must not silently remove an already selected item');
  await (await line(101)).click();
  assert.equal(await selected(),null);
  await note.locator('[data-tariff=original]').click();
  assert.equal(await price.inputValue(),'10000');
  assert.equal(await selected(),null);
  await note.locator('[data-tariff=copy]').click();
  assert.equal(await price.inputValue(),'6000');

  down='smart48';
  await job(named);
  await line(103,'liberti');
  await status.getByText(/Smart48.*недоступен/).waitFor();
  assert.match(await offers.textContent(),/4 шт\./);
  assert.doesNotMatch(await offers.textContent(),/T-10[1245]/);
  assert.equal(await price.inputValue(),'');
  await (await line(103,'liberti')).click();
  const deferred=await selected();
  assert.equal(deferred.keepUnconfirmed,true);
  assert.equal(deferred.component,'frontGlass');
  const verified=await resolvePublicOffer({...deferred,offerId:deferred.partId},dependencies);
  const local={...state,catalog:[verified]};
  const command={type:'order.intakeWithPart',payload:{order:{customer:'Тест',device:a34,pricingMode:'included',serviceId:'other',workName:reglass},
    selection:{...deferred,source:'catalog',serviceId:'other'}}};
  const saved=executeCommand(local,command,'Тест').state;
  assert.throws(()=>executeCommand({...local,catalog:[{...verified,name:'Защитное стекло Samsung Galaxy A34'}]},command,'Тест'),/не соответствует/);
  assert.throws(()=>executeCommand({...local,catalog:[{...verified,model:'Samsung Galaxy A54',name:'Стекло дисплея Samsung Galaxy A54'}]},command,'Тест'),/не подходит/);
  assert.equal(saved.orders[0].priceConfirmed,false);
  assert.equal(saved.orders[0].workName,reglass);
  assert.equal(saved.orders[0].parts.length,1);
  assert.equal(saved.purchases.length,1);
  assert.equal(saved.stock.length,0);
  assert.equal(saved.transactions.length,0);

  down='';expired=true;
  await status.getByRole('button',{name:'Повторить'}).click();
  await status.getByText(/Smart48.*вход не подтверждён/).waitFor();
  assert.doesNotMatch(await offers.textContent(),/Smart-48/);
  assert.equal((await selected()).partId,deferred.partId);
  expired=false;
  await status.getByRole('button',{name:'Повторить'}).click();
  await line(103);
  assert.equal((await selected()).partId,deferred.partId);
  await job('glass');
  await line(105);
  assert.equal(await selected(),null);
  assert.equal(await price.inputValue(),'500');
  await (await line(105)).click();
  await job('named:Замена заднего стекла');
  await line(104);
  assert.equal(await selected(),null);
  assert.equal(await price.inputValue(),'2500');
  await (await line(104)).click();
  assert.equal(await price.inputValue(),'2500');
  await job(named);
  await line(103);
  await device('Samsung Galaxy A56');
  await line(112);
  late=new Promise(resolve=>{release=resolve;});
  await device('Samsung Galaxy S26');
  await status.getByText(/Проверяем/).waitFor();
  const end=Date.now()+2500;
  while(!hits.some(hit=>/S26/i.test(hit.device))&&Date.now()<end)await page.waitForTimeout(25);
  assert(hits.some(hit=>/S26/i.test(hit.device)&&hit.component==='frontGlass'));
  await device(a34);
  await line(103);
  release();late=null;
  await price.fill('3210.75');
  await job('glass');
  await line(105);
  await (await line(105)).click();
  assert.equal(await price.inputValue(),'3210.75');
  await price.fill('0');
  await job('named:Замена заднего стекла');
  await line(104);
  assert.equal(await price.inputValue(),'0');
  await price.fill('');
  await page.evaluate(async()=>{
    const {refreshIntakeStock}=await import('/remobile/linked-stock.js');
    const form=document.querySelector('#intake-form');
    refreshIntakeStock(form,{orders:[],stock:[],catalog:[],settings:{defaultLabor:150000}},null,true);
  });
  assert.equal(await price.inputValue(),'');
  invalidStock=true;
  await job(named);
  await status.getByText(/в пути/).waitFor();
  for(const label of ['нет в наличии','под заказ','наличие не подтверждено','цена устарела'])assert((await status.textContent()).includes(label));
  assert.equal(await selected(),null);
  assert.equal(await offers.locator('button').count(),0);
  invalidStock=false;
  previewMiss=true;
  const before=hits.length;
  await job('glass');
  await line(105);
  assert.deepEqual(hits.slice(before).filter(hit=>hit.supplier==='smart48').map(hit=>hit.preview),[true,false]);
  assert.equal(await price.inputValue(),'500');
  assert.deepEqual(errors,[]);
  console.log('Chromium: PS4/Slim, A34, A56/S26, supplier failover and retry, unconfirmed purchase, freshness and manual prices passed.');
}finally{await browser.close();}
