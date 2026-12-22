// Synthetic LiveSklad-shaped rows. No network, server, client records or login.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {emptyState} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {filteredOrders} from '../public/remobile/orders-list.js';

const origin='https://queue.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const session=userSession({id:'owner',name:'Проверка',role:'owner',scope:'all'},{masters:()=>[]});
function order(i){
  const createdAt=new Date(Date.UTC(2026,11,21,8,i===3?4:i)).toISOString();
  return {id:'item-'+i,number:'A'+String(4000+i).padStart(6,'0'),createdAt,updatedAt:createdAt,
    legacy:true,status:i===101?'ready':i===1||i===100?'new':'issued',customer:'Учебный клиент '+i,phone:'+7 000 000-00-00',
    deviceType:'Смартфон',device:'Samsung Galaxy A54',fault:'Не заряжается',orderType:'Платный',master:'Тест',
    agreedKopeks:350000,paidKopeks:i===100?40000:0,parts:[],workLines:[],notes:[],priceConfirmed:true};
}
const all=Array.from({length:103},(_,i)=>order(i));

Object.assign(all[4],{status:'waiting',device:'Samsung Galaxy A52 SM-A525F/DS',fault:'Нет изображения после падения. Проверить разъём и дисплей',master:'Учебный мастер'});
all[4].dueAt='2024-01-15';
Object.assign(all[5],{number:'A00634567890123-999',urgent:true,customer:'Учебный клиент с длинным именем',phone:'+7 000 000-00-00; +7 000 000-00-01'});
const active=all.filter(o=>o.status!=='issued');
const expected=[...active,...all.filter(o=>!active.includes(o))].map(o=>o.id);
const state={...emptyState(),orders:all,legacyCounts:{orders:all.length}};
const original=structuredClone(all);
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const errors=[];
try{
  const page=await browser.newPage({locale:'ru-RU',timezoneId:'Europe/Moscow',viewport:{width:1366,height:768},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));
  let release,revision=7;
  // Only the first synthetic row can change. Return a full re-render to
  // exercise tab counters, the adjacent row and the visible stage menu.
  const preview=structuredClone({...state,orders:[...active,...all.filter(o=>!active.includes(o))]});
  for(const order of preview.orders.slice(4,11))order.status='repair';
  const wait=new Promise(resolve=>{release=resolve;});
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    try{
      assert.equal(url.origin,origin);
      if(req.method()==='POST'&&url.pathname==='/api/workspace'){
        const {command}=req.postDataJSON();
        assert.equal(command.type,'order.status');
        assert.equal(command.payload.orderId,preview.orders[0].id);
        assert.ok(['new','approval','repair','ready'].includes(command.payload.status));
        preview.orders[0].status=command.payload.status;
        return route.fulfill({json:workspaceResponse({state:structuredClone(preview),revision:++revision},session)});
      }
      assert.equal(req.method(),'GET');
      if(url.pathname==='/api/workspace'){
        const view=url.searchParams.get('view');
        if(view==='history')await wait;
        return route.fulfill({json:workspaceResponse({state:structuredClone({...state,orders:view==='active'?active:all}),revision:7},session,view==='history')});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({contentType:mime[path.split('.').at(-1)],body:await readFile(new URL('../public'+path,import.meta.url))});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const rows=page.locator('.orders-table tbody tr');
  const ids=()=>rows.evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
  await page.goto(origin);
  await page.locator('[data-action=status-filter][data-status=all]').click();
  assert.equal(await rows.count(),4);
  release();
  await page.waitForFunction(()=>document.querySelectorAll('.orders-table tbody tr').length===100);
  await page.evaluate(()=>document.fonts.ready);
  for(const width of [1256,1280,1366,1396,1400,1440,1536,1540,1600,1920,2560,1024,390,320]){
    await page.setViewportSize({width,height:800});
    const layout=await rows.first().evaluate(row=>{
      const rect=sel=>row.querySelector(sel).getBoundingClientRect();
      const a=rect('.order-link'),b=rect('.desk-contact-icon');
      return {width:innerWidth,wrap:innerWidth>=1280&&a.height>0&&(b.top>=a.bottom||a.height>25),height:row.offsetHeight,overflow:document.documentElement.scrollWidth>innerWidth};
    });
    if(process.env.QUEUE_TEST_DIR)await page.screenshot({path:join(process.env.QUEUE_TEST_DIR,'queue-'+width+'.png')});
    if(width>=1024){
      const issues=await page.evaluate(()=>{
        const table=document.querySelector('.orders-table');
        const rect=n=>n.getBoundingClientRect();
        const problems=[];
        const desktop=getComputedStyle(table).display==='table';
        const first=table.tBodies[0].rows[0];
        const heads=[...table.querySelectorAll('th')].filter(n=>n.offsetWidth);
        for(const h of heads){
          const k=h.dataset.heading,cell=first.querySelector('[data-column='+k+']');
          if(Math.abs(rect(h).x-rect(cell).x)>1||Math.abs(rect(h).width-rect(cell).width)>1)problems.push('alignment '+k);
          const range=document.createRange();
          range.selectNodeContents(h);
          if(range.getBoundingClientRect().height>24)problems.push('header '+k);
        }
        for(const r of [...table.tBodies[0].rows].slice(0,12)){
          const id=rect(r.querySelector('.order-link')),person=rect(r.querySelector('.desk-contact-icon'));
          if(Math.abs(person.y+person.height/2-id.y-9)>1||person.left<id.right-1)problems.push('contact '+r.dataset.id);
          for(const cell of r.querySelectorAll('td:not(.mobile-order)')){
            if(cell.offsetWidth&&cell.scrollWidth>cell.clientWidth+1)problems.push('clip '+cell.dataset.column);
          }
        }
        const badge=rect(first.querySelector('.stage-trigger')),link=rect(first.querySelector('.order-link'));
        if(desktop&&Math.abs(badge.y+badge.height/2-link.y-link.height/2)>1)problems.push('status');
        if(first.querySelector('td[data-column=date] time').getBoundingClientRect().height>25)problems.push('date');
        return [...new Set(problems)];
      });
      console.log(width,layout.height,issues);
      assert.deepEqual(issues,[]);
      if([1280,1366,1440,1536,1920].includes(width))assert.equal(layout.height,51);
    }
    assert.ok(!layout.overflow&&!layout.wrap);
    assert.deepEqual(await ids(),expected.slice(0,100));
  }
  await page.setViewportSize({width:1366,height:768});
  const issuedBadge=page.locator('td[data-column=status] .stage-label.stage-gray').first();
  const issuedPaint=()=>issuedBadge.evaluate(b=>{
    const row=b.closest('tr'),s=getComputedStyle(b);
    return {row:getComputedStyle(row).backgroundColor,badge:s.backgroundColor,text:s.color,width:b.offsetWidth};
  });
  const basePaint=await issuedPaint();
  assert.equal(basePaint.badge,'rgb(88, 99, 108)');
  assert.equal(basePaint.text,'rgb(255, 255, 255)');
  await issuedBadge.hover();
  const hoverPaint=await issuedPaint();
  assert.deepEqual(hoverPaint,{...basePaint,row:'rgb(224, 237, 255)'});
  if(process.env.QUEUE_TEST_DIR)await page.screenshot({path:join(process.env.QUEUE_TEST_DIR,'queue-issued-hover.png')});
  await issuedBadge.click();
  await page.waitForSelector('#drawer .order-card-footer');
  assert.equal(await issuedBadge.evaluate(b=>b.closest('tr').classList.contains('selected')),true);
  assert.notEqual((await issuedPaint()).row,hoverPaint.row);
  assert.equal((await issuedPaint()).badge,basePaint.badge);
  await page.locator('#drawer .order-card-footer [data-action=close]').click();
  await page.click('[data-action=orders-page][data-offset="100"]');
  assert.deepEqual(await ids(),expected.slice(100));
  await page.click('[data-action=status-filter][data-status=ready]');
  assert.deepEqual(await ids(),['item-101']);
  await page.click('[data-action=status-filter][data-status=all]');
  const stage=rows.first().locator('.stage-trigger');
  const measure=()=>rows.first().evaluate(row=>{
    const box=n=>{
      const {x,y,width,height}=n.getBoundingClientRect();
      return [x,y,width,height];
    };
    const badge=row.querySelector('.stage-trigger');
    const [x,y,width,height]=box(badge);
    const label=badge.querySelector('span'),range=document.createRange();
    range.selectNodeContents(label);
    const text=range.getBoundingClientRect();
    const [left,top,w,h]=box(label);
    const painted=getComputedStyle(label).backgroundColor!=='rgba(0, 0, 0, 0)';
    const center=painted?left+w/2:x+width/2;
    if(Math.abs(center-text.left-text.width/2)>1||Math.abs(y+height/2-top-h/2)>1||w>width||h>height||
       text.width>w+1||painted&&(Math.abs(left-x)>1||h!==22))
      throw new Error('Status text, coloured label or hit area misaligned '+JSON.stringify({x,y,width,height,left,top,w,h,text}));
    return {stage:box(badge),id:box(row.querySelector('.order-link')),next:box(row.nextElementSibling),
      tabs:[...document.querySelectorAll('.orders-tab')].map(box)};
  });
  async function changeStage(key,label){
    await stage.click();
    await page.locator('#status-popover [data-status="'+key+'"]').click();
    await stage.filter({hasText:label}).waitFor();
    const confirmations=page.locator('#toasts [data-group=stage]');
    assert.equal(await confirmations.count(),1,'Only the last change of stage stays on screen');
    assert.ok((await confirmations.innerText()).includes(label));
  }
  await changeStage('repair','В ремонте');
  for(const width of [1280,2560,390,320]){
    await page.setViewportSize({width,height:800});
    await page.evaluate(()=>document.fonts.ready);
    const before=await measure();
    await stage.hover();
    assert.deepEqual(await measure(),before,'Hover movement '+width);
    await stage.click();
    await page.locator('#status-popover').waitFor();
    assert.deepEqual(await measure(),before,'Menu movement '+width);
    await page.keyboard.press('Escape');
    await page.locator('#status-popover').waitFor({state:'hidden'});
    assert.ok(await stage.evaluate(n=>document.activeElement===n));
    for(const [key,label] of [['approval','На согласовании'],['ready','Готов'],['new','Новый']]){
      await changeStage(key,label);
      if(process.env.QUEUE_TEST_DIR&&key==='approval')await page.screenshot({path:join(process.env.QUEUE_TEST_DIR,'approval-'+width+'.png')});
      assert.deepEqual(await measure(),before,'Stage movement '+width+' '+key);
    }
    console.log('Stable stage',width,before.stage);
  }
  assert.deepEqual(filteredOrders(state,{status:'all'}).map(o=>o.id),all.map(o=>o.id));
  assert.deepEqual(filteredOrders(state,{status:'all',q:'A00410'}).map(o=>o.id),['item-100','item-101','item-102']);
  assert.deepEqual(all,original);
  assert.deepEqual(errors,[]);
  console.log('Unchanged ordering, merged history, page boundary, status, search and table alignment passed.');
}finally{await browser.close();}
