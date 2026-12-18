// Synthetic launch and failure checks. No sockets, file imports or production database.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {importBatch,readLegacy,readLegacyTransactions} from '../server/legacy.mjs';
import {handleTransfer} from '../server/transfer.mjs';
import {prepareRows,exportCSV} from '../server/transfer-rows.mjs';
import {chunkSize} from '../public/remobile/transfer-data.js';
import {balance,paid,dueFor} from '../public/remobile/shared.js';

const actor='Учебный оператор',mode='real',context={actor,mode};
const at='2026-03-20T13:00:00+03:00';
const load=db=>loadWorkspace(db,mode);
const send=(db,revision,type,payload,requestId=randomUUID())=>mutateWorkspace(db,mode,{revision,requestId,command:{type,payload}},actor);
const makeOrder=i=>({id:'ls-order-'+i,number:String(1001+i),legacy:true,createdAt:at,status:'issued',customer:'Учебный '+i,
  device:'Тестовая модель',parts:[],notes:[],laborKopeks:650025,agreedKopeks:650025,paidKopeks:650025,priceConfirmed:true});
const transaction=i=>({id:'ls-operation-'+i,at,category:'История',signedKopeks:i%2?10000:-5000});
const stock=i=>({id:'ls-item-'+i,sku:'TEST-'+i,name:'Деталь '+i,quantity:3,unitCost:200050,saleKopeks:400090});
function dataset(kind,make,n){
  const records=Array.from({length:n},(_,i)=>{
    const data=make(i);
    return {id:data.id,sortAt:at,searchText:data.number||data.sku||data.id,data};
  });
  return {kind,expected:n,runId:'synthetic-run-'+kind,records};
}
const bundle=(orders=1,transactions=1,items=1)=>({format:'remobile-livesklad-v1',datasets:[
  dataset('orders',makeOrder,orders),dataset('transactions',transaction,transactions),dataset('stock',stock,items),
]});
const encode=input=>Buffer.from(JSON.stringify(input));
async function preview(db,input){
  const bytes=Buffer.isBuffer(input)?input:encode(input);
  let result;
  for(let offset=0;offset<bytes.length;offset+=480000){
    const chunk=bytes.subarray(offset,offset+480000);
    result=await importBatch(db,{phase:'preview',offset,ticket:result?.ticket,chunk:chunk.toString('base64'),
      more:offset+chunk.length<bytes.length},context);
  }
  return result;
}
const apply=(db,{ticket},extra={})=>importBatch(db,{phase:'apply',ticket},{...context,...extra});
const rows=db=>['remobile_legacy','remobile_imports'].map(table=>db.sqlite.prepare('SELECT COUNT(*) AS n FROM '+table).get().n);

async function rejectionChecks(db){
  const before=await load(db),small=bundle(),order=small.datasets[0].records[0].data;
  for(const [changes,pattern] of [
    [{paidKopeks:undefined},/явный 0/],[{paidKopeks:650026},/превышает/],[{paidKopeks:-1},/оплату/],
    [{issuedAt:'2026-03-20T09:59:59Z'},/раньше/],[{status:'new',issuedAt:at},/статус/],
    [{cancelledAt:at},/статус/],[{createdAt:'2026-02-31T12:00:00Z'},/дату/],
    [{priceConfirmed:false,agreedKopeks:null},/итоговая/],[{refundedAfterIssue:1},/превышает/],
    [{parts:[{saleKopeks:100,quantity:1,status:'reserved'}]},/Резервы/],[{id:'does-not-match'},/Идентификаторы/],
  ]){
    const copy=structuredClone(small);
    Object.assign(copy.datasets[0].records[0].data,changes);
    await assert.rejects(preview(db,copy),pattern);
  }
  const invalid=bundle(4,4,4);
  invalid.datasets.at(-1).records.at(-1).data.unitCost=-1;
  await assert.rejects(preview(db,invalid),/Склад, запись 4/);
  const duplicate=bundle(2);
  duplicate.datasets[0].records[1].data.number=order.number;
  await assert.rejects(preview(db,duplicate),/Сверьте номер/);
  const badCount=bundle();
  badCount.datasets[2].expected++;
  await assert.rejects(preview(db,badCount),/число строк/);
  await assert.rejects(importBatch(db,{...small.datasets[0],complete:true},context),/заново/);
  await assert.rejects(preview(db,Buffer.from([0xff,0xff])),/UTF-8/);
  await assert.rejects(importBatch(db,{phase:'preview',chunk:'YQ==',offset:1,more:false},context),/последовательность/);
  const reviewed=await preview(db,small);
  await assert.rejects(apply(db,reviewed,{actor:'Другой оператор'}),/заново/);
  await assert.rejects(apply(db,reviewed,{mode:'demo'}),/рабочей/);
  await importBatch(db,{phase:'cancel',ticket:reviewed.ticket},context);
  await assert.rejects(apply(db,reviewed),/заново/);
  await assert.rejects(apply(db,await preview(db,small),{beforeCommit(){throw Error('test login expired');}}),/expired/);
  assert.deepEqual(await load(db),before);
  assert.deepEqual(rows(db),[0,0]);

  // Force a late SQLite failure after the first two sections have been written.
  db.sqlite.exec("CREATE TEMP TRIGGER fail_archive BEFORE INSERT ON remobile_legacy WHEN NEW.kind='stock' BEGIN SELECT RAISE(ABORT,'test rollback'); END");
  const failed=await preview(db,small);
  await assert.rejects(apply(db,failed),/test rollback/);
  db.sqlite.exec('DROP TRIGGER fail_archive');
  assert.deepEqual(await load(db),before);
  assert.deepEqual(rows(db),[0,0]);
  await assert.rejects(apply(db,failed),/заново/);

  const changed=await preview(db,small);
  await send(db,before.revision,'order.create',{customer:'Учебный заказ',device:'Телефон',fault:'Тест'});
  const live=await load(db);
  assert.equal(live.state.orders[0].number,1001);
  await assert.rejects(apply(db,changed),/Сверьте номер|База изменилась/);
  await assert.rejects(preview(db,small),/Сверьте номер/);
  order.number='2002';
  await assert.rejects(apply(db,await preview(db,small),{actor:'ignored'}),/заново/);
  const stale=await preview(db,small);
  await send(db,live.revision,'order.note',{orderId:live.state.orders[0].id,text:'Изменение базы'});
  const latest=await load(db);
  await assert.rejects(apply(db,stale),/База изменилась/);
  assert.deepEqual(await load(db),latest);
  assert.deepEqual(rows(db),[0,0]);
}

