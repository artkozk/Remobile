// No listener or real credentials. Only the three synthetic commands below are accepted.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {checkCommand,userSession,workspaceResponse} from '../server/self-host/access.mjs';
const origin='https://stock.example.test';
const mime={html:'text/html',css:'text/css',js:'application/javascript',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2',json:'application/json'};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server']});
try{
  for(const [role,width] of [['owner',1366],['manager',390],['manager',320]]){
    const touch=width<600,commands=[],errors=[];
    const session=userSession({name:'Демо',role,scope:'all',id:'mock'},{masters:()=>[]});
    const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce',
      viewport:{width,height:touch?740:860},hasTouch:touch,isMobile:touch});
    let state=emptyState(),revision=1;
    const template={name:'Стекло <матовое>',sku:'GL-001',model:'Galaxy S25',supplier:'Тестовый склад',quantity:0,
      location:'Ячейка 5',unitCost:56501,saleKopeks:87505,retailKopeks:99925,minStock:3};
    state.stock=Array.from({length:34},(_,i)=>({...template,id:'s'+i,sku:'GL-'+String(i+1).padStart(3,'0')}));
    state.stock[1].quantity=2;
    state.stock[1].unitCost=71522;
    state.stock[1].location='Ячейка 2';
    state.stock[2].quantity=1;
    state.stock[3].model='';
    state.stock[3].unitCost=63023;
    state.stock[3].saleKopeks=96512;
    state.stock[4].model='Sony PlayStation 4';
    const repair=executeCommand(state,{type:'order.create',payload:{customer:'Учебный клиент',device:'Samsung Galaxy S25',
      pricingMode:'included',repairTotalKopeks:350012}});
    state=executeCommand(repair.state,{type:'order.addPart',payload:{orderId:repair.resultId,partId:'s2',source:'stock'}}).state;
    state.catalog=[{id:'p',supplier:'Из прайса',sourceFields:{supplier:'PRIVATE'}},{id:'q',supplier:'тестовый склад'}];
    page.setDefaultTimeout(2800);
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url()),path=url.pathname;
      try{
        assert.equal(url.origin,origin);
        if(path==='/api/workspace'){
          let resultId;
          if(req.method()==='POST'){
            const {command,revision:expected}=req.postDataJSON();
            assert.equal(expected,revision);
            assert.equal(command.type,['stock.receive','sale.create','order.receivePart'][commands.length]);
            checkCommand(session,command);
            const change=executeCommand(state,command,session.name);
            state=change.state;
            resultId=change.resultId;
            commands.push(command);
            revision++;
          }
          return route.fulfill({json:workspaceResponse({state,revision,resultId},session,url.searchParams.get('view')==='history')});
        }
        assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
        return route.fulfill({body:await readFile(new URL('../public'+path,import.meta.url)),contentType:mime[path.split('.').at(-1)]});
      }catch(error){errors.push(error.message);return route.abort();}
    });
    const click=async selector=>{
      const field=typeof selector==='string'?page.locator(selector+':visible').first():selector;
      await (touch?field.tap():field.click());
    };
    const nav=async name=>{
      if(touch)await click('[data-action=mobile]');
      await click('nav [data-page='+name+']');
    };
    const checkWidth=async()=>{
      assert.deepEqual(await page.locator('#drawer .drawer-content,#stock-options,#stock-intake-form,#order-stock-receipt-form,#sale-form').evaluateAll(nodes=>
        nodes.filter(el=>el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().right>innerWidth+1).map(el=>el.id)),[]);
    };
    await page.goto(origin+'/remobile/index.html');
    await nav('stock');await click('[data-action=stock-intake]');
    const stock=page.locator('#stock-intake-form');
    const field=key=>stock.locator('[name='+key+']');
    const option=text=>page.locator('#stock-options [role=option]').filter({hasText:text});
    assert(await field('sku').evaluate(el=>el.required));
    assert.equal(await field('payNow').count(),role==='owner'?1:0);
    await click('[data-stock-open=name]');
    assert.equal(await page.locator('#stock-options [role=option]').count(),30);
    assert.equal(await page.locator('#stock-options матовое').count(),0);
    await checkWidth();
    await page.locator('#stock-options').evaluate(el=>el.scrollTop=el.scrollHeight);
    await option('GL-034').waitFor();
    await click(option('GL-001'));
    for(const [key,value] of Object.entries({name:template.name,sku:template.sku,model:template.model,supplier:template.supplier,
      location:template.location,unitCost:'565.01',saleKopeks:'875.05',quantity:'1',minStock:'3'})){
      assert.equal(await field(key).inputValue(),value,key);
    }
    if(!touch){
      await field('payNow').check();
      await field('sku').fill('GL-002');
      await field('sku').press('ArrowDown');
      await field('sku').press('Enter');
      assert(!await field('payNow').isChecked());
      assert.equal(await field('unitCost').inputValue(),'565.01');
      await click('[data-stock-source] button');
      assert.equal(await field('unitCost').inputValue(),'715.22');
      await field('unitCost').fill('590.02');
      await click('[data-stock-open=location]');
      await click(option('Ячейка 5'));
    }
    await click('[data-stock-open=supplier]');
    assert.equal(await page.locator('#stock-options [role=option]').count(),2);
    assert.equal(await option('PRIVATE').count(),0);
    await click(option('Из прайса'));
    assert.equal(await field('supplier').inputValue(),'Из прайса');
    await checkWidth();
    assert.equal(commands.length,0);
    await click('[form=stock-intake-form]');
    await stock.waitFor({state:'hidden'});
    assert.equal(state.stock.length,35);
    assert.equal(state.stock[0].supplier,'Из прайса');
    assert.equal(state.stock[0].unitCost,touch?56501:59002);
    assert.equal(state.stock[0].location,'Ячейка 5');
    assert.equal(state.stock[1].quantity,0);
    assert.equal(state.stock[2].quantity,2);
    assert.equal(state.transactions.length,0);
    await nav('sales');await click('[data-action=sale-new]');
    const sale=page.locator('#sale-form');
    const pay=key=>sale.locator('[data-sale-payment='+key+']');
    const value=key=>sale.locator('[name='+key+']');
    assert(await pay('bank').isDisabled());
    await click('#sale-form [data-sale-stock]');
    await click(page.locator('.sale-suggestions [role=option]').filter({hasText:'Ячейка 2'}));
    assert.equal(await value('price-0').inputValue(),'999.25');
    await click(pay('bank'));
    assert.equal(await value('bank').inputValue(),'999.25');
    await checkWidth();
    if(!touch){
      await value('bank').fill('200');
      await click('#sale-form .intake-more summary');
      await value('discount').fill('999.25');
      assert(await pay('cash').isDisabled());
      await value('discount').fill('10.09');
      assert.equal(await value('bank').inputValue(),'200');
      assert.equal(await pay('cash').textContent(),'Остаток наличными');
      await click(pay('cash'));
      assert.equal(await value('cash').inputValue(),'789.16');
      assert.equal(await value('bank').inputValue(),'200');
    }
    assert.equal(commands.length,1);
    await click('button[form=sale-form]');
    await sale.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    assert.equal(commands.length,2);
    assert.equal(state.stock[2].quantity,1);
    assert.equal(state.stock[0].quantity,1);
    assert.equal(state.sales[0].totalKopeks,touch?99925:98916);
    assert.equal(state.transactions.length,touch?1:2);
    const before=structuredClone(state);
    await click('#drawer [data-action=close]');
    await nav('orders');
    await click('.order-link[data-id="'+repair.resultId+'"]');
    await click('#order-tab-items');
    await click('.order-add-menu summary');
    await click('[data-action=order-stock-receipt]');
    const linked=page.locator('#order-stock-receipt-form');
    const part=key=>linked.locator('[name=newPart'+key+']');
    assert.equal(await part('Sku').evaluate(el=>el.required),false);
    assert.equal(await linked.locator('[name=payNow]').count(),0);
    if(!touch){
      await part('Name').fill('ПС4');
      assert.equal(await option('GL-005').count(),1);
      await part('Name').press('Escape');
    }
    await click('[data-stock-open=name]');
    await checkWidth();
    await click(option('GL-003'));
    assert.equal(await part('Model').inputValue(),template.model);
    await click('[data-stock-open=sku]');
    await click(option('GL-004'));
    assert.equal(await part('Model').inputValue(),'Samsung Galaxy S25');
    assert.equal(await part('Cost').inputValue(),'565.01');
    assert.equal(await part('Price').inputValue(),'875.05');
    await click('[data-stock-source] button');
    await click('[data-stock-open=supplier]');
    await click(option('Из прайса'));
    await click('[data-stock-open=location]');
    await click(option('Ячейка 2'));
    for(const [key,expected] of Object.entries({Name:template.name,Sku:'GL-004',Quantity:'1',
      Cost:'630.23',Price:'965.12',Location:'Ячейка 2',Supplier:'Из прайса'})){
      assert.equal(await part(key).inputValue(),expected,key);
    }
    assert.equal(await linked.locator('[name=repairTotalKopeks]').inputValue(),'3500.12');
    if(!touch){
      await part('Sku').clear();
      await part('Sku').press('Escape');
      await part('Quantity').fill('3');
    }
    await checkWidth();
    assert.equal(commands.length,2);
    await click('button[form=order-stock-receipt-form]');
    await linked.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    assert.equal(commands.length,3);
    const batch=state.stock[0],order=state.orders[0],reserved=order.parts[1];
    assert.deepEqual(state.stock.slice(1),before.stock);
    assert.deepEqual(order.parts[0],before.orders[0].parts[0]);
    assert.equal(batch.quantity,touch?1:3);
    assert.equal(batch.minStock,1);
    assert.equal(batch.model,'Samsung Galaxy S25');
    assert.equal(batch.unitCost,63023);
    assert.equal(batch.saleKopeks,96512);
    assert.match(batch.sku,touch?/^GL-004$/:/^RM-[0-9A-F]{8}$/);
    assert.equal(order.agreedKopeks,350012);
    assert.equal(order.parts.length,2);
    assert.equal(reserved.stockId,batch.id);
    assert.equal(reserved.status,'reserved');
    assert.equal(reserved.quantity,1);
    assert.deepEqual(state.transactions,before.transactions);
    console.log(role,width,'stock template, supplier, prices, new batch, sale, payments and order reservation OK');
    await page.close();
  }
}finally{await browser.close();}
