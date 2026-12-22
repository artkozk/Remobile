// Exercise the real authenticated API and UI against synthetic, in-memory records only.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {chromium} from 'playwright-core';
import {openDatabase} from '../server/self-host/database.mjs';
import {createApplication} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';

const db=openDatabase(':memory:'),username='operator',password=randomUUID();
const dir=process.env.TRANSFER_VISUAL_DIR||'test-results/transfer';
await mkdir(dir,{recursive:true});
const server=createServer(async(req,res)=>{
  const body=req.method==='POST'?{body:Readable.toWeb(req),duplex:'half'}:{};
  const response=await app(new Request(base+req.url,{method:req.method,headers:req.headers,...body}));
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const app=createApplication({db,origin:base,username,hash:passwordHash(password),secret:randomUUID()});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-background-networking']});
  const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  const click=selector=>page.locator(selector).first().click();
  const action=key=>click('[data-transfer="'+key+'"]');
  const upload=buffer=>page.locator('#transfer-file').setInputFiles({name:'Длинное имя файла с данными клиентов тестового сервиса.csv',mimeType:'text/csv',buffer});
  const download=async key=>{
    const pending=page.waitForEvent('download');
    await action(key);
    return readFile(await (await pending).path());
  };
  const nav=async key=>{
    if(await page.locator('.desk-mobile-menu').isVisible())await click('[data-action="mobile"]');
    await click('nav [data-page="'+key+'"]');
  };
  await page.goto(base);
  await page.fill('[name="username"]',username);
  await page.fill('[name="password"]',password);
  await click('#login-form button');
  await page.waitForSelector('.desk-main');
  await nav('settings');
  await click('[data-settings-tab=transfer]');
  await action('import');
  const template=await download('template');
  assert.match(template.toString(),/Имя.*Телефон/);
  await upload(Buffer.from('Имя;Телефон\nКлиент;не номер'));
  await action('preview');
  await page.waitForSelector('#transfer-preview .transfer-error');
  assert.equal(await page.locator('[data-transfer="apply"]').count(),0);
  await upload(Buffer.from('Имя;Телефон\nТест;+70000000001\nТест;80000000001\n"Имя <b>тест</b>";+70000000002'));
  await action('preview');
  await page.waitForSelector('[data-transfer="apply"]');
  assert.equal(await page.locator('.transfer-sample b').count(),0);
  assert.match(await page.locator('.transfer-counts').innerText(),/Дублей\s+1/);
  for(const [width,height] of [[1440,900],[390,844],[320,640]]){
    await page.setViewportSize({width,height});
    await page.locator('#transfer-panel').scrollIntoViewIfNeeded();
    const overflow=await page.locator('#transfer-panel').evaluate(panel=>panel.scrollWidth-panel.clientWidth);
    await page.locator('#transfer-panel').screenshot({path:join(dir,'transfer-'+width+'.png')});
    assert(overflow<=1,'Panel overflow '+width+': '+overflow);
  }
  await action('apply');
  await page.waitForSelector('#transfer-in[hidden]',{state:'attached'});
  const data=await download('export');
  assert.match(data.toString(),/Тест/);
  await action('import');
  await upload(data);
  await action('preview');
  await page.waitForSelector('.transfer-duplicate');
  assert.match(await page.locator('.transfer-counts').innerText(),/Дублей\s+2/);
  assert.equal(await page.locator('[data-transfer="apply"]').count(),0);
  await nav('clients');
  await page.waitForSelector('tr[data-action="client"]');
  assert.equal(await page.locator('tr[data-action="client"]').count(),2);
  await click('button[data-action="client"]');
  await page.waitForSelector('#drawer[open]');
  assert.match(await page.locator('#drawer').innerText(),/Всего ремонтов\s+0/);
  assert.deepEqual(errors,[]);
  console.log('Transfer UI OK: login, template, invalid file, preview and duplicate warning, import, export, re-import, standalone contacts, 3 viewports.');
}finally{
  await browser?.close();
  server.close();
  db.close();
}
