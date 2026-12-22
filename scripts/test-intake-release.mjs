import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {total} from '../public/remobile/shared.js';

const database=emptyState();
const glass={id:'front',name:'Стекло дисплея SM-A346B с OCA',model:'SM-A346B',sku:'TEST-34',unitCost:31900,saleKopeks:34000,quantity:1};
database.stock.push(glass);
const intake=(device,component)=>executeCommand(database,{type:'order.intakeWithPart',payload:{
  order:{device,customer:'Тест',pricingMode:'included',serviceId:'other',workName:'Переклейка стекла дисплея'},
  selection:{source:'stock',serviceId:'other',partId:glass.id,component,keepUnconfirmed:true},
}});
const untouched=structuredClone(database);
assert.throws(()=>intake('Samsung A34','display'),/не соответствует/);
assert.throws(()=>intake('Samsung Galaxy S26','frontGlass'),/не подходит/);
assert.deepEqual(database,untouched);
const {state, resultId}=intake('Samsung A34','frontGlass');
assert.equal(state.orders[0].priceConfirmed,false);
assert.equal(state.orders[0].parts[0].status,'reserved');
const beforeEdit=structuredClone(state);
assert.throws(()=>executeCommand(state,{type:'order.edit',payload:{orderId:resultId,device:'Samsung Galaxy S26'}}),/прежней модели/);
assert.deepEqual(beforeEdit,state);

