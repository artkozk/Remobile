// Real form and order creation, synthetic roles and an in-memory database.
// All requests are intercepted. No server, customer account or printer.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {checkCommand,userSession,workspaceResponse} from '../server/self-host/access.mjs';

const db=openDatabase(':memory:'),origin='https://intake-payment.invalid';
const session=role=>userSession({role,id:'sample',name:'Тест',scope:'all'},{masters:()=>[]});
let operator=session('manager'),creates=0;
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(4500);
await page.addInitScript(()=>{window.prints=0;window.print=()=>window.prints++;});
await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname,view=url.searchParams.get('view');
  try{
    assert.equal(url.origin,origin);
    if(path==='/api/workspace'){
      let data;
      if(req.method()==='POST'){
        const body=req.postDataJSON();
        assert.equal(body.command.type,'order.create');
        checkCommand(operator,body.command);
        creates++;
        data=await mutateWorkspace(db,'real',body,operator.name);
      }else data=await loadWorkspace(db,'real',view==='active'?'active':true);
      return route.fulfill({json:workspaceResponse(data,operator,view==='history')});
    }
    assert.equal(req.method(),'GET');
    if(path==='/api/suppliers')return route.fulfill({json:{offers:[],suppliers:[]}});
    assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
    return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
  }catch(error){errors.push(error.message);return route.abort();}
});
const start=()=>page.goto(origin+'/remobile/index.html');
const form=page.locator('#intake-form'),amount=form.locator('[name=deposit]'),extra=form.locator('.intake-more summary');
const account=form.locator('[data-deposit-account] .choice-trigger');
async function bounds(locator){
  return locator.evaluate(el=>{
    const b=el.getBoundingClientRect(),base=el.closest('form').getBoundingClientRect();
    return [b.x-base.x,b.y-base.y,b.width,b.height].map(Math.round);
  });
}
async function reachable(locator){
  return locator.evaluate(el=>{
    const b=el.getBoundingClientRect(),area=el.closest('.drawer-content').getBoundingClientRect();
    return b.top>=area.top&&b.bottom<=area.bottom&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
  });
}
try{
  await start();
  await page.locator('[data-action=intake]').first().click();
  await form.waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const urgent=form.locator('[name=urgent]'),master=form.locator('select[name=master] + button'),due=form.locator('[name=dueAt]');
  for(const [width,height] of [[1440,900],[1280,720],[1280,520],[768,1024],[601,720],[390,844],[320,640]]){
    await page.setViewportSize({width,height});
    const size=width+'x'+height;
    await page.locator('#drawer .drawer-content').evaluate(el=>el.scrollTop=0);
    assert.ok(await reachable(urgent),size+' priority at the top');
    if(width>=1280&&height>=720)assert.ok(await reachable(extra),size+' additional fields entry');
    await due.fill('2029-09-22');
    const original=await Promise.all([master,due,amount].map(bounds));
    assert.ok(await account.isHidden());
    await amount.fill('1500');
    assert.deepEqual(await Promise.all([master,due,amount].map(bounds)),original,size+' moved');
    const cash=await bounds(account);
    assert.equal(cash[0],original[2][0],size+' payment column');
    assert.equal(cash[2],original[2][2],size+' payment width');
    assert.ok(cash[1]>original[2][1]+original[2][3],size+' account below deposit');
    if(width>600)assert.ok(original[0][0]<original[1][0]&&original[1][0]===cash[0],size+' master and deadline columns');
    if(width>=1280&&height>=720){
      assert.ok(await reachable(account),size+' visible account');
      assert.ok(await reachable(extra),size+' visible summary');
      assert.ok(await reachable(urgent),size+' no automatic scrolling');
    }
    await amount.press('Tab');
    assert.ok(await account.evaluate(el=>el===document.activeElement),size+' account follows deposit');
    await extra.click();
    await form.locator('[name=comment]').waitFor();
    assert.deepEqual(await bounds(account),cash,size+' account moved on expansion');
    assert.equal(await form.evaluate(el=>el.scrollWidth>el.clientWidth+1),false,size+' horizontal overflow');
    console.log(size,{master:original[0],due:original[1],deposit:original[2],cash});
    await extra.click();
    await amount.fill('0');
    assert.ok(await account.isHidden());
    assert.deepEqual(await Promise.all([master,due,amount].map(bounds)),original,size+' moved on reset');
    await due.fill('');
  }
  await page.setViewportSize({width:1280,height:720});
  await form.locator('[name=customer]').fill('Тест приёмки');
  await form.locator('[name=device]').fill('Тестовый телефон');
  await form.locator('[name=fault]').fill('Разбит экран');
  await urgent.check();
  await due.fill('2029-09-22');
  await form.locator('[name=repairTotalKopeks]').fill('3000');
  await amount.fill('1500');
  await account.click();
  await page.locator('.choice-menu [role=option]').filter({hasText:'Расчётный счёт'}).click();
  await extra.click();
  await form.locator('[name=comment]').fill('Учебное примечание');
  await page.click('[form=intake-form]');
  await page.locator('.order-card').waitFor();
  const {state}=await loadWorkspace(db,'real');
  assert.equal(creates,1);
  assert.equal(state.orders[0].urgent,true);
  assert.equal(state.orders[0].dueAt,'2029-09-22');
  assert.deepEqual(state.transactions.map(t=>[t.account,t.amount]),[['bank',150000]]);
  await page.click('.order-doc-menu summary');
  await page.click('[data-action=print][data-kind=intake]');
  await page.waitForFunction(()=>window.prints===1);
  assert.match(await page.textContent('#print-area'),/Учебное примечание/);
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await page.click('[data-action=order-edit]');
  assert.ok(await page.isChecked('#edit-order-form [name=urgent]'));
  assert.equal(await page.locator('#edit-order-form [name=deposit],#edit-order-form [name=account]').count(),0);
  operator=session('technician');
  await start();
  await page.waitForSelector('.app-shell');
  assert.equal(await page.locator('[data-action=intake]').count(),0);
  assert.throws(()=>checkCommand(operator,{type:'order.create',payload:{}}));
  assert.deepEqual(errors,[]);
  console.log('Intake positions, keyboard, manager, one deposit, receipt, edit and technician permissions passed.');
}finally{await browser.close();db.close();}
