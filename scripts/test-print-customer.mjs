// Static CRM files and synthetic responses are served by Playwright routing.
// No listening sockets, real credentials, printer or database. The optional
// REMOBILE_WARRANTY_PDF writes only the fictional example.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
import {emptyState} from '../server/domain.mjs';
import {printMarkup,issuePrintKinds} from '../public/remobile/print.js';
import {saleReceipt} from '../public/remobile/sales-ui.js';
import {cabinetAddress} from '../public/remobile/print-values.js';

const origin='https://office.example.test',portalOrigin='https://service.example.test',customerId='32107654';
const session={name:'Тест',role:'manager',id:'print',scope:'all',permissions:['orders'],portal:true,portalOrigin};
const account={customerId,portalOrigin};
const state=emptyState();
Object.assign(state.settings,{name:'Сервис на Примерной',address:'ул. Примерная, д. 4',phone:'+7 000 000-00-00',
  intakeTerms:'Проверить комплект при получении.\nОбразец условий.',warrantyTerms:'Оригинальная гарантия.',warrantyText:'По каждой позиции'});
const order={id:'mock',number:12560,createdAt:'2026-03-10T09:00:00Z',issuedAt:'2026-03-12T10:00:00Z',
  customer:'Тестовый клиент',phone:'+7 000 000-00-01',device:'iPhone 13 Pro Max',serial:'DEMO-120',color:'Графит',
  kit:'Чехол',appearance:'Следы использования',fault:'Разбит экран',comment:'Позвонить перед заменой.',advertisingSource:'AD_SOURCE_INTERNAL',
  dueAt:'2026-03-12',status:'issued',master:'Мастер 1',workName:'Замена дисплея',workCode:'WORK-01',
  warranty:'30 дней',laborKopeks:200000,agreedKopeks:620016,priceConfirmed:true,
  parts:[{status:'consumed',name:'Дисплей для iPhone 13 Pro Max',sku:'TEST-101',quantity:1,warranty:'60 дней',
    saleKopeks:440016,unitCost:97654321,supplier:'Только закупка'}],
  unlockCode:'DEVICE_SECRET',notes:[{text:'STAFF_ONLY'}],sourceFields:{'Выполненные работы':'RAW_ARCHIVE'}};
state.orders=[order];
state.transactions=[{orderId:order.id,kind:'payment',amount:80000,account:'cash',at:order.createdAt},
  {orderId:order.id,kind:'payment',amount:540016,account:'bank',at:'2026-03-13T10:00:00Z'}];
const digest=createHash('sha256').update(JSON.stringify([order.id,order.number,order.createdAt,order.customer,order.phone])).digest('hex');
const returned={...order,number:12561,issuedAt:null,returnedAt:'2026-03-13T10:00:00Z',status:'cancelled',returnReason:'Заказчик отказался от замены дисплея',parts:[],
  workName:'Диагностика',workCode:'D-01',warranty:'',agreedKopeks:20000,laborKopeks:20000};
const refusalState={...state,orders:[returned],transactions:[
  {orderId:returned.id,kind:'payment',account:'cash',amount:70000,at:returned.createdAt},
  {orderId:returned.id,kind:'refund',account:'cash',amount:50000,at:returned.returnedAt}]};
const markup=(kind,options=account)=>printMarkup(kind==='refusal'?refusalState:state,kind==='refusal'?returned:order,kind,'real',undefined,options);
const noSecrets=text=>assert.doesNotMatch(text,/AD_SOURCE_INTERNAL|DEVICE_SECRET|STAFF_ONLY|RAW_ARCHIVE|97654321|Только закупка|TEST_ACTIVATION|NOT_PRINTED/);
const kinds=['intake',...issuePrintKinds,'refusal'];
for(const kind of kinds){
  const html=markup(kind);
  assert.equal(html.split(customerId).length,2);
  assert.ok(html.includes('https://service.example.test/cabinet/'));
  assert.ok(html.includes(kind==='refusal'?'№ 12561':'№ 12560')&&html.includes('DEMO-120')&&html.includes('Чехол')&&html.includes('signatures'));
  assert.ok(html.includes('от '+(kind==='intake'?'10':kind==='refusal'?'13':'12')+'.03.2026</h2>'));
  noSecrets(html);
  assert.ok(!printMarkup(state,order,kind,'demo',undefined,account).includes(customerId));
}
assert.ok(markup('intake').includes('Образец условий.'));
assert.ok(markup('warranty').includes('Оригинальная гарантия.'));
const branch=emptyState();
const sample={...order,number:'ОБРАЗЕЦ',customer:'Учебный клиент',device:'Samsung A54',serial:'',kit:'',color:'',
  workName:'Стоимость по архиву',importSource:'LiveSklad',workCode:'',warranty:'',parts:[],agreedKopeks:200000};
