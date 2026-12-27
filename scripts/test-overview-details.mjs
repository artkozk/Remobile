// No listener or credentials. All requests are served by the in-process fixture.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {emptyState} from '../server/domain.mjs';
import {periodFor,summarizePeriods} from '../public/remobile/report-data.js';
import {reportDetail} from '../public/remobile/report-links.js';

const origin='https://overview-details.invalid';
const first='2026-11-30T20:59:59Z',next='2026-11-30T21:00:00Z';
const period=periodFor('month','','',next);
const session=userSession({id:'owner',role:'owner',name:'Учебный владелец',scope:'all'},{masters:()=>[]});
const state=emptyState();
state.orders=['Яндекс   Карты','яндекс карты','Авито','','Яндекс Карты'].map((advertisingSource,i)=>({
  id:'order-'+i,number:701+i,status:i===0?'issued':'new',device:'Телефон',priceConfirmed:i!==1,
  agreedKopeks:123400,advertisingSource,createdAt:i===4?first:next,issuedAt:i===0?next:null,
  customer:'Учебный клиент',parts:[],workLines:[],notes:[],
}));
state.transactions=[
  {id:'monday',kind:'payment',orderId:'order-4',direction:'in',amount:501,at:first},
  {id:'tuesday',kind:'expense',description:'Доставка',direction:'out',amount:203,at:next},
  {id:'initial',kind:'opening',direction:'in',amount:599,at:next},
  {id:'transfer1',kind:'transfer',direction:'out',amount:2000,at:first},
  {id:'transfer2',kind:'transfer',direction:'in',amount:2000,at:first},
];
const overviewData={period,...summarizePeriods(state,[],period,{daily:true})};
const ui={session,page:'overview',overviewData};
const detail=(s,options,u=ui)=>reportDetail(s,u,options,(...args)=>args.join(' '));
const group={scope:'source',metric:'received',channel:'Яндекс Карты'};
assert.match(detail(state,group),/Заказ №701/);
assert.match(detail(state,group,{...ui,session:{permissions:['reports','overview']}}),/недоступна/);
assert.match(detail(state,{...group,channel:'Неизвестный'}),/недоступна/);
assert.match(detail(state,{scope:'week',metric:'cashIn',day:'2026-11-29'}),/недоступна/);
const stale=structuredClone(state);
stale.orders[0].agreedKopeks++;
stale.transactions[0].amount++;
stale.transactions[1].amount++;
assert.match(detail(stale,group),/не совпадают/);
assert.match(detail(stale,{scope:'week',metric:'movement'}),/не совпадают/);

const types={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try {
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url()),query=url.searchParams;
    try{
      assert.equal(url.origin,origin);
      assert.equal(route.request().method(),'GET');
      if(url.pathname==='/api/workspace')return route.fulfill({json:workspaceResponse(
        {state:structuredClone(state),revision:1},session,query.get('view')==='history')});
      if(url.pathname==='/api/reports'){
        if(query.get('daily')==='1')return route.fulfill({json:overviewData});
        const preset=query.get('period');
        assert.equal(preset,'custom');
        const custom=periodFor(preset,query.get('from'),query.get('to'));
        assert.deepEqual(custom,{from:'2026-11-30',to:'2026-12-01',valid:true});
        return route.fulfill({json:{period:custom,...summarizePeriods(state,[],custom)}});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:types[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const click=sel=>page.locator(sel).first().click();
  const close=()=>click('#drawer [data-action=close]');
  const check=async(count,pattern)=>{
    await page.waitForSelector('#drawer[open] .report-lines');
    assert.equal(await page.locator('#drawer .report-lines li').count(),count);
    assert.match((await page.locator('#drawer').innerText()).replace(/\s/g,''),pattern);
    assert.ok(await page.locator('.drawer-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  };
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:800});
    await page.goto(origin);
    await page.waitForSelector('.order-link');
    if(await page.locator('.desk-mobile-menu').isVisible())await click('.desk-mobile-menu');
    await click('nav [data-page="overview"]');
    await page.waitForSelector('#month-overview[aria-busy=false] .shift-day');
    await page.locator('.shift-day').first().press('Enter');
    await check(5,/Принято4·выдано1/);
    await close();
    await click('[data-mode="sources"]');
    await click('.channel-grid[data-channel="Яндекс Карты"]');
    await check(2,/Заказов2·1234₽.*Ценанесогласована/);
    assert.deepEqual((await page.locator('.report-lines [data-action=order]').allTextContents()).sort(),['Заказ №701','Заказ №702']);
    await click('.report-lines [data-action=order]');
    await page.waitForSelector('#drawer .order-card');
    await close();
    await click('.channel-grid[data-channel="Не указан"]');
    await check(1,/Заказ№704/);
    await close();
    await click('[data-mode="money"]');
    await click('.week-legend [data-metric="movement"]');
    await check(2,/30.11.2026—01.12.2026·2,98₽/);
    await close();
    await click('.week-legend [data-metric="cashIn"]');
    await check(1,/5,01₽.*Заказ№705/);
    await close();
    await click('.week-legend [data-metric="cashOut"]');
    await check(1,/2,03₽.*Доставка/);
    await close();
    await click('.week-chart [data-day="2026-12-01"]');
    await check(1,/01.12.2026—01.12.2026·-2,03₽/);
    await close();
    if(process.env.OVERVIEW_SHOTS)await page.screenshot({path:join(process.env.OVERVIEW_SHOTS,'week-detail-'+width+'.png')});
    await click('#month-overview [data-page=reports]');
    await page.waitForSelector('#report-results .report-metric');
    assert.equal(await page.inputValue('#report-range'),'custom');
    assert.equal(await page.inputValue('#report-from'),'2026-11-30');
    assert.equal(await page.inputValue('#report-to'),'2026-12-01');
    assert.deepEqual(errors,[]);
    console.log(width,'day, sources, confirmed price, weekly cash, issue and week spanning two months OK');
  }
}finally{await browser.close();}
