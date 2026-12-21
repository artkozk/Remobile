// Isolated browser. Synthetic history only, all requests intercepted. Transfers execute in memory.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse,checkRoute,checkCommand} from '../server/self-host/access.mjs';
import {summarizePeriods,periodFor} from '../public/remobile/report-data.js';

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
let state=emptyState(),revision=7;
const transfers=[];let rejectOnce=true;
state.orders=Array.from({length:10},(_,i)=>({
  id:'order-'+i,number:10501+i,customer:'Учебный клиент',device:devices[i%4],workName:tasks[i%4],
  master:names[i%3],parts:[],workLines:[],notes:[],laborKopeks:200000,agreedKopeks:200000,priceConfirmed:true,
  status:i>4?'ready':'issued',createdAt:time(i*28+1),issuedAt:i>4?undefined:time(i*28),
  payroll:i===9?undefined:{id:'line-'+i,employee:names[i%3],workName:tasks[i%4],method:'percent',baseKopeks:200000,rate:30,amountKopeks:60000}
}));
state.legacyCounts={transactions:records.length};
state.transactions=[{id:'payment',at:time(0),account:'bank',direction:'in',amount:200000,kind:'payment',orderId:'order-0',
  description:'Оплата заказа №10501',category:'Оплата ремонта'},
  {id:'salary',at:time(0),account:'bank',direction:'out',amount:30000,kind:'salary',employee:names[0],
  category:'Зарплата',description:'Выплата мастеру',payrollAllocations:[{orderId:'order-0',lineId:'line-0',amount:30000}]}];
