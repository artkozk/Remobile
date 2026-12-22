import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {startServer} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {rub} from '../public/remobile/shared.js';

// Real authentication and SQLite, isolated from the installed CRM and external catalogs.
const probe=createServer().listen(0,'127.0.0.1');
await once(probe,'listening');
const {port}=probe.address(),origin='http://127.0.0.1:'+port;
await new Promise(resolve=>probe.close(resolve));
process.env.REMOBILE_LOCAL_ONLY='1';
delete process.env.REMOBILE_BRIDGE_KEY;
const admin={username:'test-owner',password:randomUUID()};
const cashier={name:'Дарья Тестова',username:'shift-cashier',role:'manager',password:randomUUID()};
const master={name:'Михаил Тестов',username:'shift-tech',role:'technician',password:randomUUID()};
const battery='Аккумулятор для iPhone 11';
const errors=[];
const dir=process.env.VISUAL_DIR;
const fetchLocal=globalThis.fetch;
globalThis.fetch=(input,init)=>{
  if(new URL(input?.url||input).origin===origin)return fetchLocal(input,init);
  errors.push('Server attempted an external request');
  throw new Error('External requests are disabled');
};
let browser,server;
const temp=await mkdtemp(join(tmpdir(),'remobile-shift-'));
try{
  if(dir)await mkdir(dir,{recursive:true});
  server=startServer({dbPath:join(temp,'shift.sqlite'),origin,port,host:'127.0.0.1',
    username:admin.username,hash:passwordHash(admin.password),secret:randomUUID()});
  await once(server,'listening');
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking']});
  const snap=async(page,name)=>{
    if(!dir)return;
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:join(dir,name+'.png'),animations:'disabled'});
  };
  const nav=(page,name)=>page.locator('nav [data-page="'+name+'"]').click();
  const close=async page=>{
    await page.locator('#drawer [data-action=close]').first().click();
    await page.locator('#drawer').waitFor({state:'hidden'});
  };
  const fill=async(page,form,values)=>{
    for(const [name,value] of Object.entries(values))await page.fill('#'+form+' [name="'+name+'"]',value);
  };
  const post=async(page,path,action,status=200)=>{
    const [response]=await Promise.all([
      page.waitForResponse(r=>new URL(r.url()).pathname===path&&r.request().method()==='POST'),
      action(),
    ]);
    assert.equal(response.status(),status,'Unexpected HTTP status for '+path);
    return response;
  };
  const save=(page,selector,status=200)=>post(page,'/api/workspace',()=>page.click(selector),status);
  const headers=async page=>({origin,'x-remobile-client':await page.evaluate(()=>localStorage.getItem('remobile.client')||'')});
  const get=async(page,path)=>page.request.get(origin+path,{headers:await headers(page)});
  const workspace=async page=>{
    const response=await get(page,'/api/workspace');
    assert.equal(response.status(),200);
    return response.json();
  };
  const readDenied=async(page,status)=>{
    for(const endpoint of ['/api/session','/api/workspace','/api/staff']){
      const response=await get(page,endpoint);
      assert.equal(response.status(),status,endpoint);
      assert.equal((await response.json()).state,undefined);
    }
  };
  const forbid=async(page,command)=>{
    const {revision}=await workspace(owner);
    const response=await page.request.post(origin+'/api/workspace',{headers:await headers(page),
      data:{revision,requestId:randomUUID(),command}});
    assert.equal(response.status(),403,command.type);
    assert.equal((await response.json()).state,undefined);
    assert.equal((await workspace(owner)).revision,revision);
  };
  const signIn=async(page,account,expected=200)=>{
    await page.fill('#login-form [name=username]',account.username);
    await page.fill('#login-form [name=password]',account.password);
    await post(page,'/api/login',()=>page.click('#login-form button[type=submit]'),expected);
    if(expected===200)await page.waitForSelector('.staff-logout');
  };
  const openSession=async account=>{
    const context=await browser.newContext({viewport:{width:1366,height:840},locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
    context.setDefaultTimeout(7500);
    await context.addInitScript(()=>{window.print=()=>{};});
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin){
        errors.push('Browser attempted an external request');
        return route.abort();
      }
      // Only local stock participates. Do not send even automatic catalog previews to a supplier.
      if(url.pathname==='/api/suppliers')return route.fulfill({json:{offers:[],suppliers:[]}});
      if(url.pathname==='/api/procurement'||(url.pathname==='/api/suppliers/smart48/status'&&route.request().method()!=='GET')){
        errors.push('Unexpected vendor operation');
        return route.abort();
      }
      return route.continue();
    });
    context.on('page',page=>page.on('pageerror',error=>errors.push(error.message)));
    const page=await context.newPage();
    await page.goto(origin+'/');
    await signIn(page,account);
    return page;
  };
  const reload=async page=>{
    await page.reload();
    await page.waitForSelector('.staff-logout');
  };
  const owner=await openSession(admin);
  const row=account=>owner.locator('.staff-row').filter({hasText:account.username});
  const submitStaff=async()=>{
    await post(owner,'/api/staff',()=>owner.click('#staff-form [type=submit]'));
    await owner.locator('#staff-form').waitFor({state:'detached'});
  };
  const editStaff=async(account,action)=>{
    await row(account).locator('[data-staff=update]').click();
    if(action==='demote')await owner.selectOption('#staff-form [name=role]','technician');
    else await owner.click('#staff-form [data-staff="'+action+'"]');
    await submitStaff();
  };
  await nav(owner,'settings');
  await owner.click('[data-settings-tab=staff]');
  for(const user of [cashier,master]){
    await owner.click('[data-staff=create]');
    await fill(owner,'staff-form',{name:user.name,username:user.username});
    await owner.selectOption('#staff-form [name=role]',user.role);
    if(user===master)assert.equal(await owner.inputValue('#staff-form [name=scope]'),'own');
    await owner.fill('#staff-form [name=password]',user.password);
    await submitStaff();
    await row(user).waitFor();
  }
  await snap(owner,'01-staff');
  await nav(owner,'stock');
  await owner.click('[data-action=stock-intake]');
  await fill(owner,'stock-intake-form',{name:battery,sku:'SHIFT-11',model:'iPhone 11',quantity:'2',unitCost:'1000',saleKopeks:'1800'});
  await save(owner,'[form=stock-intake-form]');
  await owner.locator('tr[data-action=stock-detail]').filter({hasText:battery}).waitFor();
  console.log('Owner created both staff accounts and stocked two batteries.');

  const front=await openSession(cashier);
  assert.equal((await workspace(front)).session.role,'manager');
  assert.equal(await front.locator('nav [data-page=finance]:visible,nav [data-page=settings]:visible').count(),0);
  assert.equal((await get(front,'/api/staff')).status(),403);
  const draft=async(page,customer,device='iPhone 11')=>{
    await page.click('[data-action=intake]');
    await fill(page,'intake-form',{customer,device,fault:'Быстро разряжается'});
  };
  await draft(front,'Посторонний заказ','Samsung Galaxy S21');
  await save(front,'[form=intake-form]');
  await front.waitForSelector('.order-card');
  await close(front);
  await draft(front,'Анна Учебная');
  await fill(front,'intake-form',{phone:'+70000000021'});
  await front.selectOption('#intake-form [name=serviceId]','battery',{force:true});
  await front.click('#intake-stock-choices [data-action=intake-part-choose]');
  await fill(front,'intake-form',{repairTotalKopeks:'3500',deposit:'800'});
  await snap(front,'02-intake');
  await save(front,'[form=intake-form]');
  await front.waitForSelector('.order-card');
  await post(front,'/api/workspace',()=>front.selectOption('#order-card-master',master.name,{force:true}));
  await front.waitForSelector('.order-card');
  const received=(await workspace(owner)).state;
  const order=received.orders.find(o=>o.customer==='Анна Учебная');
  const other=received.orders.find(o=>o.id!==order.id);
  assert.equal(order.master,master.name);
  assert.equal(order.status,'repair');
  assert.equal(order.parts[0].status,'reserved');
  assert.equal(received.stock[0].quantity,2);
  assert.deepEqual(received.transactions.map(t=>[t.orderId,t.amount,t.account]),[[order.id,80000,'cash']]);
  await snap(front,'03-assigned');
  console.log('Cashier accepted the advance, reserved a battery and assigned a technician.');

  const tech=await openSession(master);
  const visible=(await workspace(tech)).state;
  assert.deepEqual(visible.orders.map(o=>o.id),[order.id]);
  assert.equal(visible.orders[0].phone,undefined);
  assert.equal(visible.orders[0].customer,undefined);
  assert.equal(visible.transactions[0].account,undefined);
  assert.equal(visible.transactions[0].amount,80000);
  assert.equal(visible.clients.length,0);
  assert.equal(await tech.locator('.order-link').count(),1);
  assert.doesNotMatch(await tech.locator('body').innerText(),/Посторонний заказ|Анна Учебная|Samsung Galaxy S21/);
  await forbid(tech,{type:'order.note',payload:{orderId:other.id,text:'Запрещено'}});
  await forbid(tech,{type:'order.payment',payload:{orderId:order.id,account:'cash',amount:100}});
  await tech.click('.order-link');
  assert.equal(await tech.locator('#drawer [data-action=issue],#drawer [data-action=order-pay],#drawer .order-doc-menu').count(),0);
  assert.equal(await tech.locator('#order-card-master').isDisabled(),true);
  await post(tech,'/api/workspace',()=>tech.selectOption('#status-select','approval',{force:true}));
  assert.equal((await workspace(tech)).state.orders[0].status,'approval');
  await save(tech,'[data-action=order-next][data-status=repair]');
  await tech.waitForSelector('[data-action=order-next][data-status=ready]');
  await tech.fill('#note-form textarea','Аккумулятор заменён, зарядка проверена');
  await save(tech,'#note-form [type=submit]');
  await tech.locator('.order-events').getByText(/Аккумулятор заменён/).waitFor();
  await snap(tech,'04-repair');
  await save(tech,'[data-action=order-next][data-status=ready]');
  const ready=(await workspace(owner)).state;
  assert.equal(ready.orders.find(o=>o.id===order.id).status,'ready');
  // A ready device is still in the workshop. The reservation is consumed only at issue.
  assert.equal(ready.stock[0].quantity,2);
  assert.equal(ready.orders.find(o=>o.id===order.id).parts[0].status,'reserved');
  assert.ok(ready.activity.some(e=>e.entityId===order.id&&e.actor===master.username));
  console.log('Technician saw one assigned order and completed the repair.');

  await reload(front);
  await front.click('.orders-tab[data-status=ready]');
  await front.click('.order-link[data-id="'+order.id+'"]');
  await front.click('#drawer [data-action=issue]');
  assert.equal(await front.locator('#order-issue-form [name=confirmStage]').count(),0);
  assert.ok(await front.locator('[form=order-issue-form]').isDisabled());
  await front.selectOption('#order-issue-form [name=paymentMethod]','split',{force:true});
  await fill(front,'order-issue-form',{cash:'700',bank:'2000'});
  await snap(front,'05-settlement');
  await save(front,'[form=order-issue-form]');
  await front.waitForSelector('.order-card');
  await snap(front,'06-issued');
  await close(front);
  const {state:issued,revision}=await workspace(owner);
  assert.equal(issued.orders.find(o=>o.id===order.id).status,'issued');
  assert.equal(issued.orders.find(o=>o.id===order.id).parts[0].status,'consumed');
  assert.equal(issued.stock[0].quantity,1);
  assert.deepEqual(issued.movements.map(m=>[m.kind,m.delta]),[['installation',-1],['receipt',2]]);
  assert.equal(issued.transactions.length,3);
  assert.ok(issued.transactions.every(t=>t.orderId===order.id&&t.kind==='payment'&&t.direction==='in'));
  assert.deepEqual(issued.transactions.map(t=>[t.account,t.amount]).sort(),[['bank',200000],['cash',70000],['cash',80000]]);
  assert.ok(issued.activity.some(e=>e.entityId===order.id&&e.actor===cashier.username));
  await reload(owner);
  await nav(owner,'finance');
  const balances=await owner.locator('.cash-balances > div').evaluateAll(nodes=>Object.fromEntries(
    nodes.map(row=>[row.querySelector('dt').textContent.trim(),row.querySelector('dd').textContent])));
  assert.deepEqual(balances,{'Денег наличными в кассе':rub(150000),'Денег на счёте':rub(200000),'Всего денег до сверки':rub(350000)});
  assert.equal(await owner.locator('.cash-workspace table').count(),0);
  await snap(owner,'07-finance');
  await owner.click('.cash-workspace [data-action=ledger-all]');
  await owner.waitForSelector('#transaction-list tbody');
  assert.equal(await owner.locator('#transaction-list tbody tr').count(),3);
  await nav(owner,'stock');
  const stock=owner.locator('tr[data-action=stock-detail]').filter({hasText:battery});
  await stock.waitFor();
  assert.equal((await stock.locator('td.numeric').last().textContent()).trim(),'1');
  await snap(owner,'08-stock');
  console.log('Owner reconciled three payments and exactly one installed part.');

  // A role change must invalidate both a pending UI action and a second device.
  const second=await openSession(cashier);
  const peer=await front.context().newPage();
  await peer.goto(origin+'/');
  await draft(peer,'Не должен сохраниться в соседней вкладке');
  await draft(front,'Не должен сохраниться');
  await draft(second,'Не должен сохраниться на другом устройстве');
  await nav(owner,'settings');
  await owner.click('[data-settings-tab=staff]');
  await editStaff(cashier,'demote');
  const rejectedDraft=async(page,selector)=>{
    await readDenied(page,401);
    await save(page,selector,401);
    await page.waitForSelector('#login-form');
    await readDenied(page,401);
    assert.equal((await workspace(owner)).revision,revision);
  };
  await rejectedDraft(front,'[form=intake-form]');
  await peer.waitForSelector('#login-form');
  assert.equal(await peer.locator('#intake-form').count(),0);
  await rejectedDraft(second,'[form=intake-form]');
  await signIn(front,cashier);
  assert.equal((await workspace(front)).session.role,'technician');
  assert.equal(await front.locator('[data-action=intake]').count(),0);
  await forbid(front,{type:'order.create',payload:{customer:'Недоступно',device:'Телефон',fault:'Проверка'}});

  await tech.fill('#note-form textarea','После завершения сеанса');
  await editStaff(master,'revoke');
  await rejectedDraft(tech,'#note-form [type=submit]');
  await signIn(tech,master);
  await tech.click('.orders-tab[data-status=issued]');
  await tech.click('.order-link[data-id="'+order.id+'"]');
  await tech.fill('#note-form textarea','После отключения сотрудника');
  await editStaff(master,'disable');
  await rejectedDraft(tech,'#note-form [type=submit]');
  await signIn(tech,master,401);
  const after=await workspace(owner);
  assert.equal(after.revision,revision);
  assert.equal(after.state.orders.length,2);
  for(const key of ['orders','transactions','stock','movements'])assert.deepEqual(after.state[key],issued[key]);
  assert.match(await row(master).innerText(),/Отключён[\s\S]*Сеансов · 0/);
  assert.match(await row(cashier).innerText(),/Мастер[\s\S]*Свои заказы/);
  await snap(owner,'09-access');
  assert.deepEqual(errors,[]);
  console.log('Role change, revocation and disabling blocked all stale submissions. Shift accepted.');
}finally{
  try{
    await browser?.close();
  }finally{
    if(server)await new Promise(resolve=>server.remobileShutdown(resolve));
    globalThis.fetch=fetchLocal;
    await rm(temp,{recursive:true,force:true});
  }
}
