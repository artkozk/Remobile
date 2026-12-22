// Run only on the synthetic SQLite preview. The host chooses its own port.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';

const directory=process.env.STOCK_SNAPSHOTS;
const measureOnly=process.env.STOCK_MEASURE==='1';
const matrix=[[1440,900],[1280,720],[1280,520],[1101,700],[1024,576],[768,1024],[640,360],[390,844],[360,800],[320,640]];
if(directory)await mkdir(directory,{recursive:true});

function dimensions(scope){
  const root=document.querySelector(scope),table=root.querySelector('table');
  const box=node=>{
    if(!node)return null;
    const rect=node.getBoundingClientRect();
    return [rect.x,rect.y,rect.width,rect.height].map(n=>Math.round(n*100)/100);
  };
  const rows=Array.from(table?.tBodies[0].rows||[]);
  const container=table?.parentElement,limit=container?.getBoundingClientRect().bottom;
  const footer=root.querySelector('.stock-summary');
  const wideHeader=table?.tHead.rows[0].cells[0];
  const field=root.querySelector('.search-field input');
  const first=rows[0],primary=first?.querySelector('button');
  return {
    viewport:innerWidth,overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),
    title:box(document.querySelector('.page-heading h1')),bar:box(root.querySelector('.table-toolbar')),
    field:box(field),scroll:box(container),groups:box(root.querySelector('.stock-group-list')),tableOverflow:container?container.scrollWidth-container.clientWidth:0,
    header:box(wideHeader),first:box(first),second:box(rows[1]),button:box(primary),footer:box(footer),
    visible:rows.filter(row=>row.getBoundingClientRect().bottom<=Math.min(limit,innerHeight)).length,
    font:first?getComputedStyle(first).fontFamily:'',amountInset:first?.querySelector('.money')?getComputedStyle(first.querySelector('.money')).paddingRight:null,
    summary:footer?.innerText,model:box(root.querySelector('.model-detected')),
    label:footer&&box(document.getElementById(footer.getAttribute('aria-labelledby'))),
    scope:footer&&document.getElementById(footer.getAttribute('aria-labelledby'))?.innerText,
    long:root.querySelector('.cell-title')?.textContent,
  };
}

