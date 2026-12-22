import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';
import {balance,dueFor,total,paid} from '../public/remobile/shared.js';
import {printMarkup} from '../public/remobile/print.js';

await testPreview(async origin=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,args:['--disable-background-networking','--no-proxy-server']});
 const context=await browser.newContext({locale:'ru-RU',viewport:{width:1280,height:720},reducedMotion:'reduce'});
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const errors=[];
 const page=await context.newPage();page.setDefaultTimeout(4500);page.on('pageerror',e=>errors.push(e.message));
 const hit=selector=>page.locator(selector).first().click();
 const read=()=>page.evaluate(async()=>{const {apiFetch}=await import('/remobile/http-client.js');return (await (await apiFetch('/api/workspace')).json()).state});
 const close=async()=>{await hit('#drawer [data-action=close]');await page.waitForFunction(()=>!history.state?.remobileDrawer);};
 const card=async(num,p=page)=>{await p.getByRole('button',{name:'Открыть заказ '+num,exact:true}).first().click();await p.waitForSelector('.order-card')};
 const text=async selector=>(await page.locator(selector).first().innerText()).replace(/[\u00a0\u202f]/g,' ');
 const wait=async n=>page.waitForFunction(n=>document.querySelectorAll('.orders-table tbody tr').length===n,n);
 const opening=async()=>{await page.goto(origin);await page.waitForSelector('.order-link');await page.waitForSelector('.order-archive-status:empty',{state:'attached'})};
 try{
  await opening();
  const seed=await read();
  await wait(20);
  assert.match(await text('.orders-table td.money'),/К оплате 5 000/);
  const widths=await page.evaluate(()=>[...document.querySelectorAll('thead th')].map(n=>n.offsetWidth));
  assert.equal(widths.filter(Boolean).length,8);
  assert.match(await text('td[data-column=device]'),/Смартфон/);
  await hit('.desk-column-menu summary');
  await page.uncheck('[data-order-group=kind]');
  await page.uncheck('[data-order-detail=customer]');
  await page.fill('[data-order-width="fault"]','246');await page.keyboard.press('Tab');
  await hit('[data-column-key="fault"][data-step="-1"]');
  await page.reload();await page.waitForSelector('.order-link');
  assert.equal(await page.inputValue('[data-order-width=fault]'),'246');
  assert.equal(await page.isChecked('[data-order-detail=customer]'),false);
  assert.equal(await page.isVisible('td[data-column=kind]'),true);
  assert.deepEqual((await page.locator('thead th').evaluateAll(nodes=>nodes.map(n=>n.dataset.heading))).slice(6,8),['fault','device']);
  await hit('.desk-column-menu summary');await hit('[data-action=reset-order-columns]');await hit('.desk-column-menu summary');
  await hit('#orders-filter-toggle');
  for(const [width,height] of [[320,640],[390,844],[768,1024],[900,720],[1104,720],[1280,720],[1440,900]]){
    await page.setViewportSize({width,height});
    const over=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.orders-extra-filters .btn')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.tagName));
    assert.deepEqual(over,[],width+' filters');
  }
  await page.selectOption('#order-stage-filter','repair',{force:true});
  await wait(seed.orders.filter(o=>o.status==='repair').length);
  assert.ok((await page.locator('td[data-column=status]').allTextContents()).every(t=>t.includes('В ремонте')));
  await hit('[data-action=edit-order-filter]');await hit('[data-action=save-order-filter]');await page.reload();await page.waitForSelector('.order-link');
  assert.equal(await page.inputValue('#order-stage-filter'),'repair');
  await hit('[data-action=reset-order-filter]');await wait(25);
  await page.check('#order-overdue');await wait(2);
  await hit('[data-action=reset-order-filter]');
  for(const [query,n] of [['1256',1],['70000000000',1],['iPhone 13 Pro Max',seed.orders.filter(o=>o.device==='iPhone 13 Pro Max').length],['Игорь Тестов',seed.orders.filter(o=>o.master==='Игорь Тестов').length],['zznone',0]]){
    await page.fill('#main-search',query);
    await wait(n);
    if(query==='1256')assert.equal(await text('.order-link mark'),'1256');
  }
  await hit('[data-action=clear-order-search]');await wait(25);
  await hit('#orders-filter-toggle');
  console.log('C01, C02: group, status, overdue, four searches, reset, nested values, width, order and persistence; 7 filter widths');
  await card(12550);
  assert.match(await text('.order-amounts'),/Переплата[\s\S]*300/);
  await hit('#drawer [data-action=issue]');assert.match(await text('#drawer'),/Переплата 300/);
  assert.equal(await page.locator('[form=order-issue-form]').count(),0);await close();
  await card(12557);await hit('#drawer [data-action=issue]');
  assert.equal(await page.locator('[name=paymentMethod]').count(),0);await close();
  await card(12560);assert.match(await text('.order-amounts'),/К оплате[\s\S]*5 000/);
  await page.fill('#note-form textarea','Тестовая внутренняя заметка');
  await hit('#order-tab-info');await hit('#order-tab-items');
  assert.match(await text('[data-draft-status]'),/Черновик/);
  await hit('.order-add-menu summary');await hit('[data-action=order-parts]');await page.waitForSelector('#repair-results');
  await page.goBack();await page.waitForSelector('#note-form');
  assert.equal(await page.inputValue('#note-form textarea'),'Тестовая внутренняя заметка');
  await close();await card(12559);
  assert.equal(await page.inputValue('#note-form textarea'),'');await close();await card(12560);
  const second=await context.newPage();await second.goto(origin);await card(12560,second);
  await second.fill('#note-form textarea','Другая запись');
  await second.click('#note-form button');await second.waitForSelector('#note-form [data-draft-status]:empty',{state:'attached'});
  await second.close();
  const conflict=page.waitForResponse(r=>r.status()===409);
  await hit('#note-form button');await conflict;
  await page.route('**/api/workspace?*',r=>r.request().method()==='POST'?r.abort():r.fallback(),{times:1});
  await hit('#note-form button');await page.waitForSelector('#note-form button:enabled');
  assert.equal(await page.inputValue('#note-form textarea'),'Тестовая внутренняя заметка');
  await hit('#note-form button');await page.waitForSelector('#note-form [data-draft-status]:empty',{state:'attached'});
  const both=(await read()).orders.find(o=>o.number===12560);
  assert.equal(both.notes.length,2);
  await close();
  console.log('C04/C05/D04: price, overpayment, settled, previous view, drafts across 409 and network failure, isolated notes');
  for(const number of [12559,12560]){
    const saved=seed.orders.find(o=>o.number===number);
    assert.ok(saved.kit&&printMarkup(seed,saved,'intake').includes(saved.kit));
  }
  await card(12560);await hit('#drawer [data-action=issue]');
  assert.match(await text('.issue-identity'),/DEMO-1000.*Телефон и кабель/);
  await close();
  const pairs=[['01','Синий','Авито','','','1500'],['02','Красный','','Скол','0',''],['03','Белый','Местная газета','','6500.29','1500.13']];
  for(const [suffix,color,advertisingSource,appearance,price,deposit] of pairs){
    await hit('[data-action=intake]');await page.waitForSelector('#intake-form');
    assert.equal(await page.evaluate(()=>document.activeElement.name),'customer');
    assert.equal(await page.inputValue('[name=appearance]'),'Потёртости, царапины');
    if(suffix==='01'){
      await page.fill('[name=serial]','DEMO-STAY');
      await hit('[form=intake-form]');assert.equal(await page.inputValue('[name=serial]'),'DEMO-STAY');
      assert.ok(await page.isVisible('.field-error'));
      await page.fill('[name=customer]','Сергей');
      assert.equal(await page.inputValue('[name=phone]'),'','homonyms require a specific phone');
      const option=page.locator('#intake-options [role=option]').first();
      const phone=await option.locator('small').innerText();
      await option.click();
      assert.equal(await page.inputValue('[name=phone]'),phone);
      await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.name),'phone');
    }
    assert.equal(await page.locator('#intake-form [name=kit]').count(),0);
    for(const [name,value] of Object.entries({customer:'Учебный клиент '+suffix,phone:'+7 000 111-22-'+suffix,serial:'TEST-PAIR-'+suffix,device:'iPhone 13 Pro Max',color,advertisingSource,appearance,fault:'Проверить дисплей',repairTotalKopeks:price,deposit,dueAt:'2031-02-04'}))await page.fill('#intake-form [name='+name+']',value);
    assert.match(await text('.intake-date-hint'),/4 февраля 2031/);
    await hit('[form=intake-form]');await page.waitForSelector('.order-card');
    const data=await read(),o=data.orders[0];
    assert.equal(o.priceConfirmed,price!=='');assert.equal(o.master,'Не назначен');
    assert.equal(o.appearance,appearance);assert.equal(total(o),Math.round(Number(price)*100));assert.equal(paid(data,o.id),Math.round(Number(deposit)*100));
    assert.equal(o.advertisingSource,advertisingSource);
    const print=printMarkup(data,o,'intake');for(const value of [color,'TEST-PAIR-'+suffix,appearance])assert.ok(print.includes(value));
    if(advertisingSource)assert.ok(!print.includes(advertisingSource));
    assert.ok(!print.includes('Потёртости, царапины'));
    if(suffix==='01')assert.equal(balance(data,'cash'),740000);
    if(suffix==='03'){
      assert.equal(dueFor(data,o),500016);assert.match(await text('.order-amounts'),/5 000,16/);
      await hit('#drawer [data-action=issue]');assert.match(await text('.issue-summary'),/5 000,16/);
      assert.match(await text('.issue-identity'),/Белый.*TEST-PAIR-03/);
      assert.ok(!(await text('.issue-identity')).includes(advertisingSource));
    }
    await close();
  }
  const last=await read();
  assert.match(await text('td.money'),/К оплате 5 000,16/);
  const order=last.orders[0];
  const long={...order,device:'Тестовая модель '.repeat(8),notes:both.notes,workLines:Array.from({length:65},(_,i)=>({name:'Длинное наименование работы '+i,price:500,quantity:1})),parts:[{name:'Дисплей',unitCost:99999999,saleKopeks:320000,quantity:1,status:'consumed'}]};
  const html=printMarkup(last,long,'warranty');
  for(const word of ['внутренняя заметка','99999999','Другая запись'])assert.ok(!html.includes(word));
  assert.match(html,/работы 64/);assert.equal(printMarkup(last,long,'warranty'),html);
  await page.evaluate(html=>{document.querySelector('#print-area').innerHTML=html;},html);
  const pdf=await page.pdf({format:'A4',preferCSSPageSize:true});
  const pages=pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length||0;
  assert.ok(pages>=2);assert.equal((await read()).transactions.length,last.transactions.length);
  console.log('D01–03/D07: two similar devices, distinct dates, kits, blank, price unknown vs free, 5000.16; print pages',pages);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});
