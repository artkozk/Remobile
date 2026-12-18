import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer as reserveSocket} from 'node:net';
import {existsSync,mkdirSync,mkdtempSync,rmdirSync,unlinkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright-core';
import {emptyState} from '../server/domain.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {startServer} from '../server/self-host/index.mjs';
import {startPortal} from '../server/portal/index.mjs';

// The two ports, both databases, actor credentials and browser profile are disposable.
// Do not use any workshop settings inherited from a development shell.
process.env.REMOBILE_LOCAL_ONLY='1';
const host='127.0.0.1',base='http://'+host+':';
const temp=mkdtempSync(join(tmpdir(),'remobile-portal-http-'));
const dbPath=join(temp,'workshop.sqlite'),portalDbPath=join(temp,'accounts.sqlite');
const shots=process.argv[2]?resolve(process.argv[2]):null;
const staffLogin='operator-'+randomUUID(),staffPassword=randomUUID(),login='demo.client';
const password=randomUUID(),nextPassword=randomUUID(),hidden=randomUUID();
const enquiry={name:'Проверка',contact:'demo-service@example.invalid',message:'На дисплее появились полосы'};
const serial='DEMO-13-001',tabletSerial='DEMO-TAB-02';
const sensitive=[staffLogin,staffPassword,login,password,nextPassword,hidden,enquiry.contact,enquiry.message,serial,tabletSerial];
const model='iPhone 13 Pro Max',tablet='iPad Air 5';
const currentId=randomUUID(),historyId=randomUUID(),tabletId=randomUUID();
let portal,crm,browser,origin,office,stage='setup';
const privateHeaders={};
let blocked=0,observed=0,leaked=false,jsErrors=0,badHttp=0;
const outputs=[];
function containsSensitive(value){
  return sensitive.some(key=>value.includes(key)||value.includes(encodeURIComponent(key)));
}
function audit(value){
  if(containsSensitive(value))leaked=true;
}
function seed(){
  const db=openDatabase(dbPath);
  try{
    const state=emptyState();
    const common={customer:hidden,phone:hidden,master:hidden,comment:hidden,unlockCode:hidden,fault:hidden,
      notes:[{text:hidden}],priceConfirmed:true,pricingMode:'included',workLines:[],parts:[],device:model,serial};
    const active={...common,id:currentId,number:12560,status:'approval',createdAt:'2026-12-17T09:30:00Z',
      agreedKopeks:650000,laborKopeks:210000,workName:'Замена дисплея',
      parts:[{id:randomUUID(),stockId:'test-part',name:'Дисплей для iPhone 13 Pro Max',status:'reserved',quantity:1,
        saleKopeks:440000,unitCost:357891,supplier:hidden}]};
    const issued={...common,id:historyId,number:'10843',status:'issued',createdAt:'2026-06-03T08:30:00Z',
      readyAt:'2026-06-04T10:00:00Z',issuedAt:'2026-06-05T13:00:00Z',legacy:true,agreedKopeks:395000,
      laborKopeks:155000,paidKopeks:395000,workName:'Замена аккумулятора',
      sourceFields:{'Выполненные работы':'Проверка '+hidden,'Установленные запчасти':'Батарея '+hidden},
      parts:[{name:'Аккумулятор',status:'consumed',quantity:1,saleKopeks:240000,unitCost:131980,supplier:hidden}]};
    const checking={...common,device:tablet,serial:tabletSerial,id:tabletId,number:12203,status:'diagnostics',
      createdAt:'2026-12-15T11:00:00Z',priceConfirmed:false,agreedKopeks:null,laborKopeks:0};
    state.orders=[active,checking,{...checking,id:randomUUID(),number:11996,device:hidden}];
    state.stock=[{id:'test-part',name:active.parts[0].name,quantity:1,unitCost:357891,saleKopeks:440000}];
    state.nextOrder=12561;
    db.sqlite.prepare("INSERT INTO remobile_workspaces(id,data,updated_at) VALUES ('real',?,?)")
      .run(JSON.stringify(state),active.createdAt);
    const run=randomUUID();
    db.sqlite.prepare("INSERT INTO remobile_imports VALUES (?,'orders',1,1,?)").run(run,issued.createdAt);
    db.sqlite.prepare("INSERT INTO remobile_legacy VALUES (?,?,'orders','','',?,'',?)")
      .run(issued.id,run,issued.createdAt,JSON.stringify(issued));
  }finally{db.close();}
}
async function freePort(){
  const probe=reserveSocket().listen(0,host);
  await once(probe,'listening');
  const port=probe.address().port;
  await new Promise(resolve=>probe.close(resolve));
  return port;
}
async function start(){
  seed();
  const port=await freePort();
  origin=base+port;
  portal=startPortal({origin,port,dbPath,portalDbPath,trustProxy:false});
  await once(portal,'listening');
  const crmPort=await freePort();
  office=base+crmPort;
  crm=startServer({host,port:crmPort,origin:office,portalOrigin:origin,dbPath,portalDbPath,
    username:staffLogin,hash:passwordHash(staffPassword),secret:randomUUID()});
  await once(crm,'listening');
  assert.equal(portal.address().address,host);
  assert.equal(crm.address().address,host);
  assert.notEqual(origin,office);
}
async function operator(path,body){
  const destination=new URL('/api/'+path,office);
  assert.ok(crm.listening&&destination.origin===office&&!containsSensitive(destination.href));
  const result=await fetch(destination,{redirect:'error',headers:{origin:office,'content-type':'application/json',...privateHeaders},
    method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});
  assert.equal(result.status,200);
  const data=await result.json();
  if(path==='login'){
    privateHeaders.cookie=result.headers.get('set-cookie').split(';')[0];
    privateHeaders['x-remobile-client']=data.client;
    assert.ok(data.client);
    sensitive.push(privateHeaders.cookie.split('=')[1],data.client);
  }
  return data;
}
async function changeAccess(orderId,action,archiveSummary){
  const {revision}=await operator('portal/order?orderId='+orderId);
  const result=await operator('portal/'+action,{orderId,revision,archiveSummary});
  if(action==='invite'){
    assert.equal(result.code.length,24);
    sensitive.push(result.code);
  }
  return result.code;
}
async function guardedPage(){
  browser=await chromium.launch({headless:true,args:['--disable-background-networking','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  const context=await browser.newContext({locale:'ru-RU',viewport:{width:1440,height:1000},
    timezoneId:'Europe/Moscow',reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',route=>{
    const url=route.request().url();
    audit(url);
    observed++;
    if(!portal.listening||new URL(url).origin!==origin||containsSensitive(url)){
      blocked++;
      return route.abort();
    }
    return route.continue();
  });
  context.on('console',message=>audit(message.text()));
  context.on('weberror',()=>jsErrors++);
  context.on('response',response=>{
    const status=response.status(),path=new URL(response.url()).pathname;
    if(status>=400&&!(status===400&&path==='/api/customer/claim')&&!(status===401&&path==='/api/customer/login'))badHttp++;
  });
  context.on('page',p=>p.on('framenavigated',frame=>audit(frame.url())));
  const page=await context.newPage();
  page.setDefaultTimeout(7500);
  return page;
}
async function action(page,path,selector,status=200){
  const [response]=await Promise.all([
    page.waitForResponse(r=>r.url()===origin+'/api/customer/'+path),
    page.locator(selector).click(),
  ]);
  assert.equal(response.status(),status);
  assert.equal(response.headers()['cache-control'],'no-store');
  const body=await response.text();
  assert.ok(![hidden,password,nextPassword,staffLogin,staffPassword,'unitCost','saleKopeks','supplier','unlockCode','notes']
    .some(field=>body.includes(field)));
  audit(await page.evaluate(()=>JSON.stringify([location.href,history.state,localStorage,sessionStorage])));
}
async function attach(page,code,status=200){
  if(!await page.locator('#claim-box').evaluate(d=>d.open))await page.locator('#claim-box summary').click();
  await page.fill('#claim [name=code]',code);
  await action(page,'claim','#claim [type=submit]',status);
  if(status===200)await page.locator('#update',{hasText:'Ремонт добавлен'}).waitFor();
  else await page.locator('#claim [role=alert]',{hasText:'недействителен'}).waitFor();
}
async function capture(page,width,height){
  await page.setViewportSize({width,height});
  await page.evaluate(async()=>{
    window.scrollTo(0,0);
    await document.fonts.ready;
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  });
  assert.equal(await page.locator('.device').count(),2);
  assert.equal(await page.locator('.device').first().locator('section.repair').count(),2);
  const text=(await page.locator('#devices').innerText()).replace(/\s+/gu,' ');
  for(const item of [serial,tabletSerial,model,tablet,'№12560','№10843','№12203','В работе','Выдан','Диагностика',
    'Замена дисплея','Замена аккумулятора','Установлена','Подготовлена','6 500 ₽','3 950 ₽','Уточняется'])assert.ok(text.includes(item));
  assert.ok(!text.includes(hidden)&&!text.includes('11996'));
  const titleDelta=await page.locator('.repair-title').evaluateAll(titles=>titles.map(title=>{
    const center=el=>{const box=el.getBoundingClientRect();return box.top+box.height/2;};
    return Math.abs(center(title.querySelector('h3'))-center(title.querySelector('.status')));
  }));
  console.log('Status centre offsets at '+width+'px:',titleDelta);
  assert.ok(titleDelta.length===3&&titleDelta.every(delta=>delta<=1));
  assert.ok(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||
    [...document.querySelectorAll('header,.head,.device,section.repair,.status,.line,.total,summary,button')].some(node=>
      node.clientWidth&&node.scrollWidth>node.clientWidth+1)));
  const headerOffsets=await page.locator('header .head').evaluate(head=>{
    const visible=[...head.children].map(node=>node.getBoundingClientRect()).filter(box=>box.width>0);
    return visible.some((box,index)=>box.left< -1||box.right>innerWidth+1||
      visible.slice(index+1).some(other=>other.left<box.right-1&&other.right>box.left+1&&other.top<box.bottom-1&&other.bottom>box.top+1));
  });
  assert.equal(headerOffsets,false);
  assert.equal(await page.locator('#claim [name=code]').inputValue(),'');
  if(shots&&width!==320){
    mkdirSync(shots,{recursive:true});
    const file=join(shots,'cabinet-'+width+'.png');
    await page.screenshot({path:file,fullPage:true,animations:'disabled'});
    outputs.push(file);
  }
}
async function exercise(){
  await start();
  const page=await guardedPage();
  stage='anonymous search';
  const home=await page.goto(origin+'/');
  assert.equal(home.headers()['cache-control'],'no-store');
  const css=await page.request.get(origin+'/portal/site.css',{maxRedirects:0});
  assert.equal(css.headers()['cache-control'],'no-cache');
  await page.fill('#query','айфон 13 про макс');
  await page.locator('#matches [role=option]',{hasText:model}).first().waitFor();
  await page.press('#query','ArrowDown');
  await page.press('#query','Enter');
  await page.waitForURL(origin+'/remont-telefonov/iphone/iphone-13-pro-max/');
  assert.ok((await page.locator('h1').innerText()).includes(model));
  const rate=page.locator('.service',{hasText:'Замена экрана (оригинал)'});
  assert.equal((await rate.locator('.amount').innerText()).replace(/\s+/gu,' '),'от 2 500 ₽');
  stage='feedback';
  for(const [name,value] of Object.entries(enquiry))await page.fill('#feedback [name='+name+']',value);
  await page.check('#feedback [name=consent]');
  await action(page,'feedback','#feedback [type=submit]');
  await page.locator('#thanks').waitFor();
  stage='operator and feedback';
  await operator('login',{username:staffLogin,password:staffPassword});
  const inbox=await operator('portal/feedback');
  assert.equal(inbox.total,1);
  const item=inbox.items[0];
  assert.ok(item.name===enquiry.name&&item.contact===enquiry.contact&&item.message.includes(model)&&
    item.message.includes(enquiry.message)&&item.processedAt===null);
  await operator('portal/feedback',{id:item.id});
  assert.ok((await operator('portal/feedback')).items[0].processedAt);
  stage='customer registration';
  await page.click('header .login');
  await page.waitForURL(origin+'/cabinet/');
  await page.click('[data-tab=register]');
  for(const [name,value] of Object.entries({login,password,confirm:password}))await page.fill('#auth [name='+name+']',value);
  await page.check('#auth [name=accept]');
  await action(page,'register','#auth [type=submit]');
  await page.locator('#devices h2',{hasText:'Ремонтов пока нет'}).waitFor();
  const cookies=await page.context().cookies(origin+'/api/customer/session');
  assert.ok(cookies.length===1&&cookies[0].httpOnly&&cookies[0].sameSite==='Strict');
  sensitive.push(cookies[0].value);
  stage='one-time code';
  const code=await changeAccess(currentId,'invite');
  await attach(page,code);
  assert.equal(await page.locator('.repair .status').innerText(),'На согласовании');
  await attach(page,code,400);
  assert.equal(await page.locator('.device').count(),1);
  assert.equal((await operator('portal/order?orderId='+currentId)).state,'linked');
  stage='claim history and second device';
  await attach(page,await changeAccess(historyId,'invite'));
  await attach(page,await changeAccess(tabletId,'invite'));
  stage='staff status and customer refresh';
  const {revision}=await operator('workspace');
  await operator('workspace',{revision,requestId:randomUUID(),command:{type:'order.status',payload:{orderId:currentId,status:'repair'}}});
  await action(page,'session','[data-action=refresh]');
  await page.locator('.status.repair').waitFor();
  await page.reload();
  await page.locator('.status.repair').waitFor();
  stage='desktop history';
  await capture(page,1440,1000);
  stage='mobile history';
  await capture(page,390,844);
  stage='smallest authenticated header';
  await capture(page,320,640);
  await page.setViewportSize({width:390,height:844});
  stage='change password';
  await page.locator('.manage details').filter({has:page.locator('#change')}).locator('summary').click();
  for(const [name,value] of Object.entries({oldPassword:password,password:nextPassword,confirm:nextPassword})){
    await page.fill('#change [name='+name+']',value);
  }
  await action(page,'password','#change [type=submit]');
  await page.locator('#update',{hasText:'Пароль изменён'}).waitFor();
  await action(page,'logout','[data-action=logout]');
  await page.locator('#auth').waitFor();
  stage='old password rejected and new password accepted';
  for(const [value,status] of [[password,401],[nextPassword,200]]){
    await page.fill('#auth [name=login]',login);
    await page.fill('#auth [name=password]',value);
    await action(page,'login','#auth [type=submit]',status);
    if(status===401)await page.locator('#auth [role=alert]',{hasText:'Проверьте'}).waitFor();
  }
  await page.locator('.status.repair').waitFor();
  stage='revoke one repair';
  await changeAccess(currentId,'revoke');
  await action(page,'session','[data-action=refresh]');
  await page.locator('.status.repair').waitFor({state:'detached'});
  assert.equal(await page.locator('section.repair').count(),2);
  assert.equal(await page.locator('.status.issued').count(),1);
  await page.reload();
  await page.locator('.status.issued').waitFor();
  assert.ok(!(await page.locator('#devices').innerText()).includes('12560'));
  stage='reviewed archive text and withdrawal';
  const history=page.locator('.archive-summary div');
  assert.equal(await history.count(),0);
  const summary={works:'Проверка разъёма\nЧистка контактов <b>USB</b>',parts:'Шлейф '+('A'.repeat(90))};
  await changeAccess(historyId,'revoke');
  await attach(page,await changeAccess(historyId,'invite',summary));
  await history.first().waitFor();
  assert.deepEqual(await history.allTextContents(),[summary.works,summary.parts]);
  assert.equal(await page.locator('.archive-summary b').count(),0);
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:820});
    assert.ok(await history.evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  await page.reload();
  await history.first().waitFor();
  await changeAccess(historyId,'revoke');
  await action(page,'session','[data-action=refresh]');
  await history.first().waitFor({state:'detached'});
  assert.equal(await page.locator('section.repair').count(),1);
  stage='network and diagnostics';
  assert.ok(observed>10);
  assert.equal(blocked,0);
  assert.equal(badHttp,0);
  assert.equal(jsErrors,0);
  assert.equal(leaked,false);
}
try{
  await exercise();
  console.log('Portal HTTP UI passed. Local search, feedback, registration, three repairs, status, password and revocation. No observed external requests or sensitive URL/console values.');
  for(const file of outputs)console.log(file);
}catch(error){
  // Do not echo Playwright's raw form data, URLs or response bodies on failure.
  console.error('Portal HTTP UI failed at '+stage+' ('+error.name+', line '+(error.stack?.match(/test-portal-ui\.mjs:(\d+):/)?.[1]||'?')+').');
  process.exitCode=1;
}finally{
  await browser?.close();
  if(portal?.listening)await new Promise(resolve=>portal.close(resolve));
  if(crm?.listening)await new Promise(resolve=>crm.remobileShutdown(resolve));
  for(const file of [dbPath,portalDbPath])for(const suffix of ['','-wal','-shm']){
    if(existsSync(file+suffix))unlinkSync(file+suffix);
  }
  rmdirSync(temp);
}
