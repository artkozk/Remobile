// The same counter, people and assets across every viewport. Browser traffic
// terminates in memory. No API credentials, clipboard access or HTTP listener.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {state,server} from './visual-fixture.mjs';

const origin='https://desk.invalid';
const path=process.env.DESK_REVIEW_DIR;
const before=process.env.DESK_BEFORE;
const issues=[],errors=[];
if(path)await mkdir(path,{recursive:true});
state.settings.employees=['Сергей К.','Илья М.','Роман К.', 'Ирина Д.'];
// Give the synthetic stress cases plausible dates when used for a walkthrough.
for(const [i,order] of state.orders.entries()){
  order.master=state.settings.employees[i%2];
  const created=new Date(Date.now()-(i+3)*86400000);
  order.createdAt=created.toISOString();
  if(order.dueAt&&i!==1)order.dueAt=new Date(+created+86400000).toISOString().slice(0,10);
}
for(const [i,message] of ['Замена дисплея согласована','Принята оплата за ремонт','Устройство передано мастеру','Заказ подготовлен к выдаче','Принята поставка'].entries()){
  state.activity.push({message,entityId:state.orders[i].id,actor:state.settings.employees[i%2],at:new Date(Date.now()-60000*(15+i*19)).toISOString()});
}
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,ignoreDefaultArgs:['--hide-scrollbars'],args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
const viewports=[[1280,720],[1366,768],[1920,1080],[2560,1010],[3440,1440],[1024,768],[768,1024],[390,844],[360,800],[320,640],[1280,520],[2560,1010,1.25],[2048,808,1.25]];
try{
  for(const [width,height,scale=1] of viewports){
    if(process.env.DESK_COMPACT_ONLY&&width!==1024)continue;
    const tag=width+'x'+height+(scale===1?'':'@'+scale);
    const page=await browser.newPage({locale:'ru-RU',reducedMotion:'reduce',serviceWorkers:'block',viewport:{width,height},deviceScaleFactor:scale,hasTouch:width<800});
    page.setDefaultTimeout(4500);
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',async r=>{
      const url=new URL(r.request().url());
      if(url.origin!==origin||r.request().method()!=='GET'){errors.push(url.pathname);return r.abort();}
      if(url.pathname==='/api/finance/history')return r.fulfill({json:{records:[
        {id:'r1',at:state.orders[0].createdAt,method:'По карте',category:'Оплата',description:'Оплата ремонта',signedKopeks:150000}
      ]}});
      if(before&&/^\/(?:remobile\/[\w.-]+)?$/.test(url.pathname)){
        const asset=url.pathname==='/'?'/remobile/index.html':url.pathname;
        const contentType={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',svg:'image/svg+xml'}[asset.split('.').at(-1)];
        return r.fulfill({contentType,body:await readFile(join(before,asset))});
      }
      const res={writeHead(status,headers){Object.assign(this,{status,headers});return this},
        end(body){return r.fulfill({status:this.status,headers:this.headers,body})}};
      return server.listeners('request')[0]({method:'GET',url:url.pathname+url.search},res);
    });
    await page.goto(origin);
    await page.waitForSelector('.orders-table',{state:'attached'});
    await page.evaluate(()=>document.fonts.ready);
    const menu=page.locator('.desk-mobile-menu');
    const mobile=await menu.isVisible();
    const goto=async key=>{
      if(mobile){
        await menu.click();
        assert.equal(await page.locator('.desk-brand :is(img,svg):visible').count(),1);
      }
      const selector=['cash','transactions','payroll'].includes(key)?'data-tab='+key:'data-page='+key;
      if(selector.startsWith('data-tab')&&await page.locator('.desk-compact-finance:not([open]) summary').isVisible())
        await page.locator('.desk-compact-finance summary').click();
      await page.locator('nav ['+selector+']:visible').first().click();
      if(key==='overview')await page.waitForSelector('#month-overview dl');
      if(key==='reports')await page.waitForSelector('#report-results');
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    };
    const visits=['orders','overview','sales','stock','parts','purchases','cash','payroll','transactions','reports','clients','archive','settings','orders'];
    let start,count=0;
    for(const key of visits){
      if(count)await goto(key);
      const result=await page.evaluate(()=>{
        const box=q=>document.querySelector(q)?.getBoundingClientRect();
        const head=box('#workspace-view h1');
        const rect=box('#workspace-view');
        const search=document.querySelector(':is(.payroll-layout,.journal-filters) #main-search');
        if(search){
          const style=getComputedStyle(search),ctx=document.createElement('canvas').getContext('2d');
          ctx.font=style.fontSize+' '+style.fontFamily;
          const space=search.getBoundingClientRect().width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
            -parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth);
          if(ctx.measureText(search.placeholder).width>space+1)throw Error('Search prompt clipped at '+innerWidth+' / '+space+': '+search.placeholder);
        }
        const nav=box('.desk-navigation');
        const selected=['page','true'].flatMap(state=>[...document.querySelectorAll('.desk-navigation [aria-current="'+state+'"]')])
          .map(el=>el.getBoundingClientRect()).find(r=>r.height>0);
        const mark=[...document.querySelectorAll('.desk-brand > :is(img,svg)')].filter(el=>el.getBoundingClientRect().width>0);
        const opened=box('.desk-sidebar').width>0;
        if(opened&&!selected)throw Error('Missing active navigation item');
        if(mark.length!==Number(opened))throw Error('One visible Remobile mark per open menu expected');
        const fixed=[!opened?'.desk-brand':mark[0].matches('svg')?'.desk-wordmark':'.brand-mark','.desk-side-foot','#workspace-view','nav [data-page=orders]','nav [data-page=settings]']
          .flatMap(q=>[box(q).x,box(q).y]);
        return {fixed,heading:[head.x,head.y],extra:document.documentElement.scrollWidth-innerWidth,
          cut:selected?Math.max(0,selected.bottom-nav.bottom,nav.top-selected.top):0,
          width:rect.width,navCount:document.querySelectorAll('nav .desk-nav-group:not(.staff-hidden)').length};
      });
      if(!start)start=result;
      const locked=height<=620?6:result.fixed.length;
      const delta=Math.max(...result.fixed.slice(0,locked).map((x,i)=>Math.abs(x-start.fixed[i])));
      const head=Math.max(...result.heading.map((x,i)=>Math.abs(x-start.heading[i])));
      if(delta>1||head>1||result.extra>1||result.navCount!==start.navCount||!mobile&&result.cut>1)
        issues.push({tag,key,delta,head,extra:result.extra,cut:result.cut});
      if(path&&(!count||['overview','transactions'].includes(key)||[1280,390,320].includes(width)&&height>520))
        await page.screenshot({path:join(path,tag+'-'+key+'.png'),animations:'disabled'});
      if(key==='orders')await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
      count++;
    }
    await page.reload();
    await page.waitForSelector('.orders-table',{state:'attached'});
    await page.evaluate(()=>window.scrollTo(0,0));
    const x=await page.locator('#workspace-view').evaluate(el=>el.getBoundingClientRect().x);
    assert.ok(Math.abs(start.fixed[4]-x)<=1);
    console.log(tag,count,'visits',start.fixed.join(','),'h1',start.heading.join(','),'issues',issues.filter(i=>i.tag===tag).length);
    await page.close();
  }
  assert.deepEqual(errors,[]);
  if(!before)assert.deepEqual(issues,[]);
}finally{await browser.close();}
