// Read-only browser fixture. Neither credentials, a listening server nor a database are needed.
// Set FINANCE_VISUAL_DIR to also capture the three views at desktop and phone widths.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {emptyState} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {rub} from '../public/remobile/shared.js';

const origin='https://ledger.invalid',output=process.env.FINANCE_VISUAL_DIR;
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const errors=[];
const records=[
  {id:'historic-payment',at:'2023-02-27T21:15:00Z',method:'Наличными',cashbox:'Касса',document:'ПКО-0105',
    category:'Оплата ремонта',description:'Замена дисплея iPhone 13 Pro Max',recipient:'Учебный клиент',signedKopeks:1234567},
  {id:'historic-supplies',at:'2023-03-04T08:18:00Z',method:'По карте',cashbox:'Касса',document:'РКО-0204',
    category:'Закупка расходников',description:'Упаковка и расходные материалы',recipient:'Учебный склад',signedKopeks:-72810},
  {id:'historic-wages',at:'2023-03-10T12:53:00Z',method:'Наличными',cashbox:'Касса',document:'РКО-0303',
    category:'Выплата заработной платы',description:'Выплата за февраль',recipient:'Учебный мастер',signedKopeks:-3210890},
];
const current=[
  {id:'live-cash',at:'2025-01-09T14:30:00Z',account:'cash',direction:'in',kind:'contribution',amount:210025,
    category:'Внесение',description:'Размен для приёмки'},
  {id:'live-bank',at:'2025-01-09T14:26:00Z',account:'bank',direction:'in',kind:'contribution',amount:350000,
    category:'Внесение',description:'Пополнение рабочего счёта'},
];
const money=text=>text.replace(/\s+/gu,'').replace(/−/gu,'-');
const label=value=>money(rub(value));

async function open(browser,width){
  const session=userSession({id:'owner',name:'Владелец',role:'owner',scope:'all'},{masters:()=>[]});
  const state={...emptyState(),legacyCounts:{transactions:3},transactions:structuredClone(current)};
  const phone=width<600,requests=[];
  let denyRefresh=false;
  const page=await browser.newPage({viewport:{width,height:phone?844:1050},isMobile:phone,hasTouch:phone,
    locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    try{
      assert.equal(req.method(),'GET','These screens should only read data');
      assert.equal(url.origin,origin);
      if(url.pathname==='/api/workspace'){
        const history=url.searchParams.get('view')==='history';
        if(denyRefresh&&!url.searchParams.has('view')){
          denyRefresh=false;
          return route.fulfill({status:503,json:{error:'Учебный сбой обновления'}});
        }
        return route.fulfill({json:workspaceResponse({state,revision:7},session,history)});
      }
      if(url.pathname==='/api/finance/history'){
        requests.push('history');
        return route.fulfill({json:{records}});
      }
      if(url.pathname==='/api/migration'){
        const entry=records.find(item=>item.id===url.searchParams.get('id'));
        assert(entry,'Only the selected document may be requested');
        requests.push(entry.id);
        return route.fulfill({json:{record:{...entry,sourceFields:{Документ:entry.document,Контроль:'Тестовый оригинал'}}}});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      const body=await readFile(new URL('../public'+path,import.meta.url));
      return route.fulfill({contentType:mime[path.split('.').at(-1)],body});
    }catch(error){
      errors.push(error.message);
      return route.abort();
    }
  });
  await page.goto(origin);
  await page.locator('#workspace-view').waitFor();
  const press=locator=>phone?locator.tap():locator.click();
  async function navigate(tab){
    if(phone)await press(page.locator('[data-action=mobile]:visible').first());
    await press(page.locator('nav [data-action=finance-section][data-tab='+tab+']:visible').first());
  }
  return {page,requests,press,navigate,failRefresh:()=>{denyRefresh=true;}};
}

async function measure(page,section,selector){
  await page.evaluate(()=>document.fonts.ready);
  const widths=await page.locator(selector).evaluateAll(elements=>elements.map(node=>{
    const rect=node.getBoundingClientRect();
    return {width:Math.round(rect.width),left:Math.round(rect.left),right:Math.round(rect.right)};
  }));
  const {width}=page.viewportSize();
  assert(widths.length,section+' has no measurable content');
  const workspace=await page.locator('#workspace-view').boundingBox();
  assert(width-workspace.x-workspace.width<=30,section+' left an unused strip on the right');
  assert(Math.abs(widths[0].width-workspace.width)<=1,section+' does not fill the workspace');
  for(const size of widths){
    assert(size.width>0&&size.width<=widths[0].width+1,section+' exceeded its workspace '+JSON.stringify(size));
    assert(size.left>=-1&&size.right<=width+1,section+' escaped the viewport '+JSON.stringify(size));
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),
    section+' made the entire page scroll horizontally');
  console.log(section,width,'px',widths);
  if(output){
    await mkdir(output,{recursive:true});
    await page.screenshot({path:join(output,section+'-'+width+'.png'),fullPage:true,animations:'disabled'});
  }
}

