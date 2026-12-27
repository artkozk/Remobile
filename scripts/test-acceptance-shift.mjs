// Acceptance plan §7. Every case gets a new SQLite file. No HTTP listener,
// production credentials, supplier API or existing workspace is used.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync,rmdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {openDatabase} from '../server/self-host/database.mjs';
import {checkCommand,checkOrder,userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {payrollProjection} from '../server/payroll.mjs';
import {balance,available,reserved,dueFor,paid,total,workAmount,rub} from '../public/remobile/shared.js';
import {periodFor,summarizePeriods} from '../public/remobile/report-data.js';
import {financeEntry} from '../public/remobile/report-links.js';

const manager={role:'manager',name:'Оператор',scope:'all'};
const master={role:'technician',name:'Учебный мастер',scope:'own'};
const owner={role:'owner',name:'Руководитель',scope:'all'};
const accounts=s=>['cash','bank'].map(a=>balance(s,a));
const totals=s=>summarizePeriods(s,[],periodFor('all')).totals;
const stock=s=>s.stock.reduce((sum,row)=>[
  sum[0]+row.quantity,sum[1]+reserved(s,row.id),sum[2]+available(s,row)
],[0,0,0]);

async function checkShift(label,run){
  const dir=mkdtempSync(join(tmpdir(),'remobile-acceptance-'));
  const file=join(dir,'shift.sqlite');
  let db=openDatabase(file);
  const read=()=>loadWorkspace(db,'real',false);
  const write=(user,packet)=>mutateWorkspace(db,'real',packet,user.name,{
    compact:true,
    authorize(command,state){checkCommand(user,command);checkOrder(user,command,state);}
  });
  async function send(user,type,payload){
    const {revision}=await read();
    const packet={revision,requestId:randomUUID(),command:{type,payload}};
    const first=await write(user,packet);
    const saved=await read();
    assert.equal(saved.revision,revision+1,type);
    const retry=await write(user,packet);
    assert.equal(retry.replayed,true,type+' retry');
    if(['order.create','order.intakeWithPart','sale.create'].includes(type)){
      assert.ok(first.resultId);
      assert.equal(retry.resultId,first.resultId,type+' retry must identify the saved document');
      assert.equal((await write(user===owner?manager:owner,packet)).resultId,undefined);
    }
    assert.equal((await write(user,{...packet,requestId:randomUUID()})).conflict,true,type+' stale tab');
    assert.deepEqual(await read(),saved,type+' must execute once');
    return first.resultId;
  }
  async function reject(user,type,payload,pattern){
    const before=await read();
    await assert.rejects(write(user,{revision:before.revision,requestId:randomUUID(),command:{type,payload}}),pattern);
    assert.deepEqual(await read(),before,type+' rejected with no changes');
  }
  try{
    assert.equal((await read()).revision,0);
    await run({send,reject,read,state:async()=> (await read()).state});
    const snapshot=await read();
    db.close(); db=openDatabase(file);
    assert.deepEqual(await read(),snapshot,label+' after SQLite reopen');
    console.log(label+' OK ('+snapshot.revision+' commits, retry, stale revision, SQLite reopen)');
  }finally{
    db.close();
    for(const suffix of ['','-wal','-shm'])rmSync(file+suffix,{force:true});
    rmdirSync(dir);
  }
}

// Open the real settlement UI as the intake operator. Any attempted write, even
// one that the test could have rolled back, fails this read-only interaction.
async function cancelIssue(read){
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
    args:['--disable-background-networking','--no-proxy-server']});
  const origin='https://acceptance.invalid',errors=[],before=await read();
  const session=userSession(manager,{masters:()=>[master.name]});
  const mime={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json',
    svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
  try{
    const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url());
      try{
        assert.equal(url.origin,origin);
        assert.equal(req.method(),'GET');
        if(url.pathname==='/api/workspace')return route.fulfill({json:workspaceResponse(await read(),session,url.searchParams.get('view')==='history')});
        const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
        assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/u);
        return route.fulfill({contentType:mime[path.split('.').at(-1)],body:await readFile(new URL('../public'+path,import.meta.url))});
      }catch(error){errors.push(error.message);return route.abort();}
    });
    await page.goto(origin);
    await page.getByText(/^Готовые/u).first().click();
    await page.locator('.order-link:visible').first().click();
    await page.locator('#drawer [data-action=issue]:visible').click();
    const summary=await page.locator('.issue-summary strong').allTextContents();
    assert.deepEqual(summary,[650000,150000,500000].map(rub));
    await page.selectOption('#order-issue-form [name=paymentMethod]','bank',{force:true});
    assert(await page.locator('[form=order-issue-form]').isEnabled());
    await page.locator('#drawer .drawer-footer [data-action=close]').click();
    await page.locator('#order-issue-form').waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    assert.deepEqual(await read(),before);
  }finally{await browser.close();}
}

