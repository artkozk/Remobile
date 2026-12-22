// Real browser actions against the generated read-only fixture. No persistent profile or supplier traffic.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {server,state} from './visual-fixture.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';

const dir=process.argv[2]||process.env.VISUAL_DIR;
if(dir)await mkdir(dir,{recursive:true});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const errors=[];
const row=(page,id)=>page.locator('.orders-table tbody tr[data-id="'+id+'"]');
const screenshot=(page,name)=>dir&&page.screenshot({path:join(dir,name+'.png')});
const value=async locator=>(await locator.innerText()).replace(/\s+/gu,' ').trim();
const frames=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
let browser;

async function open(width,height,{data,session,hidden=false}={}){
  const page=await browser.newPage({viewport:{width,height},locale:'ru-RU',timezoneId:'Europe/Moscow',
    hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(new URL(response.url()).pathname+' '+response.status());});
  let release;
  const historyReady=new Promise(done=>release=done);
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin||route.request().method()!=='GET'){
      errors.push('Unexpected request outside the read-only fixture');
      return route.abort();
    }
    if(url.pathname==='/api/workspace'&&url.searchParams.get('view')==='history')await historyReady;
    if(data&&url.pathname==='/api/workspace'){
      const json=workspaceResponse({state:structuredClone(data),revision:1},session,url.searchParams.get('view')==='history');
      return route.fulfill({json});
    }
    return route.continue();
  });
  await page.goto(origin);
  await page.locator('.orders-table tbody tr').first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const first=row(page,'o0');
  const top=(await first.boundingBox()).y;
  if(width===320&&height===640)await screenshot(page,'archive-progress');
  release();
  await page.locator('.order-archive-status:empty').waitFor({state:'attached'});
  if(width<704)assert(Math.abs((await first.boundingBox()).y-top)<=2,'History changed the row position');
  if(hidden){
    await page.locator('.desk-column-menu summary').tap();
    for(const column of ['status','amount','customer','device']){
      await page.locator('[data-order-column="'+column+'"]').uncheck();
    }
    await page.locator('.desk-column-menu summary').tap();
  }
  return page;
}

async function measure(page){
  return page.evaluate(()=>{
    const box=n=>n.getBoundingClientRect();
    const rows=[...document.querySelectorAll('.orders-table tbody tr')];
    const scroller=document.querySelector('.orders-scroll'),first=rows[0];
    const visible=n=>n.offsetWidth&&n.offsetHeight;
    const toolbar=document.querySelectorAll('.desk-mobile-menu,.orders-titlebar .btn,.orders-tools>.btn,.desk-column-menu summary,#main-search,.orders-tab');
    const controls=[...rows.flatMap(r=>[...r.querySelectorAll('button')]),...toolbar].filter(visible);
    const sizes=controls.map(n=>[n.className,box(n).width,box(n).height]);
    const overflow=[document.documentElement,scroller,...rows,...rows.flatMap(r=>[...r.querySelectorAll('.mobile-order span,button')])]
      .filter(n=>visible(n)&&n.scrollWidth>n.clientWidth+1).map(n=>n.className);
    const centers=[...document.querySelectorAll('.orders-table .stage-trigger')].filter(visible).map(button=>{
      const label=button.querySelector('span'),range=document.createRange();
      range.selectNodeContents(label);
      const b=box(button),t=box(label),ink=range.getBoundingClientRect();
      const face=getComputedStyle(label).backgroundColor==='rgba(0, 0, 0, 0)'?b:t;
      return Math.max(Math.abs((face.left+face.right-ink.left-ink.right)/2),Math.abs((b.top+b.bottom-t.top-t.bottom)/2));
    });
    return {width:scroller.clientWidth,first:box(first).top,height:box(first).height,
      complete:rows.filter(n=>box(n).bottom<=innerHeight&&box(n).top>=0).length,
      captions:[...first.querySelectorAll('.desk-cell-label')].filter(visible).length,
      sizes:sizes.slice(0,3),small:sizes.filter(([,w,h])=>w<44||h<44),
      tabLines:new Set([...document.querySelectorAll('.orders-tab')].map(n=>box(n).top)).size,
      overflow,offset:Math.max(...centers,0),moneyEdge:box(first.querySelector('.mobile-order-balance')).right};
  });
}

