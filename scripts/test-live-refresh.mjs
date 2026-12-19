// All records and administrative state are generated in memory. No files,
// server, HTTP requests, account credentials or existing database are used.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {emptyState} from '../server/domain.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {readLegacyTransactions,editableLegacyOrder,financeHistory} from '../server/legacy.mjs';
import {balance,dueFor,paid} from '../public/remobile/shared.js';
import {cutover} from './live-cutover.mjs';
import {refresh,parseRefreshArgs,safeRefreshFailure} from './live-refresh.mjs';

const db=openDatabase(':memory:'),sqlite=db.sqlite;
const secret=randomUUID(),stamp='2026-12-17T09:00:00+03:00',issued='2026-12-19T13:05:00+03:00';
const hash=value=>createHash('sha256').update(value).digest('hex');
// Independent ordering using a JSON replacer as in the Python converter.
const digest=value=>hash(JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
  ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v));
const section=(kind,rows)=>{
  const records=rows.slice().sort((a,b)=>a.id<b.id?-1:1);
  return {kind,expected:records.length,records,runId:'ls-'+kind+'-'+digest(records)};
};
const pack=(...datasets)=>Buffer.from(JSON.stringify({format:'remobile-livesklad-v1',datasets}));
function record(kind,code,location,sortAt,data,tail=[]){
  const id='ls-'+kind+'-'+digest([kind,location.toLowerCase(),code.toLowerCase(),...tail]);
  return {id,externalId:code,location,sortAt,searchText:'заказ '+code.toLowerCase(),data:{...data,id,location}};
}
function order(number,status,price,deposit,location='А'){
  return record('orders',number,location,stamp,{number,legacy:true,createdAt:stamp,customer:secret,phone:'',status,
    parts:[],notes:[],workLines:[],agreedKopeks:price,paidKopeks:deposit,priceConfirmed:price!==null,
    laborKopeks:price||0,pricingMode:'included',paymentDeferred:status==='issued'&&price>deposit,
    ...(status==='issued'?{issuedAt:issued}:{}),
    sourceFields:{'Номер заказа':number,'Имя':secret,'Оплачено по заказу':String(deposit/100)}});
}
const stock=(code,quantity)=>record('stock',code,'','',{sourceCode:code,sku:code,name:secret,quantity,
  unitCost:120050,saleKopeks:200000,supplier:'',sourceFields:{'Код':code,'Наименование':secret,'Остаток':String(quantity)}});
const entry=(document,signedKopeks,at=stamp,method='Карта',category=secret)=>record('transactions',document,'',at,{at,document,signedKopeks,
  category,cashbox:'Касса',method,sourceFields:{'Статья':category}},[at,signedKopeks,'касса',method.toLowerCase()]);
function copyEntry(original,n){
  const row=structuredClone(original);
  row.id=row.data.id='ls-transactions-'+digest(['history-v1',original.id,digest(original),n]);
  return row;
}
const one=order('01234','repair',null,150000);
const two=order('01234','issued',100050,100000,'Б');
const three=order('00103','issued',100025,100025);
const changed=order('01234','issued',450075,430050);
const fresh=order('01235','ready',null,101);
const items=[stock('001',2),stock('002',3)];
const newerItems=[stock('001',1),items[1],stock('003',4)];
const tx=entry('0005',150000),tx2=entry('0006',-10025);
const ledger=[tx,copyEntry(tx,2),tx2],latest=[...ledger,entry('0007',280050,issued)];
const orders=section('orders',[changed,two,three,fresh]);
const transactions=section('transactions',latest);
const inventory=section('stock',newerItems);
const bytes=pack(orders,transactions,inventory);
const workspace=()=>sqlite.prepare("SELECT * FROM remobile_workspaces WHERE id='real'").get();
const saved=()=>JSON.parse(workspace().data);
const marker=()=>hash(JSON.stringify(['remobile_workspaces','remobile_imports','remobile_legacy'].map(name=>
  sqlite.prepare('SELECT * FROM '+name+' ORDER BY id').all())));
