// All requests, including widget frames and the test enquiry, terminate in memory.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {paths,render,searchItems} from '../server/portal/site.mjs';

const origin='https://service.invalid';
const model='/remont-telefonov/iphone/iphone-13-pro-max/';
const types={css:'text/css',js:'text/javascript',woff2:'font/woff2',webp:'image/webp',jpg:'image/jpeg',png:'image/png'};
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
try {
  const blocked=[],errors=[],widgets=[],messages=[];
  const ctx=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await ctx.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));
  let signedIn=false;
  await ctx.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    if(url.origin==='https://yandex.ru'&&req.resourceType()==='document'){
      widgets.push(path);
      return route.fulfill({contentType:'text/html',body:'<p>Test</p>'});
    }
    if(url.origin===origin){
      if(path==='/api/customer/feedback'&&req.method()==='POST'){
        messages.push(req.postDataJSON());
        return messages.length===1?route.fulfill({status:400,json:{error:'Проверьте телефон'}}):route.fulfill({json:{ok:true}});
      }
      if(path==='/api/customer/signed-in')return route.fulfill({json:{signedIn}});
      if(path==='/portal/search.json')return route.fulfill({json:searchItems});
      if(paths.includes(path)||path==='/cabinet/')return route.fulfill({
        contentType:'text/html; charset=utf-8',body:render(path,origin,{staffLogin:true})
      });
      if(path.startsWith('/portal/')||path.startsWith('/fonts/'))return route.fulfill({
        contentType:types[path.split('.').pop()],body:readFileSync(new URL('../public'+path,import.meta.url))
      });
    }
    blocked.push(path);
    return route.abort();
  });
  for(const width of [320,390,640,1024,1101,1181,1440]){
    await page.setViewportSize({width,height:900});
    signedIn=true;
    await page.goto(origin+'/');
    await page.getByText('Мои устройства',{exact:true}).first().waitFor();
    assert.ok(await page.evaluate(()=>{
      const head=document.querySelector('.head');
      const nodes=Array.from(head.children).filter(el=>el.offsetWidth).map(el=>el.getBoundingClientRect());
      return head.offsetHeight===64&&nodes.every((r,i)=>r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=64&&(!i||r.x>=nodes[i-1].right-1));
    }),'header '+width);
    if(width!==390&&width!==1440)continue;
    if(width===390){
      await page.click('#mobile-menu-btn');
      await page.locator('#mobile-menu').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#mobile-menu').waitFor({state:'hidden'});
    }
    assert.equal(widgets.length,width===390?0:2);
    await page.locator('.photos a').first().click();
    await page.locator('#photo-panel[open] img').waitFor();
    await page.keyboard.press('Escape');
    for(const kind of ['map','reviews']){
      await Promise.all([
        page.waitForEvent('framenavigated',{predicate:f=>f.url().startsWith('https://yandex.ru/')}),
        page.click('[data-widget='+kind+']')
      ]);
    }
    await page.click('#open-search');
    await page.fill('#query','айфон 13 про макс');
    await page.locator('#matches a').first().waitFor();
    await page.press('#query','Escape');
    await page.press('#query','Escape');
    await page.locator('#search-panel').waitFor({state:'hidden'});
    await page.click('#open-search');
    await page.locator('#matches a').first().waitFor();
    await page.press('#query','ArrowDown');
    await page.press('#query','Enter');
    await page.waitForURL(origin+model);
    assert.equal(await page.inputValue('#form-service'),'Ремонт iPhone 13 Pro Max');
    if(width===390){
      await page.fill('#form-name','Тест');
      await page.fill('#form-phone','+7 000 000-00-00');
      await page.check('#form-consent');
      await page.click('#btn-submit');
      await page.getByText('Проверьте телефон').waitFor();
      assert.equal(await page.inputValue('#form-name'),'Тест');
      await page.click('#btn-submit');
      await page.locator('#thanks').waitFor();
      assert.equal(messages.length,2);
      assert.deepEqual(messages[0],{name:'Тест',contact:'+7 000 000-00-00',message:'Ремонт iPhone 13 Pro Max',consent:true,website:''});
      await page.click('#again');
      await page.locator('#feedback').waitFor();
    }
  }
  assert.equal(widgets.length,4);
  assert.deepEqual(errors,[]);
  assert.deepEqual(blocked,[]);
  console.log('Public UI passed: header at seven widths, mobile navigation, gallery, opt-in widgets, keyboard search, enquiry and retry.');
}finally{await browser.close();}
