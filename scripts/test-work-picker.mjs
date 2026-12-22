// The full UI and domain commands run against a synthetic in-memory workspace.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {orderWorkForm} from '../public/remobile/order-card.js';
import {workNames} from '../public/remobile/work-picker.js';
import {orderWorkItems,rub,total} from '../public/remobile/shared.js';

for(const [type,work] of [
  ['Игровая приставка','Замена разъёма HDMI'],['Геймпад','Замена стика'],['Смартфон','Замена дисплейного модуля'],
  ['Планшет','Замена сенсорного стекла'],['Ноутбук','Замена клавиатуры'],['Колонка','Замена динамика'],['Другое','Диагностика'],
]){
  const list=workNames(type);
  assert.ok(list.includes(work),type);
  assert.equal(new Set(list).size,list.length);
  assert.notEqual(workNames(type),list);
}
assert.ok(!workNames('Геймпад').includes('Замена разъёма HDMI'));
assert.ok(!workNames('Игровая приставка').includes('Замена стика'));
const sample={
  id:'test-order',number:1101,status:'repair',createdAt:'2026-01-05T13:00:00Z',customer:'Учебный клиент',
  device:'Sony PlayStation 4',deviceType:'Игровая приставка',master:'Мастер',fault:'Нет сигнала',
  pricingMode:'included',agreedKopeks:350000,laborKopeks:250000,workName:'Диагностика; Ремонт блока питания',
  parts:[{id:'p',name:'Кабель',saleKopeks:100000,quantity:1,status:'reserved'}],workLines:[],notes:[],
};
assert.doesNotMatch(orderWorkForm(sample,'',{settings:{defaultLabor:123456}}),/data-work-preset|data-work-key|work-keypad/);
assert.doesNotMatch(orderWorkForm(sample,'removed'),/id="order-work-form"/);
assert.ok(orderWorkForm({...sample,deviceType:''}).includes('Замена разъёма HDMI'));
assert.ok(orderWorkForm({...sample,device:'DS4',deviceType:''}).includes('Замена стика'));

