// Two linked repairs paid in instalments. Private in-memory SQLite only.
import assert from 'node:assert/strict';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {checkCommand,checkOrder,userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {balance,purchasePaid,purchaseTotal,reserved,rub} from '../public/remobile/shared.js';
import {purchaseDetail,purchasesView} from '../public/remobile/purchases-ui.js';

const db=openDatabase(':memory:');
const actor=role=>userSession({role,id:role,name:'Учебный '+role,scope:'all'},{masters:()=>[]});
const owner=actor('owner'),manager=actor('manager');
const read=()=>loadWorkspace(db,'real',false);
const state=async()=> (await read()).state;
async function send(user,type,payload,error){
  const before=await read();
  const packet={revision:before.revision,requestId:crypto.randomUUID(),command:{type,payload}};
  const write=p=>mutateWorkspace(db,'real',p,user.name,{compact:true,authorize(command,s){
    checkCommand(user,command);
    checkOrder(user,command,s);
  }});
  if(error){
    await assert.rejects(write(packet),error);
    assert.deepEqual(await read(),before);
    return;
  }
  const id=(await write(packet)).resultId,after=await read();
  assert.equal(after.revision,before.revision+1);
  assert.equal((await write(packet)).replayed,true);
  assert.equal((await write({...packet,requestId:crypto.randomUUID()})).conflict,true);
  assert.deepEqual(await read(),after);
  return id;
}
try{
  const device='iPhone 13 Pro Max';
  await send(owner,'finance.opening',{account:'bank',amount:200000});
  const rows=['Аккумулятор','Камера'].map((name,i)=>({
    supplier:'Учебный склад',sku:'P-'+i,model:device,name,price:500+i,stock:1
  }));
  await send(owner,'catalog.import',{rows});
  for(const item of (await state()).catalog){
    const orderId=await send(manager,'order.create',{customer:'Учебный клиент',device,pricingMode:'included',repairTotalKopeks:210000});
    await send(manager,'order.addPart',{orderId,source:'catalog',partId:item.id});
  }
  const {purchases}=await state();
  assert.equal(purchases.length,1);
  const {id:purchaseId,lines}=purchases[0];
  const pay=(who,amount,error)=>send(who,'purchase.pay',{purchaseId,account:'bank',amount},error);
  const check=async(status,paid,received)=>{
    const snapshot=await read(),s=snapshot.state,b=s.purchases[0];
    assert.equal(b.status,status);
    assert.equal(purchaseTotal(b),100100);
    assert.equal(purchasePaid(s,purchaseId),paid);
    assert.equal(balance(s,'bank'),200000-paid);
    assert.equal(s.stock.reduce((sum,row)=>sum+reserved(s,row.id),0),received);
    assert.equal(s.stock.reduce((sum,row)=>sum+row.quantity,0),received);
    const scoped=workspaceResponse(snapshot,manager).state;
    assert.equal(purchasePaid(scoped,purchaseId),paid);
    assert.ok(scoped.transactions.every(t=>t.kind==='purchase'&&!t.account));
    const due=status!=='draft'&&paid<100100;
    assert.equal(purchasesView(s,{purchaseStatus:'due'}).includes('data-action="purchase-detail"'),due);
    const card=purchaseDetail(s,b);
    assert.equal(card.includes('data-action="purchase-pay"'),due);
    if(due)assert.ok(card.includes(rub(100100-paid)));
  };
  await check('draft',0,0);
  await pay(owner,30001,/не подтверждена/);
  await send(manager,'purchase.confirm',{purchaseId,reference:'Учебный документ'});
  await check('ordered',0,0);
  await pay(manager,30001,{status:403});
  await pay(owner,30001);
  await check('ordered',30001,0);
  const receive=({id})=>send(manager,'purchase.receive',{purchaseId,lines:[{id,quantity:1}]});
  await receive(lines[0]);
  await check('partial',30001,1);
  await pay(owner,70100,/превышает/);
  await receive(lines[1]);
  await check('received',30001,2);
  await pay(owner,70099);
  await check('received',100100,2);
  await pay(owner,1,/превышает/);
  console.log('Purchase 1001.00 = 300.01 + 700.99, two reservations, roles, debt, retry and stale tab OK.');
}finally{db.close();}
