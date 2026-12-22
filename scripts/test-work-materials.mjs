import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {testPreview} from './test-preview-host.mjs';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {checkCommand,checkOrder,workspaceResponse,userSession} from '../server/self-host/access.mjs';
import {total,orderWorkItems,dueFor,paid,available,rub} from '../public/remobile/shared.js';
import {workMaterialPlan} from '../public/remobile/work-materials.js';
import {printMarkup} from '../public/remobile/print.js';

const device='Samsung A34';
const glass='Установка защитного стекла',cover='Замена заднего стекла';
const money=html=>Number(html.replace(/<[^>]+>|\s/g,'').replace(',',''))||0;
function receipt(state,order,expected,kind='settlement'){
  const html=printMarkup(state,order,kind);
  const rows=html.match(/<tbody>(.*?)<\/tbody>/s)[1].match(/<tr>.*?<\/tr>/gs);
  const prices=rows.map(row=>money(row.match(/<td[^>]*>.*?<\/td>/gs).at(-1)));
  assert.deepEqual(prices,expected,kind);
  assert.equal(prices.reduce((a,b)=>a+b,0),total(order));
}

// Test the service layer independently of the visible choices.
let state=emptyState();
const apply=(type,payload)=>{
  const result=executeCommand(state,{type,payload});
  state=result.state;
  return result.resultId;
};
const order=()=>state.orders[0];
const orderId=apply('order.create',{customer:'Проверка',master:'Мастер 1',device,pricingMode:'included',
  serviceId:'other',workName:'Диагностика',repairTotalKopeks:120000,deposit:50000});
