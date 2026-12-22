// Real application and domain commands, synthetic state. Nothing leaves the intercepted browser.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse,checkCommand} from '../server/self-host/access.mjs';
import {deviceInputValues} from '../public/remobile/device-suggestions.js';
import {printMarkup} from '../public/remobile/print.js';

assert.equal(deviceInputValues('Sony','PS4','Геймпад').model,'PS4');
assert.equal(deviceInputValues('','Sony 4','Игровая приставка').device,'Sony PlayStation 4');
assert.equal(deviceInputValues('Sony','PS4 1 ТБ','Игровая приставка').model,'PS4 1 ТБ');

const origin='https://device-picker.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const errors=[];
async function check(width,height){
  const touch=width<600;
  const session=userSession({role:'manager',name:'Тест',id:'test',scope:'all'},{masters:()=>[]});
  let state=emptyState(),revision=0;
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',
    hasTouch:touch,isMobile:touch,viewport:{width,height}});
  page.setDefaultTimeout(4100);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    try{
      assert.equal(url.origin,origin);
      if(path==='/api/workspace'){
        let resultId;
        if(req.method()==='POST'){
          const {command}=req.postDataJSON();
          assert.ok(['order.create','order.edit'].includes(command.type));
          checkCommand(session,command);
          ({state,resultId}=executeCommand(state,command,session.name));revision++;
        }
        return route.fulfill({json:workspaceResponse({state:structuredClone(state),revision,resultId},session)});
      }
      assert.equal(req.method(),'GET');
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
      const body=await readFile(new URL('../public'+path,import.meta.url));
      return route.fulfill({body,contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const click=locator=>touch?locator.tap():locator.click();
  const act=selector=>click(page.locator(selector).first());
  const buttons=kind=>page.locator('#drawer [data-device-open='+kind+']');
  const brand=page.locator('#intake-brand'),model=page.locator('#intake-device');
  const type=page.locator('#intake-device-type');
  const rows=page.locator('#drawer .device-options:visible [role=option]');
  const choices=()=>rows.allTextContents();
  async function intake(){
    await page.goto(origin+'/remobile/index.html');
    await act('[data-action=intake]:visible');
    await model.waitFor();
  }
  async function select(value){
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await act('#intake-device-type + .choice-trigger');
    await click(page.locator('.choice-menu').getByText(value,{exact:true}));
    assert.equal(await type.inputValue(),value);
  }
  async function pick(value){
    await click(page.locator('.device-options:visible').getByText(value,{exact:true}).first());
  }
  async function checkValues(expected){
    assert.deepEqual(await Promise.all([type.inputValue(),brand.inputValue(),model.inputValue()]),expected);
  }
  async function checkMenu(field,kind){
    await rows.first().waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.deviceOpen),kind);
    const list=page.locator('.device-options:visible');
    const box=await field.boundingBox(),menu=await list.boundingBox();
    assert.ok(Math.abs(box.x-menu.x)<1&&Math.abs(box.width-menu.width)<1);
    assert.ok(menu.y>=0&&menu.y+menu.height<=height&&menu.x+menu.width<=width);
    assert.ok(await list.evaluate(el=>el.scrollWidth<=el.clientWidth));
    if(touch){
      assert.ok((await rows.first().boundingBox()).height>=44);
      assert.ok((await buttons(kind).boundingBox()).width>=44);
    }
  }
  const consoleType='Игровая приставка',pad='Геймпад';
  const field=name=>page.locator('#intake-form [name='+name+']');
  const work=async label=>field('serviceId').selectOption({label},{force:true});
  const fault=field('fault'),appearance=field('appearance');

  await intake();
  for(const name of ['ПС4','Xbox','Asus']){
    await brand.fill(name);
    await brand.press('Tab');
  }
  await model.fill('Samsung Galaxy A34');
  await model.press('Tab');
  await checkValues(['Смартфон','Samsung','A34']);
  await brand.fill('Asus');
  await brand.press('Tab');
  await model.fill('SM-A525F/DS');
  await model.press('Enter');
  await checkValues(['Смартфон','Samsung','Galaxy A52 4G (SM-A525F/DS)']);

  // One uninterrupted correction, including a mistaken work selection.
  await field('customer').fill('Учебная приёмка');
  await field('deposit').fill('500');
  assert.equal(await appearance.inputValue(),'Потёртости, царапины');
  await appearance.fill('');
  await brand.fill('Xbox');
  await brand.press('Tab');
  assert.equal(await type.inputValue(),consoleType);
  await brand.fill('Asus');
  await brand.press('Tab');
  assert.notEqual(await type.inputValue(),consoleType);
  if(!(await rows.count()))await click(buttons('model'));
  const asus=await choices();
  assert.ok(asus.length>1&&asus.every(label=>label.startsWith('Asus ')),JSON.stringify([await type.inputValue(),await brand.inputValue(),await model.inputValue(),asus,errors]));
  assert.ok(asus.some(label=>label.endsWith('Смартфон'))&&asus.some(label=>label.endsWith('Ноутбук')));
  assert.ok(asus.includes('Asus Rog Phone 5 · Смартфон'));
  await pick('Asus Vivobook 15 · Ноутбук');
  await checkValues(['Ноутбук','Asus','Vivobook 15']);
  await brand.selectText();
  await page.keyboard.insertText('ПС');
  assert.equal(await model.inputValue(),'');
  assert.ok((await choices()).every(label=>label.startsWith('Sony PlayStation')));
  await pick('Sony PlayStation 4');
  await checkValues([consoleType,'Sony','PlayStation 4']);
  assert.equal(await fault.inputValue(),'');
  await work('Чистка устройства');
  assert.equal(await fault.inputValue(),'Требуется чистка');
  await work('Замена разъёма HDMI');
  assert.equal(await fault.inputValue(),'Требуется замена разъёма HDMI');
  await brand.fill('');
  await checkValues(['Смартфон','','']);
  assert.equal(await field('serviceId').inputValue(),'');
  assert.equal(await fault.inputValue(),'');
  await model.fill('Xbox');
  await model.press('Tab');
  assert.equal(await type.inputValue(),consoleType);
  await model.fill('асус');
  await pick('Asus Zenbook 14 · Ноутбук');
  await checkValues(['Ноутбук','Asus','Zenbook 14']);
  await appearance.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.name),'fault');
  assert.ok((await page.locator('#intake-options [role=option]').allTextContents()).includes('Не работает клавиатура'));
  await fault.fill('Со слов клиента, проверить разъём');
  await work('Замена клавиатуры');
  await model.fill('PS4');
  await model.press('Tab');
  await checkValues([consoleType,'Sony','PlayStation 4']);
  assert.equal(await field('serviceId').inputValue(),'');
  assert.equal(await fault.inputValue(),'Со слов клиента, проверить разъём');
  assert.equal(await appearance.inputValue(),'');
  assert.equal(await field('customer').inputValue(),'Учебная приёмка');
  assert.equal(await field('deposit').inputValue(),'500');
  assert.equal(revision,0);
  assert.deepEqual(state.transactions,[]);
  await brand.fill('noot');
  await pick('Asus Vivobook 15');
  await checkValues(['Ноутбук','Asus','Vivobook 15']);
  await brand.fill('SM-A525F/DS');
  await brand.press('Tab');
  await checkValues(['Смартфон','Samsung','Galaxy A52 4G (SM-A525F/DS)']);
  await brand.fill('A2643');
  await brand.press('Enter');
  await checkValues(['Смартфон','Apple','iPhone 13 Pro Max (A2643)']);
  await brand.fill('Xbox');
  await pick('Xbox Series S');
  await brand.fill('Acer');
  await brand.press('Tab');
  await checkValues(['Ноутбук','Acer','']);
  await select(consoleType);
  await buttons('model').press('Escape');
  await brand.fill('Asus');
  assert.equal(await type.inputValue(),consoleType);
  assert.ok((await choices()).every(label=>label.includes('сменить тип')));
  await click(rows.filter({hasText:'Asus Zenbook 14'}));
  await checkValues(['Ноутбук','Asus','Zenbook 14']);

  await intake();
  for(const field of [brand,model]){
    for(const text of ['PS','ПС','ps','пс','Плейстейшен']){
      await field.fill(text);
      assert.equal(await type.inputValue(),consoleType);
      const offered=await choices();
      assert.ok(offered.length>1&&offered.every(label=>label.startsWith('Sony PlayStation')),text);
      await field.press('Tab');
      assert.doesNotMatch(await model.inputValue(),/\d/);
      await field.fill('');
    }
    for(const text of ['noot','ноут']){
      await field.fill(text);
      assert.equal(await type.inputValue(),'Ноутбук');
      assert.ok((await choices()).includes('Asus Zenbook 14'));
      await field.press('Tab');
      await checkValues(['Ноутбук','','']);
    }
  }
  await model.fill('Другая серия 2026 / регион EU');
  await model.press('Tab');
  await brand.fill('PS4');
  await brand.press('Escape');
  assert.equal(await model.inputValue(),'Другая серия 2026 / регион EU');
  await model.fill('');
  for(const [text,kind,b,m] of [
    ['PS4 Slim',consoleType,'Sony','PlayStation 4 Slim'],
    ['ПС4 про',consoleType,'Sony','PlayStation 4 Pro'],
    ['Xbox Series S',consoleType,'Xbox','Series S'],
    ['DualShock 4',pad,'Sony','DualShock 4'],['DualSense',pad,'Sony','DualSense'],
  ]){
    await brand.fill(text);
    await brand.press('Tab');
    await checkValues([kind,b,m]);
  }
  await model.fill('PS4');
  await model.press('Tab');
  await model.fill('Xbox');
  await pick('Xbox Series S');
  await brand.fill('Asus');
  await pick('Asus Rog Phone 5 · Смартфон');
  await checkValues(['Смартфон','Asus','Rog Phone 5']);
  await model.fill('A34');
  assert.deepEqual(await choices(),['Samsung A34','INOI A34']);
  await pick('Samsung A34');
  await checkValues(['Смартфон','Samsung','A34']);
  await model.fill('A14');
  assert.deepEqual(await choices(),['Samsung A14','Itel AC12 (A14)']);
  await model.press('Tab');
  assert.equal(await model.inputValue(),'A14');
  await model.fill('SM-A52');
  assert.ok((await choices()).length>1);
  await model.press('Tab');
  assert.equal(await model.inputValue(),'SM-A52');
  await model.fill('V2443A');
  assert.equal((await choices()).length,14);
  await model.press('End');
  await model.press('ArrowUp');
  await model.press('Enter');
  assert.match(await model.inputValue(),/\(V2443A\)$/);
  await brand.fill('Samsung');
  await model.fill('Asus Zenbook 14');
  assert.match(await page.locator('[data-device-conflict]').innerText(),/Asus/);
  await click(rows.filter({hasText:'сменить марку'}).first());
  await checkValues(['Ноутбук','Asus','Zenbook 14']);
  assert.equal(await page.locator('[data-device-conflict]').count(),0);

  await intake();
  await click(buttons('brand'));
  await checkMenu(brand,'brand');
  assert.ok((await choices()).includes('Samsung'));
  await pick('Samsung');
  await click(buttons('model'));
  await checkMenu(model,'model');
  assert.ok((await choices()).every(label=>label.startsWith('Samsung ')));
  await buttons('model').press('Escape');
  await brand.fill('');
  await select(consoleType);
  await checkMenu(model,'model');
  const consoles=await choices();
  assert.ok(consoles.includes('Sony PlayStation 4')&&consoles.includes('Xbox Series S')&&consoles.includes('Nintendo Switch'));
  assert.deepEqual(consoles.slice(0,4).map(s=>s.split(' ')[0]),['Sony','Xbox','Nintendo','Valve']);
  assert.doesNotMatch(consoles.join(','),/DualShock|Controller|Galaxy|iPhone/);
  await pick('Sony PlayStation 4');
  await checkValues([consoleType,'Sony','PlayStation 4']);
  await select(pad);
  await checkMenu(model,'model');
  await checkValues([pad,'','']);
  const pads=await choices();
  assert.ok(pads.includes('Sony DualShock 4')&&pads.includes('Xbox Wireless Controller'));
  assert.deepEqual(pads.slice(0,3).map(s=>s.split(' ')[0]),['Sony','Xbox','Nintendo']);
  assert.doesNotMatch(pads.join(','),/PlayStation 4|Galaxy|iPhone/);
  await pick('Sony DualShock 4');
  await checkValues([pad,'Sony','DualShock 4']);
  await model.fill('Xbox');
  assert.equal(await type.inputValue(),pad);
  assert.ok((await choices()).every(label=>label.includes('Controller')));
  await model.press('Tab');
  assert.doesNotMatch(await model.inputValue(),/Controller/);
  await click(buttons('model'));
  await pick('Xbox Wireless Controller');
  await checkValues([pad,'Xbox','Wireless Controller']);
  if(touch)return page.close();

  for(const field of [brand,model]){
    for(const text of ['PS','ПС','Xbox']){
      await intake();
      await field.fill(text);
      assert.equal(await type.inputValue(),consoleType);
      const list=await choices();
      assert.ok(list.length>1&&list.every(s=>text==='Xbox'?s.startsWith('Xbox '):s.startsWith('Sony PlayStation')),text);
      await field.press('Tab');
      assert.doesNotMatch(await model.inputValue(),/\d|Series|One/);
    }
    for(const [text,kind,b,m] of [
      ['Sony PlayStation 4',consoleType,'Sony','PlayStation 4'],
      ['PS4',consoleType,'Sony','PlayStation 4'],['Dualshock 4',pad,'Sony','DualShock 4'],
      ['Xbox Series S',consoleType,'Xbox','Series S'],
    ]){
      for(const tab of [false,true]){
        await intake();
        await field.fill(text);
        if(tab)await field.press('Tab');
        else await pick(b+' '+m);
        await checkValues([kind,b,m]);
      }
    }
  }
  await intake();
  await model.fill('Авторская серия 2026');
  await brand.fill('PS4');
  assert.ok((await choices()).some(label=>label.includes('сменить модель')));
  await brand.press('Tab');
  assert.equal(await model.inputValue(),'Авторская серия 2026');

  await intake();
  await brand.fill('Samsung');
  await select(consoleType);
  assert.equal(await brand.inputValue(),'Samsung');
  await pick('Sony PlayStation 4 · сменить марку');
  await checkValues([consoleType,'Sony','PlayStation 4']);

  await intake();
  for(const [kind,maker] of [['Планшет','Apple'],['Ноутбук','Lenovo'],['Колонка','JBL']]){
    await select(kind);
    await brand.focus();
    assert.ok((await choices()).includes(maker));
    await model.focus();
    assert.ok((await choices()).length>1);
    await model.press('Escape');
  }
  await select(consoleType);
  await buttons('model').press('Escape');
  await brand.fill('Sony');
  await model.fill('4');
  await model.press('Tab');
  await checkValues([consoleType,'Sony','PlayStation 4']);
  await page.fill('#intake-form [name=customer]','Тестовый клиент');
  await act('[form=intake-form]');
  await act('#order-tab-info');
  assert.equal(state.orders[0].device,'Sony PlayStation 4');
  assert.equal(state.orders[0].deviceType,consoleType);
  assert.equal(state.orders[0].appearance,'Потёртости, царапины');
  const receipt=printMarkup(state,state.orders[0],'intake');
  assert.match(receipt,/Sony PlayStation 4/);
  assert.match(receipt,/Потёртости, царапины/);
  assert.doesNotMatch(receipt,/Sony 4/);
  await act('[data-action=order-device-edit]');
  assert.equal(await page.inputValue('#device-edit-device'),'PlayStation 4');

  await page.goto(origin+'/remobile/index.html');
  await page.locator('.order-link').first().waitFor();
  assert.ok(await page.getByText('Sony PlayStation 4',{exact:true}).count()>0);
  await act('nav [data-page=stock]');
  await act('[data-action=stock-intake]');
  const stock=page.locator('#stock-model');
  await stock.fill('PS4');
  await stock.press('Tab');
  assert.equal(await stock.inputValue(),'Sony PlayStation 4');
  await click(buttons('stock'));
  await pick('Xbox Series S');
  assert.equal(await stock.inputValue(),'Xbox Series S');
  assert.equal(await page.inputValue('#stock-name'),'');
  assert.equal(await page.inputValue('#stock-sku'),'');
  assert.equal(revision,1);
  await page.close();
}
try{
  await check(1366,820);
  await check(390,844);
  await check(320,640);
  assert.deepEqual(errors,[]);
  console.log('Device picker passed: keyboard, click, touch, type switching, console aliases, saved model, isolated stock selection.');
}finally{
  await browser.close();
  if(errors.length)console.error(errors);
}
