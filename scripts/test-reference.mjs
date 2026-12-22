import {strict as assert} from 'node:assert';
import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {testPreview} from './test-preview-host.mjs';
import {ordersView} from '../public/remobile/orders-list.js';
import {previewData} from './preview-data.mjs';
import {repairDeadline,today} from '../public/remobile/ui-utils.js';
import {matchOrder} from '../public/remobile/order-filter.js';

{
  const sample=previewData();
  const html=(filters={})=>ordersView(sample,{status:'all',archiveReady:true,...filters});
  const first=sample.orders[0];
  assert.equal(first.number,12560);
  assert.equal(repairDeadline(first).tone,'overdue');
  for(const status of ['ready','issued','cancelled','lost']){
    const finished={...first,status};
    assert.equal(repairDeadline(finished),null);
    assert.equal(matchOrder(finished,{overdue:true}),false);
  }
  for(const dueAt of ['',null,'not-a-day',today(),'2099-12-31']){
    assert.equal(matchOrder({...first,dueAt},{overdue:true}),false);
  }
  assert.equal(matchOrder(first,{overdue:true}),true);
  assert(!html().includes('queue-location'));
  assert(!html({location:'Мастерская'}).includes('queue-location'));
  sample.orders=Array.from({length:5},()=>sample.orders).flat();
  const last=html({orderOffset:100});
  assert.match(last,/101–125<\/b> из 125/);
  assert.equal([...last.matchAll(/desk-stage-total stage-[^>]+>[^<]+<b>(\d+)<\/b>/g)].reduce((n,m)=>n+Number(m[1]),0),125);
}

const directory=process.env.VISUAL_DIR;
if(directory)await mkdir(directory,{recursive:true});

