// Both order editors run against intercepted synthetic requests. The domain
// commands used to seed and edit the order are the same ones as in the CRM.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {checkCommand,checkOrder,userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {paid,total,reserved} from '../public/remobile/shared.js';

const origin='https://device-reservation.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const session=userSession({role:'manager',name:'Тест',id:'sample',scope:'all'},{masters:()=>[]});
const errors=[];
async function check(source,width,height){
  const mobile=width<600,commands=[];
  let state=emptyState();
  const device='Samsung A34';
  const part={id:'sample',model:'Samsung Galaxy A34',name:'Дисплей Samsung Galaxy A34',supplier:'Тест',
    sku:'XR1',quantity:1,stock:1,unitCost:120000,price:120000,saleKopeks:150000};
  state[source].push(part);
  const create={customer:'Учебный клиент',device,deviceType:'Смартфон',brand:'Samsung',deviceModel:'A34',
    deposit:50000,pricingMode:'included',repairTotalKopeks:470000,account:'cash'};
  state=executeCommand(state,{type:'order.create',payload:create},session.name).state;
  const orderId=state.orders[0].id;
  const selection={source,orderId,partId:part.id,repairTotalKopeks:470000,saleKopeks:150000};
  state=executeCommand(state,{type:'order.addPart',payload:selection},session.name).state;
  const unchanged=structuredClone(state);
  assert.throws(()=>executeCommand(state,{type:'order.edit',payload:{orderId,device:'Samsung A54'}},session.name),/прежней модели/);
  assert.deepEqual(state,unchanged);
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',
    isMobile:mobile,hasTouch:mobile,viewport:{width,height}});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url()),path=url.pathname;
    try{
      assert.equal(url.origin,origin);
      if(path==='/api/workspace'){
        let resultId;
        if(request.method()==='POST'){
          const {command}=request.postDataJSON();
          commands.push(command);
          checkCommand(session,command);
          checkOrder(session,command,state);
          ({state,resultId}=executeCommand(state,command,session.name));
        }
        return route.fulfill({json:workspaceResponse({state:structuredClone(state),revision:commands.length,resultId},session)});
      }
      assert.equal(request.method(),'GET');
      if(path==='/api/suppliers')return route.fulfill({json:{offers:[],suppliers:[]}});
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const click=async selector=>{
    const el=page.locator(selector).first();
    return mobile?el.tap():el.click();
  };
  await page.goto(origin+'/remobile/index.html');
  await click('.order-link');
  for(const compact of [true,false]){
    if(compact)await click('#order-tab-info');
    await click(compact?'[data-action=order-device-edit]':'[data-action=order-edit]');
    const form=page.locator(compact?'#order-device-form':'#edit-order-form');
    const model=form.locator('[name=device]');
    const save=compact?'#order-device-form button[type=submit]':'button[form=edit-order-form]';
    const warning=form.locator('[data-reservation-warning]');
    const edits=commands.length;
    await model.fill('A54');
    await model.press('Tab');
    await warning.waitFor();
    assert.match(await warning.innerText(),/прежней модели.*Дисплей Samsung Galaxy A34/);
    assert.equal(await model.getAttribute('aria-describedby'),await warning.getAttribute('id'));
    assert.equal(await model.evaluate(el=>el.validity.customError),true);
    assert.equal(commands.length,edits);
    await click(save);
    assert.equal(commands.length,edits);
    assert.equal(await form.isVisible(),true);
    assert.equal(state.orders[0].device,device);
    assert.deepEqual(state.orders[0].parts,unchanged.orders[0].parts);
    assert.deepEqual(state.transactions,unchanged.transactions);
    if(!edits)assert.deepEqual(state,unchanged);
    // Unknown compatibility is not a negative match. No intermediate save.
    await model.fill('Нестандартная ревизия');
    assert.equal(await warning.count(),0);
    assert.equal(await model.evaluate(el=>el.validity.customError),false);
    await model.fill('A34');
    await model.press('Tab');
    await form.locator('[name=serial]').fill(compact?'SAMPLE-01':'SAMPLE-02');
    await click(save);
    await page.locator('.order-card').waitFor();
    assert.equal(commands.length,edits+1);
    assert.equal(commands.at(-1).type,'order.edit');
    assert.equal(state.orders[0].serial,compact?'SAMPLE-01':'SAMPLE-02');
    assert.equal(state.orders[0].device,device);
    assert.equal(total(state.orders[0]),470000);
    assert.equal(paid(state,orderId),50000);
    assert.equal(reserved(state,part.id),source==='stock'?1:0);
    for(const name of ['transactions','stock','catalog','purchases','movements'])assert.deepEqual(state[name],unchanged[name],name);
    assert.deepEqual(state.orders[0].parts,unchanged.orders[0].parts);
  }
  await page.close();
}
try{
  await check('stock',1366,820);
  await check('catalog',390,844);
  assert.deepEqual(errors,[]);
  console.log('Both editors: A34 → A54 stopped before POST, reserved and pending lines, price, advance and stock unchanged.');
}finally{
  await browser.close();
  if(errors.length)console.error(errors);
}
