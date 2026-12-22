// Synthetic read-only fixture. The browser has no path to a live account.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {rub} from '../public/remobile/shared.js';

const origin='https://cash-periods.invalid';
const session=userSession({id:'owner',role:'owner',name:'Учебный владелец',scope:'all'},{masters:()=>[]});
const state=emptyState();
state.settings.name='Учебная «Точка»';
state.legacyCounts={transactions:1};
const today='2026-12-22T09:00:00Z';
const records=[{id:'archive',at:today,category:'Оплата ремонта',description:'Архив',method:'Наличными',signedKopeks:9876543}];
const tx=(id,at,kind,amount,account='cash')=>({id,at,kind,amount:Math.abs(amount),direction:amount<0?'out':'in',
  category:kind,description:'Проверка '+id,account,...(kind==='transfer'?{transferId:'a'}:{})});
state.transactions=[
  tx('pay',today,'payment',200000,'bank'),
  tx('back',today,'refund',-50000,'bank'),
  tx('out',today,'transfer',-13000,'bank'),tx('in',today,'transfer',13000),
  tx('fund',today,'contribution',60000),
  // Exactly one second separates the events at the start of seven Moscow calendar days.
  tx('fee','2026-12-15T21:00:00Z','expense',-10000),
  tx('purchase','2026-12-15T20:59:59Z','purchase',-20000),
  tx('sale','2026-11-03T08:00:00Z','sale',30000),
  tx('year','2025-12-31T20:59:59Z','payment',50000),
];
const mime={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const errors=[];
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-background-networking','--no-proxy-server']});
try{
  const page=await browser.newPage({locale:'ru-RU',timezoneId:'Europe/Moscow',viewport:{width:1280,height:720},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00Z'));
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    try{
      assert.equal(url.origin,origin);
      assert.equal(request.method(),'GET');
      if(url.pathname==='/api/workspace')return route.fulfill({json:workspaceResponse({state:structuredClone(state),revision:1},session,url.searchParams.get('view')==='history')});
      if(url.pathname==='/api/finance/history')return route.fulfill({json:{records}});
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({contentType:mime[path.split('.').at(-1)],body:await readFile(new URL('../public'+path,import.meta.url))});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const get=selector=>page.locator(selector);
  const compare=async(selector,amounts)=>assert.deepEqual(await get(selector).allTextContents(),amounts.map(n=>rub(n)));
  const totals=amounts=>compare('.journal-period .stat-value',amounts);
  await page.goto(origin);
  await get('nav [data-tab=cash]:visible').click();
  assert.match(await get('#cash-heading').textContent(),/Учебная «Точка»/);
  await compare('.cash-balances dd',[123000,137000,260000]);
  await get('.cash-reconcile summary').click();
  await compare('.cash-turnover dd',[153000,30000]);
  // The account button covers the entire row, including its amount.
  const amount=await get('#balance-bank').boundingBox();
  await page.mouse.click(amount.x+amount.width/2,amount.y+amount.height/2);
  assert.equal(await get('.cash-select[aria-pressed=true]').getAttribute('data-account'),'bank');
  assert.equal(await get('.cash-reconcile[open]').count(),1);
  await compare('.cash-turnover dd',[200000,63000]);
  await get('.cash-actions [data-action=finance-transfer]').click();
  assert.equal(await get('#finance-transfer-form [name=from]').inputValue(),'bank');
  assert.equal(await get('#finance-transfer-form [name=to]').inputValue(),'cash');
  await page.keyboard.press('Escape');
  await get('.cash-desk [data-action=ledger-all]').click();
  await get('#transaction-list tr[data-id=archive]').waitFor();
  const presets={
    week:[150000,0,10000,140000],month:[150000,20000,10000,120000],
    year:[180000,20000,10000,150000],all:[230000,20000,10000,200000]
  };
  const quick=async key=>{
    const button=get('#ledger-period-'+key);
    await button.press('Enter');
    assert.equal(await get('.ledger-shortcuts [aria-pressed=true]').getAttribute('data-range'),key);
    assert.equal(await get('#finance-range').inputValue(),key);
    assert(await button.evaluate(el=>el===document.activeElement));
    await totals(presets[key]);
  };
  await totals(presets.all);
  for(const [key,expected] of [['week',7],['month',8],['year',9],['all',10]]){
    await quick(key);
    assert.equal(await get('#transaction-list tbody tr').count(),expected);
    assert.deepEqual(await get('.selection-sums > div:last-of-type b').allTextContents(),[rub(9876543),rub(0)]);
  }
  const other=async label=>{
    await get('#finance-range + .choice-trigger').click();
    assert.deepEqual(await get('.choice-menu [role=option]').allTextContents(),['Сегодня','Прошлый месяц','Выбранный период']);
    await get('.choice-menu [role=option]').filter({hasText:label}).click();
    assert.equal(await get('.ledger-shortcuts [aria-pressed=true]').count(),0);
  };
  await other('Сегодня');await totals([150000,0,0,150000]);
  await other('Прошлый месяц');await totals([30000,0,0,30000]);
  await other('Выбранный период');
  assert(await get('[data-action=export-finance]').isDisabled());
  await page.setViewportSize({width:390,height:844});
  await quick('all');
  await get('label[for=toggle-journal]').click();
  await get('#finance-source').selectOption('legacy',{force:true});
  await get('#main-search').fill('Архив');
  await get('#transaction-list tbody tr:only-child').waitFor();
  await quick('week');
  assert.equal(await get('#finance-source').inputValue(),'legacy');
  assert.equal(await get('#main-search').inputValue(),'Архив');
  assert(await get('#journal-more').isVisible());
  assert.equal(await get('#transaction-list tbody tr:only-child').getAttribute('data-id'),'archive');
  assert(await get('.journal-period .stat-card').evaluateAll(nodes=>nodes.every(el=>{
    const r=el.getBoundingClientRect();
    return r.height>=44&&r.left>=0&&r.right<=innerWidth&&document.elementFromPoint(r.left+4,r.top+4)?.closest('[data-metric]');
  })));
  assert.deepEqual(errors,[]);
  console.log('Cash and periods OK. Read-only balances, account switch, transfer direction, Moscow boundaries, four shortcuts, three additional ranges, mobile search, filters and separate archive.');
}finally{await browser.close();}
