import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { server } from './visual-fixture.mjs';

const dir=process.env.VISUAL_DIR||'test-results/shell';
const baseline=process.env.MEASURE_ONLY==='1';
const rows=[],errors=[];
await mkdir(dir,{recursive:true});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  ignoreDefaultArgs:['--hide-scrollbars'],args:['--disable-background-networking']});
try {
  for(const [width,height] of [[1440,900],[1280,640],[390,844],[900,650],[320,600]]){
    const context=await browser.newContext({viewport:{width,height},locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(!r.ok())errors.push(new URL(r.url()).pathname+': '+r.status());});
    page.setDefaultTimeout(4500);
    const shot=async label=>{
      if([1440,390].includes(width)){
        await page.mouse.move(width-2,height-2);
        await page.screenshot({path:join(dir,width+'-'+label+'.png'),animations:'disabled'});
      }
    };
    const menu=page.locator('.desk-mobile-menu');
    const aside=page.locator('.desk-sidebar');
    async function openNav(){if(!await aside.isVisible())await menu.click();}
    async function go(key){
      await openNav();
      if(['payroll','transactions'].includes(key)){
        if(await page.locator('.desk-compact-finance').isVisible())await page.locator('.desk-compact-finance summary').click();
        await page.locator('nav [data-tab="'+key+'"]:visible').click();
      }else await page.locator('nav [data-page="'+key+'"]').click();
    }
    await page.goto(origin);
    await page.waitForSelector('.orders-table tbody tr');
    let reference;
    for(const name of ['orders','overview','settings','clients','stock','sales','purchases','parts','finance','payroll','transactions','reports','archive','orders-back','reload']){
      if(name==='reload')await page.reload();
      else if(name!=='orders')await go(name==='orders-back'?'orders':name);
      await page.waitForSelector('main h1');
      if(name==='settings')await page.locator('.staff-row').first().waitFor({state:'attached'});
      if(name==='overview')await page.waitForSelector('#month-overview .stat-value');
      if(name==='reports')await page.waitForSelector('.report-table');
      if(name==='archive')await page.waitForSelector('[data-action="archive-record"]');
      await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
      if(!['reload','orders-back'].includes(name))await shot(name);
      const mainPos=await page.evaluate(()=>{
        const h=document.querySelector('main h1'),r=document.createRange();r.selectNodeContents(h);
        const box=r.getBoundingClientRect(), main=document.querySelector('#workspace-view').getBoundingClientRect();
        return {x:Math.round(box.left),y:Math.round(box.top),start:[main.x,main.y],end:main.right,doc:document.documentElement.scrollWidth,
          scroll:document.documentElement.scrollHeight,win:scrollY};
      });
      if(['settings','clients','orders','overview'].includes(name))await page.evaluate(()=>{
        window.scrollTo(0,document.documentElement.scrollHeight);
        const t=document.querySelector('.table-scroll');if(t)t.scrollTop=t.scrollHeight;
      });
      await openNav();
      if(name==='settings'||name==='orders')await shot('menu-'+name);
      const metrics=await page.evaluate(()=>{
        const nav=document.querySelector('.desk-sidebar');
        const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round);};
        const items=Array.from(nav.querySelectorAll('button,a,summary')).filter(el=>el.offsetWidth>0);
        return {logo:rect(nav.querySelector('.desk-brand img')),foot:rect(nav.querySelector('.desk-side-foot')),
          nav:rect(nav),offset:nav.scrollTop,internal:nav.querySelector('nav').scrollTop,
          items:items.map(el=>[el.title||el.textContent,...rect(el),getComputedStyle(el).fontSize])};
      });
      rows.push({width,name,...mainPos,...metrics});
      if(name==='orders')reference={...mainPos,...metrics};
      const reasons=[];
      if(!baseline&&['finance','payroll','stock','transactions','reports'].includes(name)){
        const misaligned=await page.evaluate(()=>{
          const box=document.querySelector('#workspace-view').getBoundingClientRect();
          return [...document.querySelectorAll('.cash-balances,.payroll-summary,.stats-grid,.table-scroll')]
            .filter(el=>el.offsetWidth)
            .some(el=>{
              const r=el.getBoundingClientRect();
              const label=el.matches('.stock-summary')&&document.querySelector('#stock-summary-title')?.getBoundingClientRect();
              if(label&&Math.abs(label.y-r.y)<1){
                // The first cell now identifies the scope of the totals.
                return Math.abs(label.x-box.x)>1||Math.abs(label.right-r.x)>1||
                  Math.abs(label.bottom-r.bottom)>1||Math.abs(r.right-box.right)>1;
              }
              return Math.abs(r.x-box.x)>1||Math.abs(r.right-box.right)>1;
            });
        });
        if(misaligned)reasons.push('summary/list width');
      }
      for(const field of ['logo','foot','nav','items'])if(JSON.stringify(reference[field])!==JSON.stringify(metrics[field]))reasons.push(field);
      for(const field of ['x','y','start','end'])if(JSON.stringify(reference[field])!==JSON.stringify(mainPos[field]))reasons.push(field);
      if(mainPos.doc>width||mainPos.win)reasons.push('page scroll');
      if(reasons.length)errors.push(width+' '+name+': '+reasons.join(', '));
    }
    await context.close();
  }
} finally {
  await writeFile(join(dir,'geometry.json'),JSON.stringify(rows,null,2));
  await browser.close();server.close();
}
console.log('Page visits',rows.length,'across',new Set(rows.map(r=>r.width)).size,'viewports');
if(baseline)console.log(errors.slice(0,18));
else assert.deepEqual(errors,[]);
