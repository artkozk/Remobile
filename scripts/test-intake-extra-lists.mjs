// Real application and domain commands, synthetic state. Nothing leaves the intercepted browser.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse,checkCommand} from '../server/self-host/access.mjs';

const origin='https://intake-extra.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const errors=[];
async function check(width,height,restricted=false){
  const touch=width<600;
  const session=userSession({role:'manager',name:'Тест',id:'test',scope:'all'},{masters:()=>[]});
  if(restricted)session.permissions=session.permissions.filter(page=>page!=='clients');
  let state=emptyState(),revision=0;
  // Deliberately put the older order first. Neither its contents nor the
  // newer order's private note should ever become a client option.
  for(const n of [2,1]){
    const payload={customer:'Тестовый клиент '+n,phone:'+7 (000) 000-01-0'+n,device:'Контрольный образец',
      fault:'Чужое описание',comment:'Скрытая заметка'};
    state=executeCommand(state,{type:'order.create',payload},session.name,'2026-01-0'+n+'T06:00:00Z').state;
  }
  state.clients=Array.from({length:15},(_,i)=>({id:'c'+i,name:'Контакт '+i,phone:'+7 (000) 000-02-'+(10+i)}));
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
  const field=name=>page.locator('#drawer input[name='+name+']');
  const arrow=name=>page.locator('#drawer [data-intake-open='+name+']');
  const menu=page.locator('#intake-options'),rows=menu.getByRole('option');
  async function open(name){
    await arrow(name).scrollIntoViewIfNeeded();
    await click(arrow(name));
    await menu.waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.intakeOpen),name);
    assert.equal(await field(name).getAttribute('aria-expanded'),'true');
    const box=await field(name).boundingBox(),list=await menu.boundingBox();
    assert.ok(Math.abs(list.x-box.x)<1&&Math.abs(list.width-box.width)<1);
    assert.ok(list.y>=0&&list.y+list.height<=height&&list.x+list.width<=width);
    assert.ok(await menu.evaluate(el=>el.clientWidth>=el.scrollWidth));
    if(touch){
      assert.ok((await rows.first().boundingBox()).height>=44);
      assert.ok((await arrow(name).boundingBox()).width>=44);
    }
  }
  async function pick(name,value){
    await open(name);
    await click(rows.filter({hasText:value}).first());
    assert.equal(await field(name).inputValue(),value);
    assert.equal(await menu.count(),0);
  }

  await page.goto(origin+'/remobile/index.html');
  await act('[data-action=intake]:visible');
  await field('customer').waitFor();
  assert.equal(await menu.count(),0);
  await click(field('customer'));
  assert.equal(await menu.count(),0);
  if(restricted){
    assert.equal(await arrow('customer').isVisible(),false);
    await field('customer').press('ArrowDown');
    await field('customer').fill('Тестовый клиент 2');
    assert.equal(await menu.count(),0);
    assert.equal(await field('phone').inputValue(),'');
    await pick('color','Синий');
    return page.close();
  }
  await field('customer').press('ArrowDown');
  assert.equal(await rows.first().getAttribute('aria-selected'),'true');
  await field('customer').press('Escape');
  await page.locator('#intake-form').dispatchEvent('intake-history');
  assert.equal(await menu.count(),0);
  await open('customer');
  assert.equal(await rows.count(),12);
  assert.equal(await rows.first().textContent(),'Тестовый клиент 2+7 (000) 000-01-02');
  assert.doesNotMatch(await menu.textContent(),/образец|описание|заметка/);
  await page.locator('#intake-form').dispatchEvent('intake-history');
  await click(rows.first());
  assert.equal(await field('customer').inputValue(),'Тестовый клиент 2');
  assert.equal(await field('phone').inputValue(),'+7 (000) 000-01-02');
  await act('#intake-device-type + .choice-trigger');
  await click(page.locator('.choice-menu').getByText('Геймпад',{exact:true}));
  await pick('fault','Дрифт правого стика');
  await pick('appearance','Потёртости на корпусе');
  await pick('color','Чёрный');
  await act('[form=intake-form]');
  await act('#order-tab-info');
  assert.equal(revision,1);
  const created=()=>state.orders[0];
  assert.equal(created().fault,'Дрифт правого стика');
  assert.equal(created().appearance,'Потёртости на корпусе');
  assert.equal(created().condition,created().appearance);
  assert.equal(created().color,'Чёрный');
  await act('[data-action=order-device-edit]');
  for(const [name,value] of [['fault','L3'],['color','зел'],['appearance','скол']]){
    await field(name).fill(value);
    assert.equal(await rows.count(),1);
    await field(name).press('Tab');
    assert.equal(await field(name).inputValue(),name==='fault'?'Не нажимается левый стик':value);
  }
  await field('fault').fill('дрифт');
  assert.ok(await rows.count()>1);
  await field('fault').press('Tab');
  assert.equal(await field('fault').inputValue(),'дрифт');
  await field('fault').fill('L3');
  await field('fault').press('Escape');
  await field('fault').press('Tab');
  assert.equal(await field('fault').inputValue(),'L3');
  await field('fault').fill('lhban');
  await field('fault').press('ArrowDown');
  await field('fault').press('Enter');
  assert.equal(await field('fault').inputValue(),'Дрифт левого стика');
  const own='Только после долгой игры <тест> '+ 'детали '.repeat(90).trim();
  await field('fault').fill(own);
  await open('fault');
  await arrow('fault').press('Escape');
  assert.equal(await field('fault').inputValue(),own);
  await pick('appearance','Скол на рамке');
  await pick('color','Зелёный');
  await act('#order-device-form button[type=submit]');
  await act('[data-action=order-edit]');
  assert.equal(created().fault,own);
  assert.equal(created().appearance,'Скол на рамке');
  assert.equal(created().color,'Зелёный');
  await pick('fault','Не работает левый курок');
  await field('color').fill('Морская волна');
  await field('appearance').fill('Скол 2 мм слева от разъёма');
  await act('[form=edit-order-form]');
  await page.locator('.order-card').waitFor();
  assert.equal(revision,3);
  assert.equal(created().fault,'Не работает левый курок');
  assert.equal(created().color,'Морская волна');
  assert.equal(created().appearance,'Скол 2 мм слева от разъёма');
  assert.equal(state.transactions.length,0);
  await page.close();
}
try{
  await check(1366,820);
  await check(390,844);
  await check(320,640);
  await check(1366,820,true);
  assert.deepEqual(errors,[]);
  console.log('Extra intake lists passed: explicit recent contacts, permissions, touch, free text, intake and both editors.');
}finally{
  await browser.close();
  if(errors.length)console.error(errors);
}
