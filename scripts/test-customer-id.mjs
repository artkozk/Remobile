import assert from 'node:assert/strict';
import {randomUUID,scryptSync} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../server/self-host/database.mjs';
import {emptyState} from '../server/domain.mjs';
import {createCustomerApi} from '../server/portal/customer.mjs';
import {identifiersFor} from '../server/portal/customer-identifiers.mjs';
import {digest,transaction} from '../server/portal/customer-store.mjs';

// In-memory SQLite and Web Requests only. No listener, browser, .env, files or live credentials.
const db=openDatabase(':memory:'),sqlite=new DatabaseSync(':memory:');
const origin='https://cabinet.invalid',office='https://office.invalid';
const manager={id:randomUUID(),role:'manager',scope:'all'};
const oldLogin='12345678',oldPassword=randomUUID(),legacyAccount=randomUUID();
const actorPassword=randomUUID(),firstPassword=randomUUID(),secondPassword=randomUUID();
const state=emptyState();
const add=(customer,phone)=>{
  const order={id:randomUUID(),number:state.nextOrder++,createdAt:new Date().toISOString(),customer,phone,
    device:randomUUID(),parts:[],workLines:[],notes:[],status:'new',priceConfirmed:false};
  state.orders.push(order);
  return order;
};
const phone='+7 (000) 000-41-26';
const first=add(' Алёна   Тестова ',phone),repeat=add('алена тестова','8 000 000-41-26');
const third=add('АЛЕНА ТЕСТОВА','0000004126'),differentName=add('Другой Тест',phone);
const differentPhone=add(first.customer,'8 (000) 000-41-27');
const noPhone=add('Проверка',''),againNoPhone=add('Проверка','');
const local=add('Проверка','1234567'),againLocal=add('Проверка','1234567');
const noName=add('',phone),againNoName=add('',phone);
const older=add('Архивный тест','+7 (000) 000-41-28'),foreign=add('Проверка клиента','+7 (000) 000-41-29');
const unknown=add('Без имени',phone),againUnknown=add('Без имени',phone);
const save=()=>db.sqlite.prepare(`INSERT INTO remobile_workspaces(id,data,updated_at) VALUES ('real',?,?)
   ON CONFLICT(id) DO UPDATE SET data=excluded.data,revision=revision+1`).run(JSON.stringify(state),new Date().toISOString());
const identity=o=>digest(JSON.stringify([o.id,o.number,o.createdAt,o.customer,o.phone||'']));
const numbers=()=>sqlite.prepare('SELECT count(*) n FROM customer_identifiers').get().n;
const ownerOf=id=>sqlite.prepare('SELECT account_id FROM customer_identifiers WHERE customer_id=?').get(id)?.account_id;
const counts=()=>['customer_accounts','customer_links','customer_invites','customer_sessions'].map(
  table=>sqlite.prepare('SELECT count(*) n FROM '+table).get().n);