const handset={customer:'Учебный клиент',device:'iPhone 13 Pro Max',master:master.name,pricingMode:'included'};
const part={name:'Дисплей оригинальный',sku:'A-1',model:handset.device,quantity:2,
  unitCost:270000,saleKopeks:440000,payNow:false};
await checkShift('Repair 6500 = 1500 cash + 5000 bank',async({send,reject,state,read})=>{
  const partId=await send(manager,'stock.receive',part);
  const orderId=await send(manager,'order.intakeWithPart',{
    order:{...handset,repairTotalKopeks:650000,deposit:150000,account:'cash'},
    selection:{partId,source:'stock',serviceId:'display',repairTotalKopeks:650000},
  });
  const intake=await state(),order=intake.orders[0];
  assert.deepEqual([total(order),paid(intake,orderId),dueFor(intake,order),workAmount(order)],[650000,150000,500000,210000]);
  assert.deepEqual(accounts(intake),[150000,0]);
  assert.deepEqual(stock(intake),[2,1,1]);
  await send(master,'order.status',{orderId,status:'ready'});
  await cancelIssue(read);
  const issue={orderId,expectedStatus:'ready',expectedDueKopeks:500000,paymentMethod:'bank',payments:[{account:'bank',amount:500000}]};
  await send(manager,'order.issue',issue);
  await reject(manager,'order.issue',issue,/закрыт/);
  const done=await state();
  assert.equal(dueFor(done,done.orders[0]),0);
  assert.equal(done.orders[0].status,'issued');
  assert.equal(done.orders[0].parts[0].status,'consumed');
  assert.equal(done.movements.filter(m=>m.kind==='installation'&&m.stockId===partId).length,1);
  assert.deepEqual(accounts(done),[150000,500000]);
  assert.deepEqual(stock(done),[1,0,1]);
});

await checkShift('Retail 2000 - 101 = 1899, refunds 949.50 x 2',async({send,reject,state})=>{
  const stockId=await send(manager,'stock.receive',{...part,quantity:4,unitCost:50000,saleKopeks:100000});
  assert.equal((await state()).transactions.length,0);
  const saleId=await send(manager,'sale.create',{cashKopeks:94950,bankKopeks:94950,discountKopeks:10100,
    lines:[{kind:'stock',stockId,quantity:2,unitPriceKopeks:100000}]});
  const sold=await state(),sale=sold.sales[0];
  assert.deepEqual([sale.subtotalKopeks,sale.discountKopeks,sale.totalKopeks],[200000,10100,189900]);
  assert.deepEqual(stock(sold),[2,0,2]);
  assert.deepEqual(accounts(sold),[94950,94950]);
  await send(manager,'stock.writeoff',{stockId,quantity:1,reason:'Проверка брака'});
  assert.deepEqual(stock(await state()),[1,0,1]);
  const refund=(account,quantity=1)=>({saleId,account,expectedAmountKopeks:94950,reason:'Товар исправен',
    lines:[{lineId:sale.lines[0].id,quantity,restock:true}]});
  await reject(manager,'sale.refund',refund('cash',0),/больше нуля/);
  await send(manager,'sale.refund',refund('cash'));
  const half=await state();
  assert.deepEqual(stock(half),[2,0,2]);
  assert.deepEqual(accounts(half),[0,94950]);
  assert.equal(half.sales[0].refundedKopeks,94950);
  await send(manager,'sale.refund',refund('bank'));
  await reject(manager,'sale.refund',refund('bank'),/полностью/);
  const done=await state();
  assert.deepEqual(stock(done),[3,0,3]);
  assert.deepEqual(accounts(done),[0,0]);
  assert.equal(done.sales[0].refundedKopeks,189900);
  assert.equal(done.movements.filter(m=>m.kind==='sale_return').length,2);
  assert.equal(totals(done).saleValue,0);
});