const privateReport=r=>assert.ok(!JSON.stringify(r).includes(secret));
const confirm=({revision,sha256,archiveSha256,workspaceSha256})=>({apply:true,revision,sha256,archiveSha256,workspaceSha256});
function failure(body,options={},pattern){
  const before=marker();
  assert.throws(()=>refresh(sqlite,body,options),error=>{
    const report=safeRefreshFailure(error);
    privateReport(report);
    if(pattern)assert.match(report.error,pattern);
    return true;
  });
  assert.equal(marker(),before);
}
function reject(body,reason,mutation){
  const initial=workspace();
  if(mutation){
    const state=saved();mutation(state);
    sqlite.prepare("UPDATE remobile_workspaces SET data=? WHERE id='real'").run(JSON.stringify(state));
  }
  const before=marker();
  const report=refresh(sqlite,body);
  privateReport(report);
  assert.equal(report.status,'rejected');
  assert.ok(report.sections.some(s=>s.conflicts[reason]),'Missing expected conflict '+reason);
  assert.equal(refresh(sqlite,body,confirm(report)).status,'rejected');
  assert.equal(marker(),before);
  if(mutation)sqlite.prepare("UPDATE remobile_workspaces SET data=? WHERE id='real'").run(initial.data);
}
async function seed(archive){
  const preview=await cutover(sqlite,archive);
  assert.equal(preview.status,'preview');
  const result=await cutover(sqlite,archive,{apply:true,revision:preview.revision,sha256:preview.sha256});
  assert.equal(result.status,'applied');
}

