// Read-only check of the public domains from an isolated Chromium profile.
// Never attach to a personal browser or submit credentials on a live site.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const base='https://e-rd.ru';
const alias='https://www.e-rd.ru';
const browser=await chromium.launch({headless:true});
try {
  for(const [width,height] of [[1440,900],[390,844]]){
    const context=await browser.newContext({viewport:{width,height},locale:'ru-RU',serviceWorkers:'block'});
    try {
      const page=await context.newPage();
      page.setDefaultTimeout(15000);
      let failures=0;
      page.on('pageerror',()=>failures++);
      page.on('response',response=>{
        if(response.status()>=400 && response.status()!==401)failures++;
      });
      await context.route('**/*',route=>{
        const request=route.request();
        if(![base,alias].includes(new URL(request.url()).origin)||!['GET','HEAD'].includes(request.method())){
          failures++;
          return route.abort();
        }
        return route.continue();
      });
      const result=await page.goto(alias+'/',{waitUntil:'domcontentloaded'});
      assert.equal(result.status(),200);
      assert.equal(page.url(),base+'/');
      const tls=await result.securityDetails();
      assert.ok(tls?.protocol.startsWith('TLS'));
      await page.locator('a.login').first().click();
      const selected=tab=>page.locator('[data-tab="'+tab+'"][aria-pressed=true]').waitFor();
      const password=()=>page.locator('#auth-body input[type=password]').first().waitFor();
      await selected('customer');
      await password();
      await page.locator('[data-tab="staff"]').click();
      await selected('staff');
      await password();
      await page.goto(base+'/office/',{waitUntil:'domcontentloaded'});
      await selected('staff');
      assert.equal(page.url(),base+'/cabinet/#staff');
      await page.locator('[data-tab="customer"]').click();
      await page.locator('[data-tab="activate"]').click();
      await page.locator('[data-tab="login"]').first().waitFor();
      assert.equal(failures,0);
      console.log(width+'px: '+tls.protocol+', public home, customer, staff, office redirect and activation form passed.');
    } finally {await context.close();}
  }
} finally {await browser.close();}
