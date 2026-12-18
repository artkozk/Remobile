import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {salesView} from '../public/remobile/sales-ui.js';
import {purchasesView} from '../public/remobile/purchases-ui.js';
import {testPreview} from './test-preview-host.mjs';

// A decoy contains the exact identifier in other fields and a longer number.
// This fixture never reaches storage and needs no real staff or supplier data.
const data={
  transactions:[],stock:[{sku:'TEST-001'},{sku:'П-1'}],
  sales:[
    {id:'item',number:1,customer:'Сергей',lines:[{kind:'stock',name:'Дисплей',sku:'TEST-001'}]},
    {id:'other',number:10,customer:'П-1',lines:[
      {kind:'stock',name:'П-1',sku:'П-1'},{kind:'stock',name:'Товар',sku:'NOT-VISIBLE'},
      {kind:'glass',name:'Поклейка',materials:[{sku:'GLASS-INTERNAL'}]},
    ]},
  ],
  purchases:[
    {id:'item',number:120,status:'ordered',supplier:'Мастерская',lines:[{name:'Батарея',sku:'LOCAL-BAT',quantity:1,unitCost:20}]},
    {id:'other',number:1209,status:'draft',supplier:'З-0120',reference:'З-0120',lines:[{name:'З-0120',sku:'З-0120',quantity:1,unitCost:10}]},
  ],
};
const ids=html=>[...html.matchAll(/<tr data-action="(?:sale|purchase)-detail" data-id="([^"]+)"/g)].map(m=>m[1]);
const sales=(q,permissions=['sales','stock'])=>ids(salesView(data,{q,session:{permissions}}));
const purchases=(q,purchaseStatus='active')=>ids(purchasesView(data,{q,purchaseStatus}));
for(const dash of ['-','‐','‑','‒','–','—','−','－']){
  assert.deepEqual(sales('П'+dash+'1'),['item']);
  assert.deepEqual(sales(' п '+dash+' 00001 '),['item']);
  assert.deepEqual(purchases('З'+dash+'0120'),['item']);
  assert.deepEqual(purchases('\u00a0з '+dash+' 0000120 '),['item']);
}
assert.deepEqual(purchases('З-0120','draft'),[]);
assert.deepEqual(purchases('З-0120','due'),['item']);
assert.deepEqual(purchases('З-0012'),[]);
assert.deepEqual(sales('П-0000'),[]);
assert.deepEqual(sales('TEST-001'),['item']);
assert.deepEqual(sales('cthutq'),['item']);
assert.deepEqual(purchases('fnt'),[]);
assert.deepEqual(purchases('батареЯ'),['item']);
assert.deepEqual(purchases(',fnfhtz'),['item']);
assert.deepEqual(sales('TEST-001',['sales']),[]);
assert.deepEqual(sales('NOT-VISIBLE'),[]);
assert.deepEqual(sales('GLASS-INTERNAL'),[]);
assert.deepEqual(purchases('local‑bat'),['item']);
assert.deepEqual(purchases('З-0120 запчасти'),[]);
console.log('Exact numbers: eight dash forms, leading zeros, status and field collisions. Stock visibility checked.');

if(!process.argv.includes('--unit'))await testPreview(async origin=>{
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking','--no-proxy-server'],
  });
  const errors=[];
  try{
    const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',viewport:{width:1440,height:900}});
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).origin===origin)return route.continue();
      errors.push('external request');return route.abort();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(e.name));
    page.on('response',r=>{if(r.status()>=400)errors.push([new URL(r.url()).pathname,r.status()]);});
    const nav=section=>page.locator('nav [data-page="'+section+'"]').first().click();
    const workspace=()=>page.evaluate(async()=>{
      const {apiFetch}=await import('/remobile/http-client.js');
      return (await apiFetch('/api/workspace')).json();
    });
    const row='tr[data-action=purchase-detail],tr[data-action=sale-detail]';
    const find=async(value,expected,paste=false)=>{
      const input=page.locator('#main-search');
      await input.focus();
      const original=await input.elementHandle();
      if(paste){
        // Simulate the input event in Chromium without touching the OS clipboard.
        await input.evaluate((el,text)=>{
          const data=new DataTransfer();
          data.setData('text/plain',text);
          if(!el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true})))return;
          el.setRangeText(text,0,el.value.length,'end');
          el.dispatchEvent(new InputEvent('input',{inputType:'insertFromPaste',data:text,bubbles:true}));
        },value);
      }else{
        await input.selectText();
        await input.pressSequentially(value);
      }
      await page.waitForFunction(old=>!old.isConnected,original);
      assert.equal(await input.inputValue(),value);
      assert.equal(await input.evaluate(el=>document.activeElement===el),true);
      const actual=await page.locator(row).evaluateAll(nodes=>nodes.map(tr=>tr.querySelector('td button,td .cell-title').textContent));
      assert.deepEqual(actual,expected,value);
    };

    await page.goto(origin+'/');
    for(const role of ['owner','admin','manager','technician']){
      if(role!=='owner'){
        await page.locator('.preview-marker:visible').click();
        await Promise.all([page.waitForEvent('load'),page.locator('[data-preview-role="'+role+'"]').click()]);
      }
      await page.waitForSelector('.order-link');
      const before=await workspace();
      assert.equal(before.session.role,role);
      if(role==='technician'){
        assert.equal(await page.locator('nav [data-page=sales]:visible, nav [data-page=purchases]:visible').count(),0);
        assert.equal(before.state.sales.length+before.state.purchases.length,0);
        break;
      }
      await nav('sales');
      await find('П-1',['П-1']);
      await find('п — 0001',['П-1'],true);
      await find('TEST-001',['П-1']);
      await nav('purchases');
      await find('З-0120',['З-0120']);
      await find('з‑000120',['З-0120'],true);
      await find('LOCAL-BAT',['З-0120']);
      if(role==='manager'){
        await find('УЧ-120',['З-0120']);
        await find('Учебный прайс',['З-0121','З-0120']);
        await find('Аккумулятор',['З-0120']);
        await find('120',['З-0120']);
        await page.locator('[data-action=purchase-filter][data-status=draft]').click();
        await find('З-0120',[],true);
        await find('З-0121',['З-0121']);
        await nav('sales');
        await find('Сергей',['П-1']);
        await find('iPhone 13 Pro Max',['П-1']);
        await find('1',['П-1']);
        await find('П-2',[]);
      }
      assert.equal((await workspace()).revision,before.revision);
    }
    assert.deepEqual(errors,[]);
    console.log('Preview: typed and simulated paste input, legacy text/number filters, roles and unchanged revisions.');
  }finally{await browser.close();}
});
