// Read-only synthetic orders, including duplicate labels and a restricted repair role.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {server,state} from './visual-fixture.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {orderSuggestions,lookupMatches} from '../public/remobile/order-suggest.js';

const dir=process.argv[2]||process.env.VISUAL_DIR;
if(dir)await mkdir(dir,{recursive:true});
const [a,b,c,d,ready]=state.orders;
a.serial='SN-0059';
b.serial='SN-00590';
c.serial=a.serial;
d.serial='HIDDEN-SERIAL';
ready.serial='READY-ONLY';
const name='Дисплей iPhone 13 Pro Max';
const part={...a.parts[0],name,sku:'TEST-05'};
a.parts.push(part);
b.parts=[{...part,sku:'TEST-050'}];
c.parts=[{...part},{...part}];
d.parts=[{...part,name:'Снятая позиция',status:'released'}];
b.workLines=[{name:'Проверка разъёма',code:'LAB-01',price:10000,quantity:1}];
c.workName='Проверка разъёма';
c.workCode='LAB-01';
d.workName='Проверка разъёма питания';
d.workCode='LAB-011';
d.workLines=[{name:'Пайка <b>платы</b> & "тест"',price:10000,quantity:1}];

const exact=(query,rows=state.orders)=>orderSuggestions(rows,query)[0];
const matches=lookup=>state.orders.filter(order=>lookupMatches(order,{lookup})).map(order=>order.id);
assert.deepEqual(matches(exact('SN-0059')),['o0','o2']);
assert.deepEqual(matches(exact('LAB-01')),['o1','o2']);
assert.deepEqual(matches(exact('TEST-05')),['o0','o2']);
assert.deepEqual(orderSuggestions(state.orders,'Снятая позиция'),[]);
assert.equal(orderSuggestions(state.orders,'дисплей iphone').length,2);
const many=Array.from({length:25},(_,i)=>({...a,serial:'TEST-'+i+'0'}));
assert.equal(orderSuggestions([...many,{...a,serial:'TEST-'}],'TEST-')[0].name,'TEST-');
assert.equal(orderSuggestions(state.orders,'проверка разъема').length,2);
assert.deepEqual(orderSuggestions(state.orders,' '),[]);

const errors=[];
const shot=(page,id)=>dir&&page.screenshot({path:join(dir,id+'.png')});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--disable-background-networking']});
const rows='.orders-table tbody tr';
const ids=page=>page.locator(rows).evaluateAll(nodes=>nodes.map(node=>node.dataset.id));
const waitRows=(page,n)=>page.waitForFunction(([selector,count])=>document.querySelectorAll(selector).length===count,[rows,n]);
async function visit(width,height,restricted=false){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<704,isMobile:width<704,
    serviceWorkers:'block',locale:'ru-RU',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(new URL(response.url()).pathname);});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin||route.request().method()!=='GET')return route.abort();
    if(restricted&&url.pathname==='/api/workspace'){
      const session=userSession({role:'technician',name:a.master,scope:'own'},{masters:()=>[a.master]});
      return route.fulfill({json:workspaceResponse({state:structuredClone(state),revision:1},session,url.searchParams.get('view')==='history')});
    }
    return route.continue();
  });
  await page.goto(origin);
  await page.locator(rows).first().waitFor();
  await page.locator('.order-archive-status:empty').waitFor({state:'attached'});
  await page.evaluate(()=>document.fonts.ready);
  return page;
}

async function geometry(page){
  return page.evaluate(()=>[...document.querySelectorAll('.orders-tools>.btn,#main-search,.orders-tabs .orders-tab,.desk-column-menu summary')].map(n=>{
    const r=n.getBoundingClientRect();
    return [r.left,r.top,r.width,r.height];
  }));
}

async function tap(page,node){
  const rect=await node.boundingBox();
  assert(rect&&rect.height>=44&&rect.width>=44,'Expected a 44px touch target');
  assert(await node.evaluate(n=>{
    const r=n.getBoundingClientRect();
    return n.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  }),'A neighboring control intercepted the tap');
  await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
}

async function animatedTabs(page){
  await page.emulateMedia({reducedMotion:'no-preference'});
  const result=await page.evaluate(()=>{
    const buttons=[...document.querySelectorAll('.orders-tab')];
    const boxes=buttons.map(n=>n.getBoundingClientRect());
    const conflicts=new Set();
    let frames=0,movement=0;
    for(const status of ['ready','issued','cancelled','all','repair']){
      const tab=buttons.find(n=>n.dataset.status===status);
      tab.click();
      const [animation]=tab.querySelector('.desk-tab-indicator').getAnimations();
      if(!animation)continue;
      animation.pause();
      for(let ms=0;ms<=animation.effect.getTiming().duration;ms+=10){
        animation.currentTime=ms;
        frames++;
        buttons.forEach((button,i)=>{
          const r=button.getBoundingClientRect(),initial=boxes[i];
          movement=Math.max(movement,Math.abs(initial.left-r.left),Math.abs(initial.top-r.top));
          for(const x of [r.left+1,r.left+r.width/2,r.right-1]){
            const hit=document.elementFromPoint(x,r.bottom-1)?.closest('.orders-tab');
            if(hit!==button)conflicts.add(button.dataset.status+' → '+hit?.dataset.status);
          }
        });
      }
      animation.finish();
    }
    return {frames,movement,conflicts:[...conflicts]};
  });
  assert(result.frames>0);
  assert.deepEqual(result.conflicts,[]);
  assert(result.movement<=2);
  console.log(page.viewportSize().width+' px',result);
}

