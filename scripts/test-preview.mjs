import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {request} from 'node:http';
import {testPreview} from './test-preview-host.mjs';
import {WORKING,balance,available,reserved,total,paid,dueFor,purchaseTotal} from '../public/remobile/shared.js';
import {payrollProjection} from '../server/payroll.mjs';
import {reportDay,summarizePeriods,periodFor} from '../public/remobile/report-data.js';

await testPreview(async origin=>{
  const paths='/api/workspace?mode=real';
  async function send(path,ticket,body,status=200,extra={}){
    const headers={origin,'content-type':'application/json',...extra};
    if(ticket)headers['x-preview-session']=ticket;
    const init=body===undefined?{headers}:{headers,method:'POST',body:JSON.stringify(body)};
    const reply=await fetch(origin+path,{...init,redirect:'error'});
    assert.equal(reply.status,status,path+' '+body?.command?.type+' returned '+reply.status);
    assert.ok(!reply.headers.has('set-cookie'));
    const data=await reply.text();
    assert.ok(!/remobile_session_|x-remobile-client|password_hash|sentinel-cookie/.test(data));
    return JSON.parse(data);
  }
  async function connect(role){return (await send('/preview/connect',null,{role})).ticket;}
  async function checkHost(){
    const status=await new Promise((resolve,reject)=>{
      const req=request(origin+'/health',{headers:{host:'wrong.invalid'}},res=>{res.resume();resolve(res.statusCode);});
      req.on('error',reject);req.end();
    });
    assert.equal(status,403);
  }
  const route=await send('/health');
  assert.ok(route.ok&&route.preview);
  await checkHost();
  await send(paths,null,undefined,401,{cookie:'remobile_session_12160=sentinel-cookie','x-remobile-client':'ignored'});
  await send('/preview/connect',null,{role:'owner'},403,{origin:'https://wrong.invalid'});
  await send('/preview/connect',null,{role:'other'},403);
  const owner=await connect('owner'),tech=await connect('technician'),front=await connect('manager'),admin=await connect('admin');
  const workspace=ticket=>send(paths,ticket);
  for(const [role,ticket] of [['owner',owner],['technician',tech],['manager',front],['admin',admin]]){
    assert.equal((await send('/api/session',ticket)).session.role,role);
  }
  const order=s=>s.orders.find(row=>row.number===12560);
  const screen=s=>s.stock.find(part=>part.sku==='TEST-001');
  const work=async ticket=>(await workspace(ticket)).state;
  const stock=s=>s.stock.filter(part=>part.sku==='TEST-001').reduce((n,p)=>[
    n[0]+p.quantity,n[1]+reserved(s,p.id),n[2]+available(s,p),
  ],[0,0,0]);
  const seed=await work(owner),one=order(seed),item=screen(seed);
  assert.equal(seed.orders.filter(row=>WORKING.includes(row.status)).length,20);
  assert.ok(seed.orders.some(o=>o.priceConfirmed&&total(o)===0));
  assert.ok(seed.orders.some(o=>!o.priceConfirmed));
  assert.ok(seed.orders.some(o=>dueFor(seed,o)===-30000));
  assert.equal(one.device,'iPhone 13 Pro Max');
  assert.equal(one.status,'approval');
  assert.deepEqual([total(one),paid(seed,one.id),dueFor(seed,one),balance(seed,'cash'),balance(seed,'bank')],[650000,150000,500000,590000,0]);
  assert.deepEqual(stock(seed),[2,1,1]);
  const packet=(type,payload,revision=1)=>({requestId:randomUUID(),revision,command:{type,payload}});
  const allowed=await work(tech);
  assert.ok(order(allowed)&&allowed.orders.length<seed.orders.length);
  assert.ok(allowed.orders.every(o=>!o.customer&&!o.phone&&o.master===one.master));
  for(const path of ['/api/reports','/api/staff','/api/suppliers/smart48/status'])await send(path,tech,undefined,403);
  await send(paths,tech,packet('order.note',{orderId:seed.orders[1].id,text:'Нет доступа'}),403);
  await send(paths,tech,packet('order.issue',{orderId:one.id}),403);
  await send(paths,owner,packet('order.addPart',{orderId:one.id,source:'supplier'}),403);
  await send(paths,owner,packet('order.intakeWithPart',{selection:{source:'supplier'}}),403);
  await send(paths,owner,packet('catalog.import',{rows:[]}),403);
  await send(paths,owner,packet('purchase.confirm',{}),403);
  for(const path of ['/api/login','/api/register','/api/suppliers/smart48/status','/api/procurement','/api/staff','/api/transfer/preview','/api/migration']){
    await send(path,owner,{},403);
  }
  for(const path of ['/api/backup','/api/transfer/export','/api/workspace?mode=demo'])await send(path,owner,undefined,403);
  assert.deepEqual(await send('/api/suppliers?q=iPhone',owner),{offers:[],suppliers:[]});
  await send('/preview/reset',owner,{},403);
  await send('/preview/reset',owner,{confirm:true},403,{origin:'https://wrong.invalid'});
  assert.equal((await workspace(owner)).revision,1);
  console.log('Isolation: dedicated host, no CRM cookie, four roles, imports, external operations and wrong origins blocked.');

  async function fresh(){
    await send('/preview/reset',await connect('owner'),{confirm:true});
    await send(paths,owner,undefined,401);
    const ticket=await connect('owner');
    const data=await workspace(ticket);
    assert.equal(data.revision,1);
    assert.equal(balance(data.state,'cash'),590000);
    assert.deepEqual(stock(data.state),[2,1,1]);
    return {ticket,state:data.state};
  }
  // B04. A second receipt creates a separate lot for the same SKU.
  const sell=(part,qty,discount=0)=>({cashKopeks:part.saleKopeks*qty-discount,discountKopeks:discount,
    lines:[{kind:'stock',stockId:part.id,quantity:qty,unitPriceKopeks:part.saleKopeks}]});
  await send(paths,front,packet('sale.create',sell(item,2)),400);
  const receipt=packet('stock.receive',{name:item.name,sku:item.sku,model:item.model,quantity:1,unitCost:item.unitCost,saleKopeks:item.saleKopeks});
  const received=await send(paths,front,receipt);
  assert.equal(received.revision,2);
  assert.deepEqual(stock(received.state),[3,1,2]);
  const repeat=await send(paths,front,receipt);
  assert.ok(repeat.replayed);
  assert.equal(repeat.revision,2);
  assert.deepEqual(stock(repeat.state),[3,1,2]);
  const history=repeat.state.movements.filter(m=>m.sku===item.sku);
  assert.equal(history.filter(m=>m.kind==='receipt').length,2);
  console.log('B04: 2/1/1 -> 3/1/2 across lots, oversale rejected, replay unchanged.');

  // D05 and D06. Four combinations, then a replay and a second independent request.
  {
    const {state,ticket}=await fresh(),o=order(state);
    const early=(stage,split)=>packet('order.issue',{orderId:o.id,expectedStatus:'approval',expectedDueKopeks:500000,
      confirmStage:stage,paymentMethod:split?'split':'',payments:split?[{account:'cash',amount:200000},{account:'bank',amount:300000}]:[]});
    for(const [stage,split] of [[false,false],[false,true],[true,false]]){
      await send(paths,ticket,early(stage,split),400);
      assert.deepEqual(await work(ticket),state);
    }
    const issue=early(true,true);
    const attempts=await Promise.all([send(paths,ticket,issue),send(paths,ticket,issue)]);
    assert.ok(attempts.every(r=>r.revision===2));
    assert.ok((await send(paths,ticket,issue)).replayed);
    await send(paths,ticket,{...early(true,true),revision:2},400);
    const after=await work(ticket),issued=order(after);
    assert.equal(issued.status,'issued');
    assert.equal(dueFor(after,issued),0);
    assert.deepEqual(stock(after),[1,0,1]);
    assert.deepEqual([balance(after,'cash'),balance(after,'bank')],[790000,300000]);
    assert.equal(after.movements.filter(m=>m.kind==='installation'&&m.orderId===o.id).length,1);
    assert.equal(issued.documents.issue.transactions.length,3);
    assert.equal(issued.documents.issue.order.parts[0].status,'consumed');
    assert.equal(after.activity.filter(m=>m.entityId===o.id&&m.message.includes('выдано')).length,1);
    const paidOrder=after.orders.find(row=>row.number===12557);
    await send(paths,ticket,packet('order.status',{orderId:paidOrder.id,status:'ready'},2));
    const settled=await send(paths,ticket,packet('order.issue',{orderId:paidOrder.id,expectedStatus:'ready',
      expectedDueKopeks:0,paymentMethod:'paid',payments:[]},3));
    assert.equal(settled.state.transactions.length,after.transactions.length);
    console.log('D05/D06: 3 early issues blocked, 1 allowed, +2000 cash/+3000 bank, one installation and receipt, settled order without another payment.');
  }
  // E01. Start from the original sale for each condition. Check discounted net separately.
  for(const restock of [true,false]){
    const {state,ticket}=await fresh(),sale=state.sales[0];
    const payload={saleId:sale.id,account:'cash',expectedAmountKopeks:440000,reason:'Пробный возврат',
      lines:[{lineId:sale.lines[0].id,quantity:1,restock}]};
    const returned=await send(paths,ticket,packet('sale.refund',payload));
    await send(paths,ticket,packet('sale.refund',payload,returned.revision),400);
    const result=await work(ticket);
    assert.equal(balance(result,'cash'),150000);
    assert.deepEqual(stock(result),restock?[3,1,2]:[2,1,1]);
    assert.equal(result.movements.filter(m=>m.kind==='sale_return').length,Number(restock));
  }
  {
    const {state,ticket}=await fresh();
    const sale=(await send(paths,ticket,packet('sale.create',sell(screen(state),1,40000)))).state.sales[0];
    assert.equal(sale.totalKopeks,400000);
    const refund=await send(paths,ticket,packet('sale.refund',{saleId:sale.id,account:'cash',expectedAmountKopeks:400000,
      reason:'Скидка',lines:[{lineId:sale.lines[0].id,quantity:1,restock:true}]},2));
    assert.equal(balance(refund.state,'cash'),590000);
    assert.deepEqual(stock(refund.state),[2,1,1]);
  }
  console.log('E01: 1500 cash after either return; only usable stock restored. Discounted 4000 sale and refund match.');

  // E02 and E04. Compare two lines of one transfer with the same report period.
  {
    const {state,ticket}=await fresh();
    const tx=await send(paths,ticket,packet('finance.transfer',{from:'cash',to:'bank',amount:100000}));
    assert.deepEqual([balance(tx.state,'cash'),balance(tx.state,'bank')],[490000,100000]);
    const lines=tx.state.transactions.filter(t=>t.kind==='transfer');
    assert.equal(lines.length,2);
    assert.ok(lines[0].transferId&&lines[0].transferId===lines[1].transferId);
    assert.equal(tx.state.transactions.find(t=>t.kind==='payment').orderId,order(state).id);
    const report=await send('/api/reports?period=all',ticket);
    assert.deepEqual([report.totals.cashIn,report.totals.cashOut,report.totals.saleValue,report.totals.transfer],[590000,0,440000,100000]);
    assert.deepEqual(report.totals,summarizePeriods(tx.state,[],periodFor('all')).totals);
    assert.equal(report.days,undefined);
    assert.equal((await send('/api/reports?period=all&daily=1',ticket)).days,undefined);
    const month=await send('/api/reports?period=month&daily=1',ticket);
    assert.ok(month.days.length>=1&&month.days.length<=31);
    assert.deepEqual(month.days,summarizePeriods(tx.state,[],month.period,{daily:true}).days);
    for(const field of ['received','issued'])assert.equal(month.days.reduce((n,day)=>n+day[field],0),month.totals[field]);
    for(const day of month.days)assert.deepEqual(Object.keys(day).sort(),['day','issued','received']);
    const boundaries={orders:[],transactions:[{at:'2026-01-31T20:59:59Z',amount:1,direction:'in'},{at:'2026-01-31T21:00:00Z',amount:2,direction:'in'}]};
    assert.equal(reportDay(boundaries.transactions[1].at),'2026-02-01');
    assert.equal(summarizePeriods(boundaries,[],periodFor('custom','2026-01-31','2026-01-31')).totals.cashIn,1);
    assert.equal(summarizePeriods(boundaries,[],periodFor('custom','2026-02-01','2026-02-01')).totals.cashIn,2);
    console.log('E02/E04: 4900 cash + 1000 bank, 4400 retail; transfer counted once without inflating revenue. Moscow date boundary verified.');
  }
  // E03. An explicit rate belongs to one employee and one base, payable only after issue.
  {
    const {ticket,state}=await fresh(),o=order(state);
    assert.equal(payrollProjection(state).remainingKopeks,0);
    const agreement=packet('order.payroll',{orderId:o.id,workTotalKopeks:210000,lines:[
      {employee:o.master,workName:o.workName,method:'percent',baseKopeks:210000,rate:30},
    ]});
    const agreed=await send(paths,ticket,agreement);
    assert.ok((await send(paths,ticket,agreement)).replayed);
    const first=payrollProjection(agreed.state);
    assert.equal(first.rows.length,1);
    assert.equal(first.remainingKopeks,0);
    assert.equal(first.rows[0].amountKopeks,63000);
    const pay=(amount,revision,employee=o.master)=>packet('payroll.pay',{employee,account:'cash',amount,
      allocations:[{orderId:o.id,lineId:first.rows[0].lineId,amount}]},revision);
    await send(paths,ticket,pay(63000,2),400);
    const issued=await send(paths,ticket,packet('order.issue',{orderId:o.id,expectedStatus:'approval',confirmStage:true,
      expectedDueKopeks:500000,paymentMethod:'cash',payments:[{account:'cash',amount:500000}]},2));
    assert.equal(payrollProjection(issued.state).remainingKopeks,63000);
    await send(paths,ticket,pay(0,3),400);
    await send(paths,ticket,pay(63000,3,'Другой сотрудник'),400);
    const payout=pay(63000,3);
    await send(paths,ticket,payout);
    assert.ok((await send(paths,ticket,payout)).replayed);
    await send(paths,ticket,pay(63000,4),400);
    const after=await work(ticket);
    assert.equal(payrollProjection(after).remainingKopeks,0);
    assert.equal(after.transactions.filter(t=>t.kind==='salary').length,1);
    assert.equal(balance(after,'cash'),1027000);
    console.log('E03: 30% of 2100 = 630, one employee, no early, zero or repeated payout.');
  }
  // E05. A saved local catalog row and its procurement line refer to the same repair.
  {
    const {state,ticket}=await fresh();
    assert.deepEqual(state.purchases.map(p=>p.status).sort(),['draft','ordered']);
    assert.ok(state.purchases.every(p=>purchaseTotal(p)===95000));
    assert.ok(new Set(state.purchases.map(p=>p.lines[0].sku)).size===2);
    for(const purchase of state.purchases){
      const line=purchase.lines[0],linked=state.orders.find(o=>o.id===line.orderId);
      const part=linked.parts.find(p=>p.id===line.lineId);
      assert.equal(part.purchaseId,purchase.id);
      assert.equal(state.catalog.find(p=>p.id===part.offerId).sku,line.sku);
      assert.equal(line.unitCost,95000);
      assert.equal(total(linked),210000);
    }
    const ordered=state.purchases.find(p=>p.status==='ordered');
    const goods=packet('purchase.receive',{purchaseId:ordered.id,lines:[{id:ordered.lines[0].id,quantity:1}]});
    await send(paths,ticket,goods);
    assert.ok((await send(paths,ticket,goods)).replayed);
    await send(paths,ticket,{...goods,requestId:randomUUID(),revision:2},400);
    const after=await work(ticket);
    assert.equal(after.stock.length,state.stock.length+1);
    assert.equal(after.orders.find(o=>o.id===ordered.lines[0].orderId).parts[0].status,'reserved');
    console.log('E05: two 950 purchases linked to distinct repairs. One item received and reserved, replay unchanged.');
  }
  // Ц09. Replay each money/stock command to model a lost response.
  {
    const {state,ticket}=await fresh(),front=await connect('manager'),tech=await connect('technician');
    const parts=await send('/api/suppliers?q=Samsung+A34&supplier=smart48&component=backGlass',front);
    const part=parts.offers.find(row=>row.sku==='TEST-94003');
    assert.equal(part.price,58000);
    const create=packet('order.intakeWithPart',{
      order:{device:'Samsung A34',master:order(state).master,customer:'Учебный пример',pricingMode:'included',deposit:50000,account:'cash',
        serviceId:'other',workName:'Замена заднего стекла',repairTotalKopeks:250000},
      selection:{source:'supplier',supplierId:part.supplierId,partId:part.id,query:part.query,serviceId:'other',component:'backGlass',
        expectedPriceKopeks:part.price,saleKopeks:part.price,repairTotalKopeks:250000},
    });
    const first=await send(paths,front,create),id=first.resultId;
    const retry=await send(paths,front,create);
    assert.ok(retry.replayed);
    assert.equal(retry.resultId,id,'Retry must open the original order, including its part');
    const current=s=>s.orders.find(row=>row.id===id);
    assert.deepEqual([total(current(first.state)),paid(first.state,id),dueFor(first.state,current(first.state))],[250000,50000,200000]);
    assert.equal(first.state.purchases.length,state.purchases.length+1);
    assert.equal(first.state.stock.length,state.stock.length);
    const receive=packet('order.receiveSelectedPart',{orderId:id,lineId:current(first.state).parts[0].id,unitCost:58000},2);
    await send(paths,front,receive);
    assert.ok((await send(paths,front,receive)).replayed);
    await send(paths,tech,packet('order.status',{orderId:id,status:'ready'},3));
    const issue=packet('order.issue',{orderId:id,expectedStatus:'ready',expectedDueKopeks:200000,
      paymentMethod:'bank',payments:[{account:'bank',amount:200000}]},4);
    await send(paths,front,issue);
    assert.ok((await send(paths,front,issue)).replayed);
    await send(paths,front,{...issue,revision:5,requestId:randomUUID()},400);
    const after=await work(ticket);
    assert.equal(dueFor(after,current(after)),0);
    assert.deepEqual([balance(after,'cash')-balance(state,'cash'),balance(after,'bank')-balance(state,'bank')],[50000,200000]);
    assert.equal(after.movements.filter(row=>row.sku===part.sku).length,2);
    console.log('Ц09: 500 cash advance + 2000 bank, intake, receipt and issue replayed, no duplicate.');
  }
  // New intake, own repair, ready, settlement through the real role gates.
  {
    const {state}=await fresh(),front=await connect('manager'),tech=await connect('technician');
    const intake=await send(paths,front,packet('order.intakeWithPart',{
      order:{device:'iPhone 13 Pro Max',master:order(state).master,customer:'Новый пример',pricingMode:'included',deposit:150000,account:'cash'},
      selection:{source:'stock',partId:screen(state).id,repairTotalKopeks:650000,serviceId:'display'},
    }));
    const id=intake.resultId;
    assert.equal(intake.state.orders[0].number,12561);
    await send(paths,tech,packet('order.note',{orderId:id,text:'Собрано'},2));
    await send(paths,tech,packet('order.status',{orderId:id,status:'ready'},3));
    const issue=await send(paths,front,packet('order.issue',{orderId:id,expectedStatus:'ready',expectedDueKopeks:500000,
      paymentMethod:'cash',payments:[{account:'cash',amount:500000}]},4));
    assert.equal(issue.state.orders.find(o=>o.id===id).status,'issued');
    assert.deepEqual(stock(issue.state),[1,1,0]);
    console.log('New intake 12561: manager -> assigned technician -> manager, issued with one reserved screen left for 12560.');
  }
});