async function volumeChecks(db){
  const fresh=await load(db),large=bundle(3000,15000,200);
  const orders=large.datasets[0].records.map(r=>r.data);
  Object.assign(orders[0],{status:'ready',paidKopeks:150000});
  Object.assign(orders[1],{paidKopeks:650000,paymentDeferred:false});
  Object.assign(orders[2],{priceConfirmed:false,agreedKopeks:null,laborKopeks:0,paidKopeks:125,status:'new'});
  Object.assign(orders[3],{priceConfirmed:false,agreedKopeks:null,laborKopeks:0,paidKopeks:'',status:'new'});
  Object.assign(orders[4],{paidKopeks:650000,refundedAfterIssue:25,issuedAt:at});
  const bytes=encode(large),start=performance.now();
  const review=await preview(db,bytes);
  assert.deepEqual(review.summary.map(s=>s.inserted),[3000,15000,200]);
  assert.deepEqual(await load(db),fresh);
  assert.deepEqual(rows(db),[0,0]);
  const checked=performance.now();
  assert((await apply(db,review)).completed);
  const saved=performance.now();
  await assert.rejects(apply(db,review),/заново/);
  const {revision,state}=await load(db);
  assert.equal(revision,fresh.revision+1);
  assert.equal(state.nextOrder,4001);
  assert.equal(state.activity[0].actor,actor);
  assert.deepEqual(rows(db),[18200,3]);
  assert.equal(state.orders.length,3000);
  assert.equal(state.stock.length,200);
  assert.equal(state.stock.reduce((sum,row)=>sum+row.quantity,0),600);
  assert.equal(state.transactions.length,0);
  assert.equal((await readLegacyTransactions(db)).length,15000);
  assert.equal((await readLegacy(db,{kind:'orders',q:'1001'})).total,1);
  const order=i=>state.orders.find(o=>o.id===orders[i].id);
  assert.equal(paid(state,order(0).id),150000);
  assert.equal(dueFor(state,order(0)),500025);
  assert.equal(order(1).paymentDeferred,true);
  assert.equal(dueFor(state,order(1)),25);
  assert.equal(paid(state,order(2).id),125);
  assert.equal(paid(state,order(3).id),0);
  assert.equal(order(4).paymentDeferred,false);
  assert.equal(dueFor(state,order(4)),0);
  const reflected=prepareRows('orders',state,exportCSV('orders',state).csv,at);
  assert.deepEqual([reflected.summary.duplicates,reflected.summary.errors,reflected.added.length],[3000,0,0]);

  const payment={orderId:order(1).id,amount:25,account:'bank'};
  await assert.rejects(send(db,revision,'order.payment',{...payment,amount:26}),/превышает/);
  await assert.rejects(send(db,revision,'order.payment',{...payment,orderId:order(4).id}));
  const requestId=randomUUID();
  const cleared=await send(db,revision,'order.payment',payment,requestId);
  assert.equal(balance(cleared.state,'bank'),25);
  assert.equal(cleared.state.orders.find(o=>o.id===payment.orderId).paymentDeferred,false);
  assert((await send(db,revision,'order.payment',payment,requestId)).replayed);
  await assert.rejects(send(db,cleared.revision,'order.payment',payment),/закрыт/);
  const issue={orderId:order(0).id,expectedStatus:'ready',expectedDueKopeks:500025,paymentMethod:'cash',payments:[{account:'cash',amount:500025}]};
  const settled=await send(db,cleared.revision,'order.issue',issue);
  assert.equal(balance(settled.state,'cash'),500025);
  assert.equal(paid(settled.state,issue.orderId),650025);
  const replay=await preview(db,bytes);
  assert.equal(replay.ticket,undefined);
  assert.deepEqual(replay.summary.map(s=>s.duplicates),[3000,15000,200]);
  const newData=structuredClone(large.datasets[2]);
  newData.records[0].data.quantity++;
  await assert.rejects(preview(db,{format:large.format,datasets:[newData]}),/отличается/);
  newData.runId+='-new';
  await assert.rejects(preview(db,{format:large.format,datasets:[newData]}),/другом архиве/);
  const after=await load(db);
  assert.deepEqual(after.state,settled.state);
  assert.equal(after.revision,settled.revision);
  const created=await send(db,after.revision,'order.create',{customer:'Новый заказ'});
  assert.equal(created.state.orders.filter(row=>Number(row.number)===4001).length,1);
  console.log('Archive: 3000 orders, 15000 transactions, 200 stock items, '+bytes.length+' bytes in '+Math.ceil(bytes.length/480000)+
    ' requests. Preview '+Math.round(checked-start)+' ms, commit '+Math.round(saved-checked)+' ms.');
}

