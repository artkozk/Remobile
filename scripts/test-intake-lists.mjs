// Real CRM HTML with synthetic customers in memory. All HTTP is intercepted.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import sources from '../public/remobile/advertising-sources.json' with {type:'json'};

const db=openDatabase(':memory:'),origin='https://lists.invalid';
const staff=role=>userSession({role,id:'test',name:'Тест',scope:'all'},{masters:()=>[]});
const names=['Волкова Е. А.','Верещагин И. В.','Власов П. А.','Власов П. А.','Варламова Е. М.',
  'Воронин А. И.','Ковалёва М. С.','Алёна К. <тест>','Вишневский Алексей Александрович'];
const clients=names.map((name,i)=>({name,id:'fake-'+i,phone:'+7 (000) 000-01-0'+i}));
async function workspace(user){
  const data=await loadWorkspace(db,'real');
  data.state.clients=clients;
  return workspaceResponse(data,user);
}
assert.deepEqual((await workspace(staff('technician'))).state.clients,[]);
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const output=process.env.INTAKE_OUTPUT;
const errors=[];
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
async function check(width,height,restricted=false){
  const user=staff('manager');
  // Simulate a revoked permission even with previously visible data in memory.
  if(restricted)user.permissions=user.permissions.filter(page=>page!=='clients');
  const touch=width<600;
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',
    hasTouch:touch,isMobile:touch,viewport:{width,height}});
  page.setDefaultTimeout(4500);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    try{
      assert.equal(url.origin,origin);
      assert.equal(req.method(),'GET');
      if(path==='/api/workspace')return route.fulfill({json:await workspace(user)});
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
      const body=await readFile(new URL('../public'+path,import.meta.url));
      return route.fulfill({body,contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const click=target=>touch?target.tap():target.click();
  const client=page.locator('#intake-form [name=customer]');
  const phone=page.locator('#intake-form [name=phone]');
  const source=page.getByLabel('Рекламный источник',{exact:true});
  const list=page.locator('#intake-options');
  const rows=list.getByRole('option');
  async function inspect(input,kind){
    await list.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const box=await input.boundingBox(),menu=await list.boundingBox();
    assert.ok(Math.abs(box.x-menu.x)<1&&Math.abs(box.width-menu.width)<1,JSON.stringify({box,menu}));
    assert.ok(menu.y>=0&&menu.y+menu.height<=height&&menu.x+menu.width<=width);
    assert.ok(menu.y>=box.y+box.height||menu.y+menu.height<=box.y);
    assert.ok(await list.evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert.ok(await list.evaluate(el=>[...el.children].every(row=>
      row.offsetTop>=el.clientHeight||row.offsetTop+row.offsetHeight<=el.clientHeight)),
      JSON.stringify(await list.evaluate(el=>[el.clientHeight,...[...el.children].map(r=>[r.offsetTop,r.offsetHeight])])));
    if(touch)assert.ok((await rows.first().boundingBox()).height>=44);
    if(output)await page.locator('#drawer').screenshot({path:join(output,kind+'-'+width+'.png')});
  }
  await page.goto(origin+'/remobile/index.html');
  await click(page.locator('[data-action=intake]:visible').first());
  await client.waitFor();
  assert.equal(await page.locator('#intake-form input[list]').count(),0);
  assert.equal(await list.count(),0);
  if(restricted){
    await client.fill(names[0]);
    assert.equal(await list.count(),0);
    assert.equal(await phone.inputValue(),'');
    await phone.fill(clients[2].phone);
    await phone.press('ArrowDown');
    assert.equal(await list.count(),0);
    assert.equal(await client.inputValue(),names[0]);
    assert.equal(await page.locator('[data-intake-open=phone]').isVisible(),false);
    return page.close();
  }
  // Find a returning customer starting from the telephone field. A partial
  // match or a delayed history response must not overwrite a manual name.
  await phone.fill('000-01');
  assert.equal(await rows.count(),9);
  await inspect(phone,'phones');
  await phone.press('Tab');
  assert.equal(await client.inputValue(),'');
  await phone.fill('8 (000) 000 01 03');
  await phone.press('Tab');
  assert.equal(await client.inputValue(),names[3]);
  assert.equal(await phone.inputValue(),clients[3].phone);
  await client.fill('Новый клиент');
  await phone.fill('01-08');
  await page.locator('#intake-form').dispatchEvent('intake-history');
  await phone.press('Tab');
  assert.equal(await client.inputValue(),'Новый клиент');
  assert.equal(await phone.inputValue(),'01-08');
  await phone.fill('01-02');
  await phone.press('ArrowDown');
  await phone.press('Enter');
  assert.equal(await client.inputValue(),names[2]);
  assert.equal(await phone.inputValue(),clients[2].phone);
  await phone.fill('01-07');
  await click(rows.first());
  assert.equal(await client.inputValue(),names[7]);
  assert.equal(await phone.inputValue(),clients[7].phone);
  await phone.fill('');
  await client.fill('d');
  assert.equal(await rows.count(),8);
  assert.doesNotMatch(await list.textContent(),/→/);
  assert.equal(await rows.first().locator('small').innerText(),clients[0].phone);
  await client.press('ArrowDown');
  await inspect(client,'clients');
  await client.press('Escape');
  await page.locator('#intake-form').dispatchEvent('intake-history');
  assert.equal(await list.count(),0);
  assert.equal(await client.inputValue(),'d');
  await client.fill(names[2]);
  assert.equal(await rows.count(),2);
  await client.press('ArrowUp');
  await page.locator('#intake-form').dispatchEvent('intake-history');
  assert.equal(await rows.nth(1).getAttribute('aria-selected'),'true');
  await client.press('Escape');
  assert.equal(await phone.inputValue(),'');
  await client.press('ArrowDown');
  await client.press('Escape');
  await click(client);
  await client.press('Tab');
  assert.equal(await phone.inputValue(),'');
  await click(client);
  await click(rows.nth(1));
  assert.equal(await client.inputValue(),names[3]);
  assert.equal(await phone.inputValue(),clients[3].phone);
  await client.fill('Новый клиент');
  assert.equal(await phone.inputValue(),'');
  await client.fill('djkr');
  await client.press('Tab');
  assert.equal(await client.inputValue(),names[0]);
  assert.equal(await phone.inputValue(),clients[0].phone);
  assert.equal(await page.evaluate(()=>document.activeElement.name),'phone');
  await client.fill('01-08');
  await client.press('ArrowUp');
  await client.press('Enter');
  assert.equal(await client.inputValue(),names[8]);
  assert.equal(await phone.inputValue(),clients[8].phone);
  await phone.fill('000111222');
  await client.fill(names[1]);
  await client.press('Tab');
  assert.equal(await phone.inputValue(),'000111222');
  await click(client);
  await click(rows.first());
  assert.equal(await phone.inputValue(),clients[1].phone);
  await client.fill('алена');
  assert.equal(await rows.first().locator('тест').count(),0);
  assert.ok((await rows.first().textContent()).includes('<тест>'));
  await client.press('Escape');
  await client.fill('Новый клиент');
  await source.scrollIntoViewIfNeeded();
  await click(source);
  assert.deepEqual(await rows.allTextContents(),sources);
  await source.press('ArrowDown');
  await source.press('ArrowDown');
  await inspect(source,'source');
  await click(rows.nth(2));
  assert.equal(await source.inputValue(),sources[2]);
  await source.fill('fdb');
  await source.press('Tab');
  assert.equal(await source.inputValue(),sources[0]);
  await source.fill('Местный чат');
  await source.press('Tab');
  assert.equal(await source.inputValue(),'Местный чат');
  assert.equal(await list.count(),0);
  await page.close();
}

try{
  if(output)await mkdir(output,{recursive:true});
  await check(1366,820);
  await check(390,844);
  await check(320,640);
  await check(1366,820,true);
  assert.deepEqual(errors,[]);
  console.log('Intake lists passed: layout, names, duplicates, phone, free text, keyboard, click, touch, permissions, 1366/390/320 px.');
}finally{
  await browser.close();
  db.close();
  if(errors.length)console.error(errors);
}
