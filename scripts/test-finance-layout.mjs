// Isolated browser. Synthetic history only, all requests intercepted. Transfers execute in memory.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse,checkRoute,checkCommand} from '../server/self-host/access.mjs';
import {summarizePeriods,periodFor} from '../public/remobile/report-data.js';

import {financeView} from '../public/remobile/reports.js';
import {payrollForPeriod,payrollChange,payrollRange} from '../public/remobile/payroll.js';

const output=process.env.FINANCE_DIR,origin='https://ledger.invalid';
const mime={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const session=userSession({id:'owner',name:'Владелец',role:'owner',scope:'all'},{masters:()=>[]});
const now=Date.parse('2026-12-21T15:15:00Z'),time=i=>new Date(now-i*86200000).toISOString();
const names=['Алексей Марков','Ирина Гордеева','Никита Ильин'];
const tasks=['Замена дисплея','Замена разъёма зарядки','Диагностика','Замена аккумулятора'];
const devices=['Samsung Galaxy S21 Plus','Lenovo IdeaPad 5','PlayStation 5','iPhone 13 Pro Max'];
const records=Array.from({length:87},(_,i)=>{
  const category=['Перемещение денег в кассу','Перемещение денег из кассы','Выплата заработной платы','Оплата за заказ','Комиссия банка (эквайринг)','Оплата за заказ'][i%6];
  const sign=[1,-1,-1,1,-1,1][i%6],doc='A00'+(4054-i);
  return {id:'row-'+i,at:time(1+i),category,document:i%2?doc:'',recipient:i%6>=2?names[i%3]:'',
    description:i%6===3||i%6===5?doc:category,method:i%2?'По карте':'Наличными',
    signedKopeks:sign*[290000,290000,870000,380000,8808,500000][i%6]};
});
let state=emptyState(),revision=7,conflictOnce=false;
const transfers=[];let rejectOnce=true, offlineOnce=false;
state.settings.employees=[...names,'Анастасия Мельникова','Сергей Воронов','Мария Сидорова'];
state.orders=Array.from({length:10},(_,i)=>({
  id:'order-'+i,number:10501+i,customer:'Учебный клиент',device:devices[i%4],workName:tasks[i%4],
  master:names[i%3],parts:[],workLines:[],notes:[],laborKopeks:200000,agreedKopeks:200000,priceConfirmed:true,
  status:i>4?'ready':'issued',createdAt:time(i*28+1),readyAt:time(i*28),issuedAt:i>4?undefined:time(i*28),
  payroll:i===9?undefined:{id:'line-'+i,employee:names[i%3],workName:tasks[i%4],method:'percent',baseKopeks:200000,rate:30,amountKopeks:60000}
}));
state.legacyCounts={transactions:records.length};
state.transactions=[{id:'payment',at:time(0),account:'bank',direction:'in',amount:200000,kind:'payment',orderId:'order-0',
  description:'Оплата заказа №10501',category:'Оплата ремонта'},
  {id:'salary',at:time(0),account:'bank',direction:'out',amount:30000,kind:'salary',employee:names[0],
  category:'Зарплата',description:'Выплата мастеру',payrollAllocations:[{orderId:'order-0',lineId:'line-0',amount:30000}]}];
// Completion, issue and payout can fall on three separate Moscow days.
{
  const order={...state.orders[0],readyAt:'2026-12-20T20:59:59Z',issuedAt:'2026-12-20T21:00:00Z'};
  const transaction={...state.transactions[1],at:'2026-12-21T21:00:00Z'};
  const fixture={...state,orders:[order],transactions:[transaction]};
  const day=d=>payrollForPeriod(fixture,periodFor('custom',d,d));
  assert.deepEqual(day('2026-12-20').totals,{earned:60000,due:0,waiting:0,issued:0,paid:0});
  assert.deepEqual(day('2026-12-21').totals,{earned:0,due:30000,waiting:0,issued:60000,paid:0});
  assert.deepEqual(day('2026-12-22').totals,{earned:0,due:0,waiting:0,issued:0,paid:30000});
  assert.equal(day('2026-12-22').eligible.length,0);
  order.payroll={...order.payroll,updatedAt:'2026-12-21T21:00:00Z'};
  assert.equal(day('2026-12-21').totals.due,0);
  assert.equal(day('2026-12-22').totals.due,30000);
  order.priceConfirmed=false;
  assert.equal(day('2026-12-22').totals.due,0);
  assert.equal(day('2026-12-22').toCheck.length,1);
  const local={preferenceKey:'session-1'};
  payrollChange({id:'payroll-range',value:'all'},local);
  assert.equal(payrollRange(local).preset,'all');
  local.preferenceKey='session-2';
  assert.equal(payrollRange(local).preset,'today');
}
for(const role of ['manager','technician']){
  const employee=userSession({id:role,name:'Учебный сотрудник',role,scope:'all'},{masters:()=>[]});
  for(const path of ['/api/finance/history','/api/reports'])assert.throws(()=>checkRoute(employee,path));
  for(const type of ['finance.transfer','finance.reverse','finance.expense','finance.contribution','finance.opening','order.payroll','payroll.pay']){
    assert.throws(()=>checkCommand(employee,{type,payload:{orderId:'order-0'}}));
  }
  assert(!employee.permissions.some(name=>['finance','payroll','reports'].includes(name)));
}
// The setup shortcut must not grant administrative access. Preserve the existing
// settings permissions outside the shortcut, including those of administrators.
for(const restricted of [{...session,role:'admin'},{...session,permissions:['finance']},undefined]){
  assert.doesNotMatch(financeView(state,{session:restricted}),/data-action="cash-opening"/);
}
const errors=[];
if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-background-networking','--no-proxy-server']});
try {
  const page=await browser.newPage({locale:'ru-RU',timezoneId:'Europe/Moscow',viewport:{width:2560,height:1010},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.stack||err.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),q=url.searchParams;
    try{
      assert.equal(url.origin,origin);
      if(req.method()==='POST'){
        assert.equal(url.pathname,'/api/workspace');
        const body=req.postDataJSON();
        assert(['finance.transfer','finance.reverse','finance.expense','finance.contribution','finance.opening','order.payroll','payroll.pay'].includes(body.command.type));
        checkCommand(session,body.command);
        assert.equal(body.revision,revision);
        if(offlineOnce){offlineOnce=false;return route.abort('failed');}
        if(conflictOnce){
          conflictOnce=false;
          revision++;
          return route.fulfill({status:409,json:workspaceResponse({state,revision},session,false)});
        }
        if(body.command.type==='finance.transfer')transfers.push(body);
        await new Promise(resolve=>setTimeout(resolve,125)); // Hold the response through both clicks.
        if(rejectOnce){
          rejectOnce=false;
          return route.fulfill({status:422,json:{error:'Учебный отказ кассы'}});
        }
        try{
          state=executeCommand(state,body.command,'Учебный кассир',time(7-revision-1)).state;
        }catch(error){return route.fulfill({status:422,json:{error:error.message}});}
        revision++;
        return route.fulfill({json:workspaceResponse({state,revision},session,false)});
      }
      assert.equal(req.method(),'GET');
      if(url.pathname==='/api/workspace')return route.fulfill({json:workspaceResponse({state,revision},session,q.get('view')==='history')});
      if(url.pathname==='/api/staff')return route.fulfill({json:{users:[],employees:[],masters:[],history:[]}});
      if(url.pathname==='/api/staff/invitations')return route.fulfill({json:{invitations:[]}});
      if(url.pathname==='/api/suppliers/smart48/status')return route.fulfill({json:{connected:false}});
      if(url.pathname==='/api/finance/history')return route.fulfill({json:{records}});
      if(url.pathname==='/api/migration'){
        const entry=records.find(item=>item.id===q.get('id'));
        assert(entry);
        return route.fulfill({json:{record:{...entry,sourceFields:{Документ:entry.document}}}});
      }
      if(url.pathname==='/api/reports'){
        const period=periodFor(q.get('period'),q.get('from'),q.get('to'));
        return route.fulfill({json:{...summarizePeriods(state,records,period),period}});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({contentType:mime[path.split('.').at(-1)],body:await readFile(new URL('../public'+path,import.meta.url))});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  await page.goto(origin);
  const sizes=[[2560,1010],[3440,1440],[2048,808],[1366,768],[1920,1080],[1580,720],[1366,720],[1280,720],[1024,680],[768,960],[680,900],[640,900],[390,844],[320,640]];
  const click=selector=>page.locator(selector).first().click();
  const drawer=page.locator('#drawer[open]');
  const closeCard=async()=>{await page.keyboard.press('Escape');await drawer.waitFor({state:'detached'});};
  const capture=async name=>{
    if(output)await page.screenshot({path:join(output,name+'.png'),style:'#toasts {visibility:hidden}'});
  };
  const dimensions=[];
  for(const [tab,selector] of [['transactions','#transaction-list [data-action=archive-record]'],['cash','.cash-workspace .cash-actions'],['payroll','.payroll-employees tbody'],['reports','.report-table']]){
    await page.setViewportSize({width:2560,height:1010});
    await click(tab==='reports'?'nav [data-page=reports]':'nav [data-action=finance-section][data-tab='+tab+']:visible');
    if(tab==='reports')await page.selectOption('#report-range','all',{force:true});
    await page.waitForSelector(selector);await page.evaluate(()=>document.fonts.ready);
    if(tab==='payroll'){
      const payTotals=async()=> (await page.locator('.payroll-employees tfoot .money').allTextContents()).map(s=>s.replace(/\s+/g,''));
      const range=page.locator('#payroll-range');
      assert.equal(await range.inputValue(),'today');
      assert.equal(await page.locator('.payroll-employees tbody tr').count(),6);
      assert.deepEqual(await page.locator('.payroll-employees th').allTextContents(),['Сотрудник','Начислено','К выплате']);
      assert.deepEqual(await page.locator('.payroll-tabs button').allTextContents(),['Начисления','Статистика','Настройка периодов']);
      assert.equal(await page.locator('.salary-archive').count(),0);
      assert.match(await page.locator('.payroll-employees tbody tr').last().textContent(),/Мария Сидорова/);
      await click('#payroll-tab-settings');
      await page.selectOption('#payroll-preset','custom',{force:true});
      await page.fill('#payroll-from','2026-12-21');
      await page.fill('#payroll-to','2026-12-20');
      await click('[data-action=payroll-apply]');
      await page.waitForSelector('.payroll-period-editor [role=alert]');
      await page.fill('#payroll-to','2026-12-21');
      await page.locator('#payroll-to').blur();
      assert.equal(await page.locator('.payroll-period-editor [role=alert]').count(),0);
      assert.match(await page.locator('[data-range-preview]').textContent(),/21\.12\.2026/);
      await capture('payroll-settings');
      await click('[data-action=payroll-apply]');
      assert.deepEqual(await payTotals(),['600₽','300₽']);
      assert.equal(await page.locator('.payroll-pending tbody tr').count(),1);
      await page.setViewportSize({width:390,height:844});
      await capture('payroll-date-mobile');
      await page.setViewportSize({width:1366,height:768});
      await capture('payroll-date');
      await click('.payroll-employees [data-action=payroll-pay]');
      await page.waitForSelector('#payroll-payment-form');
      assert.equal(await page.locator('#payroll-payment-form [data-payroll-payment-line]').count(),1);
      assert.equal(await page.locator('#payroll-payment-form [data-payroll-payment-line]').inputValue(),'300');
      await closeCard();
      await click('#payroll-tab-statistics');
      assert.equal(await page.locator('.salary-archive').count(),0);
      assert.equal((await page.locator('.payroll-statistics tbody').first().locator('tr:last-child td:last-child').textContent()).replace(/\s+/g,''),'300₽');
      await page.reload();
      await click('nav [data-action=finance-section][data-tab=payroll]:visible');
      assert.equal(await range.inputValue(),'custom');
      assert.deepEqual(await payTotals(),['600₽','300₽']);
      await range.selectOption('all',{force:true});
      assert.deepEqual(await payTotals(),['5400₽','2700₽']);
      await page.fill('#main-search','Марков');
      await page.waitForSelector('.payroll-employees tbody tr:only-child');
      assert.deepEqual(await payTotals(),['1800₽','900₽']);
      await page.fill('#main-search','');
      await page.waitForSelector('.payroll-employees tbody tr:nth-child(6)');
    }
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{window.scrollTo(0,0); document.querySelectorAll('.table-scroll').forEach(el=>el.scrollTop=0);});
      const result=await page.evaluate(()=>{
        const view=document.querySelector('#workspace-view');
        const rect=el=>el.getBoundingClientRect();
        const over=[...view.querySelectorAll('.table-scroll,.stats-grid,.summary-row,.period-controls,.table-toolbar,.report-value,.adaptive-table td,.report-table td,.cash-balances,.cash-actions,.cash-account,#cash-panel,.cash-check,.cash-desk,.journal-period,.journal-filters,.payroll-summary,.salary-archive')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+1);
        if(view.querySelector('.cash-workspace')){
          const actions=[...view.querySelectorAll('.cash-actions .btn')].map(rect);
          const accounts=[...view.querySelectorAll('.cash-account')].map(rect);
          const desk=rect(view.querySelector('.cash-desk'));
          const controlGap=rect(view.querySelector('.cash-opening dt')).top-rect(view.querySelector('.cash-actions')).bottom;
          const aligned=[...view.querySelectorAll('.cash-account')].every(account=>{
            const name=rect(account.querySelector('dt')),sum=rect(account.querySelector('dd'));
            return Math.abs(name.top+name.height/2-sum.top-sum.height/2)<1;
          });
          return {shown:accounts.filter(r=>r.bottom<=innerHeight).length,firstY:Math.round(accounts[0].y),
            viewWidth:Math.round(rect(view).width),gap:Math.round(innerWidth-rect(view).right),
            page:document.documentElement.scrollWidth>innerWidth+1,clipped:over.map(el=>el.className),
            controls:actions.length===3&&actions.every(r=>r.top>=0&&r.bottom<=innerHeight&&r.height>=(innerWidth<=760?44:36)),
            desk:Math.round(desk.width),start:Math.round(rect(view.querySelector('h1')).left),aligned,controlGap:Math.round(controlGap),journal:!!view.querySelector('table,.ledger-recent,#transaction-list')};
        }
        const table=view.querySelector('.table-scroll'),rows=[...table.querySelectorAll('tbody tr')];
        const shown=rows.filter(el=>rect(el).top>=0&&rect(el).bottom<=Math.min(innerHeight,rect(table).bottom)+0.01);
        return {shown:shown.length,firstY:Math.round(rect(rows[0]).y),viewWidth:Math.round(rect(view).width),gap:Math.round(innerWidth-rect(view).right),
          page:document.documentElement.scrollWidth>innerWidth+1,clipped:[...new Set(over.map(el=>el.className+'+'+(el.scrollWidth-el.clientWidth)))].slice(0,5)};
      });
      if(tab==='transactions'){
        const order=await page.evaluate(()=>{
          const rect=q=>document.querySelector(q).getBoundingClientRect();
          return rect('.journal-period').bottom<=rect('.journal-filters').top
            &&rect('.journal-filters').bottom<=rect('#transaction-list').top
            &&document.querySelector('.journal-period').contains(document.querySelector('#finance-range'))
            &&document.querySelector('.journal-period').contains(document.querySelector('[data-metric=flow]'));
        });
        assert(order,'Journal sections at '+width);
      }
      if(tab==='payroll'){
        assert.equal(await page.locator('.payroll-layout .table-toolbar .muted').count(),0);
        assert.equal(await page.locator('.payroll-lines tbody tr').count(),9);
        assert.equal(await page.locator('.payroll-layout .table-scroll').evaluateAll(nodes=>nodes.some(n=>n.scrollHeight>n.clientHeight+1)),false);
      }
      if(tab==='cash'){
        assert.equal(result.journal,false);
        if(width>=1280)assert.equal(result.start,215);
        assert(result.desk<=1240);
        assert(result.aligned,'Account rows '+JSON.stringify({width,result}));
        assert(result.controlGap>0&&result.controlGap<=26,'Account reconciliation gap '+JSON.stringify({width,result}));
        assert.equal(result.shown,2);
        assert(result.controls,'Cash actions '+JSON.stringify({width,result}));
      }
      if(output&&[3440,2560,1280,1024,768,390,320].includes(width))await page.screenshot({path:join(output,tab+'-'+width+'.png')});
      dimensions.push({tab,width,...result});
      if(result.page||result.clipped.length||result.gap>40||[1280,2560,390].includes(width))console.log(tab,width,result);
    }
    await page.setViewportSize({width:390,height:844});
    if(tab==='transactions'){
      await click('tr[data-id=payment] .move-account');
      assert.match(await drawer.innerText(),/Возврат средств/);
      assert.equal(await drawer.locator('[data-action=finance-reverse]').count(),0);
      await click('#drawer [data-action=order]');
      await page.waitForSelector('.order-card');
      await closeCard();
      await page.locator('button.tx-open[data-id=row-0]').press('Enter');
      assert.match(await drawer.innerText(),/Архивная запись/);
      assert.equal(await drawer.locator('[data-action=finance-reverse]').count(),0);
      await capture('transaction-archive-390');
      await click('#drawer [data-action=archive-record]');
      await page.waitForSelector('#drawer-body[data-view=archive-record]');
      await closeCard();
      const totals=await page.locator('.journal-period .stat-value').allTextContents();
      const filters=page.locator('#journal-more'),button='label[for=toggle-journal]';
      assert.equal(await filters.isVisible(),false);
      await click(button);
      assert.equal(await filters.isVisible(),true);
      await page.selectOption('#finance-source','legacy',{force:true});
      await page.selectOption('#finance-direction','out',{force:true});
      assert.match(await page.locator('.transaction-count').innerText(),/Лайвсклад · Выбытия/);
      assert.equal(await page.locator('.selection-sums strong').count(),1);
      assert.deepEqual(await page.locator('.journal-period .stat-value').allTextContents(),totals);
      await click(button);
      const csv=page.waitForEvent('download');
      await click('[data-action=export-finance]');
      const file=await csv;
      const lines=(await readFile(await file.path(),'utf8')).split('\r\n').slice(1);
      const selected=records.filter(t=>t.signedKopeks<0&& !t.category.includes('Перемещение'));
      assert.equal(lines.length,selected.length);
      for(const [index,line] of lines.entries()){
        const t=selected[index];
        assert.deepEqual(line.split(';').slice(4,8),['"out"','"'+(-t.signedKopeks/100)+'"','"Лайвсклад"','"'+t.document+'"']);
      }
      const entry=page.locator('#transaction-list [data-action=archive-record]').nth(7);
      await entry.scrollIntoViewIfNeeded();
      const original=await entry.getAttribute('data-id');
      await entry.click();
      await page.waitForSelector('#drawer[open]');
      await page.keyboard.press('Escape');
      await page.waitForSelector('#drawer[open]',{state:'detached'});
      assert.equal(await entry.getAttribute('data-id'),original);
      assert.equal(await page.locator('#finance-source').inputValue(),'legacy');
      assert(await entry.evaluate(el=>el.getBoundingClientRect().top>=0&&el.getBoundingClientRect().bottom<=innerHeight));
      await click('#transaction-list [data-action=ledger-all]');
      assert.equal(await page.locator('#finance-source').inputValue(),'');
      assert.equal(await page.locator('#finance-direction').inputValue(),'');
      await page.selectOption('#finance-range','custom',{force:true});
      await page.fill('#finance-from','2026-12-01');await page.locator('#finance-from').blur();
      assert.equal(await page.locator('[data-action=export-finance]').isDisabled(),true);
      await page.fill('#finance-to','2026-12-21');await page.locator('#finance-to').blur();
      assert.equal(await page.locator('[data-action=export-finance]').isEnabled(),true);
      assert.match(await page.locator('#journal-period-label').textContent(),/декабря/);
      assert.equal(await page.locator('#transaction-list tbody tr').count(),22);
      for(const [width,height] of [[1280,720],[390,844],[320,640]]){
        await page.setViewportSize({width,height});
        await page.mouse.move(0,0);
        await page.evaluate(()=>window.scrollTo(0,0));
        assert.equal(await page.locator('.journal-period,.period-controls,.table-toolbar,.selection-sums,.journal-scroll').evaluateAll(nodes=>nodes.some(n=>n.scrollWidth>n.clientWidth+1)),false);
        assert(await page.locator('#transaction-list tbody tr').first().evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight+1));
        if(output)await page.screenshot({path:join(output,'journal-custom-'+width+'.png')});
      }
      await click('label[for=toggle-journal]');
      assert.equal(await page.locator('.selection-sums').isVisible(),true);
      await click('#transaction-list [data-action=ledger-all]');
    }
    if(tab==='payroll'){
      await click('#payroll-tab-statistics');
      await page.waitForSelector('.salary-archive tbody');
      assert.equal(await page.locator('.salary-archive tbody tr').count(),15);
      await capture('payroll-statistics-mobile');
      await click('#payroll-tab-accruals');
      await click('.payroll-detail summary');
      await click('.payroll-lines [data-action=order-payroll]');
      await page.waitForSelector('#payroll-form');
      await closeCard();
      await click('.payroll-employees [data-action=payroll-pay]');
      await page.waitForSelector('#payroll-payment-form');
      await closeCard();
    }
    if(tab==='reports'){
      assert.deepEqual(await page.locator('.report-table th:nth-last-child(-n+2)').allTextContents(),['Архив приход','Архив расход']);
      const row=page.locator('.report-table tbody tr').first();
      assert.equal(await row.locator('td:visible').count(),5);
      await row.locator('summary').click();
      assert.equal(await row.locator('td:visible').count(),12);
      assert.equal(await row.locator('td:nth-last-child(-n+2) button').count(),0);
    }
    await page.setViewportSize({width:1366,height:720});
    if(tab==='transactions'||tab==='reports'){
      const id=tab==='transactions'?'payments':'movement';
      await click('[data-metric='+id+']');
      await page.waitForSelector('.report-lines [data-action=order]');
      await click('.report-lines [data-action=order]');
      await page.waitForSelector('.order-card');
      await page.keyboard.press('Escape');
      await page.waitForSelector('#drawer[open]',{state:'detached'});
      if(tab==='reports')assert.equal(await page.locator('#report-range').inputValue(),'all');
    }
    if(tab==='payroll'){
      await click('#payroll-tab-statistics');
      await capture('payroll-statistics');
      await click('#payroll-tab-accruals');
      await click('.payroll-layout [data-action=payroll-pay]');
      await page.waitForSelector('#payroll-payment-form');
      await page.keyboard.press('Escape');
      await click('.payroll-detail summary');
      await click('.payroll-lines [data-action=order-payroll]');
      await page.waitForSelector('#payroll-form');
      await page.keyboard.press('Escape');
    }
  }
  // No server. Send the actual UI command to the domain module over a synthetic route.
  const cashPage='nav [data-action=finance-section][data-tab=cash]:visible';
  const resetWidth=()=>page.setViewportSize({width:1280,height:720});
  await resetWidth();
  await click(cashPage);
  const balances=()=>Promise.all(['.cash-total dd','#balance-cash','#balance-bank'].map(async selector=>
    (await page.locator(selector).textContent()).replace(/\s+/g,'')));
  assert.deepEqual(await balances(),['1700₽','0₽','1700₽']);
  assert.match(await page.locator('#cash-heading').innerText(),/^Касса/);
  assert.equal(await page.locator('.cash-select[aria-pressed=true]').getAttribute('data-account'),'cash');
  const form=page.locator('#finance-transfer-form'),send=page.locator('[form=finance-transfer-form][type=submit]');
  const fields=async()=>form.evaluate(el=>[el.elements.from.value,el.elements.to.value]);
  const choose=async(index,text)=>{
    await form.locator('.choice-trigger').nth(index).click();
    await page.locator('.choice-menu [role=option]').filter({hasText:text}).click();
  };
  const submitTwice=()=>send.evaluate(button=>{button.click();button.click();});
  const amount=form.locator('input[name=amount]');
  await page.locator('.cash-select[data-account=bank]').press('Enter');
  assert.equal(await page.locator('.cash-select[aria-pressed=true]').getAttribute('data-account'),'bank');
  assert.equal(await page.locator('.cash-select:focus').getAttribute('data-account'),'bank');
  if(output)await page.screenshot({path:join(output,'cash-bank-1280.png')});
  for(const kind of ['expense','contribution']){
    await click('.cash-actions [data-action=finance-'+kind+']');
    assert.equal(await page.inputValue('#finance-'+kind+'-form [name=account]'),'bank');
    await page.keyboard.press('Escape');
  }
  await click('[data-action=cash-opening]');
  await page.waitForSelector('#settings-panel-launch:visible #opening-balance-form');
  assert.equal(await page.inputValue('#opening-balance-form [name=account]'),'bank');
  assert.equal(await page.inputValue('#opening-balance-form [name=amount]'),'');
  await click(cashPage);
  await click('.cash-select[data-account=bank]');
  await click('.cash-actions [data-action=finance-transfer]');
  assert.deepEqual(await fields(),['bank','cash']);
  await choose(0,'Наличные');
  assert.deepEqual(await fields(),['cash','bank']);
  await choose(0,'Счёт / карта');
  assert.deepEqual(await fields(),['bank','cash']);
  await amount.fill('0');
  await send.click();
  assert.equal(transfers.length,0);
  await amount.fill('735.25');
  if(output)await page.screenshot({path:join(output,'transfer-1280.png')});
  await submitTwice();
  await page.getByText('Учебный отказ кассы').waitFor();
  assert.equal(transfers.length,1);
  assert.deepEqual(await balances(),['1700₽','0₽','1700₽']);
  assert.equal(await amount.inputValue(),'735.25');
  await submitTwice();
  await form.waitFor({state:'hidden'});
  assert.equal(transfers.length,2);
  assert.deepEqual(await balances(),['1700₽','735,25₽','964,75₽']);
  assert.deepEqual(transfers[1].command.payload,{from:'bank',to:'cash',amount:73525});
  assert.equal(await page.locator('.cash-workspace table').count(),0);
  assert.deepEqual((await page.locator('.cash-check dd').allTextContents()).slice(1).map(s=>s.replace(/\s+/g,'')),['2000₽','1035,25₽']);
  await click('.cash-reconcile summary');
  assert.ok(await page.locator('.cash-turnover').isVisible());
  assert.equal(await page.locator('.cash-select[aria-pressed=true]').getAttribute('data-account'),'bank');
  await click('.cash-workspace [data-action=ledger-all]');
  assert.equal(await page.locator('#transaction-list .move-doc').filter({hasText:'Счёт / карта → Наличные'}).count(),2);
  await click(cashPage);
  await page.setViewportSize({width:390,height:844});
  await click('.cash-select[data-account=cash]');
  await click('.cash-actions [data-action=finance-transfer]');
  assert.deepEqual(await fields(),['cash','bank']);
  await choose(1,'Наличные');
  assert.deepEqual(await fields(),['bank','cash']);
  await choose(1,'Счёт / карта');
  assert.deepEqual(await fields(),['cash','bank']);
  await amount.fill('735.25');
  if(output)await page.screenshot({path:join(output,'transfer-390.png')});
  await submitTwice();
  await form.waitFor({state:'hidden'});
  assert.equal(transfers.length,3);
  assert.deepEqual(await balances(),['1700₽','0₽','1700₽']);
  assert.equal(state.transactions.filter(t=>t.kind==='transfer').length,4);
  await click('.cash-workspace [data-action=ledger-all]');
  await page.waitForSelector('.journal-scroll');
  await click('label[for=toggle-journal]');
  await page.selectOption('#finance-source','current',{force:true});
  await page.selectOption('#finance-direction','transfer',{force:true});
  assert.equal(await page.locator('.journal-scroll tbody tr').count(),4);
  assert.equal(await page.locator('.journal-scroll .move-doc').filter({hasText:'Наличные → Счёт / карта'}).count(),2);
  assert.deepEqual((await page.locator('.journal-scroll .money:not(th)').allTextContents()).map(s=>s.replace(/\s+/g,'')).sort(),['+735,25₽','+735,25₽','−735,25₽','−735,25₽']);
  assert.deepEqual((await page.locator('.selection-sums b').allTextContents()).map(s=>s.replace(/\s+/g,'')),['1470,50₽','1470,50₽']);
  assert.equal((await page.locator('[data-metric=flow]').textContent()).replace(/\s+/g,''),'1700₽');
  if(output)await page.screenshot({path:join(output,'transfer-journal-390.png'),style:'#toasts {visibility:hidden}'});
  await resetWidth();
  await click(cashPage);
  const post=async id=>{await click('[type=submit][form='+id+']'); await page.locator('#'+id).waitFor({state:'hidden'});};
  await click('.cash-actions [data-action=finance-expense]');
  await page.fill('#finance-expense-form [name=amount]','100');
  await page.fill('#finance-expense-form [name=description]','Материалы для пайки');
  await click('[form=finance-expense-form][type=submit]');
  await page.getByText(/недостаточно денег/).waitFor();
  assert.deepEqual(await balances(),['1700₽','0₽','1700₽']);
  await page.selectOption('#finance-expense-form [name=account]','bank',{force:true});
  await post('finance-expense-form');
  assert.deepEqual(await balances(),['1600₽','0₽','1600₽']);
  const expense=state.transactions[0];
  assert.equal(expense.kind,'expense');
  await click('.cash-workspace [data-action=ledger-all]');
  const reverse='[data-action=finance-reverse][data-id="'+expense.id+'"]';
  await page.locator('button.tx-open[data-id="'+expense.id+'"]').press('Enter');
  assert.match(await drawer.innerText(),/Материалы для пайки/);
  await capture('transaction-expense-1280');
  await drawer.locator(reverse).press('Enter');
  assert.equal(await page.locator('input[name=reason]:focus').count(),1);
  assert.equal((await drawer.locator('.tx-changes dd').textContent()).replace(/\s+/g,''),'1600₽→1700₽');
  await closeCard();
  assert.equal(state.transactions[0].id,expense.id);
  await click(reverse);
  await page.fill('#finance-reverse-form [name=reason]','   ');
  assert.equal(await page.locator('#finance-reverse-form').evaluate(form=>form.checkValidity()),false);
  await page.fill('#finance-reverse-form [name=reason]','Учебная отмена');
  await page.press('#finance-reverse-form [name=reason]','Enter');
  assert.equal(await page.locator('[form=finance-reverse-form]:focus').count(),1);
  const oldRevision=revision;
  conflictOnce=true;
  await click('[type=submit][form=finance-reverse-form]');
  await page.waitForFunction(()=>document.querySelector('#finance-reverse-form [name=reason]')?.value==='');
  assert.equal(revision,oldRevision+1);
  assert.equal(state.transactions[0].reversedAt,undefined);
  await page.fill('#finance-reverse-form [name=reason]','Учебная отмена');
  await capture('transaction-reversal-1280');
  await post('finance-reverse-form');
  assert.equal(await page.locator(reverse).count(),0);
  await click('tr[data-id="'+expense.id+'"] .move-account');
  await click('#drawer [data-action=transaction-detail]');
  assert.match(await drawer.innerText(),/Учебная отмена/);
  await closeCard();
  assert.throws(()=>executeCommand(state,{type:'finance.reverse',payload:{transactionId:expense.id,reason:'Дубль'}}),/сторнирована/);
  await click(cashPage);
  assert.deepEqual(await balances(),['1700₽','0₽','1700₽']);
  await click('.cash-actions [data-action=finance-contribution]');
  await page.fill('#finance-contribution-form [name=amount]','100');
  await page.fill('#finance-contribution-form [name=description]','Размен');
  await post('finance-contribution-form');
  assert.deepEqual(await balances(),['1800₽','100₽','1700₽']);
  await click('nav [data-action=finance-section][data-tab=payroll]:visible');
  await click('.payroll-layout [data-action=payroll-pay]');
  const payment=page.locator('#payroll-payment-form');
  assert.equal(await payment.locator('[data-payroll-payment-line]').count(),2);
  await payment.locator('[data-payroll-payment-line]').nth(0).fill('100');
  await payment.locator('[data-payroll-payment-line]').nth(1).fill('0');
  await post('payroll-payment-form');
  assert.equal(state.transactions[0].kind,'salary');
  assert.equal(state.transactions[0].amount,10000);
  assert.equal((await page.locator('.payroll-employees tfoot td:last-child').innerText()).replace(/\s+/g,''),'2600₽');
  await click('.payroll-pending [data-action=order-payroll]');
  await page.fill('[data-payroll-field=rate]','35');
  assert.equal((await page.locator('[data-payroll-preview]').innerText()).replace(/\s+/g,''),'700₽');
  await post('payroll-form');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.payroll-pending').count(),0);
  assert.equal((await page.locator('.payroll-employees tfoot td:last-child').innerText()).replace(/\s+/g,''),'2600₽');
  await click(cashPage);
  assert.deepEqual(await balances(),['1700₽','0₽','1700₽']);
  assert.equal(await page.locator('.cash-total dt').innerText(),'Всего денег до сверки');
  // Setting an opening once, including zero, does not alter historical movements.
  for(const [key,value] of [['cash','0'],['bank','1236267.89']]){
    await click('.cash-select[data-account='+key+']');
    await click('[data-action=cash-opening]');
    const setup=page.locator('#settings-panel-launch #opening-balance-form');
    assert.equal(await setup.locator('[name=account]').inputValue(),key);
    assert.equal(await setup.locator('[name=amount]').inputValue(),'');
    if(key==='cash'){
      for(const [failure,expected] of [['reject',/Учебный отказ кассы/],['offline',/проверьте остаток выбранной кассы/i],['conflict',/Данные изменились у другого сотрудника/]]){
        rejectOnce=failure==='reject';
        offlineOnce=failure==='offline';
        conflictOnce=failure==='conflict';
        await setup.locator('[name=amount]').fill(value);
        await setup.locator('[type=submit]').click();
        await setup.locator('#opening-error').filter({hasText:expected}).waitFor({state:'visible'});
        assert.ok(!state.openingBalances?.cash);
      }
      assert.equal(await setup.locator('[name=amount]').inputValue(),'');
      await setup.locator('[name=account]').selectOption(key);
    }
    await setup.locator('[name=amount]').fill(value);
    const saved=page.waitForResponse(response=>response.request().method()==='POST'&&new URL(response.url()).pathname==='/api/workspace');
    await setup.locator('[type=submit]').click();
    assert.equal((await saved).status(),200);
    await click(cashPage);
    await click('.cash-select[data-account='+key+']');
    assert.equal(await page.locator('[data-action=cash-opening]').count(),0);
    const recorded=(await saved).request().postDataJSON().command.payload;
    assert.equal(recorded.currentAmount,Math.round(Number(value)*100));
    assert.equal(recorded.amount,key==='cash'?0:123456789);
    assert.equal(state.openingBalances[key].amount,recorded.amount);
    assert.equal(await page.locator('.cash-opening small').count(),1);
    assert.throws(()=>executeCommand(state,{type:'finance.opening',payload:{account:key,amount:0}}),/уже сохранён/);
  }
  assert.equal(await page.locator('.cash-total dt').innerText(),'Всего денег');
  assert.deepEqual(await balances(),['1236267,89₽','0₽','1236267,89₽']);
  assert.deepEqual((await page.locator('.cash-check dd').allTextContents()).map(s=>s.replace(/\s+/g,'')),
    ['1234567,89₽','2835,25₽','1135,25₽']);
  assert.equal((await page.locator('.cash-account:has([aria-pressed=true]) dd').innerText()).replace(/\s+/g,''),'1236267,89₽');
  for(const [width,height] of [[1280,720],[390,844],[320,640]]){
    await page.setViewportSize({width,height});
    assert.equal(await page.locator('.cash-desk, .cash-check, .cash-account').evaluateAll(nodes=>nodes.some(n=>n.scrollWidth>n.clientWidth+1)),false);
    if(output)await page.screenshot({path:join(output,'cash-opening-'+width+'.png'),style:'#toasts{visibility:hidden}'});
  }
  // A single visible side is sufficient to cancel a transfer, independently of filters.
  await page.setViewportSize({width:390,height:844});
  await click('.cash-workspace [data-action=ledger-all]');
  await click('label[for=toggle-journal]');
  await page.selectOption('#finance-source','current',{force:true});
  await page.selectOption('#finance-account','cash',{force:true});
  await page.selectOption('#finance-direction','transfer',{force:true});
  await click('label[for=toggle-journal]');
  const previous=state.transactions.filter(t=>t.kind==='transfer');
  const debit=previous.find(t=>t.direction==='out'&&t.account==='cash');
  const credit=previous.find(t=>t.direction==='in'&&t.account==='cash');
  assert.equal(await page.locator('.journal-scroll tbody tr').count(),2);
  const selectLine=id=>click('tr[data-id="'+id+'"] .move-account');
  await selectLine(credit.id);
  await click('#drawer [data-action=finance-reverse]');
  assert.match(await drawer.innerText(),/не хватает/);
  assert.equal(await drawer.locator('button[type=submit]').count(),0);
  await closeCard();
  await selectLine(debit.id);
  await click('#drawer [data-action=finance-reverse]');
  const changed=await drawer.locator('.tx-changes dd').allTextContents();
  assert.deepEqual(changed.map(s=>s.replace(/\s+/g,'')),['1236267,89₽→1235532,64₽','0₽→735,25₽']);
  await page.fill('#finance-reverse-form [name=reason]','Ошибочный перевод');
  await capture('transaction-transfer-390');
  await page.setViewportSize({width:320,height:640});
  assert.equal(await drawer.locator('.drawer-content,.drawer-footer,.transaction-info').evaluateAll(nodes=>nodes.some(n=>n.scrollWidth>n.clientWidth+1)),false);
  await capture('transaction-transfer-320');
  const beforeRevision=revision;
  await drawer.locator('button[form=finance-reverse-form]').evaluate(button=>{button.click();button.click();});
  await drawer.waitFor({state:'detached'});
  assert.equal(revision,beforeRevision+1);
  assert.equal(state.transactions.filter(t=>t.reversesId&&t.kind==='transfer').length,2);
  assert.equal(await page.locator('#finance-account').inputValue(),'cash');
  assert.equal(await page.locator('.journal-scroll tbody tr').count(),3);
  assert.equal(await page.locator('.journal-scroll [data-action=finance-reverse]').count(),1);
  await resetWidth();
  await click(cashPage);
  assert.deepEqual(await balances(),['1236267,89₽','735,25₽','1235532,64₽']);
  // Pending repairs stay visible when there are no confirmed wages.
  const sourceOrders=state.orders;
  state=emptyState();
  state.orders=Array.from({length:13},(_,i)=>({...sourceOrders[i%10],number:11001+i,id:'pending-'+i,
    status:'ready',issuedAt:undefined,payroll:undefined}));
  revision++;
  await resetWidth();
  await page.reload();
  await click('nav [data-action=finance-section][data-tab=payroll]:visible');
  await page.waitForSelector('.payroll-pending tbody');
  assert.equal(await page.locator('.payroll-pending tbody tr').count(),13);
  assert.match(await page.locator('.payroll-pending .panel-heading').textContent(),/13 заказов/);
  assert.doesNotMatch(await page.locator('.payroll-layout').textContent(),/Работ в расчёте/);
  assert.equal(await page.locator('.payroll-layout [data-action=payroll-pay].primary').count(),0);
  for(const [width,height] of [[1280,720],[2560,1010],[390,844]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>window.scrollTo(0,0));
    const nested=await page.locator('.payroll-pending .table-scroll').evaluate(n=>n.scrollHeight>n.clientHeight+1);
    assert.equal(nested,false,'Nested payroll scroll at '+width);
    if(output)await page.screenshot({path:join(output,'payroll-pending-'+width+'.png')});
    await page.locator('.payroll-pending tbody tr').last().scrollIntoViewIfNeeded();
    assert.equal(await page.locator('.payroll-pending .table-scroll').evaluate(n=>n.scrollTop),0);
    assert(await page.locator('.payroll-pending tbody tr').last().evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight+1));
  }
  if(output)await writeFile(join(output,'measurements.json'),JSON.stringify(dimensions,null,2));
  assert.deepEqual(errors,[]);
  assert.deepEqual(dimensions.filter(row=>row.gap>40||row.page||row.clipped.length),[]);
  const targets={transactions:[8,3],payroll:[6,1],reports:[5,2],cash:[2,2]};
  for(const row of dimensions.filter(row=>[1280,390].includes(row.width))){
    assert(row.shown>=targets[row.tab][row.width===1280?0:1],'Too few readable rows '+JSON.stringify(row));
  }
  console.log('Finance layout OK: '+dimensions.length+' views, CSV, drilldown, access, transfers, expenses, reversals, payroll and supporting documents.');
}finally{await browser.close()}
