// Synthetic workshop fixtures only. Chromium runs in a disposable context. All HTTP
// is intercepted locally, including supplier prices. No self-host configuration.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright-core';
import {state as example,owner} from './visual-fixture.mjs';
import {available,reserved,total,rub} from '../public/remobile/shared.js';
import {preparePurchase} from '../server/procurement.mjs';
import {stockDetail} from '../public/remobile/forms.js';
import {purchaseDetail} from '../public/remobile/purchases-ui.js';
import {procurementPane} from '../public/remobile/procurement-ui.js';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';

const directory=resolve(process.env.DISPLAY_DIR||'test-results/display');
const baseline=!!process.env.DISPLAY_BASE;
const assets=resolve(process.env.DISPLAY_BASE||'public');
const origin='http://127.0.0.1';
const matrix=[
  [1440,900],[1280,720],[1280,520],[768,1024],[390,844],[360,800],[320,640],
  // CSS viewport and pixel ratio equivalent to 125% / 200% at 1280 x 720.
  [1024,576,1.25],[640,360,2],
];
const model='iPhone 13 Pro Max';
const stockSelector='.stock-scroll tr[data-id="item"]';
const selectPart='[data-action="quote-select"][data-source="stock"][data-id="item"]';
const supplierButton=id=>'[data-action="quote-select"][data-id="'+id+'"]';
const mime={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const acceptance=[];
await mkdir(directory,{recursive:true});

function fixture(count){
  const state=structuredClone(example),first=state.stock[0];
  assert.equal(first.sku,'TEST-001');
  for(let i=1;i<count;i++){
    state.stock.push({...first,id:'extra-'+i,sku:'TEST-'+(100+i),name:'Дисплей '+model+' OLED '+i,
      location:'Стеллаж мастерской № '+i,quantity:4+i,unitCost:490000+i,saleKopeks:1300000+i});
  }
  return state;
}
async function checkout(state){
  const db=openDatabase(':memory:');
  await loadWorkspace(db,'real',false);
  db.sqlite.prepare('UPDATE remobile_workspaces SET data=? WHERE id=?').run(JSON.stringify(state),'real');
  return db;
}
async function checkInventory(){
  const state=fixture(1),item=state.stock[0];
  const db=await checkout(state);
  try{
    assert.deepEqual([item.quantity,reserved(state,item.id),available(state,item)],[2,1,1]);
    const command=(type,payload)=>({revision:0,requestId:randomUUID(),command:{type,payload}});
    await assert.rejects(mutateWorkspace(db,'real',command('sale.create',{cashKopeks:880000,lines:[
      {kind:'stock',stockId:item.id,quantity:2,unitPriceKopeks:440000},
    ]}),'test'),/остат|недостаточно|доступн|склад/i);
    assert.deepEqual((await loadWorkspace(db,'real',false)).state,state);
    const receipt=command('stock.receive',{...item,quantity:1});
    const result=await mutateWorkspace(db,'real',receipt,'test');
    const replay=await mutateWorkspace(db,'real',receipt,'test');
    assert(replay.replayed);
    assert.deepEqual(replay.state,result.state);
    const batches=result.state.stock.filter(s=>s.sku===item.sku);
    const counts=batches.reduce(([qty,held,free],part)=>[qty+part.quantity,held+reserved(result.state,part.id),free+available(result.state,part)],[0,0,0]);
    assert.deepEqual(counts,[3,1,2]);
    assert.equal(result.state.movements.length,state.movements.length+1);
    const received=batches.find(batch=>batch.id!==item.id);
    assert.equal(result.state.movements.filter(m=>m.stockId===received.id&&m.delta===1).length,1);
    const detail=stockDetail(replay.state,received);
    assert.equal((detail.match(/Ручное поступление · \+1 шт\./g)||[]).length,1);
    assert.deepEqual(result.state.transactions,state.transactions);
    console.log('B04: sale rejected, one new batch, stock / held / free =',counts);
  }finally{db.close();}
}

async function checkDraft(){
  // preparePurchase only receives the local resolver. No checkout, connector,
  // remote write or automatic send exists in this replay.
  const state=fixture(1),order=state.orders[0],draft=state.purchases.find(p=>p.status==='draft');
  const offer={id:'synthetic',supplierId:'smart48',supplierProductId:'444',sku:'TEST-444',
    productUrl:'https://smart-48.ru/index.php?product_id=444',source:'public-live',query:model,
    name:'Дисплей '+model,price:302000,priceScope:'Цена кабинета Smart48',availability:'in_stock',
    stock:null,updatedAt:new Date().toISOString()};
  state.catalog.push(offer);
  draft.supplierId=offer.supplierId;
  draft.lines=[{id:'p-test',orderId:order.id,lineId:'test-part',name:offer.name,sku:offer.sku,unitCost:300000,quantity:1,received:0}];
  order.parts.push({id:'test-part',offerId:offer.id,purchaseId:draft.id,status:'pending',saleKopeks:440000,quantity:1});
  const original=structuredClone(state);
  assert.match(purchaseDetail(state,draft),/Черновик/);
  const review=await preparePurchase(state,draft.id,{freshResolver:async()=>offer});
  assert.equal(review.lines[0].priceDeltaKopeks,2000);
  assert(review.lines[0].issues.some(i=>i.code==='quantity_unknown'));
  assert.equal(review.dispatchAllowed,false);
  const pane=procurementPane(state,draft,review);
  assert.match(pane,/Цена кабинета Smart48/);
  assert.match(pane,/заказ поставщику не отправлен/i);
  assert.match(pane,/data-action="procurement-submit"[^>]+disabled/);
  const offline=await preparePurchase(state,draft.id,{freshResolver:async()=>{throw Error('offline');}});
  assert.equal(offline.lines[0].currentUnitCostKopeks,null);
  assert.equal(offline.dispatchAllowed,false);
  const confirmed=structuredClone(draft);
  confirmed.status='ordered';confirmed.reference='TEST-REF';
  assert.match(purchaseDetail(state,confirmed),/Заказ поставщика TEST-REF/);
  assert.deepEqual(state,original);
  console.log('B06: synthetic draft and price check, supplier dispatch disabled');
}

// Runs in a test page only. Keep the first frame and every change, including
// movement between a supplier reply and the final paint. Values are CSS pixels.
function monitor(){
  let active;
  const box=node=>{
    if(!node)return null;
    const {x,y,width,height}=node.getBoundingClientRect();
    return [x,y,width,height].map(value=>Math.round(value*100)/100);
  };
  const buttonFor=(root,id)=>root?.querySelector('button[data-id="'+id+'"]');
  const draw=()=>{
    if(!active)return;
    const {scope,start,frames,original,at}=active;
    const root=document.querySelector(scope),table=root?.querySelector('table');
    const button=buttonFor(table,active.idTarget),row=button?.closest('tr');
    const stock=scope.includes('stock');
    const action=document.elementFromPoint(...at)?.closest('[data-action]');
    const parent=root?.closest('.drawer-content');
    const datum={container:box(root),table:box(table),head:box(table?.tHead),row:box(row),
      label:box(row?.querySelector('.cell-title')),price:box(row?.cells[stock?6:3]),
      amount:box(row?.cells[stock?5:4]),available:box(row?.cells[stock?4:2]),button:box(button),
      scrolling:[scrollX,scrollY,root?.scrollLeft??0,root?.scrollTop??0,parent?.scrollTop||0],
      summary:box(document.querySelector('.stock-summary')),sameButton:button===original,focus:document.activeElement?.id||document.activeElement?.dataset?.id||'',
      covered:!!document.querySelector('dialog[open]')&&!parent,hit:action?.dataset.id||'',count:table?.tBodies[0]?.rows.length||0,fonts:document.fonts.status};
    const key=JSON.stringify(datum);
    if(active.last!==key){
      frames.push({ms:Math.round(performance.now()-start),...datum});
      active.last=key;
    }
  };
  window.startDisplay=({scope,idTarget})=>{
    const original=buttonFor(document.querySelector(scope),idTarget);
    const [x,y,w,h]=box(original);
    active={scope,idTarget,original,start:performance.now(),frames:[],at:[x+w/2,y+h/2]};
    draw();
    function tick(){
      if(active){draw();active.id=requestAnimationFrame(tick);}
    }
    active.id=requestAnimationFrame(tick);
    return active.at;
  };
  window.stopDisplay=()=>{
    draw();cancelAnimationFrame(active.id);
    const frames=active.frames;
    active=null;
    return frames;
  };
}

function compare(frames){
  const first=frames[0],moves={};
  for(const name of ['container','table','head','row','label','price','amount','available','button','scrolling']){
    if(!first[name])continue;
    moves[name]=first[name].map((n,i)=>+Math.max(...frames.filter(f=>f[name]).map(f=>Math.abs(f[name][i]-n))).toFixed(2));
  }
  const drift=Math.max(...Object.entries(moves).flatMap(([name,d])=>name==='scrolling'?d:d.slice(0,2)));
  return {moves,drift,removed:frames.some(f=>!f.button),replaced:frames.some(f=>!f.sameButton),
    lostTarget:!!first.hit&&frames.some(f=>!f.covered&&f.hit!==first.hit)};
}

async function check(browser,[width,height,ratio=1]){
  const tag=width+'x'+height+'-'+ratio;
  const detailed=width===1280&&height===720;
  const traces={},errors=[],requests=[];
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:ratio,
    locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage();
  const db=await checkout(fixture(30));
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(monitor);
  const fonts=Promise.withResolvers();
  let mode='price',postCount=0,snapshotOffer;
  await context.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url()),path=url.pathname;
    if(url.origin!==origin){errors.push('External URL blocked');return route.abort();}
    if(path==='/api/workspace'){
      if(request.method()==='POST'){
        const data=request.postDataJSON();
        assert.equal(data.command.type,'order.addPart');
        if(data.command.payload.source==='supplier'&&mode==='snapshot'){
          assert.equal(data.command.payload.expectedPriceKopeks,snapshotOffer.price);
          const latestOffer={...snapshotOffer,price:12345978,checkedAt:new Date().toISOString()};
          return route.fulfill({status:422,json:{error:'Изменилась цена',code:'price_changed',latestOffer,latestPriceKopeks:latestOffer.price}});
        }
        assert.equal(data.command.payload.source,'stock');
        postCount++;
        return route.fulfill({json:await mutateWorkspace(db,'real',data,'test')});
      }
      const current=await loadWorkspace(db,'real',false);
      return route.fulfill({json:{...current,session:owner,orders:[],legacyCounts:{}}});
    }
    if(path==='/api/suppliers'){
      const id=url.searchParams.get('supplier'),device=url.searchParams.get('q');
      const old=device==='iphone 13 pro';
      const run=mode;
      const event={id,device,run,start:Date.now()};
      requests.push(event);
      await delay(!['price','error','missing','empty'].includes(run)?80:old?2100:id==='smart48'?1500:180);
      event.reply=Date.now();
      if(page.isClosed())return;
      if(run==='error')return route.fulfill({status:503,json:{error:'Временная ошибка'}});
      if(run==='offline')return route.abort('failed');
      const supplier=id==='smart48'?'Smart48':'Liberty Parts';
      if(run==='auth'&&id==='smart48')return route.fulfill({json:{offers:[],suppliers:[{supplierId:id,supplier,status:'error',errors:[{code:'smart48_auth'}]}]}});
      const price=run==='missing'?null:id==='smart48'?12345678:14000000;
      const offer={supplierId:id,id:old?'wrong':id,sku:old?'PRO-OLD':'MAX-'+id,supplier,model:device,
        name:'Дисплей '+device+' в сборе с тачскрином и рамкой',serviceId:'display',
        grade:run==='price'&&id==='smart48'?'original':'unknown',
        price:run==='public'?12500000:price,stock:null,availability:'in_stock',stale:run==='stale',
        priceScope:id==='smart48'&&run!=='public'?'Цена кабинета Smart48':'Публичная розничная цена',checkedAt:new Date().toISOString()};
      if(run==='snapshot'&&id==='smart48')snapshotOffer=offer;
      return route.fulfill({json:{offers:run==='empty'?[]:[offer],suppliers:[{supplierId:id,supplier,status:'ok',snapshot:run==='snapshot',checkedAt:offer.checkedAt}]}});
    }
    const asset=path==='/'?'/remobile/index.html':path;
    if(!/^\/(remobile|fonts)\/[\w.-]+\.(js|html|css|svg|woff2?|json)$/.test(asset))return route.abort();
    const ext=asset.split('.').at(-1);
    if(ext.startsWith('woff'))await fonts.promise;
    return route.fulfill({path:join(assets,asset),contentType:mime[ext]});
  });
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const click=selector=>page.locator(selector).first().click();
  const nav=async name=>{
    if(await page.locator('.desk-mobile-menu').isVisible())await click('.desk-mobile-menu');
    await click('nav [data-page="'+name+'"]');
  };
  const measure=async(name,scope,work,stationary=true,idTarget='item')=>{
    if(name.startsWith('B02-')){
      const target=page.locator(scope+' button[data-id="'+idTarget+'"]');
      await target.scrollIntoViewIfNeeded();
      await target.evaluate(element=>element.focus({preventScroll:true}));
    }
    await settle();
    const [x,y]=await page.evaluate(options=>window.startDisplay(options),{scope,idTarget});
    await page.mouse.move(x,y);
    await work();
    await settle();
    const frames=await page.evaluate(()=>window.stopDisplay());
    const result=compare(frames);
    traces[name]={frames,...result};
    if(name.startsWith('B02-')&&(frames[0].hit!==idTarget||frames.some(f=>f.focus!==idTarget)))acceptance.push(tag+' '+name+' hover / focus');
    if(stationary&&name.startsWith('B02-')&&result.replaced)acceptance.push(tag+' '+name+' button replaced');
    if(stationary&&(result.drift>2||result.removed||result.lostTarget))acceptance.push(tag+' '+name+' movement '+result.drift);
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))acceptance.push(tag+' '+name+' page overflow');
  };
  const stock='.inventory-page .stock-scroll',quotes='#repair-results .quotes-scroll';
  const count=async n=>page.waitForFunction(count=>document.querySelectorAll('.stock-scroll tbody tr[data-id]').length===count,n);
  const loaded=()=>page.waitForSelector('#repair-results[aria-busy=false]');
  const back=()=>click('dialog[open] [data-action=close]');
  const openPicker=async()=>{
    await click('.order-link[data-id=o0]');
    await click('.order-add-menu summary');
    await click('[data-action=order-parts]');
    await page.waitForSelector(selectPart);
  };
  try{
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('.orders-table tbody tr');
    await nav('stock');await count(30);
    await measure('B01-font',stock,async()=>{
      fonts.resolve();
      await page.evaluate(()=>document.fonts.ready);
    });
    const query=async(q,n)=>{await page.fill('#main-search',q);await count(n);};
    await page.screenshot({path:join(directory,tag+'-stock.png')});
    await measure('B01-filter',stock,async()=>{await click('#low-filter');await count(1);});
    await click('#low-filter');await count(30);
    await measure('B01-search',stock,()=>query('Дисплей для iPhone 13 Pro Max в сборе с тачскрином',1));
    await measure('B01-zero',stock,async()=>{
      await query('ZZZ-INVALID',0);
      assert(await page.locator('.inventory-page .empty').isVisible());
      await settle();
      await query('',30);
    },false);
    const zero=traces['B01-zero'];
    if(!baseline){
      assert(zero.frames.some(frame=>frame.count===0&&frame.table));
      assert(zero.drift<=2);
    }
    // Technical replay only. One warm-up, then three distinct SKUs. The clock
    // starts with navigation, before form entry, and ends after the first paint.
    if(detailed||width===360){
      const samples=[];
      for(const sku of ['TEST-103','TEST-106','TEST-112','TEST-125']){
        await nav('orders');
        const mobile=await page.locator('.desk-mobile-menu').isVisible();
        const started=performance.now();
        await nav('stock');await query(sku,1);
        await settle();
        const ms=Math.round(performance.now()-started);
        const row=page.locator(stock+' tbody tr');
        assert((await row.innerText()).includes(sku));
        samples.push({sku,ms,actions:mobile?3:2,back:0,help:0,externalWait:0});
      }
      traces.lookup={samples,median:samples.slice(1).map(s=>s.ms).sort((a,b)=>a-b)[1]};
      await query('',30);
    }

    await page.locator(stockSelector+' button').scrollIntoViewIfNeeded();
    await measure('B01-detail',stock,async()=>{await click(stockSelector+' button');await back();});
    await page.locator('.stock-scroll tr[data-id="extra-17"] button').scrollIntoViewIfNeeded();
    const before=await page.locator('.stock-scroll tr[data-id="extra-17"]').boundingBox();
    await click('.stock-scroll tr[data-id="extra-17"] button');await back();
    const after=await page.locator('.stock-scroll tr[data-id="extra-17"]').boundingBox();
    traces['B03-stock-return']={before,after};
    assert(Math.abs(before.y-after.y)<=2);
    await nav('parts');
    await page.fill('#main-search','iPhone 13 Pro');
    await page.waitForRequest(r=>r.url().includes('supplier=smart48'));
    await page.fill('#main-search',model);
    await page.waitForSelector(selectPart);
    if(detailed)await context.tracing.start({screenshots:true,snapshots:true});
    await measure('B02-price',quotes,async()=>{
      await page.waitForSelector('#repair-results[aria-busy=true]');
      await loaded();
      await page.waitForSelector(supplierButton('smart48'));
    });
    if(detailed)await context.tracing.stop({path:join(directory,tag+'-loading.zip')});
    // The superseded response is generated last, even if fetch has already been aborted.
    await delay(500);
    const oldReplies=requests.filter(r=>r.device==='iphone 13 pro');
    const freshReplies=requests.filter(r=>r.device==='iphone 13 pro max');
    assert(oldReplies.length&&freshReplies.length);
    assert(oldReplies.every(r=>r.reply>Math.max(...freshReplies.map(current=>current.reply))));
    assert.equal(await page.locator(supplierButton('wrong')).count(),0);
    assert.equal(await page.locator('#main-search').inputValue(),model);
    // The target has a lower customer price than the other 29 stock items.
    // Check its identity and the price order independently of its position.
    const stockButtons=page.locator('.quote-row [data-action=quote-select][data-source=stock]');
    const stockTotals=await stockButtons.evaluateAll(buttons=>buttons.map(button=>Number(button.dataset.total)));
    assert.equal(stockTotals.length,30);
    if(!baseline)assert.deepEqual(stockTotals,[...stockTotals].sort((a,b)=>b-a));
    assert.match(await page.locator('.quote-row').filter({has:page.locator(selectPart)}).innerText(),/TEST-001/);
    await page.screenshot({path:join(directory,tag+'-parts.png')});
    await page.fill('#picker-search','TEST-001');
    await page.waitForFunction(()=>document.querySelectorAll('.quote-row').length===1);
    await page.locator(selectPart).scrollIntoViewIfNeeded();
    await measure('B03-quote-return',quotes,async()=>{
      await click(selectPart);
      await page.waitForSelector('#attach-form');
      const repair=page.locator('#attach-form [name=repairTotalKopeks]');
      traces['B05-direct']={firstQuote:Number(await repair.inputValue())*100};
      if(!baseline){
        assert.equal(traces['B05-direct'].firstQuote,1250000);
        assert.match(await page.locator('#repair-split [data-split=details]').innerText(),/3\s500.*округление 200/);
        const confirm=page.locator('[form=attach-form][type=submit]');
        assert.match(await page.locator('#attachment-current').innerText(),/уже в заказе/);
        await repair.fill('8799.99');
        assert(await confirm.isDisabled());
        assert.match(await page.locator('#attachment-problem').innerText(),/8\s800/);
        await repair.fill('8800');
        assert(await confirm.isEnabled());
        const picker=page.locator('#attach-form [name=orderId]');
        await picker.selectOption({index:1},{force:true});
        assert(await confirm.isEnabled());
        await picker.selectOption({index:0},{force:true});
        assert.equal(await repair.inputValue(),'12500');
        assert(await confirm.isEnabled());
        if(detailed)await page.screenshot({path:join(directory,tag+'-attach.png')});
      }
      await back();
    });
    assert.equal(await page.locator('#picker-search').inputValue(),'TEST-001');
    assert.equal(await page.locator('#main-search').inputValue(),model);
    assert.equal(await page.locator(selectPart).count(),1);
    await page.fill('#picker-search','');
    await page.waitForFunction(()=>document.querySelectorAll('.quote-row').length===32);
    // The cheaper second display is marked original, so normally it would go
    // first. It must not move the visible offer under a resting pointer.
    // Use DOM refresh to avoid moving
    // the pointer to the toolbar while recording the option itself.
    const refresh=async()=>page.locator('[data-action=supplier-search]').evaluate(button=>button.click());
    if(detailed)await context.tracing.start({screenshots:true,snapshots:true});
    await refresh();
    await page.waitForSelector(supplierButton('liberti'));
    await measure('B02-late',quotes,async()=>{await loaded();},true,'liberti');
    assert.deepEqual(await page.locator('.quote-row [data-action=quote-select][data-source=supplier]')
      .evaluateAll(buttons=>buttons.map(button=>button.dataset.id)),['liberti','smart48']);
    if(detailed)await context.tracing.stop({path:join(directory,tag+'-late.zip')});
    await page.locator(selectPart).scrollIntoViewIfNeeded();
    for(const outcome of ['empty','error']){
      mode=outcome;
      await measure('B02-'+outcome,quotes,async()=>{
        await refresh();
        await page.waitForSelector('#repair-results[aria-busy=true]');
        await loaded();
      });
    }
    await nav('orders');
    mode='price';
    await openPicker();
    await measure('B02-picker','dialog '+quotes,async()=>{await loaded();});
    await page.screenshot({path:join(directory,tag+'-picker.png')});
    await page.fill('#picker-search','TEST-001');
    await page.waitForFunction(()=>document.querySelectorAll('.quote-row').length===1);
    const chosen=page.locator(selectPart);
    const preview=await chosen.evaluate(button=>({text:button.closest('tr').innerText,amount:Number(button.dataset.total)}));
    assert.equal(preview.amount,1250000);
    if(!baseline){
      assert.match(preview.text,/уже в заказе/i);
      assert((await page.locator('.quote-current').innerText()).includes(rub(650000)));
      assert(preview.text.includes(rub(preview.amount)));
    }
    await back();
    const unchanged=(await loadWorkspace(db,'real',false)).state;
    assert.equal(total(unchanged.orders[0]),650000);
    assert.equal(reserved(unchanged,'item'),1);
    assert.equal(postCount,0);
    await openPicker();
    await chosen.click();
    await page.waitForSelector('.order-card');
    const changed=(await loadWorkspace(db,'real',false)).state;
    assert.equal(total(changed.orders[0]),preview.amount);
    assert.equal(changed.orders[0].parts.at(-1).stockId,'item');
    assert.equal(reserved(changed,'item'),2);
    assert.deepEqual(changed.transactions,unchanged.transactions);
    assert.equal(postCount,1);
    traces.B05={preview,reservedAfter:2,totalAfter:total(changed.orders[0])};
    await back();await nav('stock');
    await count(30);
    assert.equal((await page.locator(stockSelector+' td').nth(4).textContent()).trim(),'0');
    traces['B04-after-reserve']=await page.locator(stockSelector).boundingBox();
    if(detailed){
      mode='missing';
      await nav('parts');
      await page.fill('#main-search',model);
      await page.waitForSelector('#repair-results[aria-busy=true]');
      await delay(1650);
      if(!baseline){
        await loaded();
        assert.equal(await page.locator(supplierButton('smart48')+':enabled').count(),0);
      }
      // Same SKU in a saved account snapshot and, separately, in a public
      // catalog. A failed authentication must never fall back to the latter.
      const offer=page.locator(supplierButton('smart48'));
      const row=page.locator('.quote-row').filter({has:offer});
      const reload=async scenario=>{
        mode=scenario;
        const request=page.waitForRequest(r=>r.url().includes('supplier=smart48'));
        await click('[data-action=supplier-search]');await request;await loaded();
      };
      mode='snapshot';
      await nav('stock');await nav('parts');
      await page.fill('#main-search',model);
      await page.waitForSelector(supplierButton('smart48'));await loaded();
      await page.fill('#picker-search','MAX-smart48');
      await page.waitForFunction(()=>document.querySelectorAll('.quote-row').length===1);
      const snapshot=await row.innerText();
      const quote=await offer.evaluate(button=>({price:Number(button.dataset.partPrice),total:Number(button.dataset.total)}));
      assert.equal(quote.price,12345678);
      assert(quote.total>quote.price);
      assert.match(snapshot,/Цена кабинета Smart48/);
      assert.match(snapshot,/\d\d:\d\d/);
      assert(snapshot.includes(rub(quote.price))&&snapshot.includes(rub(quote.total)));
      await offer.click();
      const proof=page.locator('#attach-form [data-supplier-price]');
      if(!baseline){
        assert.match(await proof.innerText(),/Цена кабинета Smart48/);
        assert.doesNotMatch(await page.locator('#attach-form').innerText(),/публичной страницы/i);
      }
      const repair=page.locator('#attach-form [name=repairTotalKopeks]');
      const agreed=await repair.inputValue();
      await click('button[form=attach-form][type=submit]');
      await page.waitForSelector('[data-action=supplier-price-accept]');
      assert.equal(await repair.inputValue(),agreed);
      await click('[data-action=supplier-price-accept]');
      assert.equal(await repair.inputValue(),agreed);
      if(!baseline)assert((await proof.innerText()).includes(rub(12345978)));
      await back();
      await reload('stale');
      assert(await offer.isDisabled());
      assert.match(await offer.innerText(),/обновите цену/i);
      await reload('auth');
      assert.equal(await offer.count(),0);
      assert.match(await page.locator('#repair-results').innerText(),/Smart48 не подтвердил вход/);
      await reload('public');
      assert.match(await row.innerText(),/Публичная розничная цена/);
      assert.equal(await offer.getAttribute('data-part-price'),'12500000');
      await reload('offline');
      assert.equal(await offer.count(),0);
      assert.match(await page.locator('#repair-results').innerText(),/Не удалось обновить/);
      assert.deepEqual((await loadWorkspace(db,'real',false)).state,changed);
      assert.equal(postCount,1);
      traces.B06={snapshot,quote,repriced:12345978,public:12500000};
    }
    console.log(tag,Object.entries(traces).filter(([,v])=>v.moves).map(([k,v])=>k+'='+v.drift).join(' '));
    if(errors.length)acceptance.push(tag+' '+errors.join('; '));
  }catch(error){
    await page.screenshot({path:join(directory,tag+'-failure.png')});
    throw error;
  }finally{
    fonts.resolve();
    await writeFile(join(directory,tag+'.json'),JSON.stringify({tag,baseline,traces,requests,errors},null,2));
    await context.close();db.close();
  }
}

await checkInventory();
await checkDraft();
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-background-networking']});
try{
  const selected=matrix.filter(([width,height])=>!process.env.DISPLAY_ONLY||process.env.DISPLAY_ONLY.split(',').includes(width+'x'+height));
  assert(selected.length);
  for(let i=0;i<selected.length;i+=3)await Promise.all(selected.slice(i,i+3).map(v=>check(browser,v)));
  if(baseline)console.log('Reference observations',acceptance);
  else assert.deepEqual(acceptance,[]);
}finally{await browser.close();}