await testPreview(async origin=>{
  const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--no-proxy-server']});
  const failures=[];
  try{
    for(const [width,height] of matrix){
      const size=width+'x'+height;
      const context=await browser.newContext({locale:'ru-RU',serviceWorkers:'block',viewport:{width,height},reducedMotion:'reduce'});
      await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      const page=await context.newPage();
      page.setDefaultTimeout(7500);
      page.on('pageerror',error=>failures.push(size+' '+error.message));
      const click=selector=>page.locator(selector).first().click();
      const navigate=async name=>{
        if(await page.locator('.desk-mobile-menu').isVisible())await click('.desk-mobile-menu');
        await click('nav [data-page='+name+']');
      };
      const measurements={};
      const check=(test,why)=>{if(!test&&!measureOnly)failures.push(size+' '+why);};
      const record=async (name,scope)=>{
        await page.evaluate(()=>document.fonts.ready);
        const info=await page.evaluate(dimensions,scope);
        measurements[name]=info;
        if(directory)await page.screenshot({path:join(directory,size+'-'+name+'.png')});
        if(scope==='.inventory-page'){
          check(info.label?.[2]>0&&info.label?.[3]>0&&info.scope==='Весь склад',name+' totals label');
          if(measurements.stock)check(info.summary===measurements.stock.summary,name+' totals changed with view');
        }
        check(info.overflow===0&&info.tableOverflow<=1,name+' horizontal overflow');
        return info;
      };
      try{
        await page.goto(origin);
        await page.waitForSelector('.order-link');
        await page.waitForSelector('.order-archive-status:empty',{state:'attached'});
        await navigate('stock');
        const base='.inventory-page';
        await page.waitForSelector('.stock-balance tbody tr');
        const stock=await record('stock',base);
        assert.match(stock.long,/iPhone 13 Pro Max/);
        await page.fill('#main-search','TEST-001');
        await page.waitForFunction(()=>document.querySelectorAll('.stock-balance tbody tr').length===1);
        const row=page.locator('.stock-balance tbody tr');
        assert.deepEqual((await row.locator('td').allTextContents()).slice(2,5).map(s=>s.trim()),['2','1','1']);
        const filtered=await record('filtered',base);
        check(stock.button.every((v,i)=>Math.abs(v-filtered.button[i])<=2),'stock filtered action moved');
        await page.fill('#main-search','INVALID-SKU');
        await page.waitForSelector('.stock-balance .empty');
        await record('empty',base);
        await page.fill('#main-search','');
        await page.waitForFunction(()=>document.querySelectorAll('.stock-balance tbody tr').length===30);
        await click('[data-action=stock-tab][data-tab=movements]');
        await page.waitForSelector('.stock-scroll tbody tr');
        await record('movements',base);
        await navigate('parts');
        await page.waitForSelector('.quote-start');
        const start=await record('start','.quote-workspace');
        const shortcut=page.locator('.quote-start [data-action=quote-model]').first();
        const initial=await shortcut.boundingBox();
        await shortcut.hover();
        assert.deepEqual(await shortcut.boundingBox(),initial,size+' model shortcut moved on hover');
        await page.fill('#main-search','iPhone 13 Pro Max');
        await page.waitForSelector('.quote-row');
        await page.locator('#main-search').blur();
        await page.waitForSelector('#repair-results[aria-busy=false]');
        const prices=await record('prices','.quote-workspace');
        check(start.field.every((v,i)=>Math.abs(v-prices.field[i])<=1),'model search shifted on selection');
        await click('.quote-workspace .intake-more > summary');
        await page.waitForSelector('#quote-labor');
        const advanced=await record('advanced','.quote-workspace');
        check(prices.field.every((v,i)=>Math.abs(v-advanced.field[i])<=2),'search shifted with advanced filters');
        check(prices.model.every((v,i)=>Math.abs(v-advanced.model[i])<=2),'model shifted with advanced filters');
        await click('.quote-workspace .intake-more > summary');
        await navigate('orders');
        await page.getByRole('button',{name:'Открыть заказ 12560',exact:true}).first().click();
        await click('.order-add-menu summary');await click('[data-action=order-parts]');
        await page.waitForSelector('#drawer .quote-row');
        const picker=await record('picker','#drawer');
        const repeat=page.locator('#drawer .quote-row').filter({hasText:'TEST-001'}).first();
        assert.match(await repeat.innerText(),/Уже в заказе/);
        assert.equal(await repeat.locator('button').getAttribute('data-total'),'1250000');
        await repeat.locator('button').scrollIntoViewIfNeeded();
        await record('selection','#drawer');
        if(width>=1101){
          check(stock.scroll[0]===215+(stock.groups?.[2]||0)&&stock.scroll[1]===stock.field[1]+50,'table origin');
          check(stock.field[1]>=65&&stock.field[1]<=67&&stock.field[2]===(width<1200&&stock.groups?256:318)&&stock.field[3]===30,'stock search');
          check(prices.field[0]===215&&prices.field[1]===stock.field[1]+30&&prices.field[2]>=320&&prices.field[3]===30,'prices search');
          check(filtered.footer[1]-filtered.scroll[1]-filtered.scroll[3]===8,'summary separation');
          check(stock.header[3]===40,'header height');
          check(stock.amountInset==='20px'&&prices.amountInset==='20px'&&picker.amountInset==='20px','money inset');
          check(stock.font.includes('PT Root UI')&&prices.font.includes('PT Root UI')&&picker.font.includes('PT Root UI'),'font');
          check(stock.footer[1]+stock.footer[3]<=height,'stock totals below viewport');
        }
        if(width>=1280){
          check(stock.second[3]===51,'two-line stock row');
          check(prices.field[2]>=480&&prices.scroll[1]<=220,'wide prices search and offers');
          check(stock.footer[3]<=44,'summary height');
        }
        check(stock.visible>=1,'first stock record below viewport');
        const amount=await repeat.locator('td.money strong').last().textContent();
        check(/12\s500/.test(amount),'picker total');
        if(width<=390){
          check(stock.first[3]<=250,'phone stock record height');
          for(const [name,view] of Object.entries({stock,prices,picker}))check(view.button[3]>=44,name+' tap height');
        }
        console.log(size,'stock',stock.scroll,'row',stock.first[3],stock.second[3],'visible',stock.visible,'footer',stock.footer,'price/picker',prices.scroll[1],picker.scroll[1]);
      }finally{
        if(directory)await writeFile(join(directory,size+'.json'),JSON.stringify(measurements,null,2));
        await context.close();
      }
    }
  }finally{await browser.close();}
  assert.deepEqual(failures,[]);
});
