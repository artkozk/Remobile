import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {startServer} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';

// Both servers and the browser are disposable. No access to other local apps.
process.env.REMOBILE_LOCAL_ONLY='1';
const servers=[],allowed=new Set(),logs=[],log=console.log;
const clientKey='x-remobile-client',secret=randomUUID();
async function localServer(){
  const probe=createServer().listen(0,'127.0.0.1');
  await once(probe,'listening');
  const {port}=probe.address(),origin='http://127.0.0.1:'+port;
  await new Promise(resolve=>probe.close(resolve));
  const username='user-'+port,password=randomUUID();
  const server=startServer({dbPath:':memory:',username,hash:passwordHash(password),secret,port,origin});
  servers.push(server);
  await once(server,'listening');
  allowed.add(origin);
  return {origin,port,username,password};
}
let browser;
try{
  console.log=(...args)=>logs.push(args.join(' '));
  const first=await localServer(),second=await localServer();
  browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
  const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    return allowed.has(url.origin)&&url.pathname!=='/api/suppliers'?route.continue():route.abort();
  });
  const a=await context.newPage(),b=await context.newPage();
  const client=page=>page.evaluate(()=>localStorage.getItem('remobile.client'));
  const login=async(page,site)=>{
    page.setDefaultTimeout(7500);
    await page.goto(site.origin+'/login');
    assert.equal(await page.locator('#login-form').getAttribute('method'),'post');
    await page.fill('[name=username]',site.username);
    await page.fill('[name=password]',site.password);
    await page.click('#login-form button');
    await page.waitForSelector('.app-shell');
    const proof=await client(page);
    assert.ok(proof?.length===43);
    return proof;
  };
  const keyA=await login(a,first),keyB=await login(b,second);
  assert.ok(keyA!==keyB&&await client(a)===keyA);
  // A browser sends same-host cookies to both ports even though JS storage
  // is isolated. The markers alone must be useless for reading or changing CRM.
  const cookies=await context.cookies(second.origin);
  assert.equal(cookies.filter(c=>c.name.startsWith('remobile_session_')).length,2);
  assert.ok(cookies.every(c=>c.httpOnly&&c.sameSite==='Lax'));
  assert.ok(cookies.every(c=>!Buffer.from(c.value.split('.')[0],'base64url').toString().includes('user-')));
  const marker=randomUUID();
  await context.addCookies([{name:'other_app_cookie',value:marker,url:first.origin}]);
  const api=async(site,path,key,extra={})=>{
    const res=await context.request.get(site.origin+'/api/'+path,{headers:{...(key?{[clientKey]:key}:{}),...extra}});
    assert.ok(!JSON.stringify(res.headers()).includes(marker));
    return res;
  };
  for(const path of ['session','workspace','backup','staff','transfer/export?kind=orders','suppliers/smart48/status']){
    assert.equal((await api(first,path)).status(),401,path);
    assert.equal((await api(first,path,keyB)).status(),401,path);
    assert.equal((await api(second,path,keyA)).status(),401,path);
  }
  assert.equal((await api(first,'workspace',keyA,{origin:second.origin})).status(),403);
  const aSession=await api(first,'session',keyA,{authorization:'Bearer '+marker,'x-real-ip':marker});
  assert.equal((await aSession.json()).session.username,first.username);
  assert.equal((await (await api(second,'session',keyB)).json()).session.username,second.username);
  const stale=await context.request.post(first.origin+'/api/logout',{headers:{origin:first.origin,[clientKey]:keyB}});
  assert.equal(stale.status(),401);
  assert.equal((await api(first,'workspace',keyA)).status(),200);
  const rejected=await a.evaluate(async dest=>{
    const {apiFetch}=await import('/remobile/http-client.js');
    try{await apiFetch(dest+'/api/session');return false;}catch{return true;}
  },second.origin);
  assert.ok(rejected);
  await a.click('nav [data-page=settings]');
  for(const width of [1366,390,320]){
    await a.setViewportSize({width,height:790});
    const help=a.locator('[data-shift-help]');
    assert.equal(await help.isVisible(),true);
    await help.click();
    await a.getByText('Сверить смену',{exact:true}).waitFor();
    assert.match(await a.locator('#drawer').innerText(),/Подтвердить выдачу/);
    assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      document.querySelector('.drawer-content').scrollWidth<=document.querySelector('.drawer-content').clientWidth+1));
    if(process.env.SHIFT_HELP_DIR){
      await mkdir(process.env.SHIFT_HELP_DIR,{recursive:true});
      await a.screenshot({animations:'disabled',path:join(process.env.SHIFT_HELP_DIR,'help-'+width+'.png')});
    }
    await a.click('#drawer [data-action=close]');
  }
  await a.click('[data-settings-tab=launch]');
  const downloading=a.waitForEvent('download');
  await a.click('[data-action=download-backup]');
  const data=await readFile(await (await downloading).path(),'utf8');
  assert.equal(JSON.parse(data).format,'remobile-backup-v1');
  for(const value of [keyA,keyB,marker,secret,first.password,second.password,...cookies.map(c=>c.value)]){
    assert.ok(!data.includes(value)&&!logs.join('').includes(value));
  }
  const old=await context.newPage();
  await old.goto(first.origin+'/');
  await old.waitForSelector('.app-shell');
  await a.click('[data-action=mobile]');
  await a.click('.staff-logout');
  await a.waitForURL(first.origin+'/login');
  await old.waitForURL(first.origin+'/login');
  assert.equal((await api(first,'workspace',keyA)).status(),401);
  assert.equal((await api(second,'workspace',keyB)).status(),200);
  assert.ok((await context.cookies()).some(c=>c.name==='other_app_cookie'&&c.value===marker));
  assert.equal(await client(a),null);
  assert.ok(await client(b)===keyB);
}finally{
  console.log=log;
  await browser?.close();
  await Promise.all(servers.map(server=>new Promise(resolve=>server.remobileShutdown(resolve))));
}
console.log('Два временных порта · проверены отдельные входы, защита API, выход, копия, справка, отсутствие данных запроса в журнале.');