const partId=apply('stock.receive',{model:device,name:'Задняя крышка Samsung A34',sku:'TEST-1',quantity:4,unitCost:58000,saleKopeks:58000});
const work={name:cover,orderId,price:250000,quantity:1,siteTariff:true};
apply('order.workSave',work);
const lineId=order().workLines[0].id;
const selection={orderId,source:'stock',partId,saleKopeks:58000,expectedPriceKopeks:58000,repairTotalKopeks:370000,workLineId:lineId};
const command={type:'order.addPart',payload:selection};
const reject=(type,payload,re)=>{
  const before=structuredClone(state);
  assert.throws(()=>executeCommand(state,{type,payload}),re);
  assert.deepEqual(state,before);
};
assert.equal(workMaterialPlan(order(),state.stock[0],58000).automatic?.id,lineId);
reject('order.addPart',{...selection,workLineId:null},/входит ли деталь/);
reject('order.addPart',{...selection,workLineId:'other-order'},/не соответствует/);
reject('order.addPart',{...selection,repairTotalKopeks:620000},/не должно менять/);
reject('order.addPart',{...selection,expectedPriceKopeks:68000},/изменилась/);
reject('order.workSave',{...work,price:120000},/Тариф изменился/);
const tech=userSession({id:'m1',role:'technician',scope:'own',name:'Мастер 1'},{masters:()=>[]});
checkCommand(tech,command);
checkOrder(tech,command,state);
assert.throws(()=>checkOrder({...tech,name:'Мастер 2'},command,state));
assert.throws(()=>checkCommand(tech,{type:'order.issue',payload:{orderId}}));
apply('order.addPart',selection);
assert.equal(total(order()),370000);
assert.equal(dueFor(state,order()),320000);
assert.deepEqual(orderWorkItems(order()).map(work=>work.price),[120000,192000]);
assert.equal(available(state,state.stock[0]),3);
const visible=workspaceResponse({state:structuredClone(state),revision:1},tech).state.orders[0];
assert.deepEqual(orderWorkItems(visible).map(work=>work.price),[120000,192000]);
assert.equal(visible.parts[0].purchaseId,undefined);
receipt(state,order(),[120000,192000,58000]);
reject('order.addPart',selection,/уже учтена/);
reject('order.workRemove',{orderId,lineId},/Сначала снимите/);
reject('order.workSave',{...work,lineId,quantity:2},/Сначала снимите/);
reject('order.workSave',{...work,lineId,price:50000,siteTariff:false},/ниже стоимости/);
const materialId=order().parts[0].id;
apply('order.removePart',{orderId,lineId:materialId});
assert.equal(available(state,state.stock[0]),4);
assert.equal(total(order()),370000);
assert.equal(paid(state,orderId),50000);
assert.deepEqual(orderWorkItems(order()).map(work=>work.price),[120000,250000]);
reject('order.removePart',{orderId,lineId:materialId},/не найден/);
// Retyping exactly the same amount still requires a deliberate match.
apply('order.workSave',{...work,lineId,siteTariff:false});
assert.equal(workMaterialPlan(order(),state.stock[0],58000).automatic,null);
apply('order.addPart',selection);
apply('order.workSave',{...work,lineId,price:260000,siteTariff:false});
assert.equal(total(order()),380000);
receipt(state,order(),[120000,202000,58000]);
apply('order.addPart',{...selection,workLineId:'separate',repairTotalKopeks:630000});
assert.equal(total(order()),630000);
assert.equal(order().workName,'Диагностика');
receipt(state,order(),[120000,202000,192000,58000,58000]);
assert.equal(state.transactions.length,1);
assert.ok(state.activity.some(row=>row.message.includes('Деталь снята с работы')));
assert.ok(state.activity.some(row=>row.message.includes('Отдельная услуга')));
const displayId=apply('stock.receive',{model:device,name:'Дисплей Samsung A34 копия',sku:'TEST-2',quantity:1,unitCost:300000,saleKopeks:300000});
apply('order.workSave',{name:'Замена экрана (оригинал)',orderId,price:1000000,quantity:1,siteTariff:true});
const screen={orderId,source:'stock',partId:displayId,saleKopeks:300000,expectedPriceKopeks:300000};
reject('order.addPart',{...screen,workLineId:order().workLines.at(-1).id,repairTotalKopeks:1630000},/Не совпадает качество экрана/);
apply('order.addPart',{...screen,workLineId:'separate',repairTotalKopeks:2230000});
assert.equal(order().workLines.at(-1).name,'Замена экрана (аналог)');
assert.equal(total(order()),2230000);
console.log('Проверены старая смета, аванс, права, возврат, ручная цена, отдельная услуга, повтор команды и печать.');