await testPreview(async origin=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,args:['--disable-background-networking','--no-proxy-server']});
  try{
    const page=await browser.newPage({locale:'ru-RU',reducedMotion:'reduce'});
    const errors=[];
    page.setDefaultTimeout(5000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('response',resp=>{if(resp.status()>=400)errors.push([resp.status(),new URL(resp.url()).pathname]);});
    await page.route('**/*',route=>{
      if(new URL(route.request().url()).origin===origin)return route.continue();
      errors.push('Unexpected request outside the preview');
      return route.abort();
    });
    const first=selector=>page.locator(selector).first(),click=selector=>first(selector).click();
    const read=()=>page.evaluate(async()=>{
      const {apiFetch}=await import('/remobile/http-client.js');
      return (await (await apiFetch('/api/workspace?mode=real')).json()).state;
    });
    const fill=async(field,value)=>{
      const input=first('#intake-'+field);
      await input.fill(value);
      await input.press('Tab');
    };
    const position=()=>page.evaluate(()=>['.drawer-header','.drawer-footer'].map(selector=>{
      const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();
      return [x,y,width,height];
    }));
    const open=async()=>{
      await click('[data-action=intake]:visible');
      await first('#intake-form').waitFor();
    };
    const prefs=async count=>{
      await click('.intake-print summary');
      await first('.intake-print input[value="'+count+'"]').check();
      await page.keyboard.press('Escape');
      assert.equal(await first('.intake-print').evaluate(el=>el.open),false);
      assert.ok(await first('#intake-form').isVisible());
    };
    await page.goto(origin);
    await first('.order-link').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const layout=await page.evaluate(()=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect();
      const sidebar=rect('.desk-sidebar'),logo=rect('.desk-wordmark'),queue=rect('.orders-table');
      return {missing:[...document.querySelectorAll('link[rel="stylesheet"]')]
        .filter(el=>{try{return !el.sheet?.cssRules.length;}catch{return true;}}).map(el=>el.getAttribute('href')),
        menu:[sidebar.x,sidebar.width],logo:logo.width,queue:[queue.x,queue.y]};
    });
    assert.deepEqual(layout,{missing:[],menu:[0,190],logo:122,queue:[215,115]},'Preview must include every stylesheet and preserve the desktop workspace');
    console.log('Desktop: sidebar 190, logo 122, table x=215 y=115. No empty stylesheets.');
    await open();
    const start=await read();
    await first('[name=customer]').fill('Пробный заказ');
    await fill('brand','ПС4');
    assert.equal(await first('#intake-device').inputValue(),'PlayStation 4');
    await fill('brand','Xbox');
    assert.equal(await first('#intake-device-type').inputValue(),'Игровая приставка');
    await fill('brand','Asus');
    assert.notEqual(await first('#intake-device-type').inputValue(),'Игровая приставка');
    await fill('device','Samsung Galaxy A34');
    assert.equal(await first('#intake-brand').inputValue(),'Samsung');
    await first('#intake-work').selectOption('display',{force:true});
    const pick='[data-action=intake-part-choose]';
    await page.locator(pick).nth(2).waitFor();
    assert.match(await first('.intake-stock-row').innerText(),/TEST-94001/);
    const price=first('[name=repairTotalKopeks]');
    assert.equal(await price.inputValue(),'');
    for(const [width,height] of [[1280,720],[1366,768],[1440,900],[1920,1080],[3440,1440],[390,844],[430,932]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>document.fonts.ready);
      const positions=await position();
      assert.equal(positions[0][1],0);
      assert.equal(positions[1][1]+positions[1][3],height);
      for(const row of [first('[name=customer]'),page.locator(pick).last(),price,first(pick)]){
        await row.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        assert.deepEqual(await position(),positions,'Drawer moved at width '+width);
      }
      assert.equal(await page.evaluate(()=>document.querySelector('#drawer').scrollTop),0);
      await prefs(2);
      console.log(width,height,'header/footer y',positions[0][1],positions[1][1]);
    }
    await page.setViewportSize({width:1440,height:900});
    await click(pick);
    assert.equal(await price.inputValue(),'10000');
    assert.equal(await page.locator('[data-tariff]').count(),0);
    assert.equal((await read()).purchases.length,start.purchases.length);
    await click('[form=intake-form]');
    await page.locator('#preview-paper article').nth(1).waitFor();
    const receipts=await page.locator('#preview-paper article').allTextContents();
    assert.equal(receipts.length,2);
    assert.equal(receipts[0],receipts[1]);
    assert.match(receipts[0],/Пробный заказ/);
    assert.match(receipts[0].replace(/\s/g,''),/10000,00/);
    await click('#preview-paper button');
    const saved=await read();
    const order=saved.orders.find(o=>o.customer==='Пробный заказ');
    assert.equal(saved.orders.length,start.orders.length+1);
    assert.equal(saved.purchases.length,start.purchases.length+1);
    assert.equal(saved.transactions.length,start.transactions.length);
    assert.deepEqual([order.parts.length,order.parts[0].sku,order.parts[0].status,order.laborKopeks,total(order)],[1,'TEST-94001','pending',350000,1000000]);
    await page.reload();
    await open();
    assert.equal(await first('[data-copy-count]').innerText(),'2');
    await prefs(0);
    await first('[name=customer]').fill('Проверка чистки');
    await fill('device','Sony PlayStation 4 Slim');
    await first('#intake-work').selectOption({label:'Чистка с заменой термопасты'},{force:true});
    assert.equal(await price.inputValue(),'1500');
    await click('[form=intake-form]');
    await first('#order-items').waitFor();
    const final=await read(),clean=final.orders.find(o=>o.customer==='Проверка чистки');
    assert.deepEqual([clean.device,total(clean),clean.parts.length],['Sony PlayStation 4 Slim',150000,0]);
    assert.equal(final.purchases.length,saved.purchases.length);
    assert.equal(await page.locator('#preview-paper').count(),0);
    // A selected offer in the editor must never override a price silently.
    await page.reload();
    await open();
    await click('.appearance-marks button');
    assert.equal(await first('#intake-appearance').inputValue(),'царапины');
    await click('.appearance-marks button');
    await first('[name=customer]').fill('Проверка сметы');
    await fill('device','Samsung Galaxy A34');
    await first('#intake-work').selectOption('display',{force:true});
    await price.fill('8500');
    await click('[form=intake-form]');
    await click('[data-action=order-edit]:visible');
    await click(pick);
    assert.equal(await price.inputValue(),'8500');
    await click('[data-apply-quote]');
    assert.equal(await price.inputValue(),'10000');
    await click('[form=edit-order-form]');
    await first('.order-card').waitFor();
    const revised=(await read()).orders.find(o=>o.customer==='Проверка сметы');
    assert.equal(total(revised),1000000);
    assert.equal(revised.appearance,'');
    assert.equal(revised.parts.length,1);
    await page.reload();
    await open();
    await fill('device','iPhone 13 Pro Max');
    await first('#intake-work').selectOption('display',{force:true});
    const options=page.locator('#intake-supplier-choices .intake-stock-row');
    await options.nth(2).waitFor();
    assert.match(await options.first().innerText(),/TEST-94007/);
    const stock=first('#intake-stock-choices .intake-stock-row');
    assert.match(await stock.innerText(),/TEST-001/);
    await stock.locator('button').click();
    assert.equal(await price.inputValue(),'8000');
    await first('[name=customer]').fill('Проверка резерва');
    await click('[form=intake-form]');
    await first('.order-card').waitFor();
    const own=(await read()).orders.find(o=>o.customer==='Проверка резерва');
    assert.deepEqual([own.parts[0].sku,own.parts[0].status,total(own)],['TEST-001','reserved',800000]);
    console.log('Edit keeps 8500 until approval. iPhone 13 Pro Max: supplier + stock, one reservation.');
    assert.deepEqual(errors,[]);
    console.log('PS4 → Xbox → Asus → A34, 3 offers, 1 draft, 2 copies. Slim, 0 parts, 0 copies. All passed.');
  }finally{await browser.close();}
});
