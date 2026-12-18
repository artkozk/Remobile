// Run from the checkout being measured. No browser profile or real users.
import { chromium } from 'playwright-core';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { server, state } from './visual-fixture.mjs';
import assert from 'node:assert/strict';
const dir=process.argv[2]; if(dir)await mkdir(dir,{recursive:true});
const initial=state.orders.filter(o=>['new','repair','waiting','approval'].includes(o.status));
state.orders=Array.from({length:20},(_,i)=>i<initial.length?initial[i]:{...initial[1+i%6],id:'copy'+i,number:12000-i});
server.listen(0,'127.0.0.1'); await once(server,'listening');
const browser=await chromium.launch();
const url='http://127.0.0.1:'+server.address().port;
const sizes=[[1440,900],[1280,720],[1280,520],[768,1024],[390,844],[360,800],[320,640],[1152,720,1.25],[720,450,2]];
try{
 for(const [width,height,deviceScaleFactor=1] of sizes){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor,locale:'ru-RU',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  let unlock; const delayed=new Promise(r=>unlock=r);
  await page.route(/\.woff2?$/,async route=>{await delayed;await route.continue()});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.order-link');
  const metrics=()=>page.evaluate(()=>{
    const box=n=>{const r=n?.getBoundingClientRect();return r&&[r.x,r.y,r.width,r.height].map(Math.round)};
    const table=document.querySelector('.orders-scroll'),items=[...table.querySelectorAll('tbody tr')];
    const visible=items.filter(n=>n.getBoundingClientRect().bottom<=Math.min(table.getBoundingClientRect().bottom,innerHeight)+.1);
    const cols=['.desk-navigation .desk-nav-item span','h1','#main-search','th','.order-link','.stage-trigger span','td.money .desk-cell-value','.order-cell-meta'];
    return {heading:box(document.querySelector('h1')),rows:items.length,visible:visible.length,row:box(items[0]),table:box(table),moneyEdge:Math.round(items[0].querySelector('td.money')?.getBoundingClientRect().right||0),
      xOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
      fonts:cols.map(sel=>{const node=document.querySelector(sel),s=getComputedStyle(node);return [sel,s.fontSize,s.fontWeight,s.lineHeight,box(node)]})};
  });
  const actual=async()=>{
    const root=(await cdp.send('DOM.getDocument')).root.nodeId;
    return Promise.all((await metrics()).fonts.map(async([selector])=>{
      const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root,selector});
      return (await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts.map(f=>f.familyName);
    }));
  };
  const before=await metrics(),fallback=width===1440?await actual():null;unlock();
  await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>!document.querySelector('.order-archive-status').textContent);
  const after=await metrics(),used=width===1440?await actual():null;
  assert.equal(after.rows,20);assert.ok(after.xOverflow<=0);
  if(dir)await page.screenshot({path:dir+'/'+width+'-'+height+'.png'});
  const data={width,height,deviceScaleFactor,before,after,fallback,used};
  if(width===1280&&height===520){
    data.nav=await page.evaluate(async()=>{
      const frame=()=>new Promise(r=>requestAnimationFrame(r)),box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
      const get=s=>document.querySelector(s),side=get('.desk-sidebar'),links=get('.desk-navigation');
      side.scrollTop=links.scrollTop=1000;
      const out=[];
      for(const path of ['orders','settings','payroll','orders']){
        const el=get('.desk-sidebar [data-page="'+path+'"]')||get('.desk-sidebar [data-tab="'+path+'"]');
        el?.click();await frame();
        out.push([path,box(get('.desk-brand')),box(get('.desk-main')),box(get('.desk-side-foot')),side.scrollTop,links.scrollTop,box(get('h1'))]);
      }return out;
    });
  }
  if(width===1440){
    await page.unrouteAll({behavior:'wait'});
    await page.reload();await page.waitForSelector('.order-link');
    await page.evaluate(()=>document.fonts.ready);
    data.normal=await metrics();data.normalUsed=await actual();
    if(dir)await page.screenshot({path:dir+'/normal.png'});
    await page.click('[data-action=intake]');await page.waitForSelector('#intake-form');
    await page.evaluate(()=>Promise.all(document.getAnimations().map(anim=>anim.finished.catch(()=>{}))));
    if(dir)await page.screenshot({path:dir+'/intake.png'});
    data.appearance=await page.inputValue('[name=appearance]');
  }
  console.log(JSON.stringify({...data,errors}));assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();server.close()}
