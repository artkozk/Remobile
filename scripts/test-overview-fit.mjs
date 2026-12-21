// Synthetic appointments and local assets only. No listener or live account.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {emptyState} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';

const origin='https://overview.invalid';
const state=emptyState();
const session=userSession({id:'owner',name:'Проверка',role:'owner',scope:'all'},{masters:()=>[]});
const totals={received:130,issued:100,sales:80,repairValue:25000000,saleValue:20000000,cashIn:42000000,cashOut:9000000};
state.settings.employees=['Мастер с длинным именем и фамилией'];
state.orders=['waiting','approval','ready'].map((status,i)=>({
  status,id:'test-'+status,number:'A'+(400100+i),createdAt:'2026-01-15T10:00:00Z',dueAt:'2026-01-19',urgent:true,
  customer:'Александра Александровна Длинная Фамилия Тестовая',
  device:'Samsung Galaxy S25 Ultra 5G SM-S938B/DS 12/512GB Titanium Black',master:state.settings.employees[0],
  parts:[],workLines:[],notes:[],agreedKopeks:12345678,priceConfirmed:true,
}));
state.activity=[{id:'sample',at:'2026-01-15T11:00:00Z',actor:state.settings.employees[0],message:'Создан учебный заказ'}];
const errors=[];
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    try{
      assert.equal(url.origin,origin);
      assert.equal(request.method(),'GET');
      if(url.pathname==='/api/workspace')return route.fulfill({json:workspaceResponse(
        {state:structuredClone(state),revision:1},session,url.searchParams.get('view')==='history')});
      if(url.pathname==='/api/reports')return route.fulfill({json:{totals}});
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  await page.goto(origin);
  await page.locator('[data-action=nav][data-page=overview]').first().click();
  await page.locator('#month-overview dl').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[1280,650],[1366,720],[1920,1080],[3200,1300],[390,844]]){
    await page.setViewportSize({width,height});
    const result=await page.evaluate(()=>{
      const view=document.querySelector('.management-overview'),box=view.getBoundingClientRect();
      const clipped=[];
      for(const node of view.querySelectorAll('*')){
        if(!node.clientWidth||!node.clientHeight)continue;
        const b=node.getBoundingClientRect();
        if(node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1||b.left<box.left-1||b.right>box.right+1)clipped.push([node.className||node.tagName,node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight]);
      }
      const widths=['.current-orders','.overview-work','.overview-side','#month-overview dl','.overview-log'];
      const rightGaps=widths.map(selector=>box.right-view.querySelector(selector).getBoundingClientRect().right);
      return {clipped,width:box.width,available:view.parentElement.clientWidth,rightGaps,
        scrollWidth:document.documentElement.scrollWidth,
        deadlines:view.querySelectorAll('.queue-detail.is-late time[datetime="2026-01-19"]').length,
        rows:view.querySelectorAll('.queue-order').length};
    });
    assert.equal(result.rows,3);
    assert.equal(result.deadlines,2);
    assert.ok(result.scrollWidth<=width);
    assert.deepEqual(result.clipped,[],width+'px has clipped content');
    assert.ok(Math.abs(Math.min(result.available,1720)-result.width)<=1,width+'px overview width: '+result.width);
    assert.ok(result.rightGaps.every(gap=>Math.abs(gap)<=1),width+'px has uneven right edges: '+result.rightGaps);
    const accessible=await page.locator('.overview-activity [data-action=activity]').evaluate(button=>{
      button.scrollIntoView({block:'center',behavior:'instant'});
      const b=button.getBoundingClientRect();
      const last=document.querySelector('.overview-log li:last-child').getBoundingClientRect();
      const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
      return b.top>=0&&b.bottom<=innerHeight&&last.bottom<=innerHeight&&button.contains(hit);
    });
    assert.ok(accessible,width+'px cannot reach history');
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    console.log(width+'px: '+result.width+'px used, no clipping, history reachable');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
