import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer as reserveSocket} from 'node:net';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmdirSync,unlinkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright-core';
import {emptyState} from '../server/domain.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {startServer} from '../server/self-host/index.mjs';
import {startPortal} from '../server/portal/index.mjs';
import {invitationPage} from '../server/self-host/login-page.mjs';
import {render} from '../server/portal/site.mjs';

// The two ports, both databases, actor credentials and browser profile are disposable.
// Do not use any workshop settings inherited from a development shell.
process.env.REMOBILE_LOCAL_ONLY='1';
const host='127.0.0.1',base='http://'+host+':';
const staticMode=process.argv[2]==='--static';
const temp=staticMode?'':mkdtempSync(join(tmpdir(),'remobile-portal-http-'));
const dbPath=join(temp,'workshop.sqlite'),portalDbPath=join(temp,'accounts.sqlite');
const shotPath=process.argv[staticMode?3:2];
const shots=shotPath?resolve(shotPath):null;
const staffLogin='operator-'+randomUUID(),staffPassword=randomUUID(),login='demo.client';
const password=randomUUID(),nextPassword=randomUUID(),hidden=randomUUID();
const enquiry={name:'Проверка',contact:'demo-service@example.invalid',message:'На дисплее появились полосы'};
const serial='DEMO-13-001',tabletSerial='DEMO-TAB-02';
const sensitive=[staffLogin,staffPassword,login,password,nextPassword,hidden,enquiry.contact,enquiry.message,serial,tabletSerial];
const model='iPhone 13 Pro Max',tablet='iPad Air 5';
const currentId=randomUUID(),historyId=randomUUID(),tabletId=randomUUID(),activationId=randomUUID();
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
    state.orders=[active,checking,{...checking,id:randomUUID(),number:11996,device:hidden},
      {...checking,id:activationId,number:11834,device:'Контрольный планшет',serial:'DEMO-NEW-02'}];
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
  portal=startPortal({origin,port,dbPath,portalDbPath,trustProxy:false,staffLogin:false});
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
  await page.click('#open-search');
  await page.fill('#query','айфон 13 про макс');
  await page.locator('#matches [role=option]',{hasText:model}).first().waitFor();
  await page.press('#query','ArrowDown');
  await page.press('#query','Enter');
  await page.waitForURL(origin+'/remont-telefonov/iphone/iphone-13-pro-max/');
  assert.ok((await page.locator('h1:visible').innerText()).includes(model));
  const rate=page.locator('[data-service="desktop"]',{hasText:'Замена экрана (оригинал)'});
  await rate.evaluate(el=>{const group=el.closest('details');if(group)group.open=true;});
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
  stage='fresh claim after closing a failed form';
  const claimSummary=page.locator('#claim-box summary');
  await claimSummary.click();
  await page.waitForFunction(()=>document.querySelector('#claim [name=code]').value==='');
  await claimSummary.click();
  assert.equal(await page.locator('#claim [role=alert]').innerText(),'');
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
  stage='first visit with receipt and single-use code';
  await action(page,'logout','[data-action=logout]');
  const activationCode=await changeAccess(activationId,'invite');
  const {customerId}=await operator('portal/order?orderId='+activationId);
  assert.ok(/^[1-9]\d{7}$/.test(customerId));
  sensitive.push(customerId);
  await page.click('[data-tab=activate]');
  for(const [name,value] of Object.entries({customerId,code:activationCode,password,confirm:password})){
    await page.fill('#auth [name='+name+']',value);
  }
  await page.check('#auth [name=accept]');
  await action(page,'activate','#auth [type=submit]');
  await page.locator('.repair h3',{hasText:'11834'}).waitFor();
  assert.equal(await page.locator('.repair').count(),1);
  assert.ok((await page.locator('#identity').textContent()).includes(customerId));
  await attach(page,activationCode,400);
  await action(page,'logout','[data-action=logout]');
  await page.fill('#auth [name=login]',customerId);
  await page.fill('#auth [name=password]',password);
  await action(page,'login','#auth [type=submit]');
  await page.locator('.repair h3',{hasText:'11834'}).waitFor();
  assert.equal(await page.locator('.repair').count(),1);
  stage='network and diagnostics';
  assert.ok(observed>10);
  assert.equal(blocked,0);
  assert.equal(badHttp,0);
  assert.equal(jsErrors,0);
  assert.equal(leaked,false);
}
try{
  if(staticMode){
    await staticSignIn();
    console.log('Portal static UI passed. Shared entry, activation, returning customers, invitations, isolation and narrow screens.');
  }else{
    await exercise();
    console.log('Portal HTTP UI passed. Local search, feedback, registration, three repairs, status, password and revocation. No observed external requests or sensitive URL/console values.');
  }
  for(const file of outputs)console.log(file);
}catch(error){
  // Do not echo Playwright's raw form data, URLs or response bodies on failure.
  console.error('Portal UI failed at '+stage+' ('+error.name+', line '+(error.stack?.match(/test-portal-ui\.mjs:(\d+):/)?.[1]||'?')+').');
  process.exitCode=1;
}finally{
  await browser?.close();
  if(portal?.listening)await new Promise(resolve=>portal.close(resolve));
  if(crm?.listening)await new Promise(resolve=>crm.remobileShutdown(resolve));
  if(!staticMode){
    for(const file of [dbPath,portalDbPath])for(const suffix of ['','-wal','-shm']){
      if(existsSync(file+suffix))unlinkSync(file+suffix);
    }
    rmdirSync(temp);
  }
}

