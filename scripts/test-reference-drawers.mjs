import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';

const output=process.env.VISUAL_DIR;
if(output)await mkdir(output,{recursive:true});
// A narrow desktop window also reserves space for the system scrollbar.
const profiles=[
  [1440,900],[1280,720],[1280,520],[801,720],[768,1024],[720,450],[601,720],[320,700],
  [560,800,true],[390,844,true],[360,800,true],[320,640,true],
];
await testPreview(async origin=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-background-networking','--no-proxy-server']});
  try{
    for(const [width,height,mobile=false] of profiles){
      const size=width+'x'+height;
      const context=await browser.newContext({locale:'ru-RU',viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
      await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      const page=await context.newPage(),errors=[];
      page.setDefaultTimeout(5000);
      page.on('pageerror',e=>errors.push(e.message));
      const shot=async label=>{
        if(output)await page.screenshot({path:join(output,size+'-'+label+'.png'),animations:'disabled'});
      };
      const measure=selector=>page.locator(selector).first().evaluate(n=>{
        const {x,y,width,height}=n.getBoundingClientRect();
        return [x,y,width,height].map(Math.round);
      });
      const reachable=async selector=>{
        const reachable=await page.locator(selector).first().evaluate(n=>{
          const box=n.getBoundingClientRect();
          return n.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
        });
        assert.ok(reachable,size+' obscured '+selector);
      };
      const close=async()=>{
        await page.locator('#drawer [data-action=close]').first().click();
        await page.waitForFunction(()=>!history.state?.remobileDrawer);
      };
      const open=async number=>{
        await page.getByRole('button',{name:'Открыть заказ '+number,exact:true}).first().click();
        await page.locator('.order-card').waitFor();
      };
      const overflow=()=>page.locator('#drawer').evaluate(drawer=>[drawer,...drawer.querySelectorAll(
        '.drawer-content,.order-card,.table-scroll,.btn,.order-stage,button[role=tab],.field,.order-amounts,.form-grid,.order-info-panel'
      )].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.tagName+'.'+n.className+' +'+(n.scrollWidth-n.clientWidth)));
      await page.goto(origin);
      await page.waitForSelector('.order-link');
      await page.waitForSelector('.order-archive-status:empty',{state:'attached'});
      await page.evaluate(()=>document.fonts.ready);
      await open(12560);
      await shot('order');
      const card=await measure('#drawer'),tabs=await measure('#order-tab-items'),table=await measure('.order-items-panel .table-scroll');
      const due=await measure('.order-amount-due'),over=await overflow();
      const status=await measure('.order-stage .choice-trigger'),label=await measure('.order-stage .choice-trigger > span:first-child');
      assert.ok(Math.abs((label[0]+label[2]/2)-(status[0]+status[2]/2))<=1,size+' status off centre');
      assert.ok(Math.abs((label[1]+label[3]/2)-(status[1]+status[3]/2))<=1,size+' status baseline');
      if(width>=1060)assert.equal(tabs[3],30,size+' desktop tabs per order card sample');
      else assert.ok(tabs[3]>=(width<=680?44:35),size+' tab height');
      if(width>=1280)assert.equal((await measure('.order-items-table thead'))[3],36,size+' items header');
      if(width>=1440)assert.equal((await measure('.order-history'))[2],320,size+' history column');
      if(width>=1280||width===390||width===360)await reachable('.order-amount-due');
      assert.match((await page.locator('.order-amount-due').innerText()).replace(/\s+/g,' '),/К оплате 5 000/);
      await page.locator('.order-stage .choice-trigger').click();
      await reachable('#drawer .choice-menu [role=option]');
      await page.keyboard.press('Escape');
      await page.locator('.order-doc-menu summary').click();
      await reachable('.order-doc-items [data-action=print]');
      await page.locator('.order-doc-menu summary').click();
      await page.locator('.order-add-menu summary').click();
      await reachable('.order-add-menu [data-action=order-parts]');
      await page.locator('.order-add-menu summary').click();
      await page.locator('#order-tab-info').click();
      await page.locator('.order-info-panel').waitFor();
      await shot('info');
      assert.deepEqual(await measure('#order-tab-items'),tabs,size+' tab moved');
      await page.locator('[data-action=order-device-edit]').click();
      await page.locator('#device-edit-device:focus').waitFor();
      await reachable('#device-edit-device');
      await shot('device');
      over.push(...await overflow());
      await close();
      await open(12544); // long model and decimal amount
      await shot('long');
      assert.match((await page.locator('.order-items-table td.money').first().innerText()).replace(/\s+/g,' '),/45 678,90 ₽/);
      const split=await page.locator('.order-items-table td.money').evaluateAll(cells=>cells.filter(cell=>{
        const range=document.createRange();
        range.selectNodeContents(cell);
        return new Set([...range.getClientRects()].map(r=>r.y)).size>1;
      }).map(cell=>cell.textContent));
      assert.deepEqual(split,[],size+' split currency');
      over.push(...await overflow());
      await close();
      await page.locator('[data-action=intake]').first().click();
      await page.locator('#intake-form').waitFor();
      await shot('intake');
      const intake=await measure('#drawer'),name=await measure('#intake-form [name=customer]'),fault=await measure('#intake-form [name=fault]');
      assert.equal(name[3],width<=680?44:33,size+' field height');
      const phone=await measure('#intake-form [name=phone]');
      if(width>=768)assert.equal(phone[1],name[1],size+' two columns');
      if(mobile)assert.ok(phone[1]>name[1]+name[3],size+' stacked fields');
      await reachable('#intake-form [name=customer]');
      // Narrow views intentionally wait for a tap before keyboard focus.
      assert.equal(await page.locator('#intake-form [name=customer]:focus').count(),
        !mobile&&width>640?1:0,size+' initial customer focus');
      await reachable('[form=intake-form]');
      await page.locator('#intake-form [name=deposit]').fill('1500');
      await page.locator('#intake-form .intake-more summary').click();
      await page.locator('#intake-form [name=comment]').scrollIntoViewIfNeeded();
      await shot('extra');
      over.push(...await overflow());
      console.log(size,JSON.stringify({card,tabs,table,due,intake,name,fault,over}));
      assert.deepEqual(over,[],size+' overflow');
      assert.deepEqual(errors,[]);
      await context.close();
    }
  }finally{await browser.close();}
});