await testPreview(async origin=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,args:['--disable-background-networking','--no-proxy-server']});
  try{
    for(const [name,needle,price,cost,width] of [[cover,'Задняя крышка',250000,58000,1366],[glass,'Защитное стекло',50000,8000,390]]){
      const ctx=await browser.newContext({locale:'ru-RU',viewport:{width,height:width===390?844:768},
        reducedMotion:'reduce',isMobile:width===390,hasTouch:width===390,serviceWorkers:'block'});
      await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      const page=await ctx.newPage(),errors=[],payloads=[];
      page.setDefaultTimeout(4500);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',req=>{
        if(req.method()!=='POST'||!req.url().includes('/api/workspace'))return;
        const {command}=req.postDataJSON();
        if(command?.type==='order.addPart')payloads.push(command.payload);
      });
      const hit=async selector=>{
        const el=typeof selector==='string'?page.locator(selector).first():selector;
        if(width===390)await el.tap();else await el.click();
      };
      const read=()=>page.evaluate(async()=>{
        const {apiFetch}=await import('/remobile/http-client.js');
        return (await (await apiFetch('/api/workspace')).json()).state;
      });
      const customer='Проверка '+width;
      const current=data=>data.orders.find(order=>order.customer===customer);
      try{
        await page.goto(origin);
        await page.waitForSelector('.order-link');
        await page.evaluate(()=>{window.print=()=>window.dispatchEvent(new Event('afterprint'));});
        await hit('[data-action=intake]');
        await page.fill('#intake-form [name=customer]',customer);
        await page.fill('#intake-form [name=brand]','Samsung');
        await page.fill('#intake-form [name=device]','Galaxy A34');
        await page.keyboard.press('Tab');
        await hit('button[form=intake-form]');
        await hit('[data-action=order-work]:not([data-line])');
        await hit('[data-work-name="'+name+'"]');
        assert.equal(await page.inputValue('#work-price'),String(price/100));
        await hit('button[form=order-work-form]');
        await page.waitForSelector('#order-work-form',{state:'detached'});
        const before=current(await read());
        assert.equal(total(before),price);
        const attach=async()=>{
          await hit('[data-action=order-parts]');
          const row=page.locator('.quote-row').filter({hasText:needle}).first();
          await row.waitFor();
          const action=row.locator('[data-action=quote-select]');
          assert.equal(await action.getAttribute('data-total'),String(price));
          assert.equal(await action.getAttribute('data-work-line'),before.workLines[0].id);
          assert.match(await row.innerText(),/без доплаты/);
          assert.equal(await row.locator('[data-action=quote-separate]').getAttribute('data-total'),String(price*2));
          page.once('dialog',dialog=>dialog.dismiss());
          await hit(row.locator('[data-action=quote-separate]'));
          assert.ok(await row.isVisible());
          await hit(action);
          await page.waitForSelector('.order-card');
          const payload=payloads.at(-1);
          assert.equal(payload.saleKopeks,cost);
          assert.equal(payload.repairTotalKopeks,price);
          assert.equal(await page.locator('.order-amounts strong').first().textContent(),rub(price));
        };
        await attach();
        const pending=await read(),saved=current(pending);
        assert.equal(total(saved),price);
        assert.equal(saved.workLines[0].materialId,saved.parts[0].id);
        assert.equal(saved.parts[0].status,'pending');
        assert.equal(saved.workLines.length,1);
        assert.equal(orderWorkItems(saved)[0].price,price-cost);
        receipt(pending,saved,[price]);
        assert.equal(paid(pending,saved.id),0);
        await hit('[data-action=order-work][data-line]');
        assert.equal(await page.inputValue('#work-price'),String(price/100));
        assert.ok(!await page.locator('#work-title').isEditable());
        await hit('[data-action=order-work-cancel]');
        await hit('[data-action=remove-part]');
        await page.waitForSelector('[data-action=remove-part]',{state:'detached'});
        assert.equal(orderWorkItems(current(await read()))[0].price,price);
        await attach();
        assert.equal(payloads.length,2);
        await hit('[data-action=order-part-receive]');
        await hit('button[form=order-part-receive-form]');
        await page.waitForSelector('.order-card');
        const received=await read(),ready=current(received);
        assert.equal(ready.parts[0].status,'reserved');
        receipt(received,ready,[price-cost,cost]);
        await hit('[data-action=order-next][data-status=ready]');
        await hit('.order-card [data-action=issue].primary');
        await hit('#order-issue-form [name=paymentMethod] + .choice-trigger');
        await hit(page.locator('.choice-menu').getByRole('option',{name:'Наличные',exact:true}));
        await hit('button[form=order-issue-form]');
        await page.waitForSelector('.order-card');
        const issued=await read(),after=current(issued);
        assert.equal(after.status,'issued');
        assert.equal(after.parts[0].status,'consumed');
        assert.equal(issued.transactions.filter(t=>t.orderId===after.id).length,1);
        assert.equal(paid(issued,after.id),price);
        assert.equal(dueFor(issued,after),0);
        for(const kind of ['act','warranty','settlement'])receipt(issued,after,[price-cost,cost],kind);
        assert.deepEqual(errors,[]);
        console.log(width,name,'·',rub(price),'· одна работа и одна деталь, снятие, возврат, выдача, один платёж, печать.');
      }catch(error){
        console.error(width,errors,(await page.locator('#drawer').innerText()).slice(0,800));
        throw error;
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
});