async function exercise(width,height){
  const page=await visit(width,height);
  const input=page.locator('#main-search'),list=page.locator('#order-suggestions');
  const reset=page.locator('.desk-search-clear');
  const initial=await ids(page),bounds=await geometry(page);
  await input.fill('1256');
  await waitRows(page,1);
  assert.deepEqual(await ids(page),['o0']);
  assert.equal(await list.count(),0);
  await input.fill('SN-0059');
  await list.waitFor();
  await waitRows(page,0);
  assert.equal(await list.getByRole('option').count(),2);
  assert.equal(await input.getAttribute('aria-expanded'),'true');
  await input.press('Escape');
  assert.equal(await input.inputValue(),'SN-0059');
  assert.equal(await list.count(),0);
  await input.press('ArrowDown');
  assert.equal(await input.getAttribute('aria-activedescendant'),'order-suggestion-0');
  await input.press('Enter');
  await waitRows(page,2);
  assert.deepEqual(await ids(page),['o0','o2']);
  assert.equal(await input.getAttribute('aria-expanded'),'false');
  assert.equal(await input.inputValue(),'Серийный № · SN-0059');
  await input.fill('Проверка разъема');
  await list.waitFor();
  await input.press('Enter');
  await waitRows(page,0);
  assert.equal(await list.count(),0,'Plain Enter should not silently select a reference');
  await input.press('ArrowDown');
  await input.press('Enter');
  await waitRows(page,2);
  assert.deepEqual(await ids(page),['o1','o2']);
  await input.fill('Пайка');
  await list.waitFor();
  assert.equal(await list.locator('b').count(),0);
  assert((await list.innerText()).includes(d.workLines[0].name));
  await input.fill('Дисплей iPhone');
  await input.evaluate(n=>n.setSelectionRange(3,3));
  await list.waitFor();
  // The ordinary device/fault match ("экран" and "iPhone") differs from
  // the exact selected SKU. Wait for the 100ms input timer even if counts tie.
  await page.waitForFunction(()=>document.querySelector('.orders-table tbody tr[data-id=o8]'));
  assert.deepEqual(await ids(page),['o0','o8']);
  assert(await input.evaluate(n=>document.activeElement===n&&n.selectionStart===3&&n.selectionEnd===3));
  assert((await list.innerText()).includes(name));
  const rect=await page.locator('.order-suggest').boundingBox();
  assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height);
  assert.deepEqual(await geometry(page),bounds);
  await shot(page,width+'-list');
  const option=list.getByRole('option').first();
  if(width<704)await tap(page,option);
  else await option.click();
  await page.waitForFunction(()=>document.querySelector('.orders-table tbody tr[data-id=o2]'));
  assert.deepEqual(await ids(page),['o0','o2']);
  assert.equal(await page.locator('#drawer[open]').count(),0);
  assert.equal(await input.inputValue(),'Деталь · TEST-05 · '+name);
  await shot(page,width+'-selected');
  await reset.click();
  await waitRows(page,initial.length);
  assert.deepEqual(await ids(page),initial);
  await input.fill('READY-ONLY');
  await waitRows(page,0);
  assert.equal(await list.count(),0,'Hidden by active status group');
  await reset.click();
  await waitRows(page,initial.length);
  if(width<704){
    for(const filter of ['ready','issued','cancelled','all','repair']){
      const tab=page.locator('.orders-tab[data-status='+filter+']');
      await tap(page,tab);
      assert.equal(await tab.getAttribute('aria-selected'),'true');
      assert.deepEqual(await geometry(page),bounds);
    }
    assert.deepEqual(await ids(page),initial);
    await shot(page,width+'-tabs');
  }
  await animatedTabs(page);
  await page.close();
}

try{
  for(const size of [[1440,900],[390,844],[320,640]])await exercise(...size);
  const landscape=await visit(640,360);
  await animatedTabs(landscape);
  await landscape.close();
  const restricted=await visit(360,800,true);
  const input=restricted.locator('#main-search');
  await input.fill('SN-0059');
  await restricted.locator('#order-suggestions').waitFor();
  assert.equal(await restricted.locator('#order-suggestions [role=option]').count(),1);
  await input.fill('HIDDEN-SERIAL');
  await waitRows(restricted,0);
  assert.equal(await restricted.locator('#order-suggestions').count(),0);
  await restricted.close();
  assert.deepEqual(errors,[]);
  console.log('C02 OK: ordinary search, serial, work, SKU, role scope, caret, keyboard, touch and status tabs.');
}finally{
  await browser.close();
  server.close();
}