await checkShift('Purchase 3 lines, 2 received and reserved, 1 pending',async({send,reject,state})=>{
  const rows=['Аккумулятор','Разъём зарядки','Камера'].map((name,i)=>({
    supplier:'Учебный файл',sku:'P-'+i,model:handset.device,name,price:500+i,stock:1
  }));
  await send(owner,'catalog.import',{rows});
  for(const item of (await state()).catalog){
    const orderId=await send(manager,'order.create',{...handset,repairTotalKopeks:210000});
    await send(manager,'order.addPart',{orderId,source:'catalog',partId:item.id});
  }
  const draft=await state();
  assert.equal(draft.purchases.length,1);
  const {id:purchaseId,lines,status}=draft.purchases[0];
  assert.equal(status,'draft');
  assert.equal(lines.length,3);
  assert.deepEqual(stock(draft),[0,0,0]);
  await send(manager,'purchase.confirm',{purchaseId,reference:'Учебное подтверждение'});
  assert.deepEqual(stock(await state()),[0,0,0]);
  const receipt={purchaseId,lines:lines.slice(0,2).map(({id})=>({id,quantity:1}))};
  await send(manager,'purchase.receive',receipt);
  await reject(manager,'purchase.receive',receipt,/превышает/);
  const result=await state(),purchase=result.purchases[0];
  assert.deepEqual(stock(result),[2,2,0]);
  assert.equal(purchase.status,'partial');
  assert.equal(purchase.lines.reduce((sum,l)=>sum+l.quantity-l.received,0),1);
  for(const [index,line] of purchase.lines.entries()){
    const item=result.orders.find(o=>o.id===line.orderId).parts.find(p=>p.id===line.lineId);
    assert.equal(line.received,index===2?0:1);
    assert.equal(item.status,index===2?'pending':'reserved');
    if(index===2)assert.equal(item.stockId,null);
    else assert.equal(result.stock.find(p=>p.id===item.stockId).sku,line.sku);
  }
  assert.equal(result.transactions.length,0);
});

// Preview E02/E03 exercise the populated HTTP demo. Here reconcile opening
// balances in both directions and check the expense classification after reopen.
await checkShift('Opening 5900, transfer 1000 in both directions',async({send,state})=>{
  await send(owner,'finance.opening',{account:'cash',amount:590000});
  await send(owner,'finance.opening',{account:'bank',amount:0});
  assert.deepEqual(accounts(await state()),[590000,0]);
  for(const [from,to,expected] of [['cash','bank',[490000,100000]],['bank','cash',[590000,0]]]){
    await send(owner,'finance.transfer',{from,to,amount:100000});
    const result=await state();
    assert.deepEqual(accounts(result),expected);
    assert.deepEqual([totals(result).cashIn,totals(result).cashOut],[0,0]);
  }
  const done=await state(),legs=done.transactions.filter(t=>t.kind==='transfer');
  assert.equal(legs.length,4);
  assert.equal(new Set(legs.map(t=>t.transferId)).size,2);
  assert.equal(totals(done).transfer,200000);
  assert.equal(done.transactions.filter(financeEntry).length,0);
});

await checkShift('Payroll 2100 x 30% = 630, one expense',async({send,reject,state})=>{
  const orderId=await send(manager,'order.create',{...handset,repairTotalKopeks:210000});
  await send(owner,'order.payroll',{orderId,workTotalKopeks:210000,
    lines:[{employee:master.name,workName:'Диагностика',method:'percent',baseKopeks:210000,rate:30}]});
  await send(master,'order.status',{orderId,status:'ready'});
  const ready=payrollProjection(await state());
  assert.deepEqual([ready.pendingKopeks,ready.remainingKopeks],[63000,0]);
  await send(manager,'order.issue',{orderId,expectedStatus:'ready',expectedDueKopeks:210000,
    paymentMethod:'bank',payments:[{account:'bank',amount:210000}]});
  const issued=payrollProjection(await state());
  assert.equal(issued.remainingKopeks,63000);
  const payment={employee:master.name,account:'bank',amount:63000,
    allocations:[{orderId,lineId:issued.rows[0].lineId,amount:63000}]};
  await send(owner,'payroll.pay',payment);
  await reject(owner,'payroll.pay',payment,/остаток/);
  const done=await state();
  assert.equal(payrollProjection(done).remainingKopeks,0);
  assert.deepEqual(accounts(done),[0,147000]);
  assert.deepEqual(done.transactions.map(financeEntry).filter(t=>t?.key==='expenses'),[{key:'expenses',amount:63000}]);
  assert.equal(totals(done).cashOut,63000);
});