for(const role of ['manager','technician']){
  const employee=userSession({id:role,name:'Учебный сотрудник',role,scope:'all'},{masters:()=>[]});
  for(const path of ['/api/finance/history','/api/reports'])assert.throws(()=>checkRoute(employee,path));
  for(const type of ['finance.transfer','finance.reverse','finance.expense','finance.contribution','order.payroll','payroll.pay']){
    assert.throws(()=>checkCommand(employee,{type,payload:{orderId:'order-0'}}));
  }
  assert(!employee.permissions.some(name=>['finance','payroll','reports'].includes(name)));
}
const errors=[];
if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--disable-background-networking','--no-proxy-server']});
try {
  const page=await browser.newPage({locale:'ru-RU',timezoneId:'Europe/Moscow',viewport:{width:2560,height:1010},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),q=url.searchParams;
    try{
      assert.equal(url.origin,origin);
      if(req.method()==='POST'){
        assert.equal(url.pathname,'/api/workspace');
        const body=req.postDataJSON();
        assert(['finance.transfer','finance.reverse','finance.expense','finance.contribution','order.payroll','payroll.pay'].includes(body.command.type));
        checkCommand(session,body.command);
        assert.equal(body.revision,revision);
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
  const dimensions=[];
  for(const [tab,selector] of [['transactions','#transaction-list [data-action=archive-record]'],['cash','.ledger-recent tbody'],['payroll','.salary-archive tbody'],['reports','.report-table']]){
    await page.setViewportSize({width:2560,height:1010});
    await click(tab==='reports'?'nav [data-page=reports]':'nav [data-action=finance-section][data-tab='+tab+']:visible');
    if(tab==='reports')await page.selectOption('#report-range','all',{force:true});
    await page.waitForSelector(selector);await page.evaluate(()=>document.fonts.ready);
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{window.scrollTo(0,0); document.querySelectorAll('.table-scroll').forEach(el=>el.scrollTop=0);});
      const result=await page.evaluate(()=>{
        const view=document.querySelector('#workspace-view');
        const rect=el=>el.getBoundingClientRect();
        const over=[...view.querySelectorAll('.table-scroll,.stats-grid,.summary-row,.period-controls,.table-toolbar,.report-value,.adaptive-table td,.report-table td,.cash-balances,.journal-filters,.payroll-summary,.salary-archive')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+1);
        const table=view.querySelector('.table-scroll'),rows=[...table.querySelectorAll('tbody tr')];
        const shown=rows.filter(el=>rect(el).top>=0&&rect(el).bottom<=Math.min(innerHeight,rect(table).bottom)+0.01);
        return {shown:shown.length,firstY:Math.round(rect(rows[0]).y),viewWidth:Math.round(rect(view).width),gap:Math.round(innerWidth-rect(view).right),
          page:document.documentElement.scrollWidth>innerWidth+1,clipped:[...new Set(over.map(el=>el.className+'+'+(el.scrollWidth-el.clientWidth)))].slice(0,5)};
      });
      if(output&&[2560,1280,1024,768,390,320].includes(width))await page.screenshot({path:join(output,tab+'-'+width+'.png')});
      dimensions.push({tab,width,...result});
      if(result.page||result.clipped.length||result.gap>40||[1280,2560,390].includes(width))console.log(tab,width,result);
    }
    await page.setViewportSize({width:390,height:844});
    if(tab==='transactions'){
      const filters=page.locator('#journal-more'),button='label[for=toggle-journal]';
      assert.equal(await filters.isVisible(),false);
      await click(button);
      assert.equal(await filters.isVisible(),true);
      await page.selectOption('#finance-source','legacy',{force:true});
      await page.selectOption('#finance-direction','out',{force:true});
      assert.match(await page.locator('.transaction-count').innerText(),/Лайвсклад · Выбытия/);
      assert.equal(await page.locator('.selection-sums strong').count(),1);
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
    }
    if(tab==='payroll'){
      await click('.payroll-totals-toggle summary');
      assert.equal(await page.locator('.payroll-summary .summary-row:visible').count(),5);
      await click('.payroll-totals-toggle summary');
      await click('.payroll-lines [data-action=order-payroll]');
      await page.waitForSelector('#payroll-form');
      await page.keyboard.press('Escape');
      await click('.employee-dues summary');
      await click('.employee-dues [data-action=payroll-pay]');
      await page.waitForSelector('#payroll-payment-form');
      await page.keyboard.press('Escape');
      await click('.employee-dues summary');
    }
    if(tab==='reports'){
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
      await click('.payroll-layout [data-action=payroll-pay]');
      await page.waitForSelector('#payroll-payment-form');
      await page.keyboard.press('Escape');
      await click('[data-action=order-payroll]');
      await page.waitForSelector('#payroll-form');
      await page.keyboard.press('Escape');
    }
  }
  // No server. Send the actual UI command to the domain module over a synthetic route.
  const cashPage='nav [data-action=finance-section][data-tab=cash]:visible';
  const resetWidth=()=>page.setViewportSize({width:1280,height:720});
  await resetWidth();
  await click(cashPage);
  const balances=async()=> (await page.locator('.cash-balances dd').allTextContents()).map(s=>s.replace(/\s+/g,''));
  assert.deepEqual(await balances(),['1700₽','0₽','1700₽']);
  const form=page.locator('#finance-transfer-form'),send=page.locator('[form=finance-transfer-form][type=submit]');
  const fields=async()=>form.evaluate(el=>[el.elements.from.value,el.elements.to.value]);
  const choose=async(index,text)=>{
    await form.locator('.choice-trigger').nth(index).click();
    await page.locator('.choice-menu [role=option]').filter({hasText:text}).click();
  };
  const submitTwice=()=>send.evaluate(button=>{button.click();button.click();});
  const amount=form.locator('input[name=amount]');
  await click('.cash-actions [data-action=finance-transfer]');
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
  assert.equal(await page.locator('.ledger-recent .move-doc').filter({hasText:'Счёт / карта → Наличные'}).count(),2);
  await page.setViewportSize({width:390,height:844});
  await click('.cash-actions [data-action=finance-transfer]');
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
  await click(reverse);
  await page.fill('#finance-reverse-form [name=reason]','Учебная отмена');
  await post('finance-reverse-form');
  assert.equal(await page.locator(reverse).count(),0);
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
  assert.equal((await page.locator('.payroll-summary .total strong').innerText()).replace(/\s+/g,''),'2600₽');
  await click('.payroll-pending [data-action=order-payroll]');
  await page.fill('[data-payroll-field=rate]','35');
  assert.equal((await page.locator('[data-payroll-preview]').innerText()).replace(/\s+/g,''),'700₽');
  await post('payroll-form');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.payroll-pending').count(),0);
  assert.equal((await page.locator('.payroll-summary .total strong').innerText()).replace(/\s+/g,''),'2600₽');
  await click(cashPage);
  assert.deepEqual(await balances(),['1700₽','0₽','1700₽']);
  if(output)await writeFile(join(output,'measurements.json'),JSON.stringify(dimensions,null,2));
  assert.deepEqual(errors,[]);
  assert.deepEqual(dimensions.filter(row=>row.gap>40||row.page||row.clipped.length),[]);
  const targets={transactions:[8,3],payroll:[6,1],reports:[5,2],cash:[6,3]};
  for(const row of dimensions.filter(row=>[1280,390].includes(row.width))){
    assert(row.shown>=targets[row.tab][row.width===1280?0:1],'Too few readable rows '+JSON.stringify(row));
  }
  console.log('Finance layout OK: '+dimensions.length+' views, CSV, drilldown, access, transfers, expenses, reversals, payroll and supporting documents.');
}finally{await browser.close()}
