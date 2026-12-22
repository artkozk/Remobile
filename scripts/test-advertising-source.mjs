// Real CRM modules, commands and an in-memory archive. Playwright fulfills every
// request locally. No web server or outside suppliers are involved.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright-core';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {checkCommand,userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {printMarkup} from '../public/remobile/print.js';
import {issueForm} from '../public/remobile/issue.js';
import sources from '../public/remobile/advertising-sources.json' with {type:'json'};

const db=openDatabase(':memory:'),mode='real',origin='https://intake.invalid';
const session=role=>userSession({role,id:'test',name:'Тест',scope:'all'},{masters:()=>[]});
const manager=session('manager'),tech=session('technician');
const legacy={id:'old',number:5678,createdAt:'2026-03-10T09:00:00Z',legacy:true,status:'new',customer:'Учебный',
  device:'Тестовая модель',parts:[],notes:[],laborKopeks:121000,agreedKopeks:121000,priceConfirmed:true,
  sourceFields:{'Источник рекламы заказа':'Тестовая стойка','Комплектация':'Кабель и чехол'}};
db.sqlite.prepare("INSERT INTO remobile_imports VALUES ('synthetic','orders',1,1,?)").run(legacy.createdAt);
db.sqlite.prepare("INSERT INTO remobile_legacy VALUES (?,'synthetic','orders','','',?,'',?)")
  .run(legacy.id,legacy.createdAt,JSON.stringify(legacy));
