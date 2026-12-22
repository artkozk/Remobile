import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';
import {periodFor,summarizePeriods,reportDay} from '../public/remobile/report-data.js';
import {documentLinks,reportDetail} from '../public/remobile/report-links.js';

// One second crosses the Moscow business month. A February refund belongs
// to the January sale. A cash transfer must not inflate net movement.
const jan='2026-01-31T20:59:59Z',feb='2026-01-31T21:00:00Z';
const s={
  orders:[{id:'a',number:17,createdAt:jan,status:'issued',issuedAt:feb,agreedKopeks:7000}],
  sales:[{id:'b',number:18,at:jan,totalKopeks:4000,refunds:[{at:feb,amountKopeks:1000}]}],
  purchases:[{id:'c',number:19}],stock:[{id:'d',sku:'TEST-101'}],
  transactions:[
    {at:jan,kind:'opening',direction:'in',amount:10000},
    {at:jan,kind:'sale',direction:'in',amount:4000,saleId:'b'},
    {at:feb,kind:'sale_refund',direction:'out',amount:1000,saleId:'b'},
    {at:feb,kind:'transfer',direction:'out',amount:800},
    {at:feb,kind:'transfer',direction:'in',amount:800},
    {at:feb,kind:'purchase',direction:'out',amount:2000,purchaseId:'c'},
  ],
};
const period=periodFor('custom','2026-01-31','2026-02-01');
const reportData={period,...summarizePeriods(s,[],period)};
assert.deepEqual(reportData.months.map(r=>[r.month,r.received,r.issued,r.sales,r.saleValue,r.cashIn,r.cashOut,r.transfer]),[
  ['2026-02',0,1,0,-1000,0,3000,800],['2026-01',1,0,1,4000,4000,0,0],
]);
const render=(metric,month='',data=reportData)=>reportDetail(s,{page:'reports',reportData:data},{metric,month},
  (title,subtitle,body)=>[title,subtitle,body].join(' ').replace(/\s+/g,' '));
assert.match(render('saleValue','2026-02'),/01\.02\.2026 — 01\.02\.2026 · -10 ₽.*Продажа П-18.*Возврат продажи/);
assert.match(render('movement'),/· 10 ₽.*Закупка З-0019/);
assert.equal(render('transfer').match(/<li>/g)?.length,1);
assert.doesNotMatch(render('transfer'),/data-action=/);
assert.match(render('issued','2026-02'),/Заказ №17/);
assert.doesNotMatch(render('received','2026-02'),/Заказ №17/);
assert.match(render('cashIn','',{...reportData,totals:{cashIn:1}}),/Данные ещё не совпадают/);
assert.doesNotMatch(JSON.stringify(reportData),/saleId|purchaseId|issuedAt/);
const all=documentLinks(s),tech=documentLinks(s,{permissions:['orders','stock']});
for(const [id,action] of [['a','order'],['b','sale-detail'],['c','purchase-detail'],['d','stock-detail']]){
  assert.ok(all.activity({entityId:id,message:'Тест'}).includes('data-action="'+action+'"'));
}
assert.equal(tech.activity({entityId:'b',message:'<тест>'}),'&lt;тест&gt;');
assert.equal(all.activity({entityId:'finance',message:'Операция'}),'Операция');
assert.equal(all.transaction({orderId:'missing'}),'');
console.log('E04: one-second month boundary, partial months, refund, transfer, mismatch, access and missing references.');