async function review(browser,width){
  const {page,requests,press,navigate,failRefresh}=await open(browser,width);
  const view=page.locator('#workspace-view');
  const source=id=>'[data-action=archive-record][data-id="'+id+'"]';
  const recent=view.locator('.cash-workspace');
  const balances=async()=>{
    assert.deepEqual((await recent.locator('.cash-balances dd').allTextContents()).map(money),
      [560025,210025,350000].map(label),'Past income and expenses must not change actual balances');
  };
  await navigate('cash');
  await recent.locator('.cash-actions').waitFor();
  assert.equal(requests.includes('history'),false,'Cash view should not fetch the archive');
  assert.equal(await recent.locator('table,.ledger-recent,[data-action=archive-record]').count(),0);
  await balances();
  await measure(page,'cash','.cash-workspace,.cash-balances,#cash-panel');
  await press(recent.locator('[data-action=ledger-all]'));
  const journal=view.locator('#transaction-list'),rows=journal.locator('tbody tr');
  await journal.locator(source(records[0].id)).waitFor();
  for(const item of records){
    const row=rows.filter({has:page.locator(source(item.id))});
    assert.equal(await row.count(),1);
    assert.equal(money(await row.locator('.money').textContent()),
      (item.signedKopeks<0?'-':'+')+label(Math.abs(item.signedKopeks)));
  }
  const select=async(key,value)=>{
    const field=view.locator('#finance-'+key);
    await field.selectOption(value,{force:true});
    assert.equal(await field.inputValue(),value);
  };
  async function expectRows(expected){
    const actual=(await rows.locator('td.money').allTextContents()).map(money);
    const amounts=expected.map(t=>{
      const signed=t.signedKopeks??t.amount;
      return (signed<0?'-':'+')+label(Math.abs(signed));
    });
    assert.deepEqual(actual,amounts,'Filtered, most recent first');
  }
  const [income,cost,wage]=records,legacy=[wage,cost,income],all=[...current,...legacy];
  await journal.locator(source(wage.id)).waitFor();
  assert.equal(await page.locator('#finance-range').inputValue(),'all');
  assert.equal(await page.locator('#finance-source').inputValue(),'');
  await expectRows(all);
  await measure(page,'journal','#transaction-list,.journal-filters,#workspace-view .stats-grid');
  await select('source','current');
  await expectRows(current);
  await select('source','legacy');
  await expectRows(legacy);
  if(width>600){
    failRefresh();
    const refresh=page.locator('[data-action=refresh]:visible').first();
    await press(refresh);
    await page.getByText('Учебный сбой обновления').waitFor();
    await press(page.locator('[data-action=export-finance]'));
    await page.getByText(/Для полной выгрузки/).waitFor();
    await expectRows(legacy);
    await press(refresh);
    await page.getByText('Общая база обновлена').waitFor();
    await journal.locator(source(wage.id)).waitFor();
    assert.equal(await page.locator('#finance-source').inputValue(),'legacy');
    await expectRows(legacy);
  }
  assert.equal(await journal.locator('[data-action=finance-reverse]').count(),0);
  await select('direction','in');
  await expectRows([income]);
  await select('direction','out');
  await expectRows([wage,cost]);
  await select('account','bank');
  await expectRows([cost]);
  await select('account','cash');
  await expectRows([wage]);
  await select('account','');
  await select('direction','');
  const search=view.locator('#main-search');
  await search.fill('РКО-0204');
  await journal.locator(source(wage.id)).waitFor({state:'detached'});
  await expectRows([cost]);
  await press(journal.locator(source(cost.id)));
  const drawer=page.locator('#drawer[open]');
  await drawer.locator('.legacy-fields').waitFor();
  const original=await drawer.textContent();
  assert(original.includes('Тестовый оригинал')&&original.includes(cost.document));
  assert(requests.includes(cost.id));
  await press(drawer.locator('[data-action=close]').first());
  assert.equal(await search.inputValue(),'РКО-0204');
  await expectRows([cost]);
  await search.fill('');
  await journal.locator(source(wage.id)).waitFor();
  await select('source','');
  await expectRows(all);

  await navigate('payroll');
  const salary=view.locator('.salary-archive');
  await salary.locator(source(wage.id)).waitFor();
  assert.equal(await salary.locator('tbody tr').count(),1);
  assert.equal(await salary.locator(source(wage.id)).textContent(),wage.recipient);
  assert.equal(money(await salary.locator('td.money').textContent()),label(-wage.signedKopeks));
  assert.match(await view.locator('.salary-start').textContent(),/нет начислений Remobile/i);
  assert.equal(await view.locator('.payroll-summary').count(),0,'Archive payments must not create accruals');
  assert.equal(await salary.locator('[data-action=payroll-pay]').count(),0);
  await measure(page,'payroll','.payroll-layout,.salary-start,.salary-archive');
  await press(view.locator('[data-action=payroll-pay]').first());
  await page.locator('#drawer[open]').getByText(/Нет согласованных невыплаченных начислений/).waitFor();
  assert.equal(await page.locator('#drawer[open] [data-payroll-payment-line]').count(),0);
  await press(page.locator('#drawer[open] [data-action=close]').first());
  await press(salary.locator('[data-action=ledger-wages]'));
  await journal.locator(source(wage.id)).waitFor();
  await expectRows([wage]);
  assert.equal(await page.locator('#finance-source').inputValue(),'wages');
  await navigate('transactions');
  await journal.waitFor();
  await navigate('cash');
  await recent.locator('.cash-actions').waitFor();
  assert.equal(await recent.locator('table,.ledger-recent,[data-action=archive-record]').count(),0);
  await balances();
  await page.close();
}

const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server']});
try{
  await review(browser,3000);
  await review(browser,390);
  assert.deepEqual(errors,[]);
  console.log('Read-only ledger UI passed for owner: balances, historical payments, filters, source documents and payroll.');
}finally{
  if(errors.length)console.error(errors);
  await browser.close();
}