async function csvChecks(db){
  const fresh=await load(db);
  const known='number;customer;createdAt;status;total;paid\n0001;Учебный;20.03.2026;Выдан;50,00;';
  const check=csv=>prepareRows('orders',fresh.state,csv,at);
  for(const csv of [known,known.replace(';paid','').slice(0,-1)]){
    assert.match(check(csv).summary.issues[0].message,/явный 0/);
  }
  assert.equal(check(known+'0').added[0].paymentDeferred,true);
  const pending=known.replace('Выдан;50,00','Новый;Не согласована');
  assert.equal(check(pending).added[0].importedPaidKopeks,0);
  assert.equal(check(pending+'15').added[0].importedPaidKopeks,1500);

  const call=(path,body,ticket)=>handleTransfer({db,mode,actor,request:new Request('https://remobile.invalid/api/transfer/'+path,{
    method:'POST',headers:ticket?{'x-transfer-id':ticket}:{},body,
  })});
  const csvPreview=async csv=>{
    const bytes=Buffer.from(csv);
    let response;
    for(let offset=0;offset<bytes.length;offset+=chunkSize){
      const chunk=bytes.subarray(offset,offset+chunkSize);
      const more=Number(offset+chunk.length<bytes.length);
      const result=await call('preview?kind=clients&offset='+offset+'&more='+more,chunk,response?.ticket);
      assert.equal(result.status,200);
      response=await result.json();
    }
    return response;
  };
  const clients=Array.from({length:30000},(_,i)=>'TEST-'+i+';Проверка '+i+';+7000'+String(i).padStart(7,'0'));
  const csv='externalId;name;phone\n'+clients.join('\n');
  const error=await csvPreview(csv.replace(clients.at(-1),';Без телефона;'));
  assert.equal(error.errors,1);
  assert.equal(error.issues[0].line,30001);
  assert.equal(error.ticket,undefined);
  assert.deepEqual(await load(db),fresh);
  const valid=await csvPreview(csv);
  assert.equal(valid.inserted,30000);
  assert.equal((await call('apply?kind=clients',undefined,valid.ticket)).status,200);
  assert.equal((await call('apply?kind=clients',undefined,valid.ticket)).status,409);
  const after=await load(db);
  assert.equal(after.state.clients.length,30000);
  assert.equal(after.revision,fresh.revision+1);
  const repeated=await csvPreview(exportCSV('clients',after.state).csv);
  assert.deepEqual([repeated.duplicates,repeated.errors,repeated.ticket],[30000,0,undefined]);
  assert.deepEqual(await load(db),after);
  console.log('CSV: 30000 clients, last row failure, explicit payment on issue, advances, full export and repeat OK.');
}

for(const run of [rejectionChecks,volumeChecks,csvChecks]){
  const db=openDatabase(':memory:');
  try{await run(db);}finally{db.close();}
}
console.log('Archive OK: cancellation, late rollback, identities, access, stale revisions, cash, debt settlement and retries.');
