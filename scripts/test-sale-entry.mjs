// No listening socket, database or external requests. Browser assets and API
// responses are served by Playwright. The real role and sale rules run in memory.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {checkCommand,userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {rub} from '../public/remobile/shared.js';

const origin='https://sales.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const errors=[];
function fixture(){
  const state=emptyState();
  const part={id:'a',sku:'TEST-101',name:'Дисплей OLED',model:'Galaxy S25',quantity:2,
    unitCost:123456,saleKopeks:150000,retailKopeks:219925};
  state.stock=[
    part,{...part,id:'b',sku:'TEST-102',retailKopeks:0},
    {...part,id:'reserved',sku:'TEST-103',quantity:1},
    {...part,id:'empty',sku:'TEST-104',quantity:0},
    {...part,id:'manual',name:'Стекло',sku:'GL-001',retailKopeks:0,saleKopeks:part.unitCost},
  ];
  state.orders.push({id:'repair',number:1,customer:'Пёстрая Анна',phone:'+7 (000) 100-20-30',
    master:'Мастер',device:'Galaxy S25',status:'repair',createdAt:'2026-01-01T10:00:00Z',
    parts:[{...part,stockId:'reserved',quantity:1,status:'reserved'}]});
  state.clients=[
    {id:'same',name:'Пёстрая Анна',phone:'80001002030'},
    {id:'other',name:'Пестров Матвей',phone:'+7 (000) 100-20-31'},
  ];
  return executeCommand(state,{type:'sale.create',payload:{
    customer:'Учебный покупатель',cashKopeks:70000,
    lines:[{kind:'service',name:'Восстановление данных',unitPriceKopeks:70000,quantity:1}],
  }}).state;
}
async function open(browser,width,role='manager',historyGate){
  const session=userSession({id:role,name:role==='manager'?'Приёмщик':'Мастер',role,scope:'all'},{masters:()=>[]});
  const phone=width<600;
  const page=await browser.newPage({viewport:{width,height:phone?680:900},isMobile:phone,
    hasTouch:phone,locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  page.on('pageerror',err=>errors.push(err.message));
  const db={state:fixture(),revision:1,commands:[]};
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    try{
      assert.equal(url.origin,origin);
      if(url.pathname==='/api/workspace'){
        let resultId;
        if(req.method()==='POST'){
          const {command,revision}=req.postDataJSON();
          db.commands.push(command);
          assert.equal(revision,db.revision);
          assert.equal(command.type,'sale.create');
          checkCommand(session,command);
          const change=executeCommand(db.state,command,session.name);
          db.state=change.state;
          db.revision++;
          resultId=change.resultId;
        }else assert.equal(req.method(),'GET');
        const history=url.searchParams.get('view')==='history';
        if(history&&historyGate){
          await historyGate;
          db.state.orders.push({...db.state.orders[0],legacy:true,id:'legacy',number:2,parts:[],
            customer:'Архивкин Никита',phone:'+7 (000) 100-20-32',status:'issued'});
        }
        return route.fulfill({json:workspaceResponse({state:db.state,revision:db.revision,resultId},session,history)});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.equal(req.method(),'GET');
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
      const body=await readFile(new URL('../public'+path,import.meta.url));
      return route.fulfill({contentType:mime[path.split('.').at(-1)],body});
    }catch(error){
      errors.push(error.message);
      return route.abort();
    }
  });
  await page.goto(origin);
  await page.locator('#workspace-view').waitFor();
  const nav=page.locator('nav [data-page=sales]:visible');
  if(role==='technician'){
    assert.equal(await nav.count(),0);
    assert.equal(await page.locator('[data-action=sale-new]').count(),0);
    assert.throws(()=>checkCommand(session,{type:'sale.create',payload:{}}),{status:403});
    const {state}=workspaceResponse({state:db.state},session);
    assert.deepEqual(state.clients,[]);
    assert.deepEqual(state.sales,[]);
    assert(!state.orders.some(o=>o.customer||o.phone));
    return page.close();
  }
  if(phone)await page.locator('[data-action=mobile]:visible').first().tap();
  await nav.first().click();
  await page.locator('[data-action=sale-new]').click();
  const form=page.locator('#sale-form');
  const field=name=>form.locator('[name="'+name+'"]');
  const options=form.locator('.sale-suggestions [role=option]:visible');
  const submit=page.locator('[form=sale-form][type=submit]');
  return {page,db,field,options,form,submit};
}

async function desktop(browser){
  const gate=Promise.withResolvers();
  const {page,db,field,options,form,submit}=await open(browser,1440,'manager',gate.promise);
  const customer=field('customer'),stock=field('stock-query-0'),id=field('stock-0'),price=field('price-0');
  // A contact available only in the delayed archive should appear without a second keystroke.
  await customer.fill('архивк');
  assert.equal(await options.count(),0);
  gate.resolve();
  await options.filter({hasText:'Архивкин Никита'}).waitFor();
  assert.equal(await customer.inputValue(),'архивк');
  await customer.press('Tab');
  assert.equal(await customer.inputValue(),'Архивкин Никита');
  await customer.clear();
  await customer.pressSequentially('пестр');
  await options.first().waitFor();
  assert.equal(await options.count(),2,'One contact per normalized phone, including imported contacts');
  await options.filter({hasText:'Пёстрая'}).click();
  assert.equal(await customer.inputValue(),'Пёстрая Анна');
  await customer.fill('80001002031');
  await options.filter({hasText:'Пестров'}).waitFor();
  await customer.press('ArrowDown');
  await customer.press('Enter');
  assert.equal(await customer.inputValue(),'Пестров Матвей');

  // Empty Tab and backwards navigation must never select merchandise.
  await stock.focus();
  await stock.press('Tab');
  assert.equal(await id.inputValue(),'');
  await stock.fill('TEST-102');
  await stock.press('Shift+Tab');
  assert.equal(await id.inputValue(),'');
  assert.equal(await stock.inputValue(),'TEST-102');

  // Same name and model. Only the two free articles may be offered.
  await stock.fill('s25 дисп');
  await options.first().waitFor();
  const articles=await options.allTextContents();
  assert.equal(articles.length,2);
  for(const sku of ['TEST-101','TEST-102'])assert(articles.some(text=>text.includes(sku)));
  assert.equal(await stock.getAttribute('aria-expanded'),'true');
  await stock.press('Escape');
  assert(await form.isVisible());
  assert.equal(await options.count(),0);
  await stock.fill('TEST-102');
  await options.filter({hasText:'TEST-102'}).waitFor();
  await stock.press('ArrowDown');
  await stock.press('Enter');
  assert.equal(await id.inputValue(),'b');
  assert.equal(await price.inputValue(),'1500');
  assert.equal(await form.locator('#sale-total').textContent(),rub(150000));
  // Neither excess tender nor a discount equal to the subtotal is a valid payment.
  await field('cash').fill('1000');
  await field('bank').fill('500.01');
  assert.equal(await form.locator('#sale-remainder-label').textContent(),'Уменьшите оплату на');
  assert.equal(await form.locator('#sale-remainder').textContent(),rub(1));
  assert.equal(await field('bank').evaluate(el=>el.validity.customError),true);
  assert(await submit.isDisabled());
  await form.evaluate(f=>f.requestSubmit());
  assert.deepEqual(db.commands,[]);
  await field('bank').fill('500');
  assert(await submit.isEnabled());
  assert(await form.evaluate(f=>f.checkValidity()));
  await form.locator('.intake-more summary').click();
  await field('discount').fill('1500');
  assert(await submit.isDisabled());
  assert.equal(await field('discount').evaluate(el=>el.validity.customError),true);
  assert.equal(await form.locator('#sale-remainder-label').textContent(),'Уменьшите скидку');
  await field('discount').fill('20.19');
  await field('bank').fill('479.81');
  assert.equal(await form.locator('#sale-total').textContent(),rub(147981));
  assert(await form.evaluate(f=>f.checkValidity()));
  await form.locator('.intake-more summary').click();
  assert.equal(await form.locator('#sale-discount').textContent(),' · '+rub(2019));
  await form.locator('[data-action=sale-line-add][data-kind=service]').click();
  assert(await field('discount').isVisible());
  await form.locator('[data-action=sale-line-remove][data-index="1"]').click();
  assert.equal(await field('discount').inputValue(),'20.19');
  await field('discount').fill('0');
  await field('bank').fill('0');

  // A manual price and exact payment must not make an edited label sell the old SKU.
  await stock.fill('неизвестный товар');
  assert.equal(await id.inputValue(),'');
  assert.equal(await price.inputValue(),'');
  await price.fill('1500');
  await field('cash').fill('1500');
  if(await submit.isEnabled())await submit.click();
  assert(await form.isVisible());
  assert.deepEqual(db.commands,[]);
  await stock.fill('GL-001');
  await options.filter({hasText:'GL-001'}).click();
  assert.equal(await id.inputValue(),'manual');
  assert.equal(await price.inputValue(),'','Do not substitute purchase cost');

  await stock.fill('TEST-101');
  await options.filter({hasText:'TEST-101'}).waitFor();
  await stock.press('Tab');
  assert.equal(await id.inputValue(),'a');
  await form.locator('[data-action=sale-line-add][data-kind=stock]').click();
  await field('stock-query-1').fill('дисплей');
  await options.filter({hasText:'TEST-101'}).click();
  await field('quantity-1').fill('2');
  await field('bank').fill('5097.75');
  assert.equal(await form.locator('#sale-remainder').textContent(),rub(0));
  assert(await form.locator('#sale-lines :invalid').count()>0,'One plus two cannot be sold from a free balance of two');
  if(await submit.isEnabled())await submit.click();
  assert.deepEqual(db.commands,[]);
  await field('bank').fill('0');
  await form.locator('[data-action=sale-line-remove][data-index="0"]').click();
  assert.equal(await id.inputValue(),'a');
  assert.match(await stock.inputValue(),/Дисплей OLED/);
  assert.equal(await price.inputValue(),'2199.25');
  assert.equal(await customer.inputValue(),'Пестров Матвей');
  assert.equal(await form.locator('#sale-total').textContent(),rub(439850));
  assert.equal(await form.locator('#sale-remainder').textContent(),rub(289850));
  await field('bank').fill('2898.50');
  assert.equal(await form.locator('#sale-remainder').textContent(),rub(0));
  assert(await form.evaluate(f=>f.checkValidity()),'Removing the excess line must restore validity');
  await field('bank').press('Enter');
  assert.deepEqual(db.commands,[],'Finishing input must not submit an otherwise valid payment');
  await submit.click();
  await page.locator('[data-action=sale-print]').waitFor();
  await page.evaluate(()=>{window.print=()=>{window.printed=document.querySelector('#print-area').innerHTML;
    window.dispatchEvent(new Event('afterprint'));};});
  await page.click('[data-action=sale-print]');
  assert.match(await page.evaluate(()=>window.printed),/sale-print/);
  assert.equal(await page.locator('#print-area').textContent(),'');
  assert.equal(db.commands.length,1);
  assert.equal(db.state.sales[0].customer,'Пестров Матвей');
  assert.deepEqual(db.state.movements.map(m=>[m.stockId,m.delta]),[['a',-2]]);
  assert.equal(db.state.sales[0].totalKopeks,439850);
  const receipts=db.state.transactions.filter(t=>t.saleId===db.state.sales[0].id);
  assert.deepEqual(Object.fromEntries(receipts.map(t=>[t.account,t.amount])),{cash:150000,bank:289850});
  await page.close();
}

async function vendorLookup(browser){
  const {page,db,field,form,submit}=await open(browser,1366);
  assert(await submit.isDisabled(),'A blank order cannot be paid');
  const vendor=form.locator('.sale-vendor-toggle'),section=form.locator('.sale-vendors');
  const stock=field('stock-query-0'),id=field('stock-0'),price=field('price-0');
  const calls=[],started=Promise.withResolvers(),release=Promise.withResolvers();
  await page.route(origin+'/api/suppliers?*',async route=>{
    const req=route.request(),url=new URL(req.url());
    const q=url.searchParams.get('q');
    calls.push([req.method(),q,url.searchParams.get('component')]);
    if(q==='Samsung A56'){
      started.resolve();
      await release.promise;
    }
    const failed=q==='Galaxy A53';
    const suppliers=[{supplierId:'smart48',status:failed?'error':'ok'},{supplierId:'liberti',status:'ok'}];
    const part={sku:'LS-1',price:200000,supplier:'Либерти',supplierId:'liberti',availability:'in_stock',
      stock:5,priceScope:'Учебные цены',name:'Дисплей '+q+' аналог InCell'};
    const offers=[part,{...part,name:'Дисплей '+q+' оригинал',price:650000,supplierId:'smart48',supplier:'Smart48',sku:'SM-1'},
      {...part,sku:'LS-3',price:123456,expiresAt:'2020-01-01T00:00:00Z',name:'Дисплей <i>тест</i>'}];
    await route.fulfill({json:{offers,suppliers}});
  });
  assert(await vendor.isDisabled());
  await field('customer').fill('Учебный клиент');
  await stock.fill('Дисплей Samsung A34');
  assert.deepEqual(calls,[],'Typing a name or product must not send supplier requests');
  await vendor.click();
  const lines=section.locator('.sale-vendor-item');
  await lines.first().waitFor();
  assert.deepEqual(calls,[['GET','Дисплей Samsung A34','display']]);
  assert.equal(await lines.count(),3);
  assert.match(await lines.first().innerText(),/SM-1/);
  assert.equal(await lines.last().locator('strong').innerText(),'—');
  assert.equal(await lines.last().locator('i').count(),0);
  assert.equal(await section.locator('button,[role=option]').count(),0);
  assert.equal(await id.inputValue(),'');
  assert.equal(await price.inputValue(),'');
  await price.fill('2000');
  await field('cash').fill('2000');
  assert(await submit.isDisabled(),'No stock ID even though the amounts match');
  await form.evaluate(f=>f.requestSubmit());
  assert.deepEqual(db.commands,[]);
  for(const width of [1366,390,320]){
    await page.setViewportSize({width,height:width<600?680:768});
    assert(await section.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth));
  }
  await vendor.click();
  assert(await section.isHidden());
  await stock.fill('Samsung A56');
  await vendor.click();
  await started.promise;
  await stock.fill('Galaxy A53');
  assert(await section.isHidden());
  await vendor.click();
  await lines.first().waitFor();
  release.resolve();
  assert.match(await section.innerText(),/Smart48 — не удалось проверить/);
  assert.doesNotMatch(await section.innerText(),/A56|SM-1/);
  await stock.fill('TEST-102');
  await stock.press('Tab');
  assert.equal(await id.inputValue(),'b');
  await field('cash').fill('1500');
  assert(await submit.isEnabled());
  await vendor.click();
  await lines.first().waitFor();
  assert.equal(await id.inputValue(),'b');
  assert.equal(await price.inputValue(),'1500');
  assert.equal(await field('cash').inputValue(),'1500');
  assert.deepEqual(db.commands,[]);
  await page.close();
}

