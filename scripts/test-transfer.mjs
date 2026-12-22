import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {createApplication} from '../server/self-host/index.mjs';
import {handleTransfer} from '../server/transfer.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {prepareRows,exportCSV} from '../server/transfer-rows.mjs';
import {chunkSize,groupedClients} from '../public/remobile/transfer-data.js';
import {emptyState,demoState} from '../server/domain.mjs';
import {paid} from '../public/remobile/shared.js';

const db=openDatabase(':memory:'),origin='https://remobile.invalid',username='owner',password=randomUUID();
const sourceDb=openDatabase(':memory:');
const app=createApplication({db,origin,username,hash:passwordHash(password),secret:randomUUID()});
const getState=async mode=>loadWorkspace(db,mode,false);
const req=(url,options={})=>app(new Request(origin+url,options));
async function login(username){
  const res=await req('/api/login',{method:'POST',headers:{origin},body:JSON.stringify({username,password})});
  assert.equal(res.status,200);
  return res.headers.get('set-cookie').split(';')[0];
}
const cookie=await login(username);
const call=(action,kind,{mode='real',user=cookie,source=origin,body,ticket,extra=''}={})=>
  req('/api/transfer/'+action+'?kind='+kind+'&mode='+mode+extra,{
    method:['preview','apply'].includes(action)?'POST':'GET',
    headers:{origin:source,cookie:user,...(ticket?{'x-transfer-id':ticket}:{})},body,
  });