const warranty=printMarkup(branch,sample,'warranty');
assert.match(warranty,/Победы, 106А/);
assert.match(warranty,/224-40-40/);
assert.match(warranty,/Ремонт<\/td><td>—<\/td>/);
assert.doesNotMatch(warranty,/Стоимость по архиву|Дата выдачи|30 дней|WORK-01|указана в таблице/);
assert.equal(warranty.split('№ ОБРАЗЕЦ').length,2);
noSecrets(warranty);
for(const changes of [{name:'Другой'},{city:'Москва'},{address:'Адрес'},{phone:'Другой номер'}]){
  assert.doesNotMatch(printMarkup({...branch,settings:{...branch.settings,...changes}},sample,'warranty'),/106А|224-40-40/);
}
assert.doesNotMatch(printMarkup(branch,sample,'warranty','demo'),/106А|224-40-40/);
assert.match(markup('warranty'),/Примерная/);
assert.doesNotMatch(markup('warranty'),/Победы, 106А/);
assert.match(markup('act'),/Шесть тысяч двести рублей 16 копеек/);
assert.match(markup('settlement'),/Скидка<\/th><td>200,00/);
assert.match(markup('settlement'),/Остаток к оплате:<\/b> 0/);
assert.match(markup('refusal'),/Заказчик отказался от замены дисплея/);
assert.match(markup('intake'),/receipt-barcode/);
assert.equal(markup('package').split(customerId).length,4);
for(const url of ['http://test.invalid','https://test.invalid/?key=NEVER','https://staff:pass@test.invalid','javascript:alert(1)',null]){
  assert.equal(cabinetAddress(url),'');
  assert.ok(!markup('intake',{customerId,portalOrigin:url}).includes(customerId));
}
assert.ok(!markup('intake',{portalOrigin,customerId:'<img src=x>'}).includes('<img'));
assert.ok(!markup('intake',{portalOrigin,customerId:'01234567'}).includes('01234567'));
const snapshot=structuredClone({order,settings:state.settings,transactions:state.transactions});
const reprint={...order,customer:'Другой получатель',documents:{intake:snapshot}};
const old=printMarkup(state,reprint,'intake','real',undefined,account);
assert.ok(old.includes('Тестовый клиент')&&!old.includes(customerId)&&!old.includes('Другой получатель'));

