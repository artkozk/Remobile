// Inspect the five trading workspaces against a synthetic, GET-only workspace. No HTTP listener.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {state as example} from './visual-fixture.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';

const origin='https://prices.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff'};
const shots=process.env.TRADE_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
const state=structuredClone(example),part=state.stock[0],sale=state.sales[0];
const parts=['Аккумулятор для Apple iPhone 15 Pro Max','Разъём зарядки Samsung A52','Стекло защитное для iPhone 14','Рамка дисплея Xiaomi Redmi Note 11','Дисплей для Samsung Galaxy A52 SM-A525F/DS, с рамкой, чёрный','Шлейф кнопки включения iPhone 11 Pro'];
for(let i=1;i<=27;i++){
  const name=parts[(i-1)%parts.length],sku='PART-'+(100+i),model=['iPhone 15 Pro Max','Samsung Galaxy A52','iPhone 14','Xiaomi Redmi Note 11','Samsung Galaxy A52','iPhone 11 Pro'][i%6===0?5:i%6-1];
  state.stock.push({...part,name,sku,model,id:'stock-'+i,location:'Секция '+(i%4+1),quantity:i%5,unitCost:88000+i*1500,saleKopeks:120000+i*2000});
  state.movements.push({...state.movements[0],name,sku,id:'receipt-'+i,stockId:'stock-'+i});
  const purchase=structuredClone(state.purchases[i%2]);
  Object.assign(purchase,{id:'purchase-'+i,number:121+i,supplier:i%2?'Либерти':'Smart48',reference:i%2?'':'Поставка № '+(481+i),eta:i%2?'':'2026-12-24'});
  Object.assign(purchase.lines[0],{sku,name,quantity:i%5+1,unitCost:88000+i*1500});
  state.purchases.push(purchase);
  state.sales.push({...sale,id:'sale-'+i,number:sale.number+i,customer:state.orders[i%4].customer,lines:[{...sale.lines[0],name,sku}]});
}
let pending,history;
const recent={...state.orders[0],id:'legacy',legacy:true,number:'L-32',createdAt:'2026-03-19T13:00:00Z',status:'issued',parts:[],paidKopeks:440000};
const additional={...recent,id:'legacy2',number:'L-33',phone:'+7 000 100-00-44',customer:'Учебный клиент'};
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
      if(history&&url.pathname==='/api/workspace'&&url.searchParams.get('view')==='history'){
        await history;
        return route.fulfill({json:{orders:[recent,additional],revision:1,session,legacyCounts:{orders:2}}});
      }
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
  session=userSession({id:'owner',name:'Тест',role:'owner',scope:'all'},{masters:()=>[]});
  const sizes=[[2560,1010],[1280,720],[390,844],[3440,1440],[1920,1080],[1366,768],[1024,728],[768,1024],[360,800],[320,640]];
  const results=[];
  const nav=async pageId=>{
    if(await page.isVisible('.desk-mobile-menu'))await click('.desk-mobile-menu');
    await click('.sidebar [data-action=nav][data-page='+pageId+']');
    await page.waitForSelector('.app-shell[data-section='+pageId+']');
    await page.evaluate(()=>document.fonts.ready);
  };
  const measure=async key=>{
    const report=await page.evaluate(()=>{
      const view=document.querySelector('#workspace-view');
      const width=n=>Math.round(n?.getBoundingClientRect().width??0);
      const table=view.querySelector('.table-scroll:not(.catalog-ledger .table-scroll),.price-stock');
      const clipped=[...view.querySelectorAll('td,th,.btn,.badge,.table-scroll,.price-example,.stat-card,.tabs,.cell-sub')].filter(el=>el.clientWidth>10&&el.scrollWidth>el.clientWidth+1&&el.offsetHeight>1);
      const rect=table?.getBoundingClientRect();
      const rows=[...table.querySelectorAll('tbody tr')],first=rows[0];
      const visible=rows.filter(r=>r.getBoundingClientRect().bottom<=Math.min(rect.bottom,innerHeight)&&r.getBoundingClientRect().top>=rect.top).length;
      const short=[...view.querySelectorAll('.table-toolbar .btn,.table-toolbar .tab,.page-heading .btn,.trade-table td button,.price-stock button')].filter(el=>el.offsetHeight>0&&el.offsetHeight<44);
      return {viewport:innerWidth,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),view:width(view),table:width(table),groups:width(view.querySelector('.stock-group-list')),x:rect?.x,y:rect?.y,
        visible,short:[...new Set(short.map(el=>el.className))],firstWidth:width(first?.cells[0]),lastWidth:width(first?.lastElementChild),height:first?.offsetHeight,
        clipped:[...new Set(clipped.map(el=>el.tagName+'.'+el.className+' '+el.scrollWidth+'/'+el.clientWidth))].slice(0,4)};
    });
    if(shots&&[1280,2560,390].includes(report.viewport))await page.screenshot({path:join(shots,key+'-'+report.viewport+'.png')});
    results.push({key,...report});
  };
  await page.goto(origin);
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    for(const key of ['sales','stock','purchases','clients','parts']){
      await nav(key);await measure(key);
      if(key==='stock'){
        await click('[data-action=stock-tab][data-tab=movements]');await measure('movements');
        await click('[data-action=stock-tab][data-tab=stock]');
      }
      if(key==='parts'){
        await page.fill('#main-search','iPhone 13 Pro Max');
        await page.waitForSelector('#repair-results [data-action=supplier-search]');await measure('offers');
      }
    }
  }
  const failures=results.filter(r=>r.overflow||r.clipped.length||Math.abs(r.table+r.groups-r.view)>1||r.viewport<=390&&r.short.length);
  console.log('Layout',results.length,'failures',failures.length,failures.slice(0,5));
  for(const [key,min] of Object.entries({clients:5,purchases:4,sales:4})){
    const r=results.find(r=>r.key===key&&r.viewport===390);
    console.log(key,r.visible,'fully visible');
    assert.ok(r.visible>=min,JSON.stringify(r));
  }
  for(const r of results.filter(r=>r.viewport>=1920)){
    if(r.key==='stock')assert.ok(r.firstWidth<r.table/2,JSON.stringify(r));
    if(r.key==='purchases')assert.ok(r.lastWidth<220,JSON.stringify(r));
  }
  const stock=results.find(r=>r.key==='stock'&&r.viewport===1280);
  assert.ok(Math.abs(stock.height-51)<=1,JSON.stringify(stock));
  const phoneStock=results.find(r=>r.key==='stock'&&r.viewport===390);
  assert.ok(phoneStock.height<=190&&phoneStock.visible>=3,JSON.stringify(phoneStock));
  await page.setViewportSize({width:1280,height:720});
  await page.setViewportSize({width:1600,height:900});
  await nav('stock');
  const summary=await page.locator('.stock-summary').innerText();
  await click('[data-family=battery]');
  const names=await page.locator('.stock-balance tbody .cell-title').allTextContents();
  assert.ok(names.length>0&&names.length<28&&names.every(s=>s.includes('Аккумулятор')));
  assert.equal(await page.locator('.stock-group-list [aria-pressed=true]').getAttribute('data-family'),'battery');
  await page.fill('#main-search','PART-101');
  await page.waitForFunction(()=>document.querySelectorAll('.stock-balance tbody tr').length===1);
  assert.equal(await page.locator('.stock-summary').innerText(),summary);
  await page.fill('#main-search','');
  await page.waitForFunction(n=>document.querySelectorAll('.stock-balance tbody tr').length===n,names.length);
  await page.setViewportSize({width:1280,height:720});
  await click('.stock-type-field .choice-trigger');
  await page.locator('.choice-menu [role=option]').filter({hasText:'Дисплеи'}).click();
  assert.equal(await page.inputValue('#stock-family'),'display');
  assert.match(await page.locator('.stock-balance tbody tr').first().innerText(),/Дисплей/);
  for(const movements of [true,false]){
    await nav('stock');
    if(movements)await click('[data-action=stock-tab][data-tab=movements]');
    else await page.check('#low-filter');
    await nav('parts');await click('.price-stock [data-stock-all]');
    await page.waitForSelector('.stock-balance');
    assert.equal(await page.isChecked('#low-filter'),false);
    assert.equal(await page.locator('.stock-balance tbody tr').count(),28);
  }
  state.orders[0].createdAt='2025-01-03T13:00:00Z';
  history=new Promise(r=>pending=r);
  await page.reload();await nav('clients');
  await page.focus('#main-search');await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'client');
  await page.keyboard.press('Enter');
  const drawerBody=page.locator('#drawer .drawer-content');
  const stripMoney=text=>text.replace(/\s/g,'');
  await page.waitForSelector('#drawer .client-progress');
  assert.match(stripMoney(await drawerBody.innerText()),/1500₽/);
  const active='#drawer button[data-action=order][data-id=o0]';
  await page.focus(active);
  pending();
  await page.waitForFunction(()=>document.querySelectorAll('tr[data-action=client]').length===18);
  const latest=await page.locator('tr[data-action=client]').first().innerText();
  assert.match(latest,/19\.03\.2026/);
  assert.match(stripMoney(latest),/5900₽/);
  assert.equal(await page.locator('#drawer .customer-visits article').count(),2);
  assert.match(stripMoney(await drawerBody.innerText()),/5900₽/);
  assert.match(await page.locator('.customer-visits article').first().innerText(),/19\.03\.2026/);
  assert.ok(await page.locator(active).evaluate(button=>document.activeElement===button),'Client button focus');
  await click('#drawer .visit-payments summary');
  assert.match(stripMoney(await page.innerText('#drawer .visit-payments p')),/Оплата1500₽/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#drawer',{state:'hidden'});
  history=new Promise(r=>pending=r);
  await page.reload();await nav('clients');
  await page.fill('#main-search','000');
  await page.locator('button[data-action=client]').first().click();
  await click('.visit-payments summary');
  const scroll=await page.locator('.client-list .table-scroll').evaluate(el=>(el.scrollTop=70,el.scrollTop));
  assert.ok(scroll>0);
  pending();
  await page.waitForFunction(()=>document.querySelectorAll('tr[data-action=client]').length===18);
  assert.equal(await page.inputValue('#main-search'),'000');
  assert.equal(await page.locator('.client-list .table-scroll').evaluate(el=>el.scrollTop),scroll);
  assert.equal(await page.locator('.visit-payments[open] summary').evaluate(el=>el===document.activeElement),true);
  await click(active);
  await page.waitForSelector('#drawer-body[data-view=order]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#drawer',{state:'hidden'});
  assert.equal(await page.inputValue('#main-search'),'000');
  assert.equal(await page.locator('.client-list .table-scroll').evaluate(el=>el.scrollTop),scroll);
  await nav('parts');await page.fill('#main-search','айфон 13 про макс');
  await page.keyboard.press('Tab');
  assert.match(await page.inputValue('#main-search'),/iPhone 13 Pro Max/i);
  console.log('History, focus, stock reset passed');
  const close=async()=>{await page.keyboard.press('Escape');await page.locator('#drawer').waitFor({state:'hidden'});};
  const drawer=async (sel,key)=>{
    await page.locator(sel).first().click();await page.locator('#drawer').waitFor({state:'visible'});
    const rep=await page.evaluate(()=>{
      const draw=document.querySelector('#drawer'),body=draw.querySelector('[data-view]'),footer=draw.querySelector('.drawer-footer');
      return {id:body?.dataset.view,overflow:draw.scrollWidth-draw.clientWidth,footer:footer?.getBoundingClientRect()?.bottom>innerHeight+1,clipping:[...draw.querySelectorAll('button,.field,.form-grid,.table-scroll,.detail-grid')].filter(el=>el.clientWidth>10&&el.clientHeight>10&&el.scrollWidth>el.clientWidth+1).map(el=>el.className).slice(0,4)};
    });
    assert.ok(!rep.overflow&&!rep.footer&&!rep.clipping.length,key+JSON.stringify(rep));
    if(page.viewportSize().width<=390){
      const short=await page.locator('#drawer .drawer-footer button.btn').evaluateAll(nodes=>
        nodes.filter(el=>el.offsetHeight>0&&el.offsetHeight<44).map(el=>[el.innerText,el.offsetHeight]));
      assert.deepEqual(short,[],key+' short footer action '+JSON.stringify(short));
    }
    if(shots&&[390,2560].includes(page.viewportSize().width))await page.screenshot({path:join(shots,key+'-drawer-'+page.viewportSize().width+'.png')});
    await close();
  };
  for (const [width,height] of [[2560,1010],[1280,720],[390,844],[320,640]]){
    await page.setViewportSize({width,height});
    await nav('sales');await drawer('[data-action=sale-new]','new');await drawer('tr[data-action=sale-detail]','sale');
    await nav('clients');await drawer('button[data-action=client]','contact');
    await nav('stock');await drawer('button[data-action=stock-detail]','item');await drawer('.inventory-page [data-action=stock-intake]','receipt');
    await nav('purchases');await drawer('button[data-action=purchase-detail]','purchase');await drawer('button[data-action=purchase-receive]','receive');
    await nav('parts');await drawer('.price-example[data-action=stock-detail]','part');await drawer('[data-action=catalog-import]','csv');
    console.log(width,'9 clicks OK');
  }
  history=null;
  const purchase=structuredClone(state.purchases[0]);
  // The receiving queue must point to the repair that still needs a part.
  const batch=state.purchases[0];
  batch.status='partial';
  batch.lines[0].received=batch.lines[0].quantity;
  batch.lines.push({...batch.lines[0],name:'Аккумулятор Samsung',sku:'LATE-001',received:0,
    orderId:'o1',quantity:1,unitCost:100025});
  state.transactions.push({kind:'purchase',purchaseId:batch.id,amount:750000});
  await page.reload();await nav('purchases');
  const partial=page.locator('tr[data-action=purchase-detail][data-id=p0]');
  assert.match(await partial.innerText(),/Аккумулятор Samsung[\s\S]*Заказ №12559 · Ожидаем[\s\S]*Получено 2 из 3 шт. · Ожидаем 1 шт./);
  await partial.locator('button[data-action=purchase-detail]').click();
  assert.match(stripMoney(await drawerBody.innerText()),/Осталосьоплатить1000,25₽/);
  if(shots)await page.screenshot({path:join(shots,'partial-purchase-320.png')});
  await close();
  await page.fill('#main-search','TEST-001');
  await page.waitForFunction(()=>document.querySelector('tr[data-action=purchase-detail][data-id=p0]')?.innerText.includes('Заказ №12560 · Получено'));
  assert.match(await partial.innerText(),/Дисплей[\s\S]*Заказ №12560 · Получено/);
  state.transactions.pop();
  state.purchases[0]=structuredClone(purchase);
  console.log('Partial delivery, pending repair, received SKU and remaining amount passed');
  const long='Маркировка'+('1234567890'.repeat(7));
  Object.assign(state.stock[0],{name:long,sku:long,location:long,saleKopeks:9876543219,unitCost:9765432198});
  Object.assign(state.purchases[0],{supplier:long,reference:long,status:'partial'});
  Object.assign(state.purchases[0].lines[0],{name:long,quantity:3,received:2,unitCost:9876543219});
  Object.assign(state.sales[0],{customer:long,totalKopeks:9876543219});
  Object.assign(state.orders[0],{customer:long,device:long,importedPaidKopeks:9876543219});
  await page.reload();
  for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,720],[2560,1010]]){
    await page.setViewportSize({width,height});
    for(const key of ['stock','purchases','sales','clients','parts']){
      await nav(key);await measure(key+'-long');
      if(key==='purchases')assert.match(await page.locator('tr[data-action=purchase-detail]').first().innerText(),/Получено 2 из 3 шт. · Ожидаем 1 шт./);
    }
  }
  const overflow=results.filter(r=>r.key.endsWith('-long')&&(r.overflow||r.clipped.length));
  if(overflow.length)console.log('Long values',overflow);
  console.log('Long value layouts',results.length-sizes.length*7,'failures',overflow.length);
  // An item can still need receiving even after full payment. Conversely,
  // a complete delivery can still have an outstanding supplier balance.
  state.purchases=['draft','ordered','partial','received','cancelled'].map((status,i)=>{
    const item=structuredClone(purchase);
    Object.assign(item,{id:'proof-'+i,number:1000+i,status});
    Object.assign(item.lines[0],{quantity:2,unitCost:42000,received:[0,0,1,2,0][i]});
    return item;
  });
  state.transactions.push({kind:'purchase',purchaseId:'proof-1',amount:84000},
    {kind:'purchase',purchaseId:'proof-2',amount:42000});
  await page.reload();await nav('purchases');
  const filters=page.locator('.purchase-toolbar .tab');
  const positions=()=>filters.evaluateAll(nodes=>nodes.map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height];
  }));
  const list=page.locator('.purchase-list tbody tr');
  const ids=()=>list.evaluateAll(rows=>rows.map(r=>Number(r.dataset.id.split('-')[1])));
  const choose=async status=>{
    const tab=page.locator('.purchase-toolbar [data-status="'+status+'"]');
    await tab.press('Enter');
    assert.equal(await tab.getAttribute('aria-pressed'),'true');
    assert.ok(await tab.evaluate(el=>document.activeElement===el),'Lost filter focus');
  };
  for(const [width,height] of [[1280,720],[390,844],[320,640]]){
    await page.setViewportSize({width,height});await choose('active');
    const start=await positions();
    assert.equal(start.length,6);
    if(width<=390)assert.ok(start.every(([, ,w,h])=>w>=44&&h>=44));
    for(const [status,expected] of Object.entries({active:[0,1,2],draft:[0],awaiting:[1,2],received:[3],due:[2,3],all:[0,1,2,3,4]})){
      await choose(status);assert.deepEqual(await ids(),expected);
      assert.deepEqual(await positions(),start,'Unstable purchase filters at '+width);
    }
    const paint=()=>list.first().evaluate(el=>getComputedStyle(el).backgroundColor);
    await page.mouse.move(0,0);const normal=await paint();
    await list.first().hover();const hover=await paint();
    await list.first().locator('[data-action=purchase-detail]').focus();
    assert.equal(new Set([normal,hover,await paint()]).size,3);
    const colors=await list.locator('.badge').evaluateAll(nodes=>nodes.map(el=>{
      const style=getComputedStyle(el);
      const luminance=value=>value.match(/\d+/g).slice(0,3).reduce((sum,n,i)=>{
        const c=Number(n)/255;return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
      },0);
      const l=luminance(style.backgroundColor),t=luminance(style.color);
      return {color:style.backgroundColor,contrast:(Math.max(l,t)+.05)/(Math.min(l,t)+.05)};
    }));
    assert.ok(colors.every(c=>c.contrast>=4.5),JSON.stringify(colors));
    assert.equal(new Set(colors.map(c=>c.color)).size,5);
    if(shots)await page.screenshot({path:join(shots,'purchase-filters-'+width+'.png')});
    await page.fill('#main-search','З-1001');
    await page.waitForFunction(()=>document.querySelectorAll('.purchase-list tbody tr').length===1);
    await choose('due');assert.equal(await list.count(),0);
    assert.equal(await page.inputValue('#main-search'),'З-1001');
    await choose('awaiting');assert.deepEqual(await ids(),[1]);
    await page.fill('#main-search','');
    await page.waitForFunction(()=>document.querySelectorAll('.purchase-list tbody tr').length===2);
  }
  console.log('Purchases: separate receipt and payment filters, search, keyboard, contrast and stable targets passed');
  state.purchases=[];state.stock=[];state.sales=[];state.orders=[];state.movements=[];
  await page.setViewportSize({width:2560,height:1010});
  await page.reload();
  for(const key of ['purchases','sales','clients','stock','parts']){
    await nav(key);
    if(shots)await page.screenshot({path:join(shots,key+'-empty-2560.png')});
    assert.ok(await page.isVisible('#workspace-view '+(key==='parts'?'.quote-start':'.empty')));
    if(key==='purchases'){
      assert.equal(await page.locator('#workspace-view .empty [data-page=parts]').count(),1);
      assert.equal(await page.locator('#workspace-view .tab,#main-search').count(),0);
      await drawer('.empty [data-action=stock-intake]','receipt-empty');
      await page.setViewportSize({width:320,height:640});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(shots)await page.screenshot({path:join(shots,'purchases-empty-320.png')});
      await drawer('.empty [data-action=stock-intake]','receipt-empty');
      await page.setViewportSize({width:2560,height:1010});
    }
  }
  if(shots)await writeFile(join(shots,'positions.json'),JSON.stringify(results,null,2));
  assert.deepEqual(overflow,[]);
  assert.deepEqual(failures,[]);
  assert.deepEqual(errors,[]);
  console.log('Empty states, receipt shortcut and intercepted requests passed.');
}finally{await browser.close();}