async function queue(width,height,minimum){
  const page=await open(width,height);
  const metrics=await measure(page);
  console.log(width+'×'+height,JSON.stringify({...metrics,small:metrics.small.length}));
  assert.deepEqual(metrics.overflow,[]);
  assert.equal(metrics.offset<=1,true);
  assert.equal(metrics.complete>=minimum,true);
  const first=row(page,'o0');
  if(metrics.width<680){
    assert.deepEqual(metrics.small,[]);
    assert.equal(metrics.tabLines,width<476?2:1);
    assert.equal(metrics.captions,0);
    assert.equal(await value(first.locator('.mobile-order-device')),'iPhone 13 Pro Max');
    assert.equal(await value(first.locator('.mobile-order-due')),'Срок ремонта истёк 15.01.2024');
    assert.match(await value(row(page,'o1').locator('.mobile-order-due')),/^Срок сегодня /);
    assert.equal(await value(first.locator('.mobile-order-total')),'Всего 6 500 ₽');
    assert.equal(await value(first.locator('.mobile-order-paid')),'Внесено 1 500 ₽');
    assert.equal(await value(first.locator('.mobile-order-balance')),'К оплате 5 000 ₽');
    assert.equal(await value(row(page,'o3').locator('.mobile-order-balance')),'Оплачено 2 100 ₽');
    assert.equal(await value(row(page,'o9').locator('.mobile-order-balance')),'Цена не указана');
    assert.equal(await value(row(page,'o10').locator('.mobile-order-balance')),'Переплата 300 ₽');
    assert.equal(await value(row(page,'o16').locator('.mobile-order-balance')),'К оплате 12,19 ₽');
    assert.match(await value(row(page,'o16').locator('.mobile-order-device')),/S25 Ultra 5G 512 ГБ/);
    const edges=await page.locator('.mobile-order-balance').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().right));
    assert(Math.max(...edges)-Math.min(...edges)<=1,'Unaligned money column');
    await screenshot(page,width+'x'+height);
    if(height>=640){
      const stage=first.locator('.stage-trigger');
      assert.equal(await stage.count(),1);
      await stage.tap();
      await page.locator('#status-popover').waitFor();
      assert(await page.locator('#status-popover .stage-menu-item').evaluateAll(nodes=>nodes.every(n=>n.offsetHeight>=44)));
      assert.equal(await page.locator('#drawer[open]').count(),0);
      await page.keyboard.press('Escape');
      assert.equal(await stage.evaluate(n=>n===document.activeElement),true);
      await row(page,'o16').evaluate(node=>node.scrollIntoView({block:'end'}));
      await screenshot(page,width+'-long');
    }
  }else{
    assert.equal(await first.locator('.mobile-order-device').isVisible(),false);
    assert.equal(await first.locator('.stage-trigger').evaluate(n=>getComputedStyle(n).minHeight==='44px'),false);
    if(width===768){
      for(const size of [680,679]){
        const actual=await page.locator('.orders-scroll').evaluate((n,w)=>{
          n.style.inlineSize=(w+n.offsetWidth-n.clientWidth)+'px';
          return n.clientWidth;
        },size);
        assert.equal(actual,size);
        assert.equal(await first.locator('.mobile-order-device').isVisible(),size<680);
      }
    }
  }
  await page.close();
}

