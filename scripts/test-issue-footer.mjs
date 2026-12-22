// Render the real card against a synthetic, GET-only workspace. No HTTP listener.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';

const origin='https://issue.invalid';
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff'};
const state=emptyState();
state.orders=['approval','ready','issued'].map((status,i)=>({
  status,id:'test-'+status,number:100+i,createdAt:'2026-01-15T10:00:00Z',customer:'Учебный клиент',
  device:'Тестовый телефон',deviceType:'Смартфон',fault:'Нет изображения',master:'Мастер',
  parts:[],workLines:[],notes:[],agreedKopeks:350000,priceConfirmed:true,importedPaidKopeks:i===2?350000:40000,
}));
const errors=[];
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  page.on('pageerror',error=>errors.push(error.message));
  let session;
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    try{
      assert.equal(url.origin,origin);
      assert.equal(request.method(),'GET');
      if(url.pathname==='/api/workspace')return route.fulfill({json:workspaceResponse(
        {state:structuredClone(state),revision:1},session,url.searchParams.get('view')==='history')});
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  const click=selector=>page.locator(selector).click();
  const issue=page.locator('.order-card-footer [data-action=issue]');
  async function card(role,status){
    session=userSession({id:role,name:'Мастер',role,scope:'all'},{masters:()=>[]});
    await page.goto(origin);
    await click('[data-action=status-filter][data-status=all]');
    await click('.order-link[data-id=test-'+status+']');
    await page.locator('.order-card').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const count=role==='technician'||status==='issued'?0:1;
    assert.equal(await page.locator('.order-card [data-action=issue]').count(),count);
    assert.equal(await issue.count(),count);
    assert.equal(await page.locator('.order-card-head [data-action]:not([data-action=close])').count(),0);
    if(role==='owner'&&status==='approval')assert.equal(await page.locator('.order-card-footer :is([data-action=order-pay],[data-action=order-next],[data-action=order-edit])').count(),3);
  }
  await card('owner','ready');
  for(const [width,height] of [[1440,900],[801,600],[768,1024],[601,660],[390,844],[320,640],[600,350]]){
    await page.setViewportSize({width,height});
    for(const tab of ['items','info']){
      await click('#order-tab-'+tab);
      const problem=await issue.evaluate(button=>{
        const row=button.parentElement,a=button.getBoundingClientRect();
        if(!button.classList.contains('primary')||!a.width||a.bottom>innerHeight+1||a.top<0||
            Math.abs(a.left-row.getBoundingClientRect().left)>1) return 'offscreen or misplaced';
        if(!button.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))return 'covered';
        for(const node of row.children){
          const b=node.getBoundingClientRect();
          if(node.scrollWidth>node.clientWidth+1||b.left<0||b.right>innerWidth+1)return node.dataset.action+' clipped';
          if(node.matches('.order-card-actions')){
            if(!node.querySelector('[data-action=order-edit]'))return 'edit missing from footer';
            if(b.bottom>a.top-3 && (b.left<a.right+4||Math.abs(b.top-a.top)>1))return 'action group overlaps issue';
            for(const cmd of node.children){
              const c=cmd.getBoundingClientRect();
              if(c.top<0||c.bottom>innerHeight+1||cmd.scrollWidth>cmd.clientWidth+1||
                 !cmd.contains(document.elementFromPoint(c.x+c.width/2,c.y+c.height/2)))return cmd.dataset.action+' inaccessible';
            }
          }else if(node!==button&&(b.left<a.right+4||Math.abs(b.top-a.top)>1))return 'footer controls too close';
        }
        const print=row.querySelector('.order-doc-menu summary').getBoundingClientRect();
        const close=row.querySelector('[data-action=close]').getBoundingClientRect();
        if(close.left<a.right||close.right>=print.left||print.right>row.getBoundingClientRect().right+1)return 'wrong print or close position';
      });
      assert.equal(problem,undefined,width+' '+tab+': '+problem);
      const menu=page.locator('.order-footer-actions .order-doc-menu summary');
      await menu.click();
      const doc=page.locator('.order-footer-actions [data-action=print]');
      await doc.focus();
      assert.ok(await doc.evaluate(node=>{
        const rect=node.closest('.order-doc-items').getBoundingClientRect();
        const button=node.getBoundingClientRect();
        return rect.bottom<node.closest('details').querySelector('summary').getBoundingClientRect().top&&
          rect.x>=0&&rect.y>=0&&rect.right<=innerWidth&&node.contains(document.elementFromPoint(button.x+8,button.y+8));
      }),width+' '+tab+' upward print menu');
      await page.keyboard.press('Escape');
      assert.ok(await menu.evaluate(node=>document.activeElement===node&&!node.parentNode.open));
    }
  }
  await page.setViewportSize({width:390,height:844});
  await click('[data-action=order-device-edit]');
  assert.equal(await issue.count(),0);
  assert.equal(await page.locator('#drawer [data-action=order-delete]').count(),0);
  for(const [width,height] of [[1280,720],[390,844],[320,640],[390,370]]){
    await page.setViewportSize({width,height});
    await page.fill('#order-device-form [name=fault]','Тест');
    for(const selector of ['[data-action=order-device-cancel]','[type=submit]']){
      const visible=await page.locator('#order-device-form '+selector).evaluate(el=>{
        const b=el.getBoundingClientRect();
        return b.top>=0&&b.bottom<=innerHeight&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
      });
      assert.ok(visible,width+'x'+height+' '+selector);
    }
  }
  await page.setViewportSize({width:390,height:844});
  page.once('dialog',dialog=>dialog.dismiss());
  await click('[data-action=order-device-cancel]');
  assert.equal(await page.inputValue('#order-device-form [name=fault]'),'Тест');
  page.once('dialog',dialog=>dialog.accept());
  await click('[data-action=order-device-cancel]');
  await click('#order-tab-items');
  const color=()=>issue.evaluate(button=>getComputedStyle(button).backgroundColor);
  const primary=await color();
  assert.equal(primary,'rgb(17, 128, 65)');
  await page.fill('#note-form textarea','Комментарий');
  assert.notEqual(await color(),primary);
  await page.fill('#note-form textarea','');
  assert.equal(await color(),primary);
  await issue.click();
  assert.equal(await page.locator('#order-issue-form [name=confirmStage]').count(),0);
  assert.equal(await page.locator('#order-issue-form [name=paymentMethod]').inputValue(),'');
  assert.ok(await page.locator('[form=order-issue-form]').isDisabled());
  await card('manager','approval');
  await click('.order-more-menu summary');
  assert.equal(await page.locator('[data-action=order-delete]').count(),0);
  assert.ok(await page.locator('[data-action=order-return]').isVisible());
  assert.ok(await page.locator('[data-action=order-refund]').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await issue.evaluate(button=>button.classList.contains('ghost')));
  await issue.click();
  assert.equal(await page.locator('#order-issue-form [name=confirmStage]').isChecked(),false);
  assert.ok(await page.locator('[form=order-issue-form]').isDisabled());
  await card('technician','ready');
  assert.equal(await page.locator('.order-doc-menu,.order-more-menu:visible').count(),0);
  await card('owner','issued');
  const menu=page.locator('.order-footer-actions .order-doc-menu summary');
  for(const [width,height] of [[1440,900],[390,844],[320,640],[600,350]]){
    await page.setViewportSize({width,height});
    await page.locator('.order-card').evaluate(node=>node.scrollTop=node.scrollHeight);
    await menu.click();
    assert.equal(await page.locator('.order-doc-menu [data-action=print]').count(),5);
    assert.ok(await menu.evaluate(node=>{
      const rect=node.getBoundingClientRect(),popup=node.nextElementSibling;
      const box=popup.getBoundingClientRect();
      return rect.bottom<=innerHeight+1&&box.top>=0&&box.left>=0&&box.right<=innerWidth&&
        ![...popup.children].some(child=>child.scrollWidth>child.clientWidth+1);
    }),width+' issued menu');
    await page.keyboard.press('Escape');
  }
  await click('.order-footer-actions [data-action=close]');
  assert.equal(await page.locator('#drawer[open]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('Issue footer verified on both tabs at 7 sizes, with 3 roles and no writes.');
}finally{await browser.close();}