const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const session=userSession({id:'owner',name:'Мастер',role:'owner',scope:'all'},{masters:()=>[]});
const origin='https://work-picker.invalid',errors=[];
async function run(browser,width,height){
  const mobile=width<=560;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  page.on('pageerror',error=>errors.push(error.message));
  let revision=1,state=emptyState();
  state.settings.defaultLabor=123456;
  state.orders.push(structuredClone(sample));
  state.orders.push({...structuredClone(sample),id:'slim',number:1102,device:'Sony PlayStation 4 Slim',parts:[],
    serviceId:'other',workName:'Чистка и замена термопасты',warranty:'1 месяц',agreedKopeks:150000,laborKopeks:150000});
  const order=()=>state.orders[0];
  const saved=[];
  await page.route('**/*',async route=>{
    try{
      const req=route.request(),url=new URL(req.url());
      assert.equal(url.origin,origin);
      if(url.pathname==='/api/suppliers'){
        assert.equal(req.method(),'GET');
        return route.fulfill({json:{offers:[],suppliers:[{status:'ok',completeSearch:true}]}});
      }
      if(url.pathname==='/api/workspace'){
        if(req.method()==='POST'){
          const {command}=req.postDataJSON();
          assert.equal(command.type,'order.workSave');
          const result=executeCommand(state,command,session.name);
          state=result.state;revision++;
          saved.push(command.payload);
        }else assert.equal(req.method(),'GET');
        return route.fulfill({json:workspaceResponse({state:structuredClone(state),revision},session)});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.equal(req.method(),'GET');
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const click=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
  const field=name=>page.locator('#order-work-form [name='+name+']');
  const valid=()=>page.locator('#order-work-form').evaluate(form=>form.checkValidity());
  const active=()=>page.evaluate(()=>document.activeElement.id);
  const selectedPrice=()=>field('price').evaluate(input=>input.value.slice(input.selectionStart,input.selectionEnd));
  const typePrice=async value=>{
    if(mobile){
      assert.notEqual(await active(),'work-price');
      await click('#work-price');
      await field('price').selectText();
    }
    assert.equal(await active(),'work-price');
    await page.keyboard.type(value);
  };
  const job=async name=>{
    if(await page.locator('.work-offers').isVisible())await click('[data-work-expand]');
    await click('[data-work-name="'+name+'"]');
  };
  const save='button[form=order-work-form]';
  const edit='[data-action=order-work][data-line]';
  const add='[data-action=order-work]:not([data-line])';
  const checkTotal=async (line,full)=>{
    assert.equal(await page.locator('[data-work-sum]').textContent(),rub(line));
    assert.equal(await page.locator('[data-work-total]').textContent(),rub(full));
  };
  await page.goto(origin);
  await click('[data-action=status-filter][data-status=all]');
  await click('.order-link[data-id=test-order]');
  await click('#order-tab-items');
  const card=await page.locator('.order-card').elementHandle();
  const shell=()=>page.locator('#drawer').evaluate(drawer=>[
    drawer.getBoundingClientRect().width,drawer.querySelector('.order-card-footer').getBoundingClientRect().top,
    drawer.querySelector('.order-card-footer').getBoundingClientRect().bottom
  ]);
  await page.evaluate(()=>document.fonts.ready);
  const before=await shell();
  await click(add);
  assert.ok(await card.evaluate(node=>node.isConnected&&node.contains(document.querySelector('#order-items #order-work-form'))));
  assert.deepEqual(await shell(),before);
  assert.ok(await page.locator('.order-items-table').isVisible());
  const dimensions=await page.locator('#order-work-form').evaluate(form=>{
    const content=form.closest('.drawer-content');
    const footer=form.closest('.order-card').querySelector('.order-card-footer');
    return [content.scrollWidth-content.clientWidth,form.getBoundingClientRect().bottom-footer.getBoundingClientRect().top,
      Math.min(...[...form.querySelectorAll('button:not([hidden]),input:not([type=checkbox])')].map(button=>button.getBoundingClientRect().height))];
  });
  assert.equal(dimensions[0],0);
  assert.ok(dimensions[1]<=1,JSON.stringify({width,dimensions}));
  assert.ok(dimensions[2]>=(mobile?44:32),JSON.stringify({width,dimensions}));
  assert.equal(await valid(),false);
  assert.equal(await field('warranty').inputValue(),'1 месяц');
  assert.equal(await field('price').getAttribute('inputmode'),'decimal');
  assert.equal(await field('quantity').inputValue(),'1');
  assert.equal(await page.locator('.work-keypad,[data-work-key],[data-work-preset]').count(),0);
  if(mobile)assert.notEqual(await active(),'work-title');
  else assert.equal(await active(),'work-title');
  await click('[data-work-expand]');
  await job('Чистка с заменой термопасты');
  assert.equal(await field('price').inputValue(),'','Base PS4 must not borrow a Slim price');
  assert.match(await page.locator('#work-source').textContent(),/Цена не задана/);
  await job('Ремонт платы');
  assert.equal(await field('name').inputValue(),'Ремонт платы');
  await job('Диагностика');
  assert.equal(await field('price').inputValue(),'');
  await typePrice('1234,56');
  assert.equal(await field('price').inputValue(),'1234,56');
  assert.equal(await valid(),false,'A bundled job needs explicit confirmation');
  await click('.work-duplicate input');
  assert.equal(await valid(),true);
  await job('Ремонт блока питания');
  assert.equal(await valid(),false,'The next duplicate needs its own confirmation');
  await job('Замена разъёма HDMI');
  assert.equal(await valid(),true);
  assert.equal(await field('price').inputValue(),'1234,56');
  if(!mobile)assert.equal(await selectedPrice(),'1234,56');
  await typePrice('1200,39');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('5');
  assert.equal(await field('price').inputValue(),'1200,35');
  await page.keyboard.press('Enter');
  assert.equal(await active(),'work-price');
  if(!mobile){
    await page.keyboard.press('Tab');
    assert.equal(await active(),'work-quantity');
    await page.keyboard.press('Tab');
    assert.equal(await active(),'work-warranty');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await active(),'work-price');
    assert.equal(await selectedPrice(),'1200,35');
  }
  assert.ok(await page.locator('[data-work-step="-1"]').isDisabled());
  await click('[data-work-step="1"]');
  await field('warranty').fill('3 месяца');
  await checkTotal(240070,590070);
  assert.equal(saved.length,0);
  await click(save);
  await page.locator('#order-work-form').waitFor({state:'detached'});
  await page.locator(edit).waitFor();
  assert.equal(saved.length,1);
  assert.equal(order().workLines.length,1);
  const line=order().workLines[0];
  assert.deepEqual(line,{id:line.id,name:'Замена разъёма HDMI',price:120035,quantity:2,warranty:'3 месяца',
    operationId:'named:Замена разъёма HDMI',component:'hdmi'});
  assert.equal(total(order()),590070);
  assert.equal(orderWorkItems(order())[0].price,250000);

  await click(edit);
  assert.equal(await field('warranty').inputValue(),'3 месяца');
  await checkTotal(240070,590070);
  if(mobile)await job('Замена термопасты');
  else {
    assert.equal(await active(),'work-title');
    await page.keyboard.press('Control+a');
    await page.keyboard.type('термопаст');
    const title=field('name');
    const hits=page.locator('[data-work-name]:visible');
    const first=await hits.first().getAttribute('id'),last=await hits.last().getAttribute('id');
    await page.keyboard.press('ArrowUp');
    assert.equal(await title.getAttribute('aria-activedescendant'),last);
    await page.keyboard.press('ArrowDown');
    assert.equal(await title.getAttribute('aria-activedescendant'),first);
    assert.equal(await active(),'work-title');
    assert.ok(await hits.first().evaluate(item=>getComputedStyle(item).outlineStyle==='solid'));
    await page.keyboard.press('Tab');
    assert.equal(await title.inputValue(),'Замена термопасты');
    assert.equal(await active(),'work-price');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await active(),'work-title');
    await title.fill('термопаст');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.equal(await title.inputValue(),'Замена термопасты');
    assert.equal(await active(),'work-price');
    assert.equal(await selectedPrice(),'1200,35');
    assert.equal(saved.length,1);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await active(),'work-title');
    await page.keyboard.press('Tab');
    assert.equal(await active(),'work-price');
    assert.equal(await selectedPrice(),'1200,35');
  }
  assert.equal(await field('price').inputValue(),'1200,35');
  await click('[data-work-step="-1"]');
  await checkTotal(120035,470035);
  await click(save);
  await page.locator('#order-work-form').waitFor({state:'detached'});
  await page.locator(edit).waitFor();
  assert.deepEqual(order().workLines,[{...line,name:'Замена термопасты',quantity:1,operationId:'named:Замена термопасты',component:''}]);
  assert.equal(total(order()),470035);
  assert.equal(orderWorkItems(order())[0].price,250000);
  assert.deepEqual(order().parts,sample.parts);
  assert.deepEqual(state.transactions,[]);
  assert.deepEqual(state.movements,[]);

  await click(edit);
  await field('name').fill('хдми');
  assert.deepEqual(await page.locator('[data-work-name]:visible').allTextContents(),['Замена разъёма HDMI']);
  await field('name').press('Enter');
  assert.equal(await field('name').inputValue(),'Замена разъёма HDMI');
  assert.equal(saved.length,2);
  await field('name').fill('Проверка канала <HDMI>');
  await field('name').press('Enter');
  assert.equal(await field('name').inputValue(),'Проверка канала <HDMI>');
  assert.equal(saved.length,2);
  await field('warranty').fill('45 дней');
  await field('price').fill('1.234');
  assert.equal(await valid(),false);
  await field('price').fill('0');
  await checkTotal(0,350000);
  await field('quantity').fill('10000');
  assert.ok(await page.locator('[data-work-step="1"]').isDisabled());
  await field('quantity').fill('0');assert.equal(await valid(),false);
  await field('quantity').fill('1');
  await field('price').fill('100000000');assert.equal(await valid(),false);
  await field('price').fill('29.99');assert.equal(await valid(),true);
  await click(save);
  await page.locator('#order-work-form').waitFor({state:'detached'});
  await page.locator(edit).waitFor();
  assert.deepEqual(order().workLines,[{...line,name:'Проверка канала <HDMI>',quantity:1,price:2999,warranty:'45 дней',
    operationId:'named:Проверка канала <HDMI>',component:''}]);
  assert.equal(total(order()),352999);
  await click(edit);
  assert.equal(await field('warranty').inputValue(),'45 дней');
  assert.equal(await field('price').inputValue(),'29,99');
  await click('[data-work-clear=warranty]');
  assert.equal(await field('warranty').inputValue(),'');
  const confirmations=[];
  page.on('dialog',async dialog=>{confirmations.push(dialog.type());if(confirmations.length===1)await dialog.dismiss();else await dialog.accept();});
  await click('#order-tab-info');
  assert.equal(await field('warranty').inputValue(),'');
  await click('[data-action=order-work-cancel]');
  await page.locator('#order-work-form:visible').waitFor({state:'hidden'});
  assert.deepEqual(confirmations,['confirm','confirm']);
  assert.ok(await page.locator('.order-items-table').isVisible());
  assert.equal(saved.length,3);
  assert.equal(order().workLines[0].warranty,'45 дней');
  await click('.order-add-menu summary');
  await click('[data-work-shortcut]');
  assert.equal(await field('warranty').inputValue(),'1 месяц');
  await click('[data-action=order-work-cancel]');
  await click('.drawer-footer [data-action=close]');
  await page.waitForFunction(()=>!history.state?.remobileDrawer);
  await click('.order-link[data-id=slim]');
  await click(add);
  await job('Чистка с заменой термопасты');
  assert.equal(await field('price').inputValue(),'1500');
  assert.equal(await valid(),false,'The site alias must not duplicate the main work');
  await job('Замена разъёма HDMI');
  assert.equal(await field('price').inputValue(),'5000');
  await job('Диагностика');
  assert.equal(await field('price').inputValue(),'');
  await field('price').fill('0');
  await job('Ремонт блока питания');
  assert.equal(await field('price').inputValue(),'0');
  await checkTotal(0,150000);
  await field('price').fill('1212,34');
  await job('Замена разъёма HDMI');
  assert.equal(await field('price').inputValue(),'1212,34');
  await checkTotal(121234,271234);
  await click(add);
  assert.equal(await field('price').inputValue(),'1212,34','Repeat click must keep the draft');
  await click('[data-action=order-work-cancel]');
  assert.equal(saved.length,3);
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height,'добавление, правка, ввод, отмена',dimensions);
  await page.close();
}
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  await run(browser,1366,768);
  await run(browser,390,844);
}finally{await browser.close();}
