import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {startServer} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';

// Disposable Chromium profiles, in-memory SQLite, loopback only. No browser
// traces, clipboard reads or screenshots containing credentials.
const probe=createServer().listen(0,'127.0.0.1');
await once(probe,'listening');
const {port}=probe.address(),origin='http://127.0.0.1:'+port;
await new Promise(resolve=>probe.close(resolve));
process.env.REMOBILE_LOCAL_ONLY='1';
const password=randomUUID(),workerPassword=' '+randomUUID()+' ';
const server=startServer({dbPath:':memory:',origin,port,host:'127.0.0.1',username:'QA-Owner',hash:passwordHash(password),secret:randomUUID()});
const privateValues=[password,workerPassword.trim()];
let browser;
try{
  await once(server,'listening');
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-background-networking']});
  let errors=0,registrations=0,leak=false;
  async function fresh(){
    const page=await browser.newPage({viewport:{width:1366,height:840},locale:'ru-RU',serviceWorkers:'block'});
    page.setDefaultTimeout(7500);
    page.on('pageerror',()=>errors++);
    page.on('console',message=>{if(privateValues.some(value=>message.text().includes(value)))leak=true;});
    await page.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url());
      if(privateValues.some(value=>req.url().includes(value)))leak=true;
      if(url.origin!==origin||url.pathname==='/api/suppliers')return route.abort();
      if(url.pathname==='/api/register'){
        registrations++;
        if(req.method()!=='POST'||url.search||Object.keys(req.postDataJSON()).sort().join(',')!=='code,password,username')leak=true;
      }
      return route.continue();
    });
    await page.goto(origin+'/login');
    return page;
  }
  async function layout(page,name){
    for(const width of [1366,390,320]){
      await page.setViewportSize({width,height:width===320?568:840});
      const overflow=await page.evaluate(async()=>{
        await document.fonts.ready;
        return [...document.querySelectorAll('html,.login-card,.login-card .btn,.login-card form,#staff-panel,.staff-row,.staff-actions,.staff-editor,.staff-panel .btn,.staff-code,.staff-code code')]
          .filter(node=>node.clientWidth&&node.scrollWidth>node.clientWidth+1).map(node=>node.className||node.tagName);
      });
      assert.deepEqual(overflow,[],name+' '+width+'px');
      if(process.env.VISUAL_DIR){
        await mkdir(process.env.VISUAL_DIR,{recursive:true});
        await page.screenshot({path:join(process.env.VISUAL_DIR,name+'-'+width+'.png'),fullPage:true,
          mask:[page.locator('[data-invitation-code]')],maskColor:'#dae3f0'});
      }
    }
  }
  async function fill(page,selector,value){
    // Avoid including generated credentials in an exception call log.
    try{await page.fill(selector,value);}
    catch{throw new Error('Cannot fill '+selector);}
  }
  const owner=await fresh(),employee=await fresh();
  await layout(owner,'login');
  await owner.click('.login-recovery summary');
  assert.ok(await owner.locator('.login-recovery p').isVisible());
  await layout(owner,'recovery');
  await owner.click('.login-recovery summary');
  await fill(owner,'#login-form [name=username]','  qa-owner ');
  await fill(owner,'#login-form [name=password]',password);
  await owner.click('#login-form button[type=submit]');
  await owner.waitForSelector('.staff-logout',{state:'attached'});
  await owner.setViewportSize({width:1366,height:840});
  await owner.click('nav [data-page=settings]');
  await owner.click('[data-settings-tab=staff]');
  async function invite(name){
    await owner.click('[data-staff=invite]');
    await fill(owner,'#staff-form [name=name]',name);
    assert.equal(await owner.inputValue('#staff-form [name=role]'),'technician');
    assert.equal(await owner.inputValue('#staff-form [name=scope]'),'own');
    assert.equal(await owner.locator('#staff-form [name=password]').count(),0);
    if(!registrations)await layout(owner,'invite');
    await owner.click('#staff-form [type=submit]');
    const code=await owner.locator('[data-invitation-code]').textContent();
    assert.ok(code&&code.length===32);
    privateValues.push(code);
    if(!registrations)await layout(owner,'code');
    await owner.click('.staff-code [data-staff=refresh]');
    await owner.waitForSelector('[data-staff=cancelInvite]');
    assert.ok(!(await owner.locator('#staff-panel').innerText()).includes(code));
    return code;
  }
  const code=await invite('Алина Смирнова');
  await layout(owner,'pending');
  await employee.click('[data-auth=register]');
  await layout(employee,'register');
  const input=(key,value)=>fill(employee,'#register-form [name='+key+']',value);
  await input('code',code);
  await input('username','qa-employee');
  await input('password',workerPassword);
  await input('confirm',workerPassword.trim());
  await employee.click('#register-form [type=submit]');
  await employee.waitForSelector('#register-error:not(:empty)');
  assert.equal(registrations,0);
  await input('confirm',workerPassword);
  await employee.click('#register-form [type=submit]');
  await employee.waitForSelector('#login-success:not(:empty)');
  assert.equal(registrations,1);
  assert.equal((await employee.context().cookies()).length,0);
  assert.equal(await employee.inputValue('#login-form [name=username]'),'qa-employee');
  assert.ok(await employee.evaluate(()=>[...document.querySelectorAll('[type=password]')].every(input=>!input.value)));
  await fill(employee,'#login-form [name=password]',workerPassword);
  await employee.click('#login-form [type=submit]');
  await employee.waitForSelector('.staff-logout',{state:'attached'});
  await employee.setViewportSize({width:1366,height:840});
  assert.ok(!await employee.locator('[data-page=settings]').first().isVisible());
  await owner.click('.panel-heading [data-staff=refresh]');
  await owner.locator('[data-account]').filter({hasText:'qa-employee'}).waitFor();
  assert.equal(await owner.locator('[data-staff=cancelInvite]').count(),0);
  await invite('Ожидает отмены');
  await owner.click('[data-staff=cancelInvite]');
  await owner.click('#staff-form [type=submit]');
  await owner.waitForSelector('[data-staff=invite]:enabled');
  assert.equal(await owner.locator('[data-staff=cancelInvite]').count(),0);
  for(const page of [owner,employee]){
    const stored=await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]));
    assert.ok(privateValues.every(value=>!stored.includes(value)));
  }
  assert.equal(errors,0);
  assert.equal(leak,false);
  console.log('Verified invitation, signup, independent employee login, cancellation and layout at 1366, 390 and 320 px.');
}finally{
  await browser?.close();
  await new Promise(resolve=>server.remobileShutdown(resolve));
}