async function preview(kind,body,options={}){
  const response=await call('preview',kind,{body,...options});
  const result=await response.json();
  assert.equal(response.status,200,result.error);
  return result;
}
async function commit(kind,ticket,expected=200){
  const response=await call('apply',kind,{ticket});
  const result=await response.json();
  assert.equal(response.status,expected,result.error);
  return result;
}
try{
  const demo=demoState(),initial=await getState('real');
  for(const mode of ['demo','real&mode=demo','demo&mode=real','']){
    for(const path of ['workspace','backup','transfer/export?kind=clients','reports']){
      const response=await req('/api/'+path+(path.includes('?')?'&':'?')+'mode='+mode,{headers:{cookie,origin}});
      assert.equal(response.status,400,path);
    }
    const body={requestId:randomUUID(),revision:0,command:{type:'finance.deposit',payload:{account:'cash',amount:100}}};
    const request=await req('/api/workspace?mode='+mode,{method:'POST',headers:{cookie,origin},body:JSON.stringify(body)});
    assert.equal(request.status,400);
    assert.match((await request.json()).error,/Обновите страницу/);
  }
  assert.deepEqual(await getState('real'),initial);
  await assert.rejects(getState('demo'),/Неизвестная база/);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM remobile_workspaces").get().n,1);
  // Round-trip via a second disposable database, never a production training mode.
  sourceDb.sqlite.prepare('INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES (?,?,?,?)')
    .run('real',0,JSON.stringify(demo),new Date().toISOString());
  const sample=async (action,kind,body)=>handleTransfer({db:sourceDb,mode:'real',actor:username,
    request:new Request(origin+'/api/transfer/'+action+'?kind='+kind+'&mode=real',{method:body?'POST':'GET',body})});
  const source='Имя;Телефон\nИмпорт;+7 000 111-22-33';
  assert.equal((await call('export','clients',{user:''})).status,401);
  assert.equal((await call('preview','clients',{source:'https://other.invalid',body:source})).status,403);
  for(const role of ['manager','technician','admin']){
    const response=await req('/api/staff',{method:'POST',headers:{cookie,origin},
      body:JSON.stringify({action:'create',username:role,name:'Тест '+role,password,role})});
    assert.equal(response.status,200);
    const user=await login(role);
    for(const action of ['preview','export','template']){
      const result=await call(action,'clients',{user,...(action==='preview'?{body:source}:{})});
      assert.equal(result.status,role==='admin'?200:403,role+' '+action);
    }
    const {ticket}=await preview('clients',source);
    assert.equal((await call('apply','clients',{ticket,user})).status,role==='admin'?409:403);
  }
  assert.equal((await call('preview','toString',{body:source})).status,400);
  assert.equal((await call('export','clients',{mode:'other'})).status,400);
  for(const kind of ['clients','orders','stock','catalog']){
    const memory=exportCSV(kind,demo);
    assert.equal(memory.csv.charCodeAt(0),0xFEFF);
    const direct=prepareRows(kind,demo,memory.csv,new Date().toISOString());
    assert.deepEqual([direct.summary.errors,direct.summary.duplicates,direct.summary.inserted],[0,memory.count,0]);
    const template=await call('template',kind);
    assert.equal(template.status,200);
    assert.equal((await template.text()).trim().split('\n').length,1);
    const output=await sample('export',kind);
    assert.equal(output.headers.get('Cache-Control'),'no-store');
    assert.match(output.headers.get('Content-Disposition'),/attachment/);
    const csv=await output.text();
    const count=Number(output.headers.get('X-Transfer-Count'));
    assert(count>0);
    const duplicates=await (await sample('preview',kind,csv)).json();
    assert.deepEqual([duplicates.errors,duplicates.duplicates,duplicates.inserted,duplicates.ticket],[0,count,0,undefined]);
    const before=await getState('real');
    const pending=await preview(kind,csv);
    assert.equal(pending.inserted,count);
    assert.deepEqual(await getState('real'),before);
    assert.equal((await call('apply',kind,{mode:'demo',ticket:pending.ticket})).status,400);
    assert.equal((await call('apply',kind==='orders'?'clients':'orders',{ticket:pending.ticket})).status,409);
    const result=await commit(kind,pending.ticket);
    assert.equal(result.revision,before.revision+1);
    assert.equal(result.inserted,count);
    await commit(kind,pending.ticket,409);
    const check=await preview(kind,csv);
    assert.deepEqual([check.errors,check.inserted,check.duplicates],[0,0,count]);
    const again=await preview(kind,await (await call('export',kind)).text());
    assert.deepEqual([again.errors,again.inserted,again.duplicates],[0,0,count]);
  }
  const {state}=await getState('real');
  assert.equal(state.transactions.length,0);
  assert.equal(state.purchases.length,0);
  assert.equal(state.movements.length,demo.stock.length);
  assert.equal(groupedClients(state).length,8);
  assert.equal(state.nextOrder,demo.nextOrder);
  for(const o of state.orders){
    const original=demo.orders.find(d=>String(d.number)===o.number);
    assert.equal(paid(state,o.id),paid(demo,original.id));
    assert.deepEqual(o.parts,[]);
  }
  state.orders[0].unlockCode='synthetic-field-must-not-leak';
  assert(!exportCSV('orders',state).csv.includes('synthetic-field-must-not-leak'));
  const invalidFiles=['name;name\nA;B','unknown\nvalue','name;phone\n"A;B','name;phone\n"A"b;c','name;phone\n','',
    Buffer.from([255,254,1]),Buffer.alloc(chunkSize+1,65)];
  for(const body of invalidFiles){
    const result=await call('preview','clients',{body});
    assert([400,413].includes(result.status));
    assert.equal((await result.json()).ticket,undefined);
  }
  for(const label of ['В работе','В ремонте','repair']){
    const result=await preview('orders','number;customer;createdAt;total;status\nR-432109;Test;01.02.2025;10;'+label);
    assert.deepEqual([result.errors,result.inserted],[0,1],label);
  }
  for(const [kind,csv] of [
    ['clients','Имя;Телефон\nА;88811110000\nБ;78811110000'],
    ['clients','Имя;Телефон\nА;88811110000\nБ;abc'],
    ['clients','name;externalId;phone\nA;123;77700000000\nA;123;77700000001'],
    ['clients','name;phone\nA;'],
    ['clients','name;phone\nA;B;C'],
    ['stock','sku;name;quantity;unitCost;saleKopeks\np1;Test;-1;1;2'],
    ['stock','sku;name;quantity;unitCost;saleKopeks\np1;Test;1;12,000;2'],
    ['catalog','supplier;sku;name;price;stock\nTest;x;Test;10;'],
    ['orders','number;customer;createdAt;total\n1;Test;31.02.2025;10'],
    ['orders','number;customer;createdAt;total;status\n1;Test;01.02.2025;10;oops'],
    ['orders','number;customer;createdAt;total;paid\n1;Test;01.02.2025;10;11'],
    ['orders','number;customer;createdAt;total\n<script>;Test;01.02.2025;1'],
  ]){
    const result=await preview(kind,csv);
    assert.equal(result.errors,1,csv);
    assert.equal(result.ticket,undefined);
  }
  const mixed='Имя;Телефон\n"=Формула; ""А""\nБ";+7 888 000-00-00\n"=Формула; ""А""\nБ";8 888 000 00 00\nОлег;8881000001';
  const review=await preview('clients',mixed);
  assert.deepEqual([review.errors,review.duplicates,review.inserted,review.issues[0].line],[0,1,2,4]);
  await commit('clients',review.ticket);
  const output=await (await call('export','clients')).text();
  assert(output.includes("'=Формула"));
  assert(output.includes("'+7 888 000-00-00"));
  assert.equal((await preview('clients',output)).errors,0);
  assert.equal((await preview('clients','name,phone\nОлег,8881000001')).duplicates,1);
  assert.equal((await preview('clients','name\tphone\nОлег\t8881000001')).duplicates,1);
  const stale=await preview('clients',source);
  db.sqlite.exec("UPDATE remobile_workspaces SET revision=revision+1 WHERE id='real'");
  await commit('clients',stale.ticket,409);
  const race=await preview('clients',source);
  db.sqlite.exec("INSERT INTO remobile_imports(id,kind,expected,completed,created_at) VALUES ('test-orders','orders',1,1,'2026-01-01')");
  const legacy={id:'ls-1',number:'ЛС-1',customer:'История',createdAt:'2026-01-01T10:00:00Z',legacy:true,phone:'',status:'new',parts:[],paidKopeks:0};
  db.sqlite.prepare("INSERT INTO remobile_legacy(id,run_id,kind,location,external_id,sort_at,search_text,data) VALUES ('ls-1','test-orders','orders','','1','','',?)").run(JSON.stringify(legacy));
  await commit('clients',race.ticket,409);
  const archiveCheck=await preview('orders',await (await call('export','orders')).text());
  assert.equal(archiveCheck.duplicates,state.orders.length+1);
  assert.equal((await getState('real')).state.orders.length,state.orders.length);
  const split=Buffer.from(source);
  const first=await preview('clients',split.subarray(0,3),{extra:'&more=1'});
  const tail=await preview('clients',split.subarray(3),{ticket:first.ticket,extra:'&offset=3'});
  assert.equal(tail.inserted,1);
  const before=await getState('real');
  const denied=await handleTransfer({db,mode:'real',actor:username,beforeCommit(){throw new Error('test rollback');},
    request:new Request(origin+'/api/transfer/apply?kind=clients',{method:'POST',headers:{'x-transfer-id':tail.ticket}})});
  assert.equal(denied.status,500);
  assert.deepEqual(await getState('real'),before);
  const custom='number;customer;createdAt;status;total;paid;refundedAfterIssue;issuedAt\nR-1;Тест;10.01.2026;Выдан;122,50;100;22,50;11.01.2026';
  const check=await preview('orders',custom);
  await commit('orders',check.ticket);
  const issued=(await getState('real')).state.orders.find(o=>o.number==='R-1');
  assert.equal(issued.paymentDeferred,false);
  assert.equal(issued.agreedKopeks,12250);
  assert.equal((await preview('orders',custom)).duplicates,1);
  // A quoted CSV value may still be inferred as a number, date or boolean.
  // Leave money numeric and protect only text identifiers that need it.
  for(const sku of ['000012','12E04','1234567890123456789012','15-03','2.3','TRUE',"'0012"]){
    const sample={...emptyState(),stock:[{id:'000001',name:'Деталь',quantity:1,unitCost:105,saleKopeks:1599,sku}]};
    const exported=exportCSV('stock',sample).csv;
    assert(exported.includes('"\'000001"'));
    assert(exported.includes('"'+("'"+sku)+'"'));
    assert(exported.includes('"1,05";"15,99"'));
    const read=prepareRows('stock',emptyState(),exported,new Date().toISOString());
    assert.equal(read.added[0].sku,sku);
    assert.equal(read.added[0].externalId,'000001');
  }
  const parser=csv=>prepareRows('clients',emptyState(),csv,new Date().toISOString());
  assert.equal(parser('externalId;name\n1;Тёзка\n2;Тёзка').summary.inserted,2);
  assert.throws(()=>parser('externalId;name\n'+Array.from({length:30001},(_,i)=>i+';A').join('\n')),/30 000/);
  console.log('Transfer OK: access, four round trips, duplicates, validation, Unicode chunks, revision and archive conflicts, transaction rollback.');
}finally{sourceDb.close();db.close();}