const read=async()=> (await loadWorkspace(db,mode)).state;
const saved=async id=>(await read()).orders.find(o=>o.id===id);
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const errors=[],commands=[],suppliers=new Set();
const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1366,height:840}});
page.setDefaultTimeout(5000);
page.on('pageerror',error=>errors.push(error.message));
await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname,view=url.searchParams.get('view');
  try{
    assert.equal(url.origin,origin);
    if(path==='/api/workspace'){
      let data;
      if(req.method()==='POST'){
        const body=req.postDataJSON();
        assert.ok(['order.create','order.edit'].includes(body.command.type));
        checkCommand(manager,body.command);
        commands.push(body.command);
        data=await mutateWorkspace(db,mode,body,manager.name);
      }else data=await loadWorkspace(db,mode,view==='active'?'active':true);
      return route.fulfill({json:workspaceResponse(data,manager,view==='history')});
    }
    assert.equal(req.method(),'GET');
    if(path==='/api/suppliers'){
      assert.deepEqual([...url.searchParams.keys()].sort(),['component','preview','q','supplier']);
      assert.match(url.searchParams.get('q'),/^Samsung (?:Galaxy )?A52$/);
      suppliers.add(url.searchParams.get('supplier'));
      return route.fulfill({json:{offers:[],suppliers:[]}});
    }
    assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
    const body=await readFile(new URL('../public'+path,import.meta.url));
    return route.fulfill({body,contentType:mime[path.split('.').at(-1)]});
  }catch(error){errors.push(error.message);return route.abort();}
});
const source=page.getByLabel('Рекламный источник',{exact:true});
const card=page.locator('.order-device-info');
async function checkField(value){
  await source.waitFor();
  assert.equal(await source.inputValue(),value);
  assert.equal(await source.getAttribute('maxlength'),'80');
  assert.equal(await source.getAttribute('list'),null);
  await source.click();
  const choices=await page.locator('#intake-options [role=option]').allTextContents();
  assert.deepEqual(choices,[...new Set([...sources,...(value?[value]:[])])]);
  await source.press('Escape');
  assert.equal(await source.getAttribute('aria-expanded'),'false');
  assert.ok(await source.evaluate(el=>el.closest('.form-grid').scrollWidth<=el.closest('.form-grid').clientWidth+1));
}
try{
  await page.goto(origin+'/remobile/index.html');
  await page.click('[data-action=intake]:visible');
  await checkField('');
  assert.equal(await page.locator('#intake-form [name=kit]').count(),0);
  await page.fill('[name=customer]','Учебный пример');
  await page.fill('[name=phone]','+7 (000) 111-22-33');
  await page.fill('#intake-brand','Samsung');
  await page.fill('#intake-device','Galaxy A52');
  await page.fill('[name=fault]','Не работает экран');
  await source.fill('Авито');
  await page.selectOption('#intake-work','display',{force:true});
  await page.locator('#intake-supplier-status').waitFor({state:'hidden'});
  assert.deepEqual(suppliers,new Set(['smart48','liberti']));
  await page.click('[form=intake-form]');
  await page.click('#order-tab-info');
  assert.match(await card.innerText(),/Авито/);
  const created=(await read()).orders.find(o=>o.id!==legacy.id);
  assert.equal(created.advertisingSource,'Авито');
  assert.equal(created.kit,undefined);
  assert.ok(!Object.hasOwn(created.documents.intake.order,'advertisingSource'));
  assert.doesNotMatch(printMarkup(await read(),created,'intake'),/Авито/);

  await page.setViewportSize({width:390,height:844});
  await page.click('[data-action=order-device-edit]');
  await checkField('Авито');
  const custom='Местный чат <Тест> & "Соседи"';
  await source.fill(custom);
  await page.click('#order-device-form button[type=submit]');
  assert.ok((await card.innerText()).includes(custom));
  assert.deepEqual(commands.at(-1).payload,{orderId:created.id,advertisingSource:custom});
  await page.click('[data-action=order-edit]');
  await checkField(custom);
  await source.fill('Яндекс карты');
  await page.click('[form=edit-order-form]');
  assert.match(await card.innerText(),/Яндекс карты/);
  assert.equal((await saved(created.id)).advertisingSource,'Яндекс карты');

  await page.reload();
  await page.click('.order-link[data-id=old]');
  await page.click('#order-tab-info');
  assert.match(await card.innerText(),/Тестовая стойка[\s\S]*Кабель и чехол/);
  await page.click('[data-action=order-device-edit]');
  await checkField('Тестовая стойка');
  await source.fill('');
  await page.click('#order-device-form button[type=submit]');
  assert.match(await card.innerText(),/Не указан[\s\S]*Кабель и чехол/);
  assert.equal((await saved('old')).advertisingSource,'','archive must not undo an explicit clear');
  await page.click('[data-action=order-edit]');
  await checkField('');
  const customer=page.locator('#edit-order-form [name=customer]');
  const phone=page.locator('#edit-order-form [name=phone]');
  await customer.fill('Учебный прим');
  assert.equal(await phone.inputValue(),'');
  await customer.press('ArrowDown');
  await customer.press('Enter');
  assert.equal(await customer.inputValue(),'Учебный пример');
  assert.equal(await phone.inputValue(),'+7 (000) 111-22-33');
  await customer.fill(legacy.customer);
  assert.equal(await phone.inputValue(),'');
  await customer.press('Escape');
  await page.click('.intake-more summary');
  assert.equal(await page.inputValue('[name=kit]'),'Кабель и чехол');
  await source.fill('Вывеска');
  await page.click('[form=edit-order-form]');
  assert.match(await card.innerText(),/Вывеска[\s\S]*Кабель и чехол/);
  const state=await read(),old=await saved('old');
  assert.equal(old.kit,'Кабель и чехол');
  assert.equal(old.advertisingSource,'Вывеска');
  assert.equal(old.agreedKopeks,legacy.agreedKopeks);
  assert.deepEqual(state.transactions,[]);
  for(const html of [printMarkup(state,old,'intake'),issueForm(state,old)]){
    assert.match(html,/Кабель и чехол/);
    assert.doesNotMatch(html,/Вывеска|Рекламный источник/);
  }
  assert.ok(!JSON.stringify(workspaceResponse({state},tech)).includes('Вывеска'));
  const command={type:'order.edit',payload:{orderId:'old',advertisingSource:'а'.repeat(81)}};
  assert.throws(()=>checkCommand(tech,command));
  const {revision}=await loadWorkspace(db,mode);
  await assert.rejects(mutateWorkspace(db,mode,{command,revision,requestId:randomUUID()},manager.name),/рекламный источник/);
  assert.equal((await saved('old')).advertisingSource,'Вывеска');
  assert.deepEqual(errors,[]);
  console.log('Advertising source passed: intake, both editors, role, archive, kit, print and supplier isolation, 1366/390 px.');
}finally{
  await browser.close();
  db.close();
  if(errors.length)console.error(errors);
}