await testPreview(async origin=>{
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking','--no-proxy-server'],
  });
  const errors=[];
  try{
    const context=await browser.newContext({
      locale:'ru-RU',serviceWorkers:'block',viewport:{width:1440,height:900},reducedMotion:'reduce',
    });
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).origin===origin)return route.continue();
      errors.push('external request');return route.abort();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.name));
    page.on('response',r=>{if(r.status()>=400)errors.push([new URL(r.url()).pathname,r.status()]);});
    const nav=section=>page.locator('nav [data-page="'+section+'"]').first().click();
    const click=selector=>page.locator(selector).first().click();
    const dialog=page.locator('#drawer');
    const close=()=>click('#drawer [data-action=close]');
    const open=async selector=>{
      await click(selector);
      await page.waitForSelector('#drawer[open] .report-lines');
    };
    const number=async(selector,re)=>{
      await click(selector);
      assert.match(await dialog.locator('h2').first().innerText(),re);
      await close();
    };
    await page.goto(origin+'/');
    await page.waitForSelector('.order-link');
    const {state,session}=await page.evaluate(async()=>{
      const {apiFetch}=await import('/remobile/http-client.js');
      return (await apiFetch('/api/workspace')).json();
    });
    assert.equal(session.role,'owner');
    const dates=state.orders.map(r=>reportDay(r.createdAt)).concat(state.transactions.map(t=>reportDay(t.at))).sort();
    const from=dates[0],to=dates.at(-1),month=to.slice(0,7);
    await nav('overview');
    await page.waitForSelector('#month-overview[aria-busy=false] .stat-value');
    for(const key of ['received','issued','saleValue','movement']){
      await open('#month-overview [data-metric='+key+']');
      const count=await dialog.locator('.report-lines li').count();
      if(key==='received')assert.equal(count,state.orders.filter(o=>reportDay(o.createdAt).startsWith(month)).length);
      if(key==='saleValue')assert.equal(count,1);
      if(key==='movement'){
        assert.doesNotMatch(await dialog.innerText(),/sale_[a-f0-9-]+/);
        await page.setViewportSize({width:320,height:640});
        assert.ok(await dialog.locator('.drawer-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await page.setViewportSize({width:1440,height:900});
      }
      await close();
    }
    await click('.desk-side-foot [data-action=activity]');
    await number('.timeline-item [data-action=sale-detail]',/П-1/);
    await click('.desk-side-foot [data-action=activity]');
    await number('.timeline-item [data-action=order]',/12560/);
    await click('.desk-side-foot [data-action=activity]');
    await number('.timeline-item [data-action=purchase-detail]',/З-01(20|21)/);
    await nav('reports');
    await page.waitForSelector('#report-results .stat-value');
    await page.selectOption('#report-range','custom',{force:true});
    await page.fill('#report-from',from);
    await page.fill('#report-to',to);
    await page.waitForSelector('#report-results[aria-busy=false] .stat-value');
    await open('#report-results .stat-value [data-metric=movement]');
    assert.match((await dialog.innerText()).replace(/\s+/g,' '),/5 900 ₽/);
    await number('.report-lines [data-action=order]',/12560/);
    assert.deepEqual(await Promise.all(['from','to'].map(n=>page.inputValue('#report-'+n))),[from,to]);
    const issued=state.orders.find(o=>o.status==='issued');
    await open('.report-table [data-metric=repairValue][data-month="'+reportDay(issued.issuedAt).slice(0,7)+'"]');
    await number('.report-lines [data-action=order]',/12555/);
    await open('.report-table [data-metric=saleValue]');
    await number('.report-lines [data-action=sale-detail]',/П-1/);
    assert.equal(await page.locator('.report-table [data-metric^=legacy]').count(),0);
    await nav('finance');
    assert.equal(await page.locator('.cash-workspace table').count(),0);
    await click('.cash-workspace [data-action=ledger-all]');
    await number('#transaction-list [data-action=sale-detail]',/П-1/);
    await click('[data-tab=transactions]');
    await page.selectOption('#finance-range','all',{force:true});
    await page.selectOption('#finance-direction','out',{force:true});
    await page.waitForSelector('#transaction-list .empty');
    await open('[data-metric=payments]');
    await number('.report-lines [data-action=order]',/12560/);
    assert.equal(await page.inputValue('#finance-direction'),'out');
    assert.equal(await page.inputValue('#finance-range'),'all');
    assert.equal(await page.locator('#transaction-list .empty').count(),1);
    await click('.preview-marker:visible');
    await Promise.all([page.waitForEvent('load'),click('[data-preview-role=technician]')]);
    await page.waitForSelector('.order-link');
    const tech=await page.evaluate(async()=>{
      const {apiFetch}=await import('/remobile/http-client.js');
      return (await apiFetch('/api/workspace')).json();
    });
    assert.equal(tech.session.scope,'own');
    assert.equal(await page.locator('nav [data-page=reports]:visible').count(),0);
    await click('[data-action=activity]:visible');
    const targets=await dialog.locator('.timeline-item [data-action]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.action,n.dataset.id]));
    assert.ok(targets.length>0&&targets.every(([action,id])=>action==='order'&&tech.state.orders.some(o=>o.id===id)));
    await number('.timeline-item [data-action=order]',/12560/);
    assert.deepEqual(errors,[]);
    console.log('E04: four monthly cards, 320px, activity and cash links, sale, order, purchase, period, journal filters and technician scope.');
  }finally{await browser.close();}
});
