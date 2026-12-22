// Real browser UI + role checks + domain commands. No server, customer DB or printer.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {checkCommand,checkOrder,userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {dueFor,paid,rub,total} from '../public/remobile/shared.js';

const origin='https://quick-shift.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const contact={customer:'Елена Примерова',phone:'+7 (000) 000-01-21'};
const device='Sony PlayStation 4 Slim',type='Игровая приставка',fault='Сильно греется';
const work='Чистка с заменой термопасты',price=150000;
const session=userSession({role:'manager',name:'Приёмщик теста',id:'quick',scope:'all'},{masters:()=>[]});

async function shift(browser,width,height){
  const mobile=width<600,commands=[],errors=[];
  const releaseIssue=Promise.withResolvers();
  let state=emptyState(),issueCommand;
  Object.assign(state.settings,{name:'Тестовая мастерская',city:'Пример',phone:'+7 (000) 000-00-00',employees:['Мастер теста']});
  // The newest visit comes second in storage. A contact alone has no visit.
  state.clients=[{id:'sample',name:'Ещё один клиент',phone:'+7 (000) 000-01-23'}];
  for(const customer of [contact,{customer:'Другая запись',phone:'+7 (000) 000-01-22'}]){
    const payload={...customer,device:'Старый телефон',fault:'Другая неисправность',comment:'Старая заметка'};
    const date=customer===contact?'2026-01-02':'2026-01-01';
    state=executeCommand(state,{type:'order.create',payload},session.name,date+'T09:00:00Z').state;
  }
  const earlier=structuredClone(state.orders);
  const order=()=>state.orders[0];
  const page=await browser.newPage({viewport:{width,height},locale:'ru-RU',serviceWorkers:'block',
    isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    try{
      const req=route.request(),url=new URL(req.url()),path=url.pathname;
      assert.equal(url.origin,origin);
      if(path==='/api/workspace'){
        let resultId;
        if(req.method()==='POST'){
          const {command,revision}=req.postDataJSON();
          assert.equal(revision,commands.length);
          checkCommand(session,command);
          checkOrder(session,command,state);
          commands.push(command.type);
          ({state,resultId}=executeCommand(state,command,session.name));
          if(command.type==='order.issue'){
            issueCommand=command;
            await releaseIssue.promise;
          }
        }else assert.equal(req.method(),'GET');
        const data={state:structuredClone(state),revision:commands.length,resultId};
        return route.fulfill({json:workspaceResponse(data,session,url.searchParams.get('view')==='history')});
      }
      assert.equal(req.method(),'GET');
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
      const body=await readFile(new URL('../public'+path,import.meta.url));
      return route.fulfill({body,contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  await page.addInitScript(()=>{
    window.keys=0;
    window.addEventListener('keydown',()=>window.keys++,true);
    window.inputs=[];
    window.addEventListener('focusin',event=>{
      if(event.target.matches('input:not([type=hidden],[type=checkbox],[type=radio]),textarea,[contenteditable=true]')){
        window.inputs.push(event.target.id||event.target.name);
      }
    },true);
    window.jobs=[];
    window.print=()=>{
      window.jobs.push([...document.querySelectorAll('#print-area article')].map(article=>({
        title:article.querySelector('h2').textContent,
        text:article.textContent,
        rows:[...article.querySelectorAll('tbody:not(.receipt-totals) tr')].map(tr=>[...tr.cells].map(td=>td.textContent)),
        balance:[...article.querySelectorAll('.receipt-settlement p')].map(p=>p.textContent),
        total:article.querySelector('.receipt-totals b')?.textContent,
      })));
      window.dispatchEvent(new Event('afterprint'));
    };
  });

  const el=selector=>page.locator(selector);
  const click=async target=>{
    const loc=typeof target==='string'?el(target):target;
    if(mobile){
      await loc.waitFor();
      const box=await loc.boundingBox();
      assert.ok(box&&Math.min(box.width,box.height)>=44,loc.toString()+' '+JSON.stringify(box));
    }
    if(mobile)await loc.tap();else await loc.click();
  };
  const intake=name=>el('#intake-form [name='+name+']');
  const menuOption=name=>el('.choice-menu').getByRole('option',{name,exact:true});
  async function inspect(name){
    await page.evaluate(()=>document.fonts.ready);
    if(process.env.VISUAL_DIR)await page.screenshot({path:join(process.env.VISUAL_DIR,'quick-shift-'+width+'-'+name+'.png')});
    const overflow=await el('#drawer .drawer-content').evaluate(box=>box.scrollWidth-box.clientWidth);
    assert.ok(overflow<=1,name+' overflows by '+overflow+' px');
    assert.deepEqual(errors,[]);
  }
  try{
    await page.goto(origin+'/remobile/index.html');
    await click(el('[data-action=intake]:visible').first());
    await click('[data-intake-open=customer]');
    const first=el('#intake-options').getByRole('option').first();
    assert.equal(await first.textContent(),contact.customer+contact.phone);
    await click(first);
    for(const [name,value] of Object.entries(contact))assert.equal(await intake(name).inputValue(),value);
    await click('#intake-device-type + .choice-trigger');
    await click(menuOption(type));
    const models=el('#intake-device-options');
    await models.waitFor();
    await inspect('models');
    await click(models.getByRole('option',{name:device,exact:true}));
    assert.equal(await intake('brand').inputValue(),'Sony');
    assert.equal(await intake('device').inputValue(),'PlayStation 4 Slim');
    assert.equal(await intake('deviceType').inputValue(),type);
    await click('[data-intake-open=fault]');
    await click(el('#intake-options').getByRole('option',{name:fault,exact:true}));
    assert.equal(await intake('fault').inputValue(),fault);
    await inspect('intake');
    await click('button[form=intake-form]');
    await el('.order-card').waitFor();
    assert.equal(state.orders.length,earlier.length+1);
    for(const [name,value] of Object.entries({...contact,deviceType:type,device,brand:'Sony',deviceModel:'PlayStation 4 Slim',fault,
      status:'new',priceConfirmed:false}))assert.equal(order()[name],value,name);
    assert.ok(!order().comment);
    assert.deepEqual(state.transactions,[]);
    await click('[data-action=order-next][data-status=repair]');
    await el('[data-action=order-next][data-status=ready]').waitFor();
    assert.equal(order().status,'repair');
    await click('[data-action=order-work]:not([data-line])');
    assert.equal(await el('#order-items #order-work-form').count(),1);
    assert.equal(await el('.order-card-footer [data-action=issue]').count(),1);
    await click('[data-work-name="'+work+'"]');
    assert.equal(await el('[data-work-key],.work-keypad').count(),0);
    if(mobile)assert.deepEqual(await page.evaluate(()=>window.inputs),[]);
    else assert.equal(await page.evaluate(()=>document.activeElement.id),'work-price');
    assert.equal(await el('#work-price').getAttribute('inputmode'),'decimal');
    assert.equal(await el('#work-price').inputValue(),'1500');
    assert.match(await el('#work-source').textContent(),/Прайс сайта/);
    assert.equal(await el('#work-warranty').inputValue(),'1 месяц');
    for(const field of ['sum','total'])assert.equal(await el('[data-work-'+field+']').textContent(),rub(price));
    await inspect('work');
    await click('button[form=order-work-form]');
    await el('.order-items-table tbody tr').filter({hasText:work}).waitFor();
    assert.deepEqual(order().workLines.map(line=>[line.name,line.price,line.quantity,line.warranty]),[[work,price,1,'1 месяц']]);
    assert.equal(total(order()),price);
    assert.equal(order().priceConfirmed,true);
    assert.deepEqual(await el('.order-amounts strong').allTextContents(),[rub(price),rub(price)]);
    await inspect('saved');
    await click('[data-action=order-next][data-status=ready]');
    await el('.order-card [data-action=issue].primary').waitFor();
    assert.equal(order().status,'ready');
    await click('.order-card [data-action=issue]');
    const confirm=el('button[form=order-issue-form]');
    assert.ok(await confirm.isDisabled());
    assert.deepEqual(await el('.issue-summary strong').allTextContents(),[rub(price),rub(0),rub(price)]);
    await click('#order-issue-form [name=paymentMethod] + .choice-trigger');
    await inspect('methods');
    await click(menuOption('Наличные'));
    assert.equal(await el('[data-issue-message]').textContent(),'Наличные · '+rub(price));
    assert.deepEqual(state.transactions,[]);
    await inspect('issue');
    // Keep the response pending so the repeat tap targets exactly the same
    // confirmation, not a print button in the newly opened drawer.
    const box=await confirm.boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await click(confirm);
    assert.ok(await confirm.isDisabled());
    if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
    releaseIssue.resolve();
    await page.waitForFunction(()=>window.jobs.length>0);
    assert.equal(order().status,'issued');
    assert.equal(await el('.order-card [data-action=issue]').count(),0);
    await inspect('issued');
    await click('.order-doc-menu summary');
    await click('[data-action=print][data-kind=settlement]');
    await page.waitForFunction(()=>window.jobs.length>1);
    const jobs=await page.evaluate(()=>window.jobs);
    assert.deepEqual(jobs.map(job=>job.length),[1,1]);
    for(const [i,title] of ['Гарантийный талон','Расчёт по заказу'].entries()){
      const [document]=jobs[i];
      assert.ok(document.title.startsWith(title+' № '+order().number));
      assert.ok(document.text.includes(device)&&document.text.includes(contact.customer));
      assert.deepEqual(document.rows.map(row=>row[2]),[work]);
      assert.deepEqual(document.rows.map(row=>row[3]),['1 месяц']);
      assert.match(document.total,/^1\s?500,00$/);
    }
    assert.deepEqual(jobs[1][0].balance,['Получено · Наличные: '+rub(price),'Оплачено: '+rub(price),'Остаток к оплате: '+rub(0)]);
    assert.deepEqual(commands,['order.create','order.status','order.workSave','order.status','order.issue']);
    assert.throws(()=>executeCommand(state,issueCommand,session.name),/Заказ закрыт/);
    assert.deepEqual(state.transactions.map(t=>[t.orderId,t.direction,t.kind,t.account,t.amount]),
      [[order().id,'in','payment','cash',price]]);
    assert.equal(paid(state,order().id),price);
    assert.equal(dueFor(state,order()),0);
    assert.deepEqual(state.orders.slice(1),earlier);
    assert.deepEqual(state.movements,[]);
    assert.equal(await page.evaluate(()=>window.keys),0);
    if(mobile)assert.deepEqual(await page.evaluate(()=>window.inputs),[]);
    else assert.equal(await page.evaluate(()=>window.inputs[0]),'intake-customer');
    assert.deepEqual(errors,[]);
    console.log(width+'×'+height+' · PS4 Slim · тариф 1 500 ₽ · 1 работа · 1 платёж · гарантия 1 месяц · долг 0 ₽');
  }catch(error){
    console.error(width+'×'+height,commands,errors,await el('#drawer').innerText());
    throw error;
  }finally{releaseIssue.resolve();await page.close();}
}

const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  await shift(browser,1366,768);
  await shift(browser,390,844);
}finally{await browser.close();}
