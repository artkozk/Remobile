// Synthetic appointments and local assets only. No listener or live account.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {emptyState} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';

import {join} from 'node:path';
import {summarizePeriods,periodFor} from '../public/remobile/report-data.js';
const origin='https://overview.invalid';
const state=emptyState();
const session=userSession({id:'owner',name:'Проверка',role:'owner',scope:'all'},{masters:()=>[]});
const sampleDays=Array.from({length:22},(_,i)=>({day:'2026-12-'+String(i+1).padStart(2,'0'),received:[2,3,1,0,4,6,1,2,3,2,1,4,4,1,2,3,5,4,2,2,1,1][i],issued:[1,2,1,0,5,4,3,1,3,2,0,4,2,5,3,1,3,5,3,2,2,1][i]}));
const totals={received:sampleDays.reduce((n,d)=>n+d.received,0),issued:sampleDays.reduce((n,d)=>n+d.issued,0),sales:0,repairValue:17970000,saleValue:0,cashIn:200000,cashOut:0};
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
      if(url.pathname==='/api/reports'){
        assert.equal(url.searchParams.get('daily'),'1');
        const week=[{day:'2026-12-21',cashIn:2035100,cashOut:38000},{day:'2026-12-22',cashIn:1234000,cashOut:1045000}];
        const sources=[{label:'Авито',count:21,priced:19,value:6200000},{label:'Проходящий трафик',count:12,priced:12,value:3000000},{label:'Яндекс Карты',count:10,priced:10,value:4100000},{label:'Рекомендации знакомых',count:9,priced:9,value:3080000},{label:'Не указан',count:2,priced:0,value:0}];
        return route.fulfill({json:{totals,days:sampleDays,week,sources}});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
      return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  await page.goto(origin);
  await page.locator('[data-action=nav][data-page=overview]').first().click();
  await page.locator('#month-overview dl').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[1280,650],[1366,720],[1920,1080],[2560,1010],[3200,1300],[3440,1440],[768,1024],[390,844],[360,800],[320,640]]){
    await page.setViewportSize({width,height});
    const result=await page.evaluate(()=>{
      const view=document.querySelector('.management-overview'),box=view.getBoundingClientRect();
      const clipped=[];
      for(const node of view.querySelectorAll('*')){
        if(!node.clientWidth||!node.clientHeight)continue;
        const b=node.getBoundingClientRect();
        if(node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1||b.left<box.left-1||b.right>box.right+1)clipped.push([node.className||node.tagName,node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight]);
      }
      const bounds=selector=>view.querySelector(selector).getBoundingClientRect();
      const rightGaps=[box.right-bounds('.shift-board').right,box.right-Math.max(bounds('.shift-load').right,bounds('.shift-balances').right)];

      return {clipped,width:box.width,available:view.parentElement.clientWidth,rightGaps,
        scrollWidth:document.documentElement.scrollWidth,
        deadlines:view.querySelectorAll('.queue-detail.is-late time[datetime="2026-01-19"]').length,
        rows:view.querySelectorAll('.queue-order').length};
    });
    assert.equal(result.rows,2);
    assert.equal(result.deadlines,2);
    assert.ok(result.scrollWidth<=width);
    assert.deepEqual(result.clipped,[],width+'px has clipped content');
    assert.ok(Math.abs(result.available-result.width)<=1,width+'px overview width: '+result.width);
    assert.ok(result.rightGaps.every(gap=>Math.abs(gap)<=1),width+'px has uneven right edges: '+result.rightGaps);
    assert.equal(await page.locator('.overview-log,.overview-activity,.queue-empty').count(),0);
    assert.equal(await page.locator('.shift-day').count(),22);
    await page.locator('.shift-day').first().focus();
    await page.locator('.shift-point:visible').first().waitFor();
    for(const [key,index] of [['ArrowRight',1],['End',21],['ArrowLeft',20],['Home',0]]){
      await page.keyboard.press(key);
      assert.equal(await page.locator('.shift-day').nth(index).evaluate(x=>x===document.activeElement),true,key);
    }
    await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0)});
    console.log(width+'px: '+result.width+'px used, no clipping, daily detail reachable');
  }
  // Aggregate in Moscow time before the client sees the data.
  const source={orders:[{createdAt:'2026-11-30T21:00:00Z',status:'new'}],transactions:[]};
  const period=periodFor('month','','','2026-12-03T08:03:00Z');
  const stats=summarizePeriods(source,[],period,{daily:true});
  assert.deepEqual(stats.days.map(r=>r.received),[1,0,0]);
  assert.equal(summarizePeriods(source,[],period).days,undefined);
  const dec=periodFor('month','','','2026-12-01T10:00:00Z');
  const at='2026-11-30T12:00:00Z',order={createdAt:'2026-12-01T10:20:00Z',agreedKopeks:123450,advertisingSource:' Авито  '};
  const check=summarizePeriods({orders:[order,{...order,advertisingSource:'авито',priceConfirmed:false},{...order,advertisingSource:''},{...order,createdAt:at}],
    transactions:[{at,direction:'in',amount:501},{at,direction:'out',amount:503,kind:'transfer'},
    {at,direction:'in',amount:100,kind:'opening'},{at:'2026-11-30T21:00:00Z',direction:'out',amount:203}]},
    [{at,signedKopeks:700}],dec,{daily:true});
  assert.deepEqual(check.week,[{day:'2026-11-30',cashIn:501,cashOut:0},{day:'2026-12-01',cashIn:0,cashOut:203}]);
  assert.equal(check.totals.cashIn,0);
  assert.deepEqual(check.sources,[{label:'Авито',count:2,priced:1,value:123450},{label:'Не указан',count:1,priced:1,value:123450}]);
  // A quiet shift similar to the customer's screenshot. 2 waiting are
  // included in the 6 working. Only 8 of 9 active orders have a balance.
  await page.setViewportSize({width:1366,height:768});
  const stages=['waiting','waiting','repair','approval','new','repair','ready','ready','ready',...Array(15).fill('issued')];
  state.settings.employees=['Илья Миронов','Анна Орлова','Влад Серов','Павел Юдин'];
  state.orders=stages.map((status,i)=>({...state.orders[0],status,urgent:false,dueAt:'',
    id:'desk-'+i,number:'T'+(7000+i),customer:'Учебный клиент',device:'Samsung A52',fault:'Нет звука',
    master:state.settings.employees[i===3?1:0],agreedKopeks:100000,importedPaidKopeks:i===8?100000:0}));
  await page.reload();
  const nav=async()=>page.locator('nav [data-page=overview]').click();
  await nav();
  assert.equal(await page.locator('.queue-order,.queue-empty,.overview-log').count(),0);
  assert.deepEqual(await page.locator('.shift-stage strong').allTextContents(),['1','1','2','2']);
  assert.equal(await page.locator('.shift-ring strong').innerText(),'6');
  assert.match((await page.locator('[data-order-status=due] strong').innerText()).replace(/\s/g,''),/8000₽/);
  assert.deepEqual(await page.locator('button.shift-member .shift-count').allTextContents(),['5 заказов','1 заказ']);
  if(process.env.DESK_REVIEW_DIR){
    await page.waitForSelector('#month-overview dl');
    for(const [width,height] of [[1280,720],[1440,900],[1920,1080],[2560,1010],[3440,1440],[390,844],[320,640]]){
      await page.setViewportSize({width,height});
      await page.screenshot({path:join(process.env.DESK_REVIEW_DIR,'shift-'+width+'.png'),fullPage:true});
    }
    await page.setViewportSize({width:1366,height:768});
  }
  for(const width of [320,390,1280,1920,3440]){
    await page.setViewportSize({width,height:800});
    await page.locator('#shift-week').click();
    assert.equal(await page.locator('.week-chart .shift-day').count(),2);
    assert.match((await page.locator('.week-legend').innerText()).replace(/\s/g,''),/21861₽/);
    for(const mode of ['money','sources','orders']){
      const button=page.locator('.chart-modes [data-mode='+mode+']');
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      if(mode==='sources'){
        assert.equal(await page.locator('.channel-list .channel-grid').count(),5);
        assert.equal(await page.locator('.channel-list small').first().innerText(),'Без цены · 2');
      }
      assert.equal(await page.locator('#month-overview').evaluate(panel=>[panel,...panel.querySelectorAll('*')].some(item=>item.clientWidth&&item.scrollWidth>item.clientWidth+1)),false,width+' '+mode);
      if(process.env.DESK_REVIEW_DIR&&width!==3440)await page.screenshot({path:join(process.env.DESK_REVIEW_DIR,mode+'-'+width+'.png'),fullPage:true});
    }
  }
  await page.setViewportSize({width:1366,height:768});
  const rows=page.locator('.orders-table tbody tr[data-id]');
  for(const [selector,count] of [['.shift-link[data-page=orders]',6],['.sector-waiting',2],['.sector-new',1],['.sector-approval',1],['.sector-repair',2],['button.shift-member',5],['[data-order-status=due]',8]]){
    await page.locator(selector.startsWith('.sector')?'button'+selector:selector).first().click();
    assert.equal(await rows.count(),count,selector);
    await page.fill('#main-search','несуществующий запрос');
    await page.locator('.empty').waitFor();
    await nav();
  }
  await page.locator('.shift-link[data-page=orders]').click();
  await page.locator('[data-action=status-filter][data-status=all]').click();
  if(process.env.DESK_REVIEW_DIR)await page.screenshot({path:join(process.env.DESK_REVIEW_DIR,'queue-1366.png')});
  const shown=await rows.evaluateAll(items=>items.filter(row=>{
    const b=row.getBoundingClientRect();
    return b.top>=0&&b.bottom<=document.querySelector('.orders-scroll').getBoundingClientRect().bottom;
  }).length);
  assert.ok(shown>=10,shown+' ordinary orders');
  console.log('Counts 6 / 2 / 3, 8 open balances, 7 filters, fully visible orders at 1366x768:',shown);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
