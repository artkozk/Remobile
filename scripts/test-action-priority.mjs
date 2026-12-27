import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { server } from './visual-fixture.mjs';

// Check computed paint, including CSS overrides, not just class names.
// The fixture refuses writes to orders, employees, cash and warehouse data.
const blue='rgb(33, 102, 223)', white='rgb(255, 255, 255)';
const ink='rgb(22, 92, 199)', danger='rgb(159, 38, 53)';
function light(rgb){
  const [r,g,b]=rgb.match(/\d+/g).map(Number).map(c=>c/255)
    .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b){
  const l1=light(a),l2=light(b);
  return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
}
const paint=loc=>loc.evaluate(el=>{
  const css=getComputedStyle(el);
  return {bg:css.backgroundColor,fg:css.color,outline:css.outlineStyle,width:css.outlineWidth};
});
async function check(browser,origin,width,height){
  const page=await browser.newPage({viewport:{width,height},locale:'ru-RU',reducedMotion:'reduce',serviceWorkers:'block'});
  const faults=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>faults.push(err.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const first=selector=>page.locator(selector+':visible').first();
  const doAction=name=>first('[data-action="'+name+'"]').click();
  const close=()=>first('#drawer[open] [data-action=close]').click();
  const nav=async name=>{
    if(await page.locator('.desk-mobile-menu').isVisible())await doAction('mobile');
    await first('nav [data-page="'+name+'"]').click();
  };
  let steps=0;
  async function priority(selector){
    await page.mouse.move(0,0);
    if(selector)await first(selector).waitFor();
    const actions=await page.evaluate(({selector,blue})=>{
      const root=document.querySelector('#drawer[open]')||document;
      return [...root.querySelectorAll('.btn')].filter(el=>el.getClientRects().length&&
        getComputedStyle(el).backgroundColor===blue).map(el=>el.matches(selector||':not(*)')?'ok':el.textContent.trim());
    },{selector,blue});
    assert.deepEqual(actions,selector?['ok']:[],width+'px '+selector+' → '+JSON.stringify(actions));
    if(selector){
      const el=first(selector),{fg,bg}=await paint(el);
      assert.equal(fg,white);
      assert.ok(contrast(bg,fg)>=4.5,selector);
      assert.ok(await el.evaluate(node=>node.scrollWidth<=node.clientWidth+1),selector);
    }
    steps++;
  }
  async function row(selector){
    const el=first(selector);
    await page.mouse.move(0,0);
    const {fg,bg}=await paint(el);
    assert.equal(fg,ink,selector);
    assert.ok(contrast(fg,bg)>=4.5,selector);
    if(width<=390)assert.ok((await el.boundingBox()).height>=44,selector+' tap height');
    assert.ok(await el.evaluate(node=>{
      const range=document.createRange();
      range.selectNodeContents(node);
      return node.scrollWidth<=node.clientWidth+1&&range.getClientRects().length===1;
    }),selector+' text wrapped or clipped');
    await el.hover();
    assert.notEqual((await paint(el)).bg,blue);
  }
  try{
    await page.goto(origin);
    await page.waitForSelector('.order-link');
    await page.evaluate(()=>document.fonts.ready);
    const create='[data-action=intake]';
    await priority(create);
    const box=await first(create).boundingBox();
    await first(create).hover();
    const hover=await paint(first(create));
    assert.notEqual(hover.bg,blue);
    assert.ok(contrast(hover.fg,hover.bg)>=4.5);
    await page.mouse.down();
    const pressed=await paint(first(create));
    assert.notEqual(pressed.bg,hover.bg);
    assert.ok(contrast(pressed.fg,pressed.bg)>=4.5);
    await page.mouse.move(0,0);await page.mouse.up();
    await first(create).focus();
    await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
    const focus=await paint(first(create));
    assert.ok(await first(create).evaluate(el=>el.matches(':focus-visible')));
    assert.equal(focus.bg,blue);assert.equal(focus.outline,'solid');assert.ok(parseFloat(focus.width)>=2);
    await doAction('order-filters');await doAction('edit-order-filter');
    await priority('[data-action=save-order-filter]');
    assert.equal((await first(create).boundingBox()).width,box.width);
    await doAction('edit-order-filter');await doAction('order-filters');
    await priority(create);
    await doAction('intake');await priority('[form=intake-form][type=submit]');await close();
    await first('.order-link[data-id=o0]').click();
    await priority('[data-action=order-next]');
    const note=page.locator('#note-form textarea');
    await note.fill('  ');await priority('[data-action=order-next]');
    await note.fill('Черновик');await priority('#note-form [type=submit]');
    await doAction('order-work');await priority('#order-work-form [type=submit].btn');
    await doAction('order-work-cancel');await priority('#note-form [type=submit]');
    await note.fill('');await priority('[data-action=order-next]');
    await close();
    await first('.order-link[data-id=o1]').click();
    await first('[data-action=order-parts]').waitFor();
    await priority('[data-action=order-next]');
    await doAction('order-work');await priority('#order-work-form [type=submit].btn');
    await doAction('order-work-cancel');await priority('[data-action=order-next]');
    await first('#order-tab-info').click();await doAction('order-device-edit');
    await priority('#order-device-form [type=submit]');await close();
    await first('.order-link[data-id=o0]').click();await doAction('issue');
    const issue=first('[form=order-issue-form]');
    await issue.hover();assert.ok(await issue.isDisabled());assert.notEqual((await paint(issue)).bg,blue);
    await priority(null);
    await page.check('[name=confirmStage]');
    await page.selectOption('#order-issue-form [name=paymentMethod]','split',{force:true});
    await page.fill('#order-issue-form [name=cash]','2000');await priority(null);
    await page.fill('#order-issue-form [name=bank]','3000');await priority('[form=order-issue-form]');
    await close();
    await nav('overview');await priority(create);
    await nav('sales');await priority('[data-action=sale-new]');
    await doAction('sale-new');await priority(null);
    const pay=first('[form=sale-form]');
    assert.ok(await pay.isDisabled(),'Empty sale must not look payable');
    await first('#sale-form [data-sale-stock]').click();
    await first('.sale-suggestions [role=option]').click();
    await first('#sale-form [data-sale-payment=bank]').click();
    assert.ok(await pay.isEnabled());
    await priority('[form=sale-form]');
    // The sale contains a product and a payment method. Discard this draft
    // explicitly before continuing to the warehouse in the read-only fixture.
    page.once('dialog',async dialog=>{
      assert.equal(dialog.type(),'confirm');
      assert.match(dialog.message(),/несохранённые изменения/);
      await dialog.accept();
    });
    await close();
    await page.locator('#drawer').waitFor({state:'hidden'});
    await nav('stock');await priority('[data-action=stock-intake]');await row('[data-action=stock-detail].btn');
    await doAction('stock-detail');await priority('[data-action=part-select]');
    await doAction('stock-writeoff');await priority(null);
    assert.equal((await paint(first('[form=writeoff-form]'))).bg,danger);await close();
    await nav('parts');await priority(null);
    assert.equal(await first('[data-action=catalog-import]').evaluate(el=>el.classList.contains('ghost')),true);
    await doAction('catalog-import');await priority('label[for=catalog-file]');
    const file=page.locator('#catalog-file');
    await file.focus();assert.equal((await paint(first('label[for=catalog-file]'))).outline,'solid');
    const select=csv=>file.setInputFiles({name:'parts.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
    await select('supplier;sku;name;price;stock\nТест;007;Экран;700;1');
    await page.waitForSelector('#file-review strong');await priority('[form=catalog-import-form]');
    await select('foo;bar\nx;y');await page.waitForSelector('#file-review.file-invalid');
    await priority('label[for=catalog-file]');await close();
    await nav('purchases');await priority('.table-toolbar [data-page=parts].btn');
    await row('.btn[data-action=purchase-receive]');
    await nav('finance');
    await page.mouse.move(0,0);
    const actions=page.locator('.cash-actions .btn');
    assert.deepEqual(await actions.allTextContents(),['Выдача','Внесение','Перевод']);
    const top=(await actions.first().boundingBox()).y;
    for(const action of await actions.all()){
      const {bg,fg}=await paint(action);
      assert.equal(bg,blue);assert.equal(fg,white);
      assert.ok(contrast(bg,fg)>=4.5);
      assert.equal((await action.boundingBox()).y,top);
      assert.ok(await action.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
    }
    steps++;
    await nav('reports');await page.waitForSelector('.report-table');await priority('[data-action=export-report]');
    await nav('clients');await priority(null);
    await nav('archive');await first('.archive-load summary').click();await priority('label[for=migration-bundle]');
    await nav('settings');await priority('#settings-form [type=submit]');
    await first('[data-settings-tab=transfer]').click();await priority('[data-transfer=import]');
    await first('[data-transfer=import]').click();await priority('label[for=transfer-file]');
    await page.setInputFiles('#transfer-file',{name:'clients.csv',mimeType:'text/csv',buffer:Buffer.from('name;phone\nТест;0000001')});
    await priority('[data-transfer=preview]');
    for(const [tab,selector] of [['staff','[data-staff=invite]'],['service','#settings-form [type=submit]'],
      ['integrations','#smart48-status button:enabled'],['launch','#opening-balance-form [type=submit]']]){
      await first('[data-settings-tab='+tab+']').click();
      if(tab==='launch'){
        assert.equal(await first(selector).isDisabled(),true);
        await page.selectOption('#opening-balance-form [name=account]','cash',{force:true});
        await page.fill('#opening-balance-form [name=amount]','1000000');
      }
      await priority(selector);
    }
    assert.deepEqual(faults,[]);
    console.log(width+'px',steps,'states, hover, pressed, keyboard focus, row actions and contrast passed');
  }finally{await page.close();}
}
server.listen(0,'127.0.0.1');
await once(server,'listening');
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
  for(const [width,height] of [[1440,900],[390,844],[320,640]])
    await check(browser,'http://127.0.0.1:'+server.address().port,width,height);
  console.log('White on primary',contrast(white,blue).toFixed(2)+':1');
}finally{await browser?.close();server.close();}