await testPreview(async origin=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,ignoreDefaultArgs:['--hide-scrollbars'],args:['--disable-background-networking','--no-proxy-server']});
  try {
    for(const [width,height,scale] of [[1748,859,1.6],[1440,900,1],[1280,720,1],[1280,520,1],[1152,720,1.25],[390,844,1]]){
      const size=width+'x'+height;
      const page=await browser.newPage({locale:'ru-RU',viewport:{width,height},deviceScaleFactor:scale,reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      const failures=[];
      page.on('pageerror',err=>failures.push(err.message));
      page.on('response',resp=>{if(!resp.ok())failures.push(resp.status()+' '+new URL(resp.url()).pathname);});
      await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      await page.goto(origin);
      await page.waitForSelector('.order-link');
      await page.waitForSelector('.order-archive-status:empty',{state:'attached'});
      await page.evaluate(()=>document.fonts.ready);
      const shot=async label=>{if(directory)await page.screenshot({path:join(directory,size+'-'+label+'.png')});};
      const shape=()=>page.evaluate(()=>{
        const box=q=>{
          const el=document.querySelector(q),r=el.getBoundingClientRect();
          return [r.left,r.top,r.width,r.height].map(Math.round);
        };
        return {
          menu:box('.desk-sidebar'),title:box('.orders-titlebar h1'),tools:box('.orders-tools'),
          search:box('#main-search'),scope:box('.orders-tabs'),filter:box('#orders-filter-toggle'),
          list:box('.orders-scroll'),head:box('.orders-table thead'),gear:box('.desk-column-menu summary'),
          foot:box('.orders-footer'),font:getComputedStyle(document.querySelector('.order-link')).fontFamily,
          overflow:document.documentElement.scrollWidth>innerWidth||document.querySelector('.orders-scroll').scrollWidth>document.querySelector('.orders-scroll').clientWidth+1,
        };
      });
      const snap=await shape();
      assert.equal(snap.overflow,false,size);
      assert.match(snap.font,/PT Root UI/);
      if(width>=1101){
        assert.equal(await page.locator('.queue-location').count(),0);
        assert.equal(snap.menu[2],190);
        assert.deepEqual(snap.title.slice(0,2),[215,20]);
        assert.deepEqual(snap.tools,[215,65,width-235,30]);
        assert.deepEqual(snap.list.slice(0,3),[215,115,width-235]);
        assert.equal(snap.head[3],40);
        assert.deepEqual(snap.foot,[215,height-40,width-235,40]);
        if(width>=1280){
          assert.deepEqual(snap.search.slice(1),[65,200,30]);
          assert.equal(snap.gear[1],snap.head[1]);
          assert.equal(snap.gear[0]+snap.gear[2],width-21);
          const gap=await page.evaluate(()=>document.querySelector('#orders-filter-toggle').getBoundingClientRect().left-
            document.querySelector('.orders-tabs').getBoundingClientRect().right);
          assert.equal(gap,20);
          const money=page.locator('tbody tr:has(.order-link:text-is("12544")) td.money');
          assert.match((await money.innerText()).replaceAll('\u00a0',' '),/45 678,90/);
          const spacing=await page.evaluate(()=>{
            const due=document.querySelector('.order-deadline:has(.overdue)');
            if(!due.closest('[data-column=status]')||document.querySelector('[data-column=date] .order-deadline'))return false;
            const label=due.querySelector('.overdue').getBoundingClientRect();
            const date=due.querySelector('time').getBoundingClientRect();
            return date.top>label.top+5||date.left>label.right;
          });
          assert(spacing,'Missing separation before deadline');
        }
      }
      const totals=async n=>{
        assert.equal(await page.locator('.orders-table tbody tr').count(),n);
        assert.equal(await page.locator('.orders-footer > span b').innerText(),String(n));
        if(n>2&&width>=1101){
          const counts=await page.locator('.desk-stage-total b:visible').allTextContents();
          assert.equal(counts.reduce((sum,c)=>sum+Number(c),0),n);
        }
      };
      await totals(20);
      assert.equal(await page.locator('tbody .desk-order-date .order-deadline').count(),0);
      assert.equal(await page.locator('tbody tr:first-child .order-deadline:visible,tbody tr:first-child .mobile-order-due:visible').count(),1);
      assert.match(await page.locator('tbody tr:first-child .order-deadline:visible,tbody tr:first-child .mobile-order-due:visible').innerText(),/Срок ремонта истёк/);
      if(width>=1101)assert.equal(await page.locator('.desk-stage-total.stage-violet').innerText(),'В ремонте 5');
      await shot('orders');
      await page.getByRole('tab',{name:'Все заказы',exact:true}).click();
      await totals(25);
      const after=await shape();
      if(width>=1101)assert.deepEqual(after,snap,'Moving controls on status change at '+size);
      else {
        // On a phone the footer follows the last row of the natural document.
        for(const key of ['tools','scope','search','filter','gear'])assert.deepEqual(after[key],snap[key],size+' '+key);
        assert.deepEqual(after.list.slice(0,3),snap.list.slice(0,3));
      }
      await page.getByRole('tab',{name:'Выданные',exact:true}).click();
      await totals(1);
      await page.getByRole('tab',{name:'Все заказы',exact:true}).click();
      await page.fill('#main-search','12555');
      await page.waitForFunction(()=>document.querySelectorAll('.order-link').length===1);
      await totals(1);
      await page.fill('#main-search','empty-search-XXX');
      await page.waitForSelector('.orders-panel .empty');
      await totals(0);
      await page.click('[data-action=clear-order-search]');
      await totals(25);
      if(width>=1280){
        await page.click('#orders-filter-toggle');
        await page.click('.desk-column-menu summary');
        const rect=await page.locator('.columns-editor').boundingBox();
        assert(rect.y+rect.height<=height,'Editor clipped at '+size);
        await page.uncheck('[data-order-detail=customer]');
        assert.equal(await page.locator('.client-cell .order-cell-meta').count(),0);
        await page.check('[data-order-detail=customer]');
        await page.click('.desk-column-menu summary');
        await page.click('#orders-filter-toggle');
        const before=(await shape()).gear;
        await page.locator('.orders-scroll').evaluate(el=>{el.scrollTop=el.scrollHeight;});
        const hit=await page.evaluate(([x,y,w,h])=>document.elementFromPoint(x+w/2,y+h/2)?.closest('.desk-column-menu')?.tagName,before);
        assert.equal(hit,'DETAILS');
        assert.deepEqual((await shape()).gear,before);
      }
      assert.deepEqual(failures,[]);
      console.log(size,'table',snap.list,'toolbar',snap.tools,'header',snap.head[3],'footer',snap.foot[3]);
      await page.close();
    }
  }finally{await browser.close();}
});
