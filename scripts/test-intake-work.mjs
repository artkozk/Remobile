// Primary work selection. No external server or supplier endpoints.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {DomainError,emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {normalizeIntakeWork} from '../public/remobile/intake-work.js';
import {orderWorkItems,SERVICE_TYPES,total} from '../public/remobile/shared.js';

const task='Замена разъёма HDMI';
const named={serviceId:'named:'+task};
assert.equal(normalizeIntakeWork(named),named);
assert.deepEqual(named,{serviceId:'other',workName:task});
assert.deepEqual(normalizeIntakeWork({serviceId:'battery'}),{serviceId:'battery'});
assert.deepEqual(normalizeIntakeWork({serviceId:''}),{serviceId:''});
const incoming={customer:'Тестовый клиент',device:'Sony PlayStation 4',deviceType:'Игровая приставка',pricingMode:'included',...named};
const execute=(state,type,payload)=>executeCommand(state,{type,payload},'Приёмщик').state;
const created=execute(emptyState(),'order.create',incoming);
const orderId=created.orders[0].id;
const edit=(state,changes)=>execute(state,'order.edit',{orderId,...changes});
const unchanged=edit(created,{customer:'Другое имя',serviceId:'other'});
assert.equal(unchanged.orders[0].workName,task);
assert.equal(unchanged.orders[0].priceConfirmed,false);
assert.equal(total(unchanged.orders[0]),0);
assert.deepEqual(orderWorkItems(unchanged.orders[0]).map(item=>item.name),[task]);
for(const bad of [
  {serviceId:'named:'+task},{serviceId:'constructor'},{serviceId:'__proto__'},
  {serviceId:'other',workName:'  '},{serviceId:'other',workName:123},
  {serviceId:'other',workName:'Я'.repeat(301)},{serviceId:'other',workName:'Один\nДва'},
  {serviceId:'display',workName:'Ошибка'},{serviceId:'',workName:task},
]){
  assert.throws(()=>execute(emptyState(),'order.create',{...incoming,...bad}),DomainError);
  assert.throws(()=>edit(created,bad),DomainError);
}
const priced=edit(unchanged,{...named,repairTotalKopeks:340075});
const withExtra=execute(priced,'order.workSave',{orderId,name:'Чистка',price:10000,quantity:2});
const updated=edit(withExtra,{...named,master:'Мастер'});
assert.equal(total(updated.orders[0]),360075);
assert.deepEqual(orderWorkItems(updated.orders[0]).map(row=>[row.name,row.price]),[[task,340075],['Чистка',10000]]);
assert.equal(edit(updated,{serviceId:'charging'}).orders[0].workName,SERVICE_TYPES.charging);
assert.equal(edit(updated,normalizeIntakeWork({serviceId:'other'})).orders[0].workName,SERVICE_TYPES.other);
assert.equal(edit(updated,{serviceId:''}).orders[0].workName,'');
updated.stock=[{id:'p',name:'Разъём HDMI',model:'Sony PlayStation 4',quantity:1,unitCost:25000,saleKopeks:50000}];
const attached=execute(updated,'order.addPart',{orderId,source:'stock',serviceId:'charging',partId:'p'});
assert.equal(attached.orders[0].workName,task);
assert.equal(attached.orders[0].parts[0].serviceId,'charging');
assert.equal(total(attached.orders[0]),360075);
assert.equal(orderWorkItems(attached.orders[0])[0].price,290075);
assert.deepEqual(attached.transactions,[]);
assert.deepEqual(attached.movements,[]);
const classic=execute(updated,'order.intakeWithPart',{
  order:{customer:'Тестовый клиент',device:'Телефон',pricingMode:'included',serviceId:'charging',repairTotalKopeks:200000},
  selection:{source:'stock',serviceId:'charging',partId:'p',saleKopeks:50000},
}).orders[0];
assert.equal(classic.workName,SERVICE_TYPES.charging);
assert.equal(classic.parts.length,1);
assert.equal(total(classic),200000);
assert.equal(orderWorkItems(classic)[0].price,150000);
const old=structuredClone(priced);
Object.assign(old.orders[0],{workName:'Стоимость по архиву',legacy:true,serviceId:''});
assert.equal(edit(old,{serviceId:'',master:'Мастер'}).orders[0].workName,'Стоимость по архиву');