const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server']});
const errors=[];
const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1280,height:840}});
page.on('pageerror',error=>errors.push(error.message));
page.setDefaultTimeout(4500);
const active={...order,issuedAt:null,status:'repair',parts:[]};
active.documents={intake:{order:{...active,serial:'OLD-123',agreedKopeks:80000},settings:state.settings,transactions:state.transactions.slice(0,1)}};
order.documents={issue:{order:{...order},settings:state.settings,transactions:state.transactions.slice(0,1)}};
const workspace={...state,orders:[active],transactions:state.transactions.map(t=>({...t,at:active.createdAt}))};
let idCalls=0,result='ok',current=session,issued=false,holdLookup,returnedCount=0;
const mime={html:'text/html',css:'text/css',js:'application/javascript',svg:'image/svg+xml',woff:'font/woff',json:'application/json'};
await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname;
  assert.equal(url.origin,origin);
  if(/^\/(remobile|fonts)\/[a-z\d.-]+\.(css|js|svg|html|woff|json)$/i.test(path)){
    const body=await readFile(new URL('../public'+path,import.meta.url));
    return route.fulfill({body,contentType:mime[path.split('.').at(-1)]});
  }
  if(path==='/api/workspace'){
    if(url.searchParams.get('view')==='history')return route.fulfill({json:{revision:1,orders:[],legacyCounts:{}}});
    if(request.method()==='POST'){
      const {type}=request.postDataJSON().command;
      if(type==='order.returnUnrepaired')returnedCount++;
      else {assert.equal(type,'order.issue');issued=true;}
    }
    if(returnedCount)return route.fulfill({json:{session:current,revision:2,state:{
      ...workspace,orders:[{...active,status:'cancelled',returnedAt:returned.returnedAt,returnReason:returned.returnReason}]
    }}});
    return route.fulfill({json:{session:current,state:issued?state:workspace,revision:issued?2:1}});
  }
  if(path==='/api/portal/order'||path==='/api/portal/invite'){
    const invite=path.endsWith('invite');
    return route.fulfill({json:{identityDigest:digest,revision:'mock',state:invite?'pending':'none',customerId,
      ...(invite?{code:'TEST_ACTIVATION',expiresAt:new Date(Date.now()+1800000).toISOString()}:{})}});
  }
  if(path==='/api/portal/ensure-id'){
    idCalls++;
    assert.equal(request.method(),'POST');
    assert.deepEqual(request.postDataJSON(),{orderId:order.id});
    if(holdLookup)await holdLookup;
    if(typeof result==='number')return route.fulfill({status:result,json:{error:'NOT_PRINTED'}});
    if(result==='offline')return route.fulfill({status:503,json:{error:'NOT_PRINTED'}});
    return route.fulfill({json:{customerId,identityDigest:result==='stale'?'changed':digest,code:'NOT_PRINTED'}});
  }
  errors.push(path);return route.abort();
});
await page.addInitScript(()=>{
  window.printCount=0;
  window.print=()=>{window.printCount++;window.printed=document.querySelector('#print-area').innerHTML;};
});
const start=async()=>{
  await page.goto(origin+'/remobile/index.html');
  if(issued)await page.click('[data-action=status-filter][data-status=all]');
  await page.click('.order-link[data-id=mock]');
};
const selectDocument=async (kind,action='print')=>{
  await page.click('.order-doc-menu summary');
  await page.click(`[data-action=${action}][data-kind="${kind}"]`);
};
const preview=async kind=>{
  await selectDocument(kind,'print-preview');
  await page.locator(result==='stale'?'.drawer-content [role=alert]':'.print-preview article').first().waitFor();
};
const back=()=>page.click('[aria-label="Назад к ремонту"]');
const execute='[data-action=print-execute]';
const pages=async()=>((await page.pdf({format:'A4',preferCSSPageSize:true})).toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
try{
  await start();
  await page.click('#order-tab-info');
  await page.click('.portal-access summary');
  await page.click('[data-portal=invite]');
  await page.waitForSelector('#portal-code');
  assert.equal(await page.textContent('.portal-customer-id b'),customerId);
  await preview('intake');
  assert.match(await page.innerText('.print-preview'),/OLD-123/);
  await page.check('[name=current]');
  assert.match(await page.innerText('.print-preview'),/DEMO-120/);
  assert.doesNotMatch(await page.innerText('.print-preview'),/OLD-123/);
  assert.match(await page.innerText('.receipt-intake-details'),/800/);
  await page.click(execute);
  const printed=await page.evaluate(()=>window.printed);
  assert.ok(printed.includes(customerId));noSecrets(printed);
  assert.equal(idCalls,1);
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.textContent('#print-area'),'');
  await back();
  result='offline';
  await preview('intake');
  assert.match(await page.textContent('.print-warning'),/без ID/);
  await page.click(execute);
  assert.ok(!(await page.evaluate(()=>window.printed)).includes(customerId));
  await back();
  result='stale';
  await preview('intake');
  assert.ok(await page.isDisabled(execute));
  assert.equal(await page.locator('.receipt-cabinet').count(),0);
  await back();
  result='ok';
  await page.click('[data-action=issue]');
  await page.check('[name=confirmStage]');
  await page.click('[form=order-issue-form]');
  await page.waitForFunction(()=>window.printed.includes('order-print-warranty'));
  assert.equal(await page.evaluate(()=>window.printCount),3); // Two chosen previews, then one automatic warranty.
  assert.ok((await page.evaluate(()=>window.printed)).includes(customerId));
  await preview('package');
  assert.ok(await page.isChecked('[name=current]'));
  const debt=()=>page.locator('.print-preview .receipt-settlement p').last().innerText().then(s=>s.replace(/\s/g,''));
  assert.match(await debt(),/оплате:0₽/);
  await page.uncheck('[name=current]');
  assert.match(await debt(),/оплате:5400,16₽/);
  await page.check('[name=current]');
  assert.match(await debt(),/оплате:0₽/);
  assert.equal(await page.locator('.print-preview .receipt-cabinet').count(),3);
  for(const width of [1280,390,320]){
    await page.setViewportSize({width,height:800});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('.drawer-content,.print-preview,.order-print,.receipt-lines,.receipt-cabinet,.print-options')]
      .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className));
    assert.deepEqual(overflow,[]);
  }
  for(const key of issuePrintKinds)await page.uncheck('[name=document][value='+key+']');
  assert.ok(await page.isDisabled(execute));
  await page.check('[name=document][value=act]');
  await page.check('[name=twoCopies]');
  await page.click(execute);
  assert.equal(await page.locator('#print-area article').count(),2);
  assert.equal(await page.locator('#print-area article svg.receipt-logo').count(),2);
  assert.equal(await pages(),2);
  assert.equal(idCalls,5);
  await page.setViewportSize({width:1280,height:800});
  issued=false;
  for(const changes of [{scope:'own'},{portal:false},{role:'technician'}]){
    current={...session,...changes};
    await start();
    if(current.role==='technician'){assert.equal(await page.locator('.order-doc-menu').count(),0);continue;}
    await preview('intake');
    assert.equal(await page.locator('.receipt-cabinet').count(),0);
    assert.ok(await page.isEnabled(execute));
  }
  assert.equal(idCalls,5);
  // Direct print must preserve the saved document and dismiss the menu.
  current=session;
  await start();
  await selectDocument('intake');
  await page.waitForFunction(()=>window.printCount===1);
  assert.equal(await page.locator('.order-doc-menu[open],.print-preview').count(),0);
  assert.equal(await page.locator('.order-doc-menu summary:focus').count(),1);
  const original=await page.evaluate(()=>window.printed);
  assert.match(original,/OLD-123/);assert.ok(original.includes(customerId));noSecrets(original);
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.textContent('#print-area'),'');
  for(result of ['stale',403,404,409]){
    await selectDocument('intake');
    await page.waitForFunction(()=>!document.querySelector('.order-doc-menu [aria-busy=true]'));
    assert.equal(await page.evaluate(()=>window.printCount),1,String(result));
    assert.equal(await page.textContent('#print-area'),'');
  }
  result='offline';
  await selectDocument('intake');
  await page.waitForFunction(()=>window.printCount===2);
  assert.ok(!(await page.evaluate(()=>window.printed)).includes(customerId));
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  result='ok';
  // Delay the ID lookup. A second press and switching the tab inside the card
  // must not open another dialog, create a second lookup or print stale data.
  let release;
  holdLookup=new Promise(resolve=>{release=resolve;});
  const before=idCalls;
  const response=page.waitForResponse(r=>r.url().endsWith('/api/portal/ensure-id'));
  await selectDocument('intake');
  await page.locator('.order-doc-menu summary[aria-busy=true]').waitFor();
  await selectDocument('intake');
  await page.click('#order-tab-info');
  release();await response;holdLookup=undefined;
  await page.waitForFunction(()=>document.querySelector('#order-tab-info[aria-selected=true]'));
  assert.equal(idCalls,before+1);
  issued=true;
  assert.equal(await page.evaluate(()=>window.printCount),2);
  await start();
  const beforePackage=idCalls;
  await selectDocument('package');
  await page.waitForFunction(()=>window.printCount===1);
  assert.equal(await page.locator('#print-area article').count(),3);
  assert.equal(idCalls,beforePackage+1);
  assert.equal(await page.locator('.print-preview').count(),0);
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  issued=false;
  await start();
  await page.click('.order-more-menu summary');
  await page.click('[data-action=order-return]');
  assert.equal(await page.evaluate(()=>window.printCount),0);
  await page.click('[form=order-payment-form]');
  await page.waitForFunction(()=>window.printCount===1);
  assert.equal(returnedCount,1);
  assert.equal(await page.locator('#order-payment-form,.print-preview').count(),0);
  assert.equal(await page.locator('#print-area .order-print-refusal').count(),1);
  assert.ok(await page.locator('.order-footer-actions .order-doc-menu summary').isVisible());
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await selectDocument('refusal');
  await page.waitForFunction(()=>window.printCount===2);
  assert.equal(returnedCount,1);
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({media:'print'});
  await page.setViewportSize({width:703,height:1031});
  const put=html=>page.evaluate(html=>{document.querySelector('#print-area').innerHTML=html;},html);
  const checkMarks=async widths=>{
    const marks=await page.locator('#print-area .receipt-head > svg.receipt-logo[role=img][aria-label=Remobile]').evaluateAll(logos=>logos.map(logo=>{
      const {x,y,right,bottom,width,height}=logo.getBoundingClientRect();
      const head=logo.parentElement.getBoundingClientRect();
      return {mm:width*25.4/96,ratio:width/height,outlined:!!logo.querySelector('path')&&!logo.querySelector('text,image,use'),
        inside:x>=head.left-1&&right<=head.right+1&&y>=head.top-1&&bottom<=head.bottom+1};
    }));
    assert.equal(marks.length,widths.length);
    marks.forEach(({mm,ratio,outlined,inside},i)=>{
      assert.ok(outlined&&inside&&Math.abs(mm-widths[i])<.2&&Math.abs(ratio-492/74)<.05,JSON.stringify(marks));
    });
  };
  const markWidths={intake:52,act:34,warranty:52,settlement:46,refusal:46};
  // Demonstrate the default wording, separately from the custom terms tested above.
  for(const settings of [state.settings,order.documents.issue.settings]){
    Object.assign(settings,{intakeTerms:'',warrantyTerms:'',warrantyText:''});
  }
  for(const kind of [...kinds,'package']){
    const example=markup(kind,{...account,current:true});
    await put(example);
    if(process.env.PROOF_DIR){
      await page.pdf({path:join(process.env.PROOF_DIR,kind+'.pdf'),format:'A4',preferCSSPageSize:true,printBackground:false});
    }
    await checkMarks((kind==='package'?issuePrintKinds:[kind]).map(key=>markWidths[key]));
    assert.equal(await pages(),kind==='package'?3:1,kind);
    if(kind==='warranty'&&process.env.REMOBILE_NAMED_SAMPLE_PDF){
      await page.pdf({path:process.env.REMOBILE_NAMED_SAMPLE_PDF,format:'A4',preferCSSPageSize:true,printBackground:true});
    }
    assert.equal(await page.evaluate(()=>document.querySelector('#print-area').scrollWidth>innerWidth+1),false);
  }
  await put(saleReceipt(state,{number:1,at:order.issuedAt,lines:[{name:'Пример',quantity:1,netKopeks:20000}],discountKopeks:0,totalKopeks:20000},'demo'));
  await checkMarks([46]);
  assert.equal(await pages(),1);
  assert.ok(!(await page.textContent('#print-area')).includes(customerId));
  await put(warranty);
  assert.equal(await pages(),1);
  const widths=await page.locator('#print-area thead th').evaluateAll(cols=>cols.map(c=>c.clientWidth));
  assert.ok(widths[2]>400&&widths[2]>6*widths[1]&&widths[5]>=54,JSON.stringify(widths));
  assert.deepEqual(await page.locator('#print-area :is(th,td,p)').evaluateAll(cells=>cells.filter(c=>c.scrollWidth>c.clientWidth+1).map(c=>c.tagName)),[]);
  if(process.env.REMOBILE_WARRANTY_PDF)await page.pdf({path:process.env.REMOBILE_WARRANTY_PDF,format:'A4',preferCSSPageSize:true,printBackground:true});
  const many={...order,documents:undefined,workLines:Array.from({length:85},(_,i)=>({name:'Длинная строка '+i+' '+('Я'.repeat(65)),quantity:1,price:200}))};
  await put(printMarkup(state,many,'warranty','real',undefined,account));
  assert.ok((await pages())>=2);
  assert.ok((await page.textContent('#print-area')).includes('строка 84'));
  assert.deepEqual(errors,[]);
  console.log('Print passed: direct, preview, ID, roles, stale/403/404/409/offline, duplicate and late responses, automatic warranty and refusal, 5 forms + package, sale, logos, copies, snapshots, 85 lines, 1280/390/320.');
}finally{await browser.close();}