// Render the actual templates and modules but intercept every request in Chromium.
// No server, listener, database, saved browser profile or external URL is used in this mode.
async function staticSignIn(){
  const url='https://portal.example.invalid',cabinet=url+'/cabinet/';
  const customerId='73519624',code=randomUUID().slice(0,24),client=randomUUID();
  sensitive.push(customerId,code,client);
  const guest={user:null,devices:[]};
  const known={user:{customerId,login:customerId},devices:[{device:model,orders:[
    {number:12560,status:'approval',statusLabel:'На согласовании',works:[],parts:[],totalKopeks:650000}
  ]}]};
  let staff=false,account=guest,staffResult=401,sessions=0,customerOffline=false,pendingCheck;
  const posts=[];
  browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined,
    args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
  const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  context.on('console',message=>audit(message.text()));
  context.on('weberror',()=>jsErrors++);
  await context.route('**/*',async route=>{
    const request=route.request(),target=new URL(request.url()),path=target.pathname;
    audit(target.href);
    if(target.origin!==url||target.search){blocked++;return route.abort();}
    if(path==='/cabinet/')return route.fulfill({contentType:'text/html; charset=utf-8',body:render(path,url,{staffLogin:staff})});
    if(path==='/login')return route.fulfill({contentType:'text/html; charset=utf-8',body:invitationPage});
    if(path==='/office/')return route.fulfill({contentType:'text/html',body:'<main>CRM</main>'});
    if(path==='/api/customer/session'){
      sessions++;
      if(pendingCheck)await pendingCheck.promise;
      if(customerOffline)return route.fulfill({status:503,json:{error:'Временно недоступно.'}});
      return route.fulfill({json:account});
    }
    if(path.startsWith('/api/')&&request.method()==='POST'){
      posts.push({path,body:request.postDataJSON()});
      if(path==='/api/register')return route.fulfill({json:{ok:true}});
      if(path==='/api/sign-in'&&staff){
        assert.equal(request.headers()['content-type'],'application/json');
        const id=posts.at(-1).body.login;
        if(id===customerId||id===login){
          account=id===customerId?known:{user:{login},devices:[]};
          return route.fulfill({json:{ok:true,scope:'customer',...account}});
        }
        if(staffResult===401||staffResult===429)return route.fulfill({status:staffResult,json:{ok:false,error:'Неверные данные.'}});
        return route.fulfill({json:{ok:true,scope:'staff',...(staffResult===200?{client}:{})}});
      }
      if(path==='/api/customer/logout')account=guest;
      else if(path==='/api/customer/activate'||path==='/api/customer/login')account=known;
      else if(path==='/api/customer/register')account={user:{login},devices:[]};
      else {blocked++;return route.abort();}
      return route.fulfill({json:account});
    }
    if(/^\/(?:portal\/(?:account\.js|site\.js|site\.css|media\/(?:service-reception\.webp|favicon\.png))|fonts\/inter-(?:latin|cyrillic)\.woff2|remobile\/(?:http-client\.js|login\.js|styles\.css|login\.css|logo\.svg))$/.test(path)){
      const type={svg:'image/svg+xml',js:'text/javascript',css:'text/css',woff2:'font/woff2',webp:'image/webp',png:'image/png'}[path.split('.').pop()];
      return route.fulfill({body:readFileSync(new URL('../public'+path,import.meta.url)),contentType:type});
    }
    blocked++;
    return route.abort();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(4500);
  page.on('framenavigated',frame=>audit(frame.url()));
  const mode=kind=>page.locator('#auth[data-kind='+kind+']').waitFor();
  const fill=async values=>{
    for(const [name,value] of Object.entries(values))await page.fill('#auth [name='+name+']',value);
  };
  const submit=()=>page.click('#auth [type=submit]');
  const checkPost=(path,body)=>{
    const call=posts.shift();
    assert.ok(call?.path===path&&Object.keys(call.body).length===Object.keys(body).length&&
      Object.entries(body).every(([key,value])=>call.body[key]===value));
    assert.equal(posts.length,0);
  };
  async function layouts(kind){
    await mode(kind);
    if(kind==='login'){
      assert.equal(await page.title(),'Вход в Remobile | Remobile');
      assert.equal(await page.locator('#auth').getAttribute('action'),'/api/sign-in');
      assert.equal(await page.locator('[data-tab=customer],[data-tab=staff],#staff-fields').count(),0);
      assert.equal(await page.getByLabel('Логин или ID клиента').getAttribute('autocomplete'),'username');
      assert.equal(await page.locator('#auth [name=password]').getAttribute('autocomplete'),'current-password');
      assert.equal(await page.getByPlaceholder('Логин или 8 цифр с квитанции').evaluate(input=>
        input.type==='text'&&!input.inputMode&&!input.pattern),true);
    }
    for(const [width,height] of [[1366,920],[320,640],[390,844]]){
      await page.setViewportSize({width,height});
      await page.evaluate(async()=>{
        window.scrollTo(0,0);
        await document.fonts.ready;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      });
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
        [...document.querySelectorAll('#account button,#account input,#account a,#auth label')].every(el=>{
          const rect=el.getBoundingClientRect();
          return !rect.width||rect.left>=0&&rect.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1;
        })));
      if(shots&&width!==320){
        assert.ok(await page.locator('#auth input').evaluateAll(nodes=>nodes.every(n=>n.type==='checkbox'?!n.checked:!n.value)));
        mkdirSync(shots,{recursive:true});
        const file=join(shots,'entry-'+kind+'-'+width+'.png');
        await page.screenshot({path:file,animations:'disabled'});
        outputs.push(file);
      }
    }
  }
  stage='customer only and legacy registration';
  const publicHTML=render('/cabinet/',url);
  assert(!publicHTML.includes('/api/sign-in')&&publicHTML.includes('/api/customer/login')&&!publicHTML.includes('staff-fields')&&!publicHTML.includes('/login#register'));
  await page.goto(cabinet+'#staff');
  await mode('login');
  assert.equal(await page.locator('[data-tab=staff]').count(),0);
  await page.click('[data-tab=register]');
  await layouts('register');
  await fill({login,password,confirm:password});
  await page.check('#auth [name=accept]');
  await submit();
  await page.locator('#claim-box[open]').waitFor();
  checkPost('/api/customer/register',{login,password,consent:true});
  await page.click('[data-action=logout]');
  await mode('login');
  checkPost('/api/customer/logout',{});
  await fill({login,password});
  await submit();
  await page.locator('.repair').waitFor();
  checkPost('/api/customer/login',{login,password});
  stage='shared form independent of customer availability';
  account=guest;
  staff=true;
  customerOffline=true;
  await page.goto(cabinet);
  await page.reload();
  await page.click('.retry-access a[href="#login"]');
  await mode('login');
  customerOffline=false;
  stage='shared form and invitation';
  await page.goto(cabinet);
  await page.reload();
  await layouts('login');
  await page.getByText('Принять приглашение').click();
  await page.waitForURL(url+'/login#register');
  await page.locator('#register-form').waitFor();
  assert.equal(await page.locator('#login-form,[data-auth=login]').count(),0);
  await page.getByText('Вернуться ко входу').click();
  await page.waitForURL(cabinet+'#login');
  await mode('login');
  await page.getByText('Принять приглашение').click();
  for(const [name,value] of Object.entries({code,username:staffLogin,password:staffPassword,confirm:staffPassword})){
    await page.fill('#register-form [name='+name+']',value);
  }
  await page.click('#register-form [type=submit]');
  await page.waitForURL(cabinet+'#login');
  await mode('login');
  checkPost('/api/register',{username:staffLogin,password:staffPassword,code});
  await fill({login,password});
  await page.click('[data-tab=register]');
  await page.click('[data-tab=login]');
  await mode('login');
  assert.equal(await page.inputValue('[name=login]'),'');
  assert.equal(await page.inputValue('[name=password]'),'');
  assert.equal(posts.length,0);
  stage='activate and validate fields';
  await page.click('[data-tab=activate]');
  await layouts('activate');
  await fill({customerId:'1234',code,password,confirm:nextPassword});
  await submit();
  assert.ok(await page.locator('[name=customerId]').evaluate(input=>!input.validity.valid));
  await fill({customerId});
  await submit();
  assert.ok(await page.locator('[name=accept]').evaluate(input=>!input.validity.valid));
  await page.check('[name=accept]');
  await submit();
  await page.locator('#auth [role=alert]',{hasText:'Пароли не совпадают'}).waitFor();
  assert.equal(posts.length,0);
  await fill({confirm:password});
  await submit();
  await page.locator('.repair .status').waitFor();
  assert.equal(await page.title(),'Мои устройства | Remobile');
  checkPost('/api/customer/activate',{customerId,code,password,consent:true});
  assert.ok((await page.locator('#identity').textContent()).includes(customerId));
  await page.click('[data-action=logout]');
  await mode('login');
  checkPost('/api/customer/logout',{});
  stage='returning client by legacy login and receipt ID';
  await fill({login,password});
  await submit();
  await page.locator('#claim-box[open]').waitFor();
  checkPost('/api/sign-in',{login,password});
  await page.click('[data-action=logout]');
  await mode('login');
  checkPost('/api/customer/logout',{});
  await fill({login:customerId,password});
  await submit();
  await page.locator('.repair').waitFor();
  checkPost('/api/sign-in',{login:customerId,password});
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  stage='returning to an open form checks session and preserves same-customer input';
  const resume=async()=>{
    const count=sessions;
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await page.locator('#account[aria-busy=false]').waitFor();
    assert.equal(sessions,count+1);
  };
  await page.locator('#claim-box summary').click();
  await page.focus('#claim [name=code]');
  await resume();
  assert.equal(await page.locator('#claim [name=code]:focus').count(),1);
  await page.getByText('Сменить пароль',{exact:true}).click();
  await resume();
  assert.ok(await page.locator('#change').isVisible());
  await page.fill('#change [name=oldPassword]',password);
  account={...known,devices:[]};
  await resume();
  assert.equal(await page.locator('.device').count(),0);
  assert.ok(await page.inputValue('#change [name=oldPassword]')===password);
  account={user:{login},devices:[]};
  await resume();
  assert.equal(await page.inputValue('#change [name=oldPassword]'),'');
  assert.ok((await page.locator('#identity').textContent()).includes(login));
  await page.fill('#claim [name=code]',code);
  account=guest;
  stage='do not send a code until a pending session check finishes';
  pendingCheck=Promise.withResolvers();
  try{
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await page.locator('#account[aria-busy=true]').waitFor();
    assert.ok(await page.locator('#claim [type=submit]').isDisabled());
    await page.press('#claim [name=code]','Enter');
  }finally{pendingCheck.resolve();pendingCheck=null;}
  await mode('login');
  assert.equal(await page.locator('#devices,#claim,#change').count(),0);
  assert.equal(posts.length,0);
  account=known;
  await page.reload();
  await page.locator('.repair').waitFor();
  stage='changing account while a customer session is active';
  const before=sessions;
  await page.getByText('Войти в другой аккаунт').click();
  await mode('login');
  assert.equal(page.url(),cabinet+'#login');
  assert.equal(await page.locator('#devices').count(),0);
  await page.reload();
  await mode('login');
  await page.goto(cabinet+'#staff');
  await page.reload();
  await mode('login');
  assert.equal(sessions,before);
  await fill({login:customerId,password});
  await submit();
  await page.locator('.repair').waitFor();
  checkPost('/api/sign-in',{login:customerId,password});
  assert.equal(page.url(),cabinet);
  await page.reload();
  await page.locator('.repair').waitFor();
  await page.goto(cabinet+'#login');
  stage='staff failures, throttling and missing browser marker';
  const credentials={login:staffLogin,password:staffPassword};
  for(const [result,label] of [[401,'Проверьте'],[429,'Слишком много попыток'],['missing-marker','Не удалось войти']]){
    staffResult=result;
    await fill(credentials);
    await submit();
    await page.locator('#auth [role=alert]',{hasText:label}).waitFor();
    checkPost('/api/sign-in',credentials);
    assert.equal(await page.inputValue('[name=password]'),'');
    assert.equal(await page.evaluate(()=>localStorage.length),0);
  }
  stage='staff success';
  staffResult=200;
  await fill(credentials);
  await submit();
  await page.waitForURL(url+'/office/');
  checkPost('/api/sign-in',credentials);
  const state=await page.evaluate(()=>({marker:localStorage.getItem('remobile.client'),count:localStorage.length,
    browser:JSON.stringify([location.href,history.state,sessionStorage])}));
  assert.ok(state.marker===client&&state.count===1);
  audit(state.browser);
  assert.equal(blocked,0);
  assert.equal(jsErrors,0);
  assert.equal(leaked,false);
}
