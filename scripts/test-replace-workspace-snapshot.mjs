// Synthetic records and a migrated SQLite database in memory. No files or network.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {emptyState} from '../server/domain.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {editableLegacyOrder,financeHistory} from '../server/legacy.mjs';
import {balance,dueFor,paid} from '../public/remobile/shared.js';
import {printMarkup} from '../public/remobile/print.js';
import {cutover} from './live-cutover.mjs';
import {refresh} from './live-refresh.mjs';
import {replaceSnapshot} from './replace-workspace-snapshot.mjs';

const db=openDatabase(':memory:'),sqlite=db.sqlite;
// Counted balances deliberately differ from the sums of both historical accounts.
const expected={cash:123000,bank:500000},price=345067;
const created='2026-03-10T09:00:00+03:00',issued='2026-03-12T12:15:21+03:00',posted='2026-03-12T12:15:00+03:00';
const customer='Учебный клиент '+randomUUID(),location='Сервис',number='01234';
// Independently reproduce the converter's canonical IDs and per-section digests.
const digest=value=>createHash('sha256').update(JSON.stringify(value,(_,v)=>
  v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)).digest('hex');
function row(kind,externalId,sortAt,data,tail=[],place=location){
  const id='ls-'+kind+'-'+digest([kind,place.toLowerCase(),externalId.toLowerCase(),...tail]);
  return {id,externalId,location:place,sortAt,searchText:externalId.toLowerCase(),data:{...data,id,location:place}};
}
function pack(sections){
  const datasets=Object.entries(sections).map(([kind,rows])=>{
    const records=rows.toSorted((a,b)=>a.id<b.id?-1:1);
    return {kind,expected:records.length,records,runId:'ls-'+kind+'-'+digest(records)};
  });
  return Buffer.from(JSON.stringify({format:'remobile-livesklad-v1',datasets}));
}
function order(number,status,price,paidKopeks=0){
  return row('orders',number,created,{number,status,legacy:true,createdAt:created,customer,phone:'',device:'Телефон',
    parts:[],notes:[],workLines:[],agreedKopeks:price,laborKopeks:price,pricingMode:'included',priceConfirmed:true,
    paidKopeks,paymentDeferred:status==='issued'&&paidKopeks<price,...(status==='issued'?{issuedAt:posted}:{}),
    sourceFields:{'Номер заказа':number,'Имя':customer,'Сумма заказа':String(price/100),'Оплачено по заказу':String(paidKopeks/100)}});
}
function entry(document,signedKopeks,at,method,category='Оплата за заказ',place=location){
  return row('transactions',document,at,{at,document,signedKopeks,method,category,cashbox:'Касса',sourceFields:{'Статья':category}},
    [at,signedKopeks,'касса',method.toLowerCase()],place);
}
const stock=(code,quantity)=>row('stock',code,'',{sourceCode:code,sku:code,name:'Деталь '+code,quantity,
  unitCost:120050,saleKopeks:200000,supplier:'',sourceFields:{'Код':code,'Остаток':String(quantity)}});
const active=order(number,'ready',price),closed=order(number,'issued',price,price);
const fresh=order('01235','repair',105075);
const oldEntry=entry('0001',100001,created,'Наличными','Внесение');
const card=entry(number,price,posted,'По карте');
const keep=stock('001',2),removed=stock('002',1);
const initial=pack({orders:[active],transactions:[oldEntry],stock:[keep,removed]});
const snapshot={orders:[closed,fresh],transactions:[oldEntry,card],stock:[keep]};
const bytes=pack(snapshot);
const saved=()=>sqlite.prepare("SELECT revision,data FROM remobile_workspaces WHERE id='real'").get();
const write=state=>sqlite.prepare("UPDATE remobile_workspaces SET data=? WHERE id='real'").run(JSON.stringify(state));
const marker=()=>digest(['remobile_workspaces','remobile_imports','remobile_legacy'].map(name=>
  sqlite.prepare('SELECT * FROM '+name+' ORDER BY id').all()));
function reject(reason,archive=bytes,options=expected){
  const before=marker();
  assert.throws(()=>replaceSnapshot(sqlite,archive,options),reason);
  assert.equal(sqlite.isTransaction,false,reason);
  assert.equal(marker(),before,reason);
}
function invalidState(reason,change,options=expected){
  const previous=JSON.parse(saved().data),state=structuredClone(previous);
  change(state);
  write(state);
  try{reject(reason,bytes,options);}finally{write(previous);}
}

