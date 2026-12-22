// Observation only. Output describes behaviour, not whether that behaviour is correct.
// No server process, saved session, disk database, supplier or customer is used.
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { emptyState } from '../server/domain.mjs';
import { userSession, workspaceResponse } from '../server/self-host/access.mjs';

const origin = 'https://remobile-check.invalid';
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json',
  svg: 'image/svg+xml', woff: 'font/woff', woff2: 'font/woff2' };
const browser = await chromium.launch({headless:true, executablePath:process.env.BROWSER_PATH || undefined,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
try {
  const page = await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',
    viewport:{width:1366,height:768}});
  page.setDefaultTimeout(5000);
  const errors = [], hits = [];
  const staff = userSession({role:'manager',name:'Тест',id:'local',scope:'all'},{masters:()=>[]});
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url()), path=url.pathname;
    if (url.origin===origin && req.method()==='GET') {
      if (path==='/api/workspace') {
        return route.fulfill({json:workspaceResponse({state:emptyState(),revision:0},staff)});
      }
      if (path==='/api/suppliers') {
        hits.push(url.searchParams.get('component'));
        return route.fulfill({json:{offers:[],suppliers:[]}});
      }
      if (/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/.test(path)) {
        const body=await readFile(new URL('../public'+path,import.meta.url));
        return route.fulfill({body,contentType:mime[path.split('.').at(-1)]});
      }
    }
    errors.push('Unexpected request: '+req.method()+' '+path);
    return route.abort();
  });

  async function create() {
    await page.goto(origin+'/remobile/index.html');
    await page.locator('[data-action=intake]:visible').first().click();
    await page.locator('#intake-device').waitFor();
  }
  const brand=page.locator('#intake-brand'), model=page.locator('#intake-device');
  const type=page.locator('#intake-device-type');
  await create();
  const result={appearance:await page.locator('#drawer [name=appearance]').inputValue()};
  await brand.fill('Xbox');
  await brand.press('Tab');
  result.afterXbox=await type.inputValue();
  await brand.fill('Asus');
  await brand.press('Tab');
  await page.locator('#drawer [data-device-open=model]').first().click();
  result.afterAsus=await type.inputValue();
  result.modelsAfterAsus=(await page.locator('#drawer .device-options:visible [role=option]').allTextContents()).slice(0,4);
  result.jobs=[];
  for(const [device,job] of [
    ['PS4','Чистка устройства'],
    ['Samsung Galaxy A34','Переклейка стекла дисплея'],
    ['Samsung Galaxy S26','Переклейка стекла дисплея'],
    ['Samsung Galaxy A34','Замена дисплейного модуля']
  ]) {
    await create();
    hits.length=0;
    await model.fill(device);
    await model.press('Tab');
    await page.locator('#intake-work + .choice-trigger').click();
    await page.locator('.choice-menu').getByText(job,{exact:true}).click();
    // Fixed observation window for this snapshot's debounced search, no live responses.
    await page.waitForTimeout(1000);
    result.jobs.push({device,job,key:await page.locator('#intake-work').inputValue(),
      price:await page.locator('#drawer [name=repairTotalKopeks]').inputValue(),
      supplierQueries:[...hits]});
  }
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(result,null,2));
} finally { await browser.close(); }