try{
  const args=['--db',resolve('placeholder.sqlite'),'--archive',resolve('placeholder.json')];
  assert.equal(parseRefreshArgs(args).apply,false);
  for(const flags of [['--apply'],['--revision','0'],['--other'],['--apply','--apply'],['--archive','x']]){
    assert.throws(()=>parseRefreshArgs([...args,...flags]));
  }
  failure(bytes,{},/существующая/);
  const initial=emptyState();
  initial.clients=[{id:'separate',name:secret}];
  initial.transactions=[{id:'opening',kind:'opening',direction:'in',account:'cash',amount:50101}];
  initial.openingBalances={cash:{amount:50101,transactionId:'opening'}};
  initial.stock=[{id:'manual',sku:'004',quantity:1,unitCost:15000}];
  sqlite.prepare("INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES ('real',0,?,?),('demo',0,?,?)")
    .run(JSON.stringify(initial),stamp,JSON.stringify(emptyState()),stamp);
  failure(bytes,{},/первичного/);
  await seed(pack(section('orders',[one,three]),section('transactions',ledger.slice(0,2)),section('stock',items)));
  await seed(pack(section('orders',[two]),section('transactions',[tx2])));
  const pristine=marker(),old=saved();
  const persistedLedger=sqlite.prepare("SELECT * FROM remobile_legacy WHERE kind='transactions' ORDER BY id").all();
  sqlite.exec('PRAGMA query_only=ON');
  const preview=refresh(sqlite,bytes);
  sqlite.exec('PRAGMA query_only=OFF');
  assert.equal(preview.status,'preview');
  privateReport(preview);
  assert.equal(marker(),pristine);
  assert.deepEqual(preview.sections.map(s=>[s.previousRuns,s.previous,s.changed,s.inserted,s.unchanged]),
    [[2,3,1,1,2],[2,3,0,1,3],[1,2,1,1,1]]);
  assert.equal(preview.sections[0].before.advanceKopeks,150000);
  assert.equal(preview.sections[0].after.advanceKopeks,101);
  assert.equal(preview.sections[0].after.issuedDebtKopeks,20075);
  assert.equal(preview.sections[2].after.units,'8');
  assert.equal(preview.sections[2].after.costKopeks,'960400');
  assert.deepEqual(preview.sections[1].addedTotals,{incomeKopeks:280050,expenseKopeks:0});
  const testCash=refresh(sqlite,pack(section('transactions',[...ledger,
    entry('0011',1050,'2026-12-19T21:05:00Z','Наличными','Перевод между кассами'),
    entry('0012',-2075,'2026-12-19T20:55:00Z','По карте')]))).sections[0].ledger;
  assert.equal(testCash.day,'2026-12-20');
  assert.deepEqual(testCash.inserted.cash,{count:1,incomeKopeks:1050,expenseKopeks:0,transfers:1});
  assert.deepEqual(testCash.inserted.bank,{count:1,incomeKopeks:0,expenseKopeks:2075,transfers:0});
  assert.equal(testCash.all.other.count,3);
  assert.equal(testCash.inserted.other.count,0);
  assert.deepEqual(testCash.lastDay.cash,testCash.inserted.cash);
  assert.equal(testCash.lastDay.bank.count,0);
  const options=confirm(preview);
  const flags=['--apply','--revision',String(options.revision),'--sha256',options.sha256,
    '--archive-sha256',options.archiveSha256,'--workspace-sha256',options.workspaceSha256];
  assert.deepEqual(parseRefreshArgs([...args,...flags]),{...parseRefreshArgs(args),...options});
  for(const key of ['sha256','archiveSha256','workspaceSha256'])failure(bytes,{...options,[key]:'0'.repeat(64)});
  failure(bytes,{...options,revision:1});
  failure(Buffer.from(secret));
  failure(pack(orders,orders));
  failure(pack({...orders,runId:'ls-orders-'+'0'.repeat(64)}));
  failure(pack(section('orders',[one,one,two,three])));
  const badOrder={...changed,data:{...changed.data,paidKopeks:500000}};
  failure(pack(section('orders',[badOrder,two,three])));
  const fake={...fresh,id:'ls-orders-'+hash(secret)};
  fake.data={...fresh.data,id:fake.id};
  failure(pack(section('orders',[one,two,three,fake])));
  reject(pack(section('orders',[changed,two,fresh]),transactions,inventory),'missing');
  reject(pack(section('stock',[newerItems[0]])),'missing');
  reject(pack(section('transactions',[...latest.slice(1)])),'missing');
  const reassigned=structuredClone(changed);
  reassigned.data.customer=reassigned.data.sourceFields['Имя']='Другое имя';
  reject(pack(section('orders',[reassigned,two,three])),'identity');
  const blank=order('01234','ready',250000,0);
  delete blank.data.sourceFields['Оплачено по заказу'];
  reject(pack(section('orders',[blank,two,three])),'lostPaymentField');
  const altered=structuredClone(latest);
  altered[0].data.category='Другая';
  reject(pack(section('transactions',altered)),'changedTransaction');
  reject(pack(section('transactions',[...latest,copyEntry(tx,3)])),'ambiguousTransaction');
  reject(pack(section('transactions',[...latest,copyEntry(latest[3],2)])),'ambiguousTransaction');
  reject(bytes,'localOrder',s=>s.orders.push({...one.data,legacy:false}));
  reject(bytes,'localOrder',s=>s.deletedOrders=[{...fresh.data,id:'deleted'}]);
  reject(bytes,'localOrder',s=>s.transactions.push({orderId:one.id,kind:'refund'}));
  reject(bytes,'localMovements',s=>s.movements.push({stockId:items[0].id}));
  reject(bytes,'localReservations',s=>s.orders.push({id:'mine',parts:[{stockId:items[1].id,status:'reserved'}]}));
  reject(bytes,'localStock',s=>s.stock[1].quantity++);
  reject(bytes,'duplicateStock',s=>s.stock.push({id:'other',sku:'003'}));
  assert.equal(marker(),pristine);
  sqlite.exec("INSERT INTO remobile_imports VALUES('pending','orders',1,0,'pending')");
  failure(bytes,{},/незавершённый/);
  sqlite.exec("DELETE FROM remobile_imports WHERE id='pending'");
  const changeActivity=sqlite.prepare("UPDATE remobile_workspaces SET updated_at=? WHERE id='real'");
  const oldStamp=workspace().updated_at;
  changeActivity.run(stamp);
  failure(bytes,options,/изменились/);
  changeActivity.run(oldStamp);
  const previous=sqlite.prepare('SELECT id,created_at FROM remobile_imports LIMIT 1').get();
  const modifyRun=sqlite.prepare('UPDATE remobile_imports SET created_at=? WHERE id=?');
  modifyRun.run(stamp,previous.id);
  failure(bytes,options,/изменились/);
  modifyRun.run(previous.created_at,previous.id);
  // A failure in the last section must unwind earlier orders and payments.
  sqlite.exec("CREATE TEMP TRIGGER abort_stock BEFORE INSERT ON remobile_legacy WHEN NEW.kind='stock' BEGIN SELECT RAISE(ABORT,'"+secret+"'); END");
  failure(bytes,options);
  sqlite.exec('DROP TRIGGER abort_stock');
  sqlite.exec("CREATE TEMP TRIGGER silent_change AFTER UPDATE ON remobile_workspaces BEGIN UPDATE remobile_legacy SET search_text='bad' WHERE kind='transactions'; END");
  failure(bytes,options,/данных архива/);
  sqlite.exec('DROP TRIGGER silent_change');
  assert.equal(marker(),pristine);

  const applied=refresh(sqlite,bytes,options);
  assert.equal(applied.status,'applied');
  assert.ok(applied.verified);
  privateReport(applied);
  assert.equal(applied.revision,preview.revision+1);
  const after=saved();
  assert.equal(after.nextOrder,1236);
  assert.equal(after.stock.length,4);
  assert.deepEqual(after.stock[0],initial.stock[0]);
  assert.equal(after.stock.find(p=>p.id===items[0].id).quantity,1);
  assert.equal(after.activity.length,old.activity.length+1);
  assert.deepEqual(after.activity.slice(1),old.activity);
  for(const key of ['clients','transactions','openingBalances','orders','settings','movements'])assert.deepEqual(after[key],old[key]);
  assert.equal(balance(after,'cash'),50101);
  assert.equal(balance(after,'bank'),0);
  for(const row of persistedLedger)assert.deepEqual(sqlite.prepare('SELECT * FROM remobile_legacy WHERE id=?').get(row.id),row);
  assert.equal((await readLegacyTransactions(db)).length,4);
  assert.equal((await financeHistory(db)).length,4);
  const all=(await loadWorkspace(db,'real')).state;
  assert.equal(all.orders.length,4);
  assert.equal(paid(all,one.id),430050);
  assert.equal(dueFor(all,all.orders.find(o=>o.id===one.id)),20025);
  assert.equal((await editableLegacyOrder(db,one.id,'order.payment')).importedPaidKopeks,430050);
  assert.deepEqual((await loadWorkspace(db,'real','active')).state.orders.map(o=>o.id),[fresh.id]);
  assert.equal(sqlite.prepare("SELECT revision FROM remobile_workspaces WHERE id='demo'").get().revision,0);
  const done=marker();
  for(const opts of [{},options]){
    const replay=refresh(sqlite,bytes,opts);
    assert.equal(replay.status,'unchanged');
    assert.equal(marker(),done);
  }
  // An orders-only correction in a second snapshot must preserve the ledger.
  const final=pack(section('orders',[order('01234','issued',450075,450075),two,three,fresh]));
  const again=refresh(sqlite,final);
  assert.equal(again.sections[0].previousRuns,3);
  assert.equal(refresh(sqlite,final,confirm(again)).status,'applied');
  assert.equal(refresh(sqlite,final).status,'unchanged');
  assert.equal((await loadWorkspace(db,'real')).state.orders.find(o=>o.id===one.id).paymentDeferred,false);
  assert.equal((await readLegacyTransactions(db)).length,4);
  assert.equal(saved().stock.length,after.stock.length);
  assert.deepEqual(saved().transactions,initial.transactions);
  console.log('Live refresh OK: multiple runs, changed orders, deposits and debt, stock, archive-only transactions, conflicts, rollback and replay.');
  if(process.argv.includes('--volume')){
    // Build an extra completed batch per section and then reconcile it
    // together with all prior orders, stock and preserved duplicate payments.
    const extraOrders=Array.from({length:3200},(_,i)=>order(String(20000+i),'issued',310025,310025));
    const extraLedger=Array.from({length:7300},(_,i)=>entry(String(30000+i),i%2?175025:-87540));
    const extraStock=Array.from({length:180},(_,i)=>stock(String(50000+i),2));
    await seed(pack(section('orders',extraOrders),section('transactions',extraLedger),section('stock',extraStock)));
    extraOrders[0]=order('20000','issued',310075,310025);
    extraStock[3]=stock('50003',4);
    const large=pack(
      section('orders',[...JSON.parse(final).datasets[0].records,...extraOrders,order('50000','ready',4000,333)]),
      section('transactions',[...latest,...extraLedger,entry('50001',333,issued)]),
      section('stock',[...newerItems,...extraStock]));
    const report=refresh(sqlite,large);
    assert.deepEqual(report.sections.map(s=>[s.changed,s.inserted]),[[1,1],[0,1],[1,0]]);
    assert.equal(refresh(sqlite,large,confirm(report)).status,'applied');
    assert.equal(refresh(sqlite,large).status,'unchanged');
    assert.equal(saved().nextOrder,50001);
    assert.deepEqual(saved().transactions,initial.transactions);
    console.log('Volume OK: 3205 orders, 7305 historical entries, 183 imported stock items.');
  }
}finally{db.close();}
