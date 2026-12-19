// Entirely synthetic. No network listener, browser profile, database or credentials.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {render} from '../server/portal/site.mjs';

const origin='https://boot.invalid';
const browser=await chromium.launch();
const types={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',woff:'font/woff',woff2:'font/woff2',svg:'image/svg+xml'};
async function check(path,fault){
  const page=await browser.newPage({javaScriptEnabled:fault!=='disabled',serviceWorkers:'block',
    reducedMotion:'reduce',viewport:{width:390,height:844}});
  const office=path==='/office/';
  const api=office?'/api/workspace':'/api/customer/session';
  let views=0,reads=0;
  const rejected=[];
  page.on('pageerror',err=>rejected.push(err.message));
  const pending=Promise.withResolvers();
  if(fault==='timeout')await page.addInitScript(()=>{
    // Keep the 30s contract but accelerate the timer in this disposable page.
    const timeout=AbortSignal.timeout.bind(AbortSignal);
    AbortSignal.timeout=ms=>timeout(ms===30000?200:ms);
  });
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(request.method()!=='GET'||url.origin!==origin){rejected.push(request.method());return route.abort();}
    let file=url.pathname;
    if(request.isNavigationRequest()){
      views++;
      if(!office)return route.fulfill({contentType:'text/html; charset=utf-8',body:render('/cabinet/',origin,{staffLogin:true})});
      file='/remobile/index.html';
    }
    if(file===api){
      reads++;
      if(['pending','timeout'].includes(fault)&&reads===1)await pending.promise;
      if(office||fault==='offline')return route.abort('failed');
      return route.fulfill({json:{user:null}});
    }
    if(fault==='script'&&views===1&&file===(office?'/remobile/shared.js':'/portal/account.js'))return route.abort();
    if(!/^\/(?:remobile|portal|fonts)\/[\w.-]+$/.test(file))return route.fulfill({status:204});
    return route.fulfill({contentType:types[file.split('.').at(-1)],body:await readFile(new URL('../public'+file,import.meta.url))});
  });
  try{
    await page.goto(origin+path);
    const retry=page.getByText('Повторить',{exact:true});
    if(fault==='pending'||fault==='script'){
      assert.equal(await retry.isVisible(),false);
      await page.locator('.boot-retry').evaluate(node=>{
        const [animation]=node.getAnimations();
        if(animation.effect.getTiming().duration!==10000)throw Error('Missing retry delay');
        animation.finish();
      });
    }
    await retry.waitFor({timeout:3000});
    assert.equal(views,1);
    assert.equal(reads,['pending','offline','timeout'].includes(fault)?1:0);
    if(fault==='offline'||fault==='timeout'){
      await Promise.all([page.waitForRequest(req=>new URL(req.url()).pathname===api),retry.click()]);
      assert.equal(views,1);
    }else{
      await Promise.all([page.waitForEvent('domcontentloaded'),retry.click()]);
      assert.equal(views,2);
      assert.equal(new URL(page.url()).hash,new URL(origin+path).hash);
      if(fault!=='disabled'){
        await page.locator(office?'.error-screen':'#auth').waitFor({timeout:3000});
        assert.equal(await page.locator('.boot-retry').count(),0);
      }
    }
    assert.deepEqual(rejected,[]);
    console.log(path,fault,'manual GET retry passed');
  }finally{pending.resolve();await page.close();}
}
try{
  for(const path of ['/office/','/cabinet/']){
    for(const fault of ['script','pending','disabled','offline'])await check(fault==='script'&&path==='/cabinet/'?path+'#login':path,fault);
  }
  await check('/office/','timeout');
}finally{await browser.close();}
