// Private browser with intercepted fixtures. Never point this check at an operator session.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';

const origin='https://tools.invalid',directory=process.env.TOOLS_LAYOUT_DIR;
const state=emptyState();
const staffSession=role=>userSession({id:role,name:'Учебный сотрудник',role,scope:'all'},{masters:()=>[]});
let session=staffSession('owner'),archiveMode='ok';
const at='2026-12-21T11:50:00Z';
state.settings={...state.settings,name:'Сервис',city:'Липецк',address:'ул. Учебная, д. 4',phone:'+7 000 000-00-00',
  employees:['Мастер 1','Мастер 2'],warrantyTerms:'Срок гарантии указан для каждой работы.',intakeTerms:'Проверьте комплектацию перед подписанием.'};
state.legacyCounts={orders:3206,transactions:7501,stock:624};
state.activity=['Принята оплата','Устройство выдано клиенту','Создан заказ','Запчасть добавлена в заказ','Изменён статус ремонта','Указан мастер','Принято устройство в ремонт'].map((message,i)=>({at,actor:'Учебный сотрудник',message,id:'act'+i}));
const users=['owner','manager','technician','admin'].map((role,i)=>({id:role,username:'user'+i+'@example.invalid',name:['Анна Примерова','Илья Примеров','Учебный мастер с длинным именем','Ольга Примерова'][i],role,scope:'own',sessions:i,enabled:i!==3}));
const history=Array.from({length:5},(_,i)=>({actor:'Анна Примерова',at,action:['register','disable','revoke','update','create'][i],username:users[2].username,role:'technician',scope:'own'}));
const invitations=[{id:'sample',name:'Тестовый сотрудник',role:'technician',scope:'own',expiresAt:at}];
const errors=[],calls=[],measured=[];
let simulateConflict=true;
let completePost;
const savedResponse=new Promise(resolve=>{completePost=resolve;});
const mime={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1366,height:768}});
  page.setDefaultTimeout(3800);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),p=url.pathname;
    try{
      assert.equal(url.origin,origin);
      if(p==='/api/transfer/preview'&&req.method()==='POST'){
        calls.push(p);
        return route.fulfill({json:{count:2,duplicates:1,inserted:1,errors:0,issues:[{line:3,message:'Совпадение по телефону'}],examples:[{line:2,label:'Тестовый клиент'}],ticket:'mock-only'}});
      }
      if(p==='/api/workspace'&&req.method()==='POST'){
        const {command}=req.postDataJSON();
        assert.equal(command.type,'settings.save');
        if(simulateConflict){
          simulateConflict=false;
          state.settings.city='Новый город';
          state.settings.name='Другая правка';
          return route.fulfill({status:409,json:workspaceResponse({state:structuredClone(state),revision:2},session,false)});
        }
        calls.push(command.type);
        await savedResponse;
        Object.assign(state,executeCommand(state,command,'Учебный сотрудник',at).state);
        return route.fulfill({json:workspaceResponse({state:structuredClone(state),revision:2},session,false)});
      }
      assert.equal(req.method(),'GET');
      if(p==='/api/workspace')return route.fulfill({json:workspaceResponse({state:structuredClone(state),revision:1},session,url.searchParams.get('view')==='history')});
      if(p==='/api/staff')return route.fulfill({json:{users,history}});
      if(p==='/api/staff/invitations')return route.fulfill({json:{invitations}});
      if(p==='/api/suppliers/smart48/status')return route.fulfill({json:{status:'verified',lastSuccessAt:at,checkedAt:at,channel:'public'}});
      if(p==='/api/migration'){
        if(archiveMode==='error')return route.fulfill({status:503,json:{error:'Временная ошибка'}});
        if(archiveMode==='empty')return route.fulfill({json:{records:[],total:0}});
        const kind=url.searchParams.get('kind')||'transactions';
        const records=Array.from({length:9},(_,i)=>({id:'a'+i,createdAt:at,at,externalId:'A-00000'+i,location:'Основное отделение',
          ...(kind==='stock'?{name:'Дисплей для iPhone 13 Pro Max в сборе с тачскрином',model:'iPhone 13 Pro Max',quantity:3,unitCost:50000}:
            kind==='orders'?{createdAt:i?'2026-03-19T13:40:00Z':'2025-01-03T11:50:00Z',customer:'Тестовый клиент',number:'А-00300'+i,device:'Samsung Galaxy A52',phone:'+7 000 000-00-00',agreedKopeks:349900}:
            {category:i%2?'Оплата за заказ':'Комиссия банка',document:'А-000'+i,description:i%2?'Оплата ремонта':'Эквайринг',method:'Счёт / карта',signedKopeks:i%2?12456089:-12345})}));
        if(url.searchParams.has('id'))return route.fulfill({json:{record:{...records[0],sourceFields:{'Данные':'Учебная запись','Артикул':'abc'.repeat(60)}}}});
        return route.fulfill({json:url.searchParams.get('q')?{records:[],total:0}:{records,total:records.length}});
      }
      const path=p==='/'?'/remobile/index.html':p;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push([p,error.message]);return route.abort();}
  });
  const click=selector=>page.locator(selector).click();
  const tab=key=>click('[data-settings-tab='+key+']');
  const focused=async selector=>assert.equal(await page.locator(selector).evaluate(node=>node===document.activeElement),true,selector);
  async function measure(name){
    if(directory)await mkdir(directory,{recursive:true});
    for(const [width,height] of [[2560,1010],[1280,720],[1366,650],[1366,768],[1920,1080],[3440,1440],[820,960],[768,1024],[390,844],[360,800],[320,640]]){
      await page.setViewportSize({width,height});
      const result=await page.evaluate(()=>{
        const view=document.querySelector('#workspace-view');
        const container=document.querySelector('#drawer[open],#settings-sample[open]')||view;
        const wide=[];
        for(const node of container.querySelectorAll('button,h1,h2,input,textarea,.field,.form-grid,.table-scroll,.staff-row,.legacy-fields,.timeline-item,.choice-trigger,.drawer-content,.settings-tabs,.archive-toolbar,.transfer-toolbar,.settings-footer')){
          if(node.matches('input,textarea')||!node.clientWidth)continue;
          if(node.scrollWidth>node.clientWidth+1||node.getBoundingClientRect().right>innerWidth+1)wide.push(node.id||node.className||node.tagName);
        }
        for(const node of container.querySelectorAll('.sample-paper,.sample-controls,.receipt,.receipt-table')){
          if(node.clientWidth&&node.scrollWidth>node.clientWidth+1)wide.push(node.className);
        }
        if(container.id==='settings-sample'&&container.getBoundingClientRect().right>document.documentElement.clientWidth+1)wide.push('settings-sample');
        if(container.id==='settings-sample'&&innerWidth<=390){
          const close=container.querySelector('[data-close-sample]').getBoundingClientRect();
          const first=container.querySelector('[data-sample]').getBoundingClientRect();
          if(Math.abs(close.y-first.y)>1||close.x<first.right)wide.push('sample-close');
        }
        const outer=document.documentElement.scrollWidth>innerWidth;
        const content=view.getBoundingClientRect();
        const gap=Math.max(0,...[...view.querySelectorAll('.page-heading,.management-settings [role=tabpanel]:not([hidden]),#archive-results')].map(n=>{
          const box=n.getBoundingClientRect();
          return Math.max(Math.abs(box.right-content.right),Math.abs(box.left-content.left));
        }));
        const tiny=[...container.querySelectorAll('button:not([hidden]),input:not(.sr-only),.file-picker .btn')].filter(n=>innerWidth<=390&&n.clientWidth&&Math.min(n.getBoundingClientRect().height,n.getBoundingClientRect().width)<44).map(n=>n.className||n.id||n.tagName);
        const save=view.querySelector('#settings-form button[type=submit]')?.getBoundingClientRect().bottom;
        return {outer,wide,gap,tiny,save};
      });
      if(directory&&([1280,2560,390].includes(width)||width===320&&['empty','archive','stock','paper','paper-intake'].includes(name)||width===1366&&height===650&&name==='service')){
        await page.screenshot({path:join(directory,name+'-'+width+'.png')});
      }
      measured.push({name,width,height,...result});
      if(result.outer||result.wide.length||result.gap>1||result.tiny.length)console.log(name,width,result);
      if(name==='service'&&width===1366)assert.ok(result.save>0&&result.save<=height,'Save visible at '+height);
    }
    await page.setViewportSize({width:1366,height:768});
  }
  await page.goto(origin);
  await click('.sidebar [data-page=settings]');
  await page.locator('#staff-panel [data-staff=invite]').waitFor({state:'attached'});
  await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.locator('#settings-panel-service').isVisible());
  assert.match(await page.locator('#assignment-note').innerText(),/через запятую.*Настроить вход/);
  assert.match(await page.locator('[data-settings-tab=launch]').innerText(),/резервная копия/);
  await measure('service');
  await page.fill('#settings-form [name=name]','Тест <b>текст</b>');
  const sample='.sample-aside .sample-paper';
  assert.match(await page.locator(sample+' .order-print-intake').innerText(),/Тест <b>текст<\/b>/);
  assert.ok(await page.locator('.settings-dirty').isVisible());
  await page.fill('#settings-form [name=name]',state.settings.name);
  assert.equal(await page.locator('.settings-dirty').isVisible(),false);
  await page.fill('#settings-form [name=warrantyText]','45 календарных дней');
  assert.match(await page.locator(sample+' .order-print-warranty').innerText(),/45 календарных дней/);
  assert.ok(await page.locator(sample+' .receipt-lines + p').evaluate(n=>{
    const box=n.getBoundingClientRect(),scroll=n.closest('.sample-paper').getBoundingClientRect();
    return box.top>=scroll.top&&box.bottom<=scroll.bottom;
  }));
  assert.deepEqual(calls,[]);
  await measure('warranty');
  let warned=false;
  page.once('dialog',async d=>{warned=d.message().includes('несохранённые');await d.dismiss();});
  await click('.sidebar .desk-nav-item[data-page=orders]');
  assert.ok(warned);
  assert.equal(await page.inputValue('#settings-form [name=warrantyText]'),'45 календарных дней');
  await click('.sample-expand');
  await click('#settings-sample [data-sample=act]');
  assert.ok(await page.locator('#settings-sample .order-print-act').isVisible());
  await measure('act');
  await page.keyboard.press('Escape');
  await focused('.sample-expand');
  await page.setViewportSize({width:390,height:844});
  await click('.sample-mobile');
  for(const kind of ['settlement','refusal']){
    await click('#settings-sample [data-sample='+kind+']');
    const text=(await page.locator('#settings-sample .order-print-'+kind).innerText()).replace(/\s/g,'');
    assert.match(text,/Остатоккоплате:0₽/);
    if(kind==='refusal')assert.match(text,/Возвращено·Наличные:500₽.*Оплаченозавычетомвозвратов:200₽/);
    else assert.match(text,/Получено·Счёт\/карта:/);
    assert.ok(await page.locator('#settings-sample').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
  await click('#settings-sample [data-sample=warranty]');
  await page.waitForSelector('#settings-sample .order-print-warranty');
  const warranty='#settings-form [name=warrantyTerms]';
  const original=await page.inputValue(warranty);
  await click('[data-show-terms]');
  const terms=await page.innerText('#settings-sample .receipt-terms');
  assert.match(terms,/1\. Гарантийный ремонт[\s\S]*6\. Устройство \(изделия\)/);
  assert.equal(await page.inputValue(warranty),original);
  await measure('paper');
  await click('#settings-sample [data-sample=act]');
  assert.ok(await page.locator('[data-use-terms]').isHidden());
  await click('#settings-sample [data-sample=warranty]');
  assert.equal(await page.innerText('#settings-sample .receipt-terms'),original);
  await click('[data-show-terms]');
  await page.evaluate(()=>{window.print=()=>window.proofPrints=(window.proofPrints||0)+1;});
  await click('[data-print-sample]');
  assert.equal(await page.evaluate(()=>window.proofPrints),1);
  assert.match(await page.textContent('#print-area'),/ОБРАЗЕЦ/);
  assert.equal((await page.textContent('#print-area .receipt-terms')).replace(/\s/g,''),terms.replace(/\s/g,''));
  if(directory)await page.pdf({path:join(directory,'proof.pdf'),format:'A4',preferCSSPageSize:true});
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.locator('#print-area > *').count(),0);
  assert.equal(await page.inputValue(warranty),original);
  await page.setViewportSize({width:390,height:844});
  await click('.sample-mobile');
  await click('[data-show-terms]');
  page.once('dialog',d=>d.dismiss());
  await click('[data-use-terms]');
  assert.equal(await page.inputValue(warranty),original);
  page.once('dialog',d=>d.accept());
  await click('[data-use-terms]');
  assert.match(await page.inputValue(warranty),/6\. Устройство/);
  assert.deepEqual(calls,[]);
  await click('.sample-mobile');
  await click('#settings-sample [data-close-sample]');
  await focused('.sample-mobile');
  await click('.sample-mobile');
  await click('#settings-sample [data-sample=intake]');
  const intake='#settings-form [name=intakeTerms]';
  const initialIntake=await page.inputValue(intake);
  await click('[data-show-terms]');
  assert.match(await page.innerText('#settings-sample .receipt-terms'),/Срок бесплатного хранения[\s\S]*___ руб в сутки[\s\S]*6\. В случае утери/);
  assert.match(await page.innerText('#settings-sample [data-proof-note]'),/тариф/);
  assert.equal(await page.inputValue(intake),initialIntake);
  await measure('paper-intake');
  await page.setViewportSize({width:320,height:640});
  page.once('dialog',d=>d.accept());
  await click('[data-use-terms]');
  const copied=await page.inputValue(intake);
  assert.equal(await page.locator(intake).evaluate(n=>n.value.slice(n.selectionStart,n.selectionEnd)),'___');
  assert.equal(await page.locator(intake).evaluate(n=>n.checkValidity()),true);
  assert.match(copied,/___ руб в сутки/);
  assert.deepEqual(calls,[]);
  await page.fill(intake,copied.replace('___','15'));
  assert.equal(await page.locator(intake).evaluate(n=>n.checkValidity()),true);
  assert.match(await page.inputValue(warranty),/6\. Устройство/);
  await page.setViewportSize({width:1366,height:768});
  await click('[data-settings-jump=staff]');
  await focused('[data-settings-tab=staff]');
  await click('.sidebar [data-page=settings]');
  await focused('[data-settings-tab=service]');
  assert.equal(await page.inputValue('#settings-form [name=warrantyText]'),'45 календарных дней');
  await tab('transfer');
  await click('[data-settings-jump=launch]');
  await focused('[data-settings-tab=launch]');
  await tab('transfer');
  await measure('transfer');
  await page.locator('[data-settings-tab=transfer]').press('End');
  await focused('[data-settings-tab=launch]');
  await page.keyboard.press('ArrowLeft');
  await focused('[data-settings-tab=integrations]');
  await page.keyboard.press('Home');
  await focused('[data-settings-tab=service]');
  await tab('transfer');
  await click('[data-transfer=import]');
  await focused('#transfer-file');
  await click('[data-transfer=cancel]');
  await focused('[data-transfer=import]');
  await click('[data-transfer=import]');
  await page.setInputFiles('#transfer-file',{name:'Учебные контакты.csv',mimeType:'text/csv',buffer:Buffer.from('name;phone\nКлиент;0000000000')});
  await tab('staff');
  await tab('transfer');
  assert.equal(await page.locator('#transfer-file').evaluate(n=>n.files[0]?.name),'Учебные контакты.csv');
  await click('[data-transfer=preview]');
  await page.waitForSelector('[data-transfer=apply]');
  await focused('#transfer-preview');
  assert.match(await page.locator('#transfer-preview').innerText(),/Строка 3/);
  await measure('preview');
  await tab('staff');
  await measure('staff');
  await click('[data-staff=invite]');
  await measure('invite');
  await page.selectOption('#staff-form [name=role]','manager');
  assert.equal(await page.locator('[data-staff-scope]').isVisible(),false);
  await click('[data-staff=cancel]');
  await focused('[data-staff=invite]');
  await click('[data-staff=cancelInvite]');
  await focused('[data-staff=cancel]');
  await click('[data-staff=cancel]');
  await focused('[data-staff=cancelInvite]');
  await click('[data-account=technician] [data-staff=update]');
  await measure('staff-update');
  await click('[data-staff=revoke]');
  await click('[data-staff=cancel]');
  await focused('[data-account=technician] [data-staff=update]');
  await page.setViewportSize({width:390,height:844});
  await click('[data-staff=create]');
  await click('#staff-form [name=role]+.choice-trigger');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#staff-form [name=role]'),'manager');
  await click('[data-staff=cancel]');
  await focused('[data-staff=create]');
  await page.setViewportSize({width:1366,height:768});
  await tab('service');
  await page.fill('#settings-form [name=name]','Тест правок');
  await tab('integrations');
  assert.match(await page.locator('#smart48-status').innerText(),/Цены подтверждены[\s\S]+21.12.2026/);
  await measure('integrations');
  await tab('launch');
  await measure('launch');
  await tab('service');
  assert.equal(await page.inputValue('#settings-form [name=name]'),'Тест правок');
  await tab('transfer');
  assert.equal(await page.locator('[data-transfer=apply]').count(),1);
  await click('[data-transfer=cancel]');
  await focused('[data-transfer=import]');
  assert.equal(await page.locator('#transfer-file').evaluate(n=>n.files.length),0);
  assert.equal(await page.locator('[data-transfer=apply]').count(),0);
  await click('[data-shift-help]');
  await measure('help');
  await page.keyboard.press('Escape');
  await tab('service');
  await page.fill('#settings-form [name=defaultLabor]','1276.34');
  assert.deepEqual(calls,['/api/transfer/preview']);
  await click('#settings-form button[type=submit]');
  await page.waitForSelector('#settings-form [data-concurrent]');
  assert.equal(await page.inputValue('#settings-form [name=city]'),'Новый город');
  assert.equal(await page.inputValue('#settings-form [name=name]'),'Тест правок');
  assert.equal(await page.inputValue('#settings-form [name=defaultLabor]'),'1276.34');
  page.once('dialog',d=>d.dismiss());
  await click('#settings-form button[type=submit]');
  assert.deepEqual(calls,['/api/transfer/preview']);
  page.once('dialog',d=>d.accept());
  await click('#settings-form button[type=submit]');
  await page.waitForSelector('#settings-form textarea[name=warrantyTerms][readonly]');
  assert.ok(await page.locator('[data-use-terms]').isDisabled());
  assert.ok(await page.locator('#settings-form [name=name]').evaluate(el=>el.readOnly));
  completePost();
  await page.locator('.settings-dirty').waitFor({state:'hidden'});
  assert.ok(await page.locator(warranty).isEditable());
  assert.equal(state.settings.defaultLabor,127634);
  assert.equal(state.settings.name,'Тест правок');
  assert.equal(state.settings.warrantyText,'45 календарных дней');
  assert.equal(state.settings.city,'Новый город');
  assert.match(state.settings.warrantyTerms,/6\. Устройство/);
  assert.match(state.settings.intakeTerms,/15 руб в сутки/);
  assert.equal(state.orders.length+state.transactions.length,0);
  await click('.sidebar [data-action=activity]');
  assert.match(await page.locator('#drawer .timeline-item time').first().textContent(),/2026/);
  await measure('history');
  await page.keyboard.press('Escape');
  await click('.sidebar [data-page=archive]');
  await page.waitForSelector('#archive-results [data-action=archive-record]');
  assert.match(await page.locator('#archive-results').innerText(),/21\.12\.2026/);
  await measure('archive');
  await page.locator('#archive-results [data-action=archive-record]').first().click();
  await page.waitForSelector('.legacy-fields');
  assert.match(await page.locator('#drawer .drawer-header').innerText(),/21\.12\.2026/);
  await measure('detail');
  await page.keyboard.press('Escape');
  await page.fill('#main-search','Нет совпадений');
  await page.waitForSelector('#archive-results .archive-empty');
  assert.match(await page.locator('#archive-results').innerText(),/очистите поиск/);
  await measure('empty');
  await page.fill('#main-search','');
  await page.waitForSelector('#archive-results table');
  await page.selectOption('#archive-kind','stock',{force:true});
  await page.waitForSelector('#archive-results[data-kind=stock] table');
  const stock=await page.locator('#archive-results tbody tr').first().locator('td').allTextContents();
  assert.deepEqual(stock.slice(3,6).map(v=>v.replace(/\s/g,'')),['3шт.','500₽','1500₽']);
  assert.match(await page.locator('#archive-results thead').textContent(),/Закупка за шт\..*Стоимость остатка/);
  await measure('stock');
  await page.selectOption('#archive-kind','orders',{force:true});
  await page.waitForSelector('#archive-results[data-kind=orders] table');
  assert.match(await page.locator('#archive-results').innerText(),/03\.01\.2025[\s\S]+19\.03\.2026/);
  await measure('orders');
  archiveMode='error';
  await page.selectOption('#archive-kind','stock',{force:true});
  await page.waitForSelector('#archive-results [role=alert]');
  assert.equal(await page.locator('#archive-results table').count(),0);
  archiveMode='empty';
  await click('#archive-results [data-action=archive-page]');
  await page.waitForSelector('#archive-results [role=status]');
  assert.match(await page.locator('#archive-results').innerText(),/после переноса/);
  await page.setViewportSize({width:320,height:640});
  await click('.archive-load summary');
  assert.ok(await page.locator('label[for=migration-bundle]').isVisible());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.setViewportSize({width:1366,height:768});
  session=staffSession('admin');
  state.openingBalances={cash:{at,amount:0},bank:{at,amount:102345}};
  await page.reload();
  await click('.sidebar [data-page=settings]');
  await tab('staff');
  await page.waitForSelector('[data-staff=create]');
  assert.equal(await page.locator('#smart48-status,[data-staff=invite],[data-account=owner] button').count(),0);
  await tab('launch');
  assert.equal(await page.locator('#opening-balance-form').count(),0);
  assert.equal(await page.locator('#settings-panel-launch .summary-row').count(),2);
  assert.match(await page.locator('#settings-panel-launch').innerText(),/2026/);
  assert.ok(await page.locator('#settings-panel-launch [data-action=download-backup].primary').isVisible());
  for(const role of ['technician','manager']){
    session=staffSession(role);
    await page.reload();
    await page.waitForSelector('.sidebar');
    assert.equal(await page.locator('.sidebar [data-page=settings]').isVisible(),false);
    assert.equal(await page.locator('#settings-form,#settings-sample,#staff-panel,#transfer-panel').count(),0);
    assert.equal(await page.locator('.sidebar [data-page=archive]').isVisible(),false);
    await click('.sidebar [data-action=help]');
    const tips=await page.locator('#drawer').innerText();
    assert.match(tips,/Настройки сервиса доступны владельцу и администратору/);
    assert.doesNotMatch(tips,/Сверить смену|Цены кабинета/);
  }
  assert.deepEqual(measured.filter(r=>r.outer||r.wide.length||r.gap>1||r.tiny.length),[]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(calls,['/api/transfer/preview','settings.save']);
  if(directory)await writeFile(join(directory,'measurements.json'),JSON.stringify(measured,null,2));
  console.log('Settings, archive, help and activity completed.',measured.length,'state/viewport checks. Save bottom at 1366x650:',measured.find(v=>v.name==='service'&&v.height===650).save);
}finally{await browser.close();}