try{
  const initialState=emptyState();
  initialState.settings.name='Учебная мастерская';
  initialState.clients=[{id:'separate',name:customer}];
  sqlite.prepare("INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES ('real',0,?,?),('demo',0,?,?)")
    .run(JSON.stringify(initialState),created,JSON.stringify(emptyState()),created);
  const seed=await cutover(sqlite,initial);
  assert.equal(seed.status,'preview');
  assert.equal((await cutover(sqlite,initial,{apply:true,revision:seed.revision,sha256:seed.sha256})).status,'applied');
  assert.equal(refresh(sqlite,initial).status,'unchanged');

  // The technician issued the imported order before its payment reached the next export.
  const {state:before,revision}=await loadWorkspace(db,'real',false);
  const o=await editableLegacyOrder(db,active.id,'order.edit');
  Object.assign(o,{status:'issued',issuedAt:issued,updatedAt:issued});
  const t={id:'payment-'+randomUUID(),kind:'payment',direction:'in',orderId:o.id,amount:price,account:'bank',at:issued};
  o.documents={issue:structuredClone({order:o,transactions:[t],settings:before.settings})};
  before.orders.push(o);
  before.transactions.push(t);
  write(before);
  assert.equal(balance(before,'cash'),0);
  assert.equal(balance(before,'bank'),price);
  assert.equal(dueFor(before,o),0);
  const receipt=printMarkup(before,o,'settlement');
  assert.ok(receipt.includes(number)&&receipt.includes(customer));
  const pristine=marker();
  const demo=()=>sqlite.prepare("SELECT * FROM remobile_workspaces WHERE id='demo'").get();
  const previousDemo=demo();
  assert.equal(refresh(sqlite,bytes).status,'rejected');
  sqlite.exec('PRAGMA query_only=ON');
  const preview=replaceSnapshot(sqlite,bytes,expected);
  sqlite.exec('PRAGMA query_only=OFF');
  assert.equal(preview.status,'preview');
  assert.deepEqual(preview.historyStart,{cash:expected.cash-oldEntry.data.signedKopeks,bank:expected.bank-price});
  assert.ok(typeof preview.confirmation==='string'&&preview.confirmation.length>0);
  assert.ok(!JSON.stringify(preview).includes(customer));
  assert.equal(marker(),pristine);
  const apply={...expected,confirmation:preview.confirmation};

  reject('incorrect confirmation',bytes,{...apply,confirmation:'0'.repeat(preview.confirmation.length)});
  reject('missing cash amount',bytes,{bank:expected.bank});
  reject('negative bank amount',bytes,{...expected,bank:-1});
  reject('fractional kopeks',bytes,{...expected,cash:0.1});
  reject('changed cash amount',bytes,{...apply,cash:expected.cash+1});
  reject('changed bank amount',bytes,{...apply,bank:expected.bank-1});
  reject('incomplete snapshot',pack({orders:snapshot.orders,transactions:snapshot.transactions}));
  reject('missing old ledger entry',pack({...snapshot,transactions:[card]}));
  const ledger=(...entries)=>pack({...snapshot,transactions:[oldEntry,...entries]});
  reject('changed document number',ledger(entry('9999',price,posted,'По карте')));
  reject('different branch',ledger(entry(number,price,posted,'По карте','Оплата за заказ','Другой сервис')));
  reject('wrong posting date',ledger(entry(number,price,created,'По карте')));
  reject('different purpose',ledger(entry(number,price,posted,'По карте','Внесение')));
  reject('different amount',ledger(entry(number,price+1,posted,'По карте')));
  reject('different account',ledger(entry(number,price,posted,'Наличными')));
  reject('ambiguous payment',ledger(card,entry(number,price,issued,'По карте')));
  reject('unknown account',ledger(card,entry('0002',123,posted,'Другой способ')));
  reject('partly paid',pack({...snapshot,orders:[order(number,'issued',price,price-1),fresh]}));
  reject('unexpected stock removal',pack({...snapshot,stock:[removed]}));
  reject('stale preview with a different valid snapshot',pack({...snapshot,orders:[closed,order('01235','repair',105076)]}),apply);
  invalidState('extra local order',s=>s.orders.push({...o,id:'another-order',number:'9999'}));
  invalidState('unexpected movement',s=>s.movements.push({stockId:removed.id,quantity:1}));
  invalidState('changed device',s=>s.orders[0].device='Ноутбук');
  invalidState('opening already recorded',s=>s.openingBalances={cash:{amount:0}});
  invalidState('different issue receipt',s=>s.orders[0].documents.issue.transactions[0].amount--);
  invalidState('changed local payment',s=>s.transactions[0].amount--);
  invalidState('unexpected local operation',s=>s.transactions.push({...t,id:'duplicate'}));
  invalidState('changed workspace despite same revision',s=>s.clients[0].name='Другой клиент',apply);
  sqlite.exec("UPDATE remobile_workspaces SET revision=revision+1 WHERE id='real'");
  reject('stale revision',bytes,apply);
  sqlite.exec("UPDATE remobile_workspaces SET revision=revision-1 WHERE id='real'");

  // Prove the write reached SQLite before the simulated failure. Check all three tables after rollback.
  let triggered=false;
  sqlite.function('note_write',()=>{triggered=true;return 1;});
  sqlite.exec(`CREATE TEMP TRIGGER abort_save AFTER UPDATE ON remobile_workspaces WHEN NEW.id='real'
    BEGIN SELECT note_write(); SELECT RAISE(ABORT,'aborted'); END`);
  reject('write failure',bytes,apply);
  sqlite.exec('DROP TRIGGER abort_save');
  assert.ok(triggered);
  sqlite.exec(`CREATE TEMP TRIGGER alter_archive AFTER UPDATE ON remobile_workspaces WHEN NEW.id='real'
    BEGIN UPDATE remobile_legacy SET search_text='changed' WHERE kind='transactions'; END`);
  reject('silent archive corruption',bytes,apply);
  sqlite.exec('DROP TRIGGER alter_archive');
  assert.equal(marker(),pristine);

  const result=replaceSnapshot(sqlite,bytes,apply);
  assert.equal(result.status,'applied');
  assert.equal(result.verified,true);
  assert.equal(result.revision,revision+1);
  assert.ok(!JSON.stringify(result).includes(customer));
  const {state,revision:actual}=await loadWorkspace(db,'real');
  assert.equal(actual,result.revision);
  assert.deepEqual(demo(),previousDemo);
  assert.deepEqual(state.legacyCounts,{orders:2,transactions:2,stock:1});
  assert.equal(state.orders.length,2);
  assert.equal(state.nextOrder,1236);
  const reconciled=state.orders.find(order=>order.id===o.id);
  assert.equal(reconciled.status,'issued');
  assert.equal(reconciled.issuedAt,posted);
  assert.equal(reconciled.documents.issue.order.issuedAt,issued);
  assert.deepEqual(reconciled.documents.issue,o.documents.issue);
  assert.equal(printMarkup(state,reconciled,'settlement'),receipt);
  assert.deepEqual(reconciled.reconciledPaymentIds,[t.id]);
  assert.equal(reconciled.reconciledHistoryId,card.id);
  assert.equal(paid(state,o.id),price);
  assert.equal(dueFor(state,reconciled),0);
  const repair=state.orders.find(order=>order.id===fresh.id);
  assert.equal(repair.status,'repair');
  assert.equal(dueFor(state,repair),fresh.data.agreedKopeks);
  assert.deepEqual(state.stock,before.stock.filter(item=>item.id===keep.id));
  assert.deepEqual(state.clients,before.clients);
  assert.deepEqual(state.settings,before.settings);
  assert.deepEqual(state.activity.slice(3),before.activity);
  assert.deepEqual((await financeHistory(db)).map(entry=>entry.id),[card.id,oldEntry.id]);
  assert.ok(state.transactions.every(tx=>tx.id!==t.id&&tx.kind==='opening'));
  assert.equal(state.transactions.length,2);
  for(const [account,amount] of Object.entries(expected)){
    assert.equal(balance(state,account),amount);
    assert.equal(state.openingBalances[account].amount,amount);
    assert.equal(state.openingBalances[account].transactionId,state.transactions.find(t=>t.account===account).id);
  }
  const final=marker();
  assert.equal(refresh(sqlite,bytes).status,'unchanged');
  reject('repeated confirmation',bytes,apply);
  reject('already replaced');
  assert.equal(marker(),final);
  console.log('Snapshot replacement OK: one issue receipt, one payment, reconciled balances, stock, rollback and replay.');
}finally{db.close();}