const ids=profile=>profile.devices.flatMap(d=>d.orders.map(o=>o.number)).sort();
let api;
function request(url,body,cookie='',source=new URL(url).origin){
  return new Request(url,{headers:{origin:source,'content-type':'application/json',cookie},
    method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});
}
async function staff(path,body,status=200,actor=manager,verify){
  const res=await api.staff(request(office+'/api/portal/'+path,body),actor,verify);
  assert.equal(res.status,status);
  assert.equal(res.headers.get('cache-control'),'no-store');
  const data=await res.json();
  if(status!==200)assert.deepEqual(Object.keys(data),['error']);
  return data;
}
const current=order=>staff('order?orderId='+order.id);
const print=order=>staff('ensure-id',{orderId:order.id});
async function change(action,order,status=200){
  return staff(action,{orderId:order.id,revision:(await current(order)).revision},status);
}
const invite=order=>change('invite',order);
const revoke=order=>change('revoke',order);
let index=0;
async function site(path,body,cookie='',status=200,ip='192.0.2.'+(++index)){
  const res=await api.handle(request(origin+'/api/customer/'+path,body,cookie),ip);
  if(status)assert.equal(res.status,status);
  const data=await res.json();
  const encoded=JSON.stringify(data);
  assert.ok(![firstPassword,secondPassword,oldPassword,actorPassword,phone,'password_hash','identityDigest','identity_key']
    .some(key=>encoded.includes(key)));
  if(res.status!==200){
    assert.deepEqual(Object.keys(data),['error']);
    assert.ok(!res.headers.has('set-cookie'));
  }
  return {data,status:res.status,cookie:(res.headers.get('set-cookie')||'').split(';')[0]};
}
const login=(login,password,status=200)=>site('login',{login,password},'',status);
const claim=(cookie,code,status=200)=>site('claim',{code},cookie,status);
const session=async cookie=>(await site('session',undefined,cookie)).data;
const activate=(customerId,code,password=firstPassword,status=200)=>site('activate',{customerId,code,password,consent:true},'',status);

