// Read-only check of the public domains from an isolated Chromium profile.
// Never attach to a personal browser or submit credentials on a live site.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const domain=process.argv.includes('--alias')?'e-rd.ru':'remobile48.ru';
const base='https://'+domain;
const alias='https://www.'+domain;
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
      const signIn=async()=>{
        await page.locator('#auth[action="/api/sign-in"] input[name=login][type=text][autocomplete=username]').waitFor();
        await page.locator('#auth input[name=password][autocomplete=current-password]').waitFor();
        assert.equal(await page.locator('[data-tab=staff],[data-tab=customer],#staff-fields').count(),0);
      };
      await signIn();
      await page.goto(base+'/office/',{waitUntil:'domcontentloaded'});
      await signIn();
      assert.equal(page.url(),base+'/cabinet/#login');
      await page.goto(base+'/cabinet/#staff');
      await signIn();
      await page.locator('[data-tab="activate"]').click();
      await page.locator('[data-tab="login"]').first().waitFor();
      assert.equal(failures,0);
      console.log(width+'px: '+tls.protocol+', public home, shared sign-in, legacy bookmark, office redirect and activation form passed.');
    } finally {await context.close();}
  }
} finally {await browser.close();}