const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const session=userSession({id:'owner',name:'Мастер',role:'owner',scope:'all'},{masters:()=>[]});
const origin='https://intake-work.invalid',errors=[];
async function run(browser,width,height){
  const mobile=width<=560;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',error=>errors.push(error.message));
  let revision=1,state=emptyState();
  const order=()=>state.orders[0];
  const saved=[];
  await page.route('**/*',async route=>{
    try{
      const req=route.request(),url=new URL(req.url());
      assert.equal(url.origin,origin);
      if(url.pathname==='/api/workspace'){
        let resultId;
        if(req.method()==='POST'){
          const {command}=req.postDataJSON();
          assert.ok(['order.create','order.edit'].includes(command.type));
          const result=executeCommand(state,command,session.name);
          state=result.state;resultId=result.resultId;revision++;
          saved.push(command.payload);
        }else assert.equal(req.method(),'GET');
        return route.fulfill({json:workspaceResponse({state:structuredClone(state),revision,resultId},session)});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.equal(req.method(),'GET');
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const activate=locator=>mobile?locator.tap():locator.click();
  const click=selector=>activate(page.locator(selector).first());
  const choose=async (name,label)=>{
    await click('#drawer select[name='+name+'] + .choice-trigger');
    await activate(page.locator('#drawer .choice-menu').getByRole('option',{name:label,exact:true}));
  };
  const field=name=>page.locator('#drawer form [name='+name+']');
  await page.goto(origin);
  await click('[data-action=intake]:visible');
  await field('customer').fill('Учебный клиент');
  await choose('serviceId','Диагностика');
  await choose('deviceType','Геймпад');
  assert.equal(await field('serviceId').inputValue(),'named:Диагностика');
  const choices=await field('serviceId').locator('option').allTextContents();
  assert.equal(choices.length,new Set(choices).size);
  assert.ok(choices.includes('Калибровка стиков'));
  await choose('serviceId','Замена стика');
  assert.equal(await field('serviceId').inputValue(),'joystick');
  await choose('deviceType','Игровая приставка');
  assert.equal(await field('serviceId').inputValue(),'');
  await choose('serviceId',task);
  assert.equal(await field('repairTotalKopeks').inputValue(),'');
  await field('repairTotalKopeks').fill('3400.75');
  await click('button[form=intake-form]');
  await page.locator('.order-card').waitFor();
  assert.equal(saved.length,1);
  assert.equal(saved[0].serviceId,'other');
  assert.equal(saved[0].workName,task);
  assert.equal(total(order()),340075);
  await click('.order-card [data-action=order-edit]');
  assert.equal(await field('serviceId').inputValue(),'named:'+task);
  assert.equal(await page.locator('#edit-work + .choice-trigger').textContent(),task);
  await field('customer').fill('Тестовое имя');
  await click('button[form=edit-order-form]');
  await page.locator('.order-card').waitFor();
  assert.equal(saved.length,2);
  assert.equal(order().workName,task);
  assert.equal(order().customer,'Тестовое имя');
  assert.equal(total(order()),340075);
  assert.equal(orderWorkItems(order()).length,1);
  assert.deepEqual(state.transactions,[]);
  assert.deepEqual(state.movements,[]);
  await click('.order-card [data-action=order-edit]');
  const search=page.getByRole('combobox',{name:'Поиск работы',exact:true});
  const openMenu=()=>click('#edit-work + .choice-trigger');
  await openMenu();
  await search.fill('чист');
  await search.press('Tab');
  assert.equal(await field('serviceId').inputValue(),'named:'+task,'Ambiguous input must not change the job');
  await openMenu();
  await search.fill('вентил');
  await search.press('Enter');
  assert.equal(await field('serviceId').inputValue(),'named:Замена вентилятора');
  assert.equal(saved.length,2,'Enter should only choose the job');
  await openMenu();
  const custom='Пайка контактов <A&B>';
  await search.fill(custom);
  await search.press('Escape');
  assert.equal(await field('serviceId').inputValue(),'named:Замена вентилятора');
  await openMenu();
  await search.fill(custom);
  await activate(page.getByRole('option',{name:'Своя работа «'+custom+'»',exact:true}));
  assert.equal(await field('serviceId').inputValue(),'named:'+custom);
  await click('button[form=edit-order-form]');
  await page.locator('.order-card').waitFor();
  assert.equal(order().workName,custom);
  assert.equal(orderWorkItems(order()).length,1);
  assert.equal(total(order()),340075);
  await click('.order-card [data-action=order-edit]');
  assert.equal(await page.locator('#edit-work + .choice-trigger').textContent(),custom);
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height,'приёмка и повторное редактирование основной работы пройдены');
  await page.close();
}
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  await run(browser,1366,768);
  await run(browser,390,844);
}finally{await browser.close();}