async function mobile(browser){
  const {page,db,field,options,form,submit}=await open(browser,360);
  await field('customer').fill('Гость без карточки');
  await field('stock-query-0').fill('дисплей');
  const option=options.filter({hasText:'TEST-102'});
  await option.waitFor();
  const box=await option.boundingBox();
  assert(box.x>=0&&box.x+box.width<=360&&box.height>=44);
  await option.tap();
  assert.equal(await field('stock-0').inputValue(),'b');
  await form.locator('.choice-trigger').first().tap();
  await page.locator('.choice-menu [role=option]').filter({hasText:'Поклейка'}).tap();
  assert.equal(await field('stock-0').inputValue(),'');
  await field('stock-query-0').fill('стекло');
  await options.filter({hasText:'GL-001'}).tap();
  assert.equal(await field('stock-0').inputValue(),'manual');
  assert.equal(await field('price-0').inputValue(),'500');
  await field('customer-material-0').tap();
  assert.equal(await field('stock-0').inputValue(),'');
  assert(await field('stock-query-0').isDisabled());
  await form.locator('[data-action=sale-line-add][data-kind=service]').tap();
  await field('name-1').fill('восстан');
  await options.filter({hasText:'Восстановление данных'}).waitFor();
  await field('name-1').fill('разбор');
  await options.filter({hasText:'Разбор и сбор'}).tap();
  assert.equal(await field('price-1').inputValue(),'1500');
  await field('cash').fill('2000');
  await submit.tap();
  await page.locator('[data-action=sale-print]').waitFor();
  assert.equal(db.commands.length,1);
  assert.equal(db.state.sales[0].customer,'Гость без карточки');
  assert.equal(db.state.sales[0].totalKopeks,200000);
  assert.deepEqual(db.state.movements,[]);
  await page.close();
}

const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server']});
try{
  await desktop(browser);
  await mobile(browser);
  await vendorLookup(browser);
  await open(browser,1440,'technician');
  assert.deepEqual(errors,[]);
  console.log('Sale entry passed: contacts, available stock, prices, keyboard, touch, line edits, vendor isolation, stale lookup, payment and permissions.');
}finally{
  await browser.close();
  if(errors.length)console.error(errors);
}