try{
  save();
  const before=db.sqlite.prepare('SELECT total_changes() n').get().n;
  // Simulate restoration of the previous release, including a real-format
  // password hash, an eight-digit login and one explicitly linked repair.
  sqlite.exec(`CREATE TABLE customer_accounts (id TEXT PRIMARY KEY, login TEXT NOT NULL, login_key TEXT UNIQUE,
       password_hash TEXT NOT NULL, created_at INTEGER NOT NULL,consent_at TEXT NOT NULL);
    CREATE TABLE customer_links (order_id TEXT PRIMARY KEY,identity_digest TEXT NOT NULL,
       account_id TEXT NOT NULL REFERENCES customer_accounts(id),linked_at INTEGER NOT NULL,
       issued_by TEXT NOT NULL,archive_works TEXT,archive_parts TEXT);`);
  const salt=Buffer.alloc(16,7);
  const hash=scryptSync(oldPassword,salt,32,{N:32768,r:8,p:3,maxmem:48*1024*1024});
  sqlite.prepare('INSERT INTO customer_accounts VALUES (?,?,?,?,?,?)')
    .run(legacyAccount,oldLogin,oldLogin,['scrypt-v1',salt.toString('hex'),hash.toString('hex')].join(':'),Date.now(),new Date().toISOString());
  sqlite.prepare('INSERT INTO customer_links(order_id,identity_digest,account_id,linked_at,issued_by) VALUES (?,?,?,?,?)')
    .run(older.id,identity(older),legacyAccount,Date.now(),manager.id);
  api=createCustomerApi({db,sqlite,origin});
  assert.equal(numbers(),0);
  assert.ok(!Object.hasOwn(await current(first),'customerId'));
  for(const actor of [null,{...manager,enabled:false},{...manager,role:'technician'},{...manager,scope:'own'}]){
    await staff('ensure-id',{orderId:first.id},403,actor);
  }
  await staff('ensure-id?mode=demo',{orderId:first.id},403);
  await staff('ensure-id',{orderId:first.id,customerId:oldLogin},400);
  await staff('ensure-id',{orderId:randomUUID()},404);
  await staff('ensure-id',{orderId:first.id},401,manager,()=>{throw Error();});
  assert.equal(numbers(),0);
  const printed=await Promise.all([print(first),print(first),print(repeat),print(third)]);
  const id=printed[0].customerId;
  assert.ok(/^[1-9]\d{7}$/.test(id)&&id!==oldLogin);
  assert.ok(printed.every(p=>p.customerId===id));
  assert.deepEqual(Object.keys(printed[0]).sort(),['customerId','identityDigest']);
  assert.ok(printed[0].identityDigest===identity(first));
  assert.ok((await current(repeat)).customerId===id);
  assert.equal(numbers(),1);
  // An older registration handler must not shadow a printed but inactive ID.
  const shadow=sqlite.prepare(`INSERT INTO customer_accounts (id,login,login_key,password_hash,created_at,consent_at)
    VALUES (?,?,?,?,?,?) ON CONFLICT(login_key) DO NOTHING`).run(randomUUID(),id,id,'unused',Date.now(),new Date().toISOString());
  assert.equal(shadow.changes,0);
  // Deterministically force two collisions, one with an old login, one with
  // a printed number. Production uses node:crypto.randomInt.
  const draws=[+oldLogin,+id,Number(id)===87654321?87654322:87654321];
  const sequence=identifiersFor(sqlite,()=>draws.shift());
  const collision=transaction(sqlite,()=>sequence.ensure(differentName));
  assert.equal(draws.length,0);
  assert.ok(collision.customer_id!==oldLogin&&collision.customer_id!==id);
  const different=[differentName,differentPhone,noPhone,againNoPhone,local,againLocal,noName,againNoName,unknown,againUnknown];
  const all=await Promise.all(different.map(print));
  assert.equal(new Set([id,...all.map(r=>r.customerId)]).size,different.length+1);
  assert.ok((await print(noPhone)).customerId===all[2].customerId);
  assert.equal(numbers(),different.length+1);
  const earlier=await login(oldLogin,oldPassword);
  assert.deepEqual(ids(earlier.data),[String(older.number)]);
  const savedId=(await print(older)).customerId;
  assert.ok(savedId!==oldLogin&&ownerOf(savedId)===legacyAccount);
  assert.ok((await login(savedId,oldPassword)).data.user.login===oldLogin);
  assert.ok((await session(earlier.cookie)).user.customerId===savedId);
  for(const login of [id,' '+id+' ',id.replace(/\d/g,c=>String.fromCharCode(c.charCodeAt(0)+65248)),'01234567']){
    await site('register',{login,password:firstPassword,consent:true},'',400);
  }
  const grant=await invite(first);
  assert.ok(grant.customerId===id&&grant.code.length===24);
  await login(id,firstPassword,401);
  const body={customerId:id,code:grant.code,password:firstPassword,consent:true};
  const foreignId=all[0].customerId;
  const start=counts();
  for(const patch of [{code:''},{customerId:foreignId},{consent:false},{password:'short'},{role:'owner'}]){
    await site('activate',{...body,...patch},'',400);
  }
  const csrf=await api.handle(request(origin+'/api/customer/activate',body,'',office),'192.0.2.3');
  assert.equal(csrf.status,403);
  assert.deepEqual(counts(),start);
  assert.equal(ownerOf(id),null);
  sqlite.exec(`CREATE TEMP TRIGGER fail_session BEFORE INSERT ON customer_sessions BEGIN
    SELECT RAISE(ABORT,'rollback test'); END`);
  await activate(id,grant.code,firstPassword,503);
  sqlite.exec('DROP TRIGGER fail_session');
  assert.deepEqual(counts(),start);
  assert.equal(ownerOf(id),null);
  const race=await Promise.all([firstPassword,secondPassword].map(p=>activate(id,grant.code,p,0)));
  assert.deepEqual(race.map(r=>r.status).sort(),[200,400]);
  const winner=race.find(r=>r.status===200),winningPassword=race[0]===winner?firstPassword:secondPassword;
  assert.ok(winner.data.user.customerId===id&&winner.data.user.login===id);
  assert.deepEqual(ids(winner.data),[String(first.number)]);
  await activate(id,grant.code,firstPassword,400);
  const account=ownerOf(id);
  assert.ok(account);
  const second=await invite(repeat);
  // Six prior attempts by different peers exhausted the activation window.
  await activate(id,second.code,actorPassword,429);
  sqlite.exec('UPDATE customer_attempts SET expires=0');
  await activate(id,second.code,actorPassword,400);
  const stranger=await site('register',{login:'guest-alpha',password:actorPassword,consent:true});
  await claim(stranger.cookie,second.code,400);
  assert.deepEqual((await session(stranger.cookie)).devices,[]);
  assert.equal((await current(repeat)).state,'pending');
  await claim(winner.cookie,second.code);
  await revoke(first);
  assert.deepEqual(ids(await session(winner.cookie)),[String(repeat.number)]);
  const again=await invite(first);
  assert.ok(again.customerId===id);
  await activate(id,again.code,actorPassword,400);
  await claim(stranger.cookie,again.code,400);
  assert.equal((await current(first)).state,'pending');
  assert.ok(ownerOf(id)===account);
  await login(id,actorPassword,401);
  await claim(winner.cookie,again.code);
  assert.deepEqual(ids((await login(id,winningPassword)).data),[String(first.number),String(repeat.number)]);
  const aliasGrant=await invite(noPhone);
  await claim(winner.cookie,aliasGrant.code);
  const alias=await login(aliasGrant.customerId,winningPassword);
  assert.ok(alias.data.user.customerId===id);
  await revoke(noPhone);
  await revoke(first);
  await revoke(repeat);
  assert.deepEqual((await session(winner.cookie)).devices,[]);
  assert.ok(ownerOf(id)===account&&ownerOf(aliasGrant.customerId)===account);
  const thirdGrant=await invite(third);
  await claim(stranger.cookie,thirdGrant.code,400);
  await claim(winner.cookie,thirdGrant.code);
  const firstGrant=await invite(foreign);
  const replaced=await invite(foreign);
  await activate(firstGrant.customerId,firstGrant.code,actorPassword,400);
  sqlite.prepare('UPDATE customer_invites SET expires=0 WHERE order_id=?').run(foreign.id);
  await activate(replaced.customerId,replaced.code,actorPassword,400);
  const cancelled=await invite(foreign);
  await revoke(foreign);
  await activate(cancelled.customerId,cancelled.code,actorPassword,400);
  const pending=await invite(foreign);
  assert.equal(db.sqlite.prepare('SELECT total_changes() n').get().n,before);
  foreign.customer='Получатель изменился';
  save();
  await activate(pending.customerId,pending.code,actorPassword,400);
  assert.equal(ownerOf(pending.customerId),null);
  assert.ok((await print(foreign)).customerId!==pending.customerId);
  assert.equal((await current(foreign)).state,'stale');

  // Requests below deliberately exceed limits. No hash work or code
  // disclosure is needed to exercise the per-IP and per-ID boundaries.
  for(let i=0;i<9;i++){
    await site('activate',{...body,consent:false},'',i<8?400:429,'198.51.100.87');
  }
  for(let i=0;i<7;i++){
    await site('activate',{...body,customerId:all[1].customerId,password:'x',code:randomUUID()},'',i<6?400:429);
  }
  api=createCustomerApi({db,sqlite,origin});
  assert.ok((await print(first)).customerId===id);
  assert.ok((await login(oldLogin,oldPassword)).data.user.login===oldLogin);
  assert.deepEqual(ids((await login(id,winningPassword)).data),[String(third.number)]);
  const changed=await site('password',{oldPassword:winningPassword,password:actorPassword},winner.cookie);
  assert.ok(changed.data.user.customerId===id);
  assert.equal((await session(alias.cookie)).user,null);
  await login(aliasGrant.customerId,winningPassword,401);
  assert.deepEqual(ids((await login(aliasGrant.customerId,actorPassword)).data),[String(third.number)]);
  assert.deepEqual(ids((await login(id,actorPassword)).data),[String(third.number)]);
  assert.equal(sqlite.prepare('PRAGMA foreign_key_check').get(),undefined);
  assert.ok(!JSON.stringify(sqlite.prepare('SELECT * FROM customer_identifiers').all()).includes(phone));
  console.log('Customer ID OK: old numeric account, collisions, permissions, activation, isolation, races, revocation, aliases, rotation and limits.');
}finally{
  sqlite.close();
  db.close();
}