async function roleCases(){
  const data=structuredClone(state);
  data.orders[9].importedPaidKopeks=35000;
  data.orders[8].agreedKopeks=0;
  data.orders[8].customer='Другой клиент';
  data.orders[8].dueAt='2099-12-31';
  const staff={masters:()=>data.settings.employees};
  for(const role of ['manager','technician']){
    const session=userSession({role,name:data.orders[0].master,scope:role==='technician'?'own':'all'},staff);
    const page=await open(360,800,{data,session,hidden:role==='manager'});
    const first=row(page,'o0');
    assert.equal(await value(first.locator('.mobile-order-balance')),'К оплате 5 000 ₽');
    if(role==='technician'){
      assert.equal(await page.locator('.mobile-order-client,.desk-contact-icon').count(),0);
      assert.equal(await value(first.locator('.mobile-order-fault')),data.orders[0].fault);
      assert.equal(await row(page,'o1').count(),0);
    }else{
      assert.equal(await value(first.locator('.mobile-order-stage')),'На согласовании');
      assert.equal(await first.locator('.stage-trigger').count(),0);
      assert.equal(await value(row(page,'o8').locator('.mobile-order-balance')),'Бесплатно 0 ₽');
      assert.equal(await value(row(page,'o8').locator('.mobile-order-due')),'Ремонт до 31.12.2099');
      assert.equal(await value(row(page,'o9').locator('.mobile-order-money')),'Внесено 350 ₽ Цена не указана');
      await page.locator('#main-search').fill('iPhone 13 Pro Max');
      await page.waitForFunction(()=>document.querySelectorAll('.orders-table tbody tr').length===2);
      assert.equal(await first.locator('.mobile-order-device mark').textContent(),'iPhone 13 Pro Max');
      assert.match(await value(first.locator('.mobile-order-client')),/Анна Иванова …0000/);
      assert.match(await value(row(page,'o8').locator('.mobile-order-client')),/Другой клиент …0008/);
      await page.locator('#main-search').fill('несуществующая модель');
      await page.locator('.orders-panel .empty').waitFor();
      await page.locator('.orders-panel [data-action=clear-order-search]').tap();
      await first.waitFor();
    }
    await screenshot(page,role);
    await page.close();
  }
}

async function returnPaths(){
  const data=structuredClone(state);
  for(let i=0;i<32;i++)data.orders.push({...data.orders[8],id:'copy-'+i,number:12000-i});
  const session=userSession({role:'manager',name:'Тестовый приёмщик',scope:'all'},{masters:()=>data.settings.employees});
  const page=await open(390,844,{data,session});
  await page.locator('[data-action=order-filters]').tap();
  await page.locator('#location-filter').selectOption(data.orders[0].location,{force:true});
  await page.locator('#main-search').fill('iPhone 13 Pro Max');
  await page.waitForFunction(()=>document.querySelectorAll('.orders-table tbody tr').length===34);
  const id='copy-15',record=row(page,id);
  await record.evaluate(n=>n.scrollIntoView({block:'center'}));
  await frames(page);
  const snapshot=()=>record.evaluate(n=>({
    top:n.getBoundingClientRect().top,y:scrollY,scroll:n.closest('.orders-scroll').scrollTop,
    filter:document.querySelector('[data-action=status-filter][aria-selected=true]').dataset.status,
    query:document.querySelector('#main-search').value,location:document.querySelector('#location-filter').value,
    ids:[...document.querySelectorAll('.orders-table tbody tr')].map(item=>item.dataset.id),
  }));
  const before=await snapshot();
  assert(before.y>500);
  for(const path of ['close','browser','escape']){
    // Tap the measured point. Locator.tap() may itself scroll before pointerdown.
    const target=await record.locator(path==='close'?'.mobile-order-device':'.order-link').boundingBox();
    await page.touchscreen.tap(target.x+target.width/2,target.y+target.height/2);
    await page.locator('#drawer[open] .order-card').waitFor();
    if(path!=='escape'){
      await page.locator('#drawer [data-action=order-parts]').tap();
      await page.locator('#drawer-body[data-view=picker]').waitFor();
      if(path==='browser')await page.goBack();
      else await page.locator('#drawer .drawer-header [data-action=order]').tap();
      await page.locator('#drawer[open] .order-card').waitFor();
    }
    if(path==='browser')await page.goBack();
    else if(path==='escape')await page.keyboard.press('Escape');
    else await page.locator('#drawer .order-card-head [data-action=close]').tap();
    await page.locator('#drawer[open]').waitFor({state:'hidden'});
    await page.waitForFunction(()=>!history.state?.remobileDrawer);
    await frames(page);
    const after=await snapshot();
    assert.deepEqual(after,before);
    assert.equal(await record.evaluate(n=>n.contains(document.activeElement)),true,'Lost target after '+path);
    console.log(path,'top',before.top,after.top,'scrollY',before.y,after.y);
  }
  await screenshot(page,'restored');
  await page.close();
}

try{
  browser=await chromium.launch({headless:true,args:['--disable-background-networking']});
  for(const size of [[390,844,5],[360,800,4],[320,640,3],[375,812,3],[390,400,1],[640,360,1],[768,1024,1],[1440,900,1]])await queue(...size);
  await roleCases();
  await returnPaths();
  assert.deepEqual([...new Set(errors)],[]);
  console.log('Mobile orders OK');
}finally{
  await browser?.close();
  server.close();
}
