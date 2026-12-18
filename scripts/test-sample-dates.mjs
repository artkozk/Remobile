import assert from 'node:assert/strict';
import {previewData} from './preview-data.mjs';
import {executeCommand} from '../server/domain.mjs';
import {ACTIVE,WORKING,balance} from '../public/remobile/shared.js';
import {periodFor,reportDay,summarizePeriods} from '../public/remobile/report-data.js';
import {matchingParts,modelCatalog} from '../public/remobile/repair-flow.js';

const snapshots=[
  ['2026-12-18T10:00:00Z','2026-12-18','2026-12-17'],
  ['2026-01-31T20:59:59.999Z','2026-01-31','2026-01-30'],
  ['2026-01-31T21:00:00.000Z','2026-02-01','2026-01-31'],
  ['2026-02-01T21:00:00.000Z','2026-02-02','2026-02-01'],
  ['2024-02-29T21:00:00.000Z','2024-03-01','2024-02-29'],
  ['2026-12-31T21:00:00.000Z','2027-01-01','2026-12-31'],
];
const stats=(state,range,now)=>{
  const t=summarizePeriods(state,[],periodFor(range,'','',now)).totals;
  return [t.received,t.issued,t.unrepaired,t.sales,t.saleValue,t.cashIn,t.cashOut];
};
const all=[25,1,2,1,440000,590000,0],saleOnly=[0,0,0,1,440000,440000,0];
const previous=[25,1,2,0,0,150000,0],none=[0,0,0,0,0,0,0];
const byTime=(a,b)=>Date.parse(a)<=Date.parse(b);
const overdue=(state,date)=>state.orders.filter(o=>ACTIVE.includes(o.status)&&o.dueAt&&o.dueAt<date).map(o=>o.number);

for(const [now,date,yesterday] of snapshots){
  const s=previewData(Date.parse(now));
  assert.equal(reportDay(now),date);
  assert.deepEqual(s.orders.map(o=>o.number),Array.from({length:25},(_,i)=>12560-i));
  assert.equal(s.orders.filter(o=>WORKING.includes(o.status)).length,20);
  assert.deepEqual(overdue(s,date),[12560,12544]);
  for(const [i,o] of s.orders.entries()){
    assert.equal(reportDay(o.createdAt),yesterday);
    assert.ok(o.dueAt>=reportDay(o.createdAt),'Deadline precedes intake for '+o.number);
    assert.ok(byTime(o.createdAt,o.updatedAt)&&byTime(o.updatedAt,now));
    if(i)assert.ok(byTime(o.updatedAt,s.orders[i-1].createdAt));
    if(o.issuedAt)assert.ok(byTime(o.createdAt,o.readyAt)&&byTime(o.readyAt,o.issuedAt)&&byTime(o.issuedAt,now));
    for(const entry of s.activity.filter(a=>a.entityId===o.id))assert.ok(byTime(o.createdAt,entry.at));
  }
  for(const entries of [s.activity,s.transactions,s.movements]){
    for(const [index,entry] of entries.entries()){
      assert.ok(byTime(entry.at,now));
      if(index)assert.ok(byTime(entry.at,entries[index-1].at));
    }
  }
  for(const purchase of s.purchases){
    assert.equal(reportDay(purchase.createdAt),yesterday);
    if(purchase.eta)assert.ok(purchase.eta>date);
    for(const line of purchase.lines){
      const o=s.orders.find(order=>order.id===line.orderId);
      assert.ok(byTime(o.createdAt,purchase.createdAt));
    }
  }
  const screen=s.orders[0],deposit=s.transactions.find(t=>t.orderId===screen.id);
  assert.equal(deposit.at,screen.createdAt);
  assert.equal(deposit.amount,150000);
  const receipt=s.movements.find(m=>m.sku==='TEST-001'&&m.delta>0);
  assert.ok(byTime(receipt.at,screen.createdAt));
  assert.equal(reportDay(s.sales[0].at),date);
  assert.equal(balance(s,'cash'),590000);
  const first=date.endsWith('-01');
  assert.deepEqual(stats(s,'today',now),saleOnly);
  assert.deepEqual(stats(s,'month',now),first?saleOnly:all);
  assert.deepEqual(stats(s,'lastMonth',now),first?previous:none);
  assert.deepEqual(stats(s,'all',now),all);
}
console.log('Sample dates: 6 Moscow instants, 25 orders, 20 working, two overdue, consistent receipts, bookings, activity, sales and monthly totals.');

// Edit through the normal command on a detached synthetic workspace. The
// preview must never override a stored deadline each time it is rendered.
const now='2026-12-18T10:00:00Z',s=previewData(now),order=s.orders[0];
const {stock,offers}=matchingParts(s,order,'display');
assert.equal(stock[0].sku,'TEST-001');
assert.equal(s.stock.length,30);
assert.deepEqual(offers.map(o=>[o.sku,o.stock]),[['TRAIN-13PM-S',2],['TRAIN-13PM-H',0]]);
assert.ok(offers.every(o=>o.source==='manual'&&o.supplier.includes('Учебный')&&!o.productUrl&&!o.supplierId));
for(const config of [{},{order}]){
  const html=modelCatalog(s,order.device,'',{...config,component:'display'});
  const rows=html.match(/<tr [^>]*class="quote-row[^>]*>.*?<\/tr>/gs)||[];
  assert.ok(rows[0]?.includes('TEST-001'));
  const available=rows.find(row=>row.includes('TRAIN-13PM-S'));
  const empty=rows.find(row=>row.includes('TRAIN-13PM-H'));
  assert.ok(available?.includes('Из файла')&&!available.includes('disabled'));
  assert.ok(empty?.includes('Недоступно')&&empty.includes('disabled'));
}
console.log('Two synthetic file offers checked in the price list and order 12560. TEST-001 remains first.');
const edit=(state,fields)=>executeCommand(state,{type:'order.edit',payload:{orderId:order.id,...fields}},'test',now).state;
const saved=edit(s,{dueAt:'2026-12-19'});
assert.equal(saved.orders[0].createdAt,order.createdAt);
assert.equal(saved.orders[0].dueAt,'2026-12-19');
assert.deepEqual(overdue(saved,reportDay(now)),[12544]);
const unchanged=edit(saved,{fault:'Проверить дисплей'});
assert.equal(unchanged.orders[0].dueAt,'2026-12-19');
assert.equal(edit(saved,{dueAt:''}).orders[0].dueAt,'');
assert.throws(()=>edit(saved,{dueAt:'2026-02-29'}),/дату готовности/);
assert.equal(order.dueAt,'2026-12-17');
console.log('Deadline edit, unrelated field update, clear and invalid calendar day checked.');
