import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {existsSync,mkdtempSync,rmdirSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase} from '../server/self-host/database.mjs';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {createCustomerApi,customerCookieName} from '../server/portal/customer.mjs';

// A new pair of files, never the configured CRM. The site has its own read-only
// connection and shares a separate portal file with the staff API.
const dir=mkdtempSync(join(tmpdir(),'remobile-customer-test-'));
const crmFile=join(dir,'synthetic.sqlite'),portalFile=join(dir,'customer.sqlite');
const db=openDatabase(crmFile);
const crmReader=new DatabaseSync(crmFile,{readOnly:true});
const portalA=new DatabaseSync(portalFile),portalB=new DatabaseSync(portalFile);
const origin='http://127.0.0.8:12234',office='http://127.0.0.9:12235';
const manager={id:randomUUID(),role:'manager',scope:'all'};
const owner={id:'owner',role:'owner',scope:'all'};
const admin={id:randomUUID(),role:'admin',scope:'all'};
const alice='192.0.2.1',bob='192.0.2.2';
const password=randomUUID(),nextPassword=randomUUID(),otherPassword=randomUUID(),privateMarker=randomUUID();
const profileA={login:'Тест-А',password},profileB={login:'test-b',password:otherPassword};
const registerA={...profileA,consent:true},registerB={...profileB,consent:true};
const count=table=>portalA.prepare('SELECT COUNT(*) AS n FROM '+table).get().n;
const siteApi=(site=origin)=>createCustomerApi({db:{sqlite:crmReader},sqlite:portalA,origin:site});
const site=siteApi(),crm=createCustomerApi({db,sqlite:portalB,origin});
function request(url,body,cookie='',headers={}){
  const init={headers:{origin:new URL(url).origin,'content-type':'application/json',cookie,...headers}};
  if(body!==undefined)Object.assign(init,{method:'POST',body:JSON.stringify(body)});
  return new Request(url,init);
}
async function inspect(response,status){
  assert.equal(response.status,status);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const data=await response.json();
  const encoded=JSON.stringify(data);
  assert.ok(![privateMarker,password,nextPassword,otherPassword].some(secret=>encoded.includes(secret)));
  const hashes=portalB.prepare(`SELECT password_hash AS hash FROM customer_accounts UNION ALL
    SELECT digest FROM customer_invites UNION ALL SELECT digest FROM customer_sessions`).all();
  assert.ok(!hashes.some(({hash})=>encoded.includes(hash)));
  if(status!==200){
    assert.deepEqual(Object.keys(data),['error']);
    assert.ok(!/sqlite|SELECT|Error|stack|password_hash/i.test(data.error));
  }
  const cookie=response.headers.get('set-cookie')||'';
  return {data,cookie:cookie.split(';')[0],flags:cookie.slice(cookie.indexOf(';'))};
}
async function customer(action,body,cookie='',status=200,ip=alice,headers={}){
  const res=await site.handle(request(origin+'/api/customer/'+action,body,cookie,headers),ip);
  return inspect(res,status);
}
async function employee(action,body,status=200,actor=manager,beforeCommit){
  const res=await crm.staff(request(office+'/api/portal/'+action,body),actor,beforeCommit);
  return (await inspect(res,status)).data;
}
const current=id=>employee('order?orderId='+encodeURIComponent(id));
async function modify(action,orderId,expected=200,actor=manager){
  const {revision}=await current(orderId);
  return employee(action,{orderId,revision},expected,actor);
}
const session=async cookie=>(await customer('session',undefined,cookie)).data;
const save=state=>db.sqlite.prepare(`INSERT INTO remobile_workspaces(id,data,updated_at) VALUES ('real',?,?)
  ON CONFLICT(id) DO UPDATE SET data=excluded.data,revision=revision+1`).run(JSON.stringify(state),new Date().toISOString());
const archive=(order,completed=1)=>{
  const run=randomUUID();
  db.sqlite.prepare("INSERT INTO remobile_imports VALUES (?,'orders',1,?,?)").run(run,completed,order.createdAt);
  db.sqlite.prepare("INSERT INTO remobile_legacy VALUES (?,?,'orders','','',?,'',?)")
    .run(order.id,run,order.createdAt,JSON.stringify(order));
};

try{
  assert.throws(()=>createCustomerApi({db,sqlite:db.sqlite,origin}));
  assert.throws(()=>siteApi('http://external.invalid'));
  assert.equal(portalA.prepare('PRAGMA foreign_keys').get().foreign_keys,1);
  assert.ok(!db.sqlite.prepare("SELECT 1 FROM sqlite_schema WHERE name LIKE 'customer_%'").get());
  assert.equal((await session('')).user,null);
  assert.deepEqual((await customer('signed-in')).data,{signedIn:false});
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_workspaces').get().n,0);
  let state=emptyState();
  const intake=(device,serial)=>{
    const payload={device,serial,customer:privateMarker,phone:privateMarker,pricingMode:'included',comment:privateMarker,
      fault:privateMarker,unlockCode:privateMarker,master:privateMarker};
    state=executeCommand(state,{type:'order.create',payload},'synthetic').state;
    return state.orders[0].id;
  };
  const shared=intake('Смартфон','TEST-01'),other=intake('Планшет','TEST-02'),never=intake(privateMarker,'TEST-03');
  save(state);
  const oldOrder={...state.orders.find(o=>o.id===shared),id:randomUUID(),number:'0007',legacy:true,createdAt:'2024-02-01T10:00:00Z',
    status:'issued',issuedAt:'2024-02-05T11:00:00Z',priceConfirmed:true,agreedKopeks:509905,laborKopeks:209905,
    workName:'Замена дисплея',notes:[{text:privateMarker}],sourceFields:{internal:privateMarker},payroll:privateMarker,
    parts:[{name:'Дисплей',status:'consumed',quantity:1,saleKopeks:300000,unitCost:123456,supplier:privateMarker},
      {name:privateMarker,status:'released',quantity:1,saleKopeks:9000}],
    workLines:[{name:'Очистка',quantity:2,price:20000,warranty:privateMarker}]};
  archive(oldOrder);
  const incomplete={...oldOrder,id:randomUUID()};
  archive(incomplete,0);
  await employee('order?orderId='+incomplete.id,undefined,404);
  await employee('order?orderId=missing',undefined,404);
  const before=db.sqlite.prepare('SELECT total_changes() AS n').get().n;
  for(const user of [{...owner,scope:'own'},{...admin,enabled:false},{...manager,role:'technician'},null]){
    await employee('order?orderId='+shared,undefined,403,user);
    await employee('invite',{orderId:shared},403,user);
    await employee('feedback',undefined,403,user);
  }
  await employee('invite?mode=demo',{orderId:shared},403);
  const first=await current(shared);
  assert.equal(first.state,'none');
  await employee('invite',{orderId:shared,revision:first.revision},401,manager,()=>{throw Error(privateMarker);});
  await employee('invite',{orderId:shared},409);
  assert.equal(count('customer_invites'),0);
  await customer('register',profileA,'',403,alice,{origin:office});
  await customer('register',profileA,'',403,alice,{'sec-fetch-site':'same-site'});
  await customer('register',profileA,'',415,alice,{'content-type':'text/plain'});
  await customer('register',{...profileA,role:'owner'},'',400);
  await customer('register',profileA,'',400);
  await customer('register',{...registerA,password:'short'},'',400);
  await customer('register',{...profileA,login:' * '},'',400);
  portalA.exec(`CREATE TEMP TRIGGER fail_session BEFORE INSERT ON customer_sessions BEGIN
    SELECT RAISE(ABORT,'password_hash SQL Error'); END`);
  const rejected=await customer('register',registerB,'',503,bob);
  assert.equal(Boolean(rejected.cookie),false);
  assert.equal(count('customer_accounts'),0);
  portalA.exec('DROP TRIGGER fail_session');
  const userA=await customer('register',registerA);
  const userB=await customer('register',registerB,'',200,bob);
  assert.ok(portalA.prepare('SELECT consent_at FROM customer_accounts').all().every(row=>Date.parse(row.consent_at)>0));
  assert.deepEqual(userA.data,{user:{login:profileA.login},devices:[]});
  assert.ok(userA.cookie.startsWith(customerCookieName(origin)+'='));
  assert.ok(userA.flags.includes('HttpOnly')&&userA.flags.includes('SameSite=Strict')&&!userA.flags.includes('Secure'));
  assert.ok(!portalA.prepare('SELECT password_hash FROM customer_accounts').all().some(row=>row.password_hash.includes(password)));
  await customer('register',{...registerA,login:' тест-а '},'',409);
  await customer('register',{...registerA,login:'another'},'',429);
  assert.equal(count('customer_accounts'),2);
  assert.equal((await session('remobile_session='+randomUUID())).user,null);
  await customer('claim',{code:'123'},'',401);
  await customer('claim',{orderId:shared,phone:'0000000'},userA.cookie,400);
  await customer('session?orderId='+shared,undefined,userA.cookie,404);
  await customer('feedback',undefined,userA.cookie,404);
  await inspect(await site.handle(request(origin+'/api/portal/feedback'),alice),404);

  const firstCode=await modify('invite',shared,200,owner);
  assert.equal(firstCode.state,'pending');
  assert.equal(firstCode.code.length,24);
  assert.ok(Date.parse(firstCode.expiresAt)>Date.now());
  assert.ok(!Object.hasOwn(await current(shared),'code'));
  assert.ok(!JSON.stringify(portalA.prepare('SELECT * FROM customer_invites').get()).includes(firstCode.code));
  await employee('invite',{orderId:shared,revision:first.revision},409);
  const replacement=await modify('invite',shared,200,admin);
  await customer('claim',{code:firstCode.code},userA.cookie,400);
  portalA.exec(`CREATE TEMP TRIGGER fail_link BEFORE INSERT ON customer_links BEGIN
    SELECT RAISE(ABORT,'SELECT SQL Error'); END`);
  await customer('claim',{code:replacement.code},userB.cookie,503,bob);
  assert.equal(count('customer_links'),0);
  assert.equal(count('customer_invites'),1);
  portalA.exec('DROP TRIGGER fail_link');
  const race=await Promise.all([userA.cookie,userB.cookie].map((cookie,i)=>
    site.handle(request(origin+'/api/customer/claim',{code:replacement.code},cookie),i?bob:alice)));
  assert.deepEqual(race.map(r=>r.status).sort(),[200,400]);
  const winner=race[0].ok?userA:userB,loser=race[0].ok?userB:userA;
  assert.equal((await session(winner.cookie)).devices[0].orders[0].totalKopeks,null);
  assert.equal((await session(loser.cookie)).devices.length,0);
  await customer('claim',{code:replacement.code},winner.cookie,400);
  await employee('revoke',{orderId:shared,revision:replacement.revision},409);
  assert.equal((await current(shared)).state,'linked');
  await modify('invite',shared,409);
  await modify('revoke',shared);
  assert.equal((await session(winner.cookie)).devices.length,0);
  await customer('claim',{code:replacement.code},loser.cookie,400);
  const claim=async(orderId,account,ip)=>{
    const invite=await modify('invite',orderId);
    return (await customer('claim',{code:invite.code},account.cookie,200,ip)).data;
  };
  await claim(shared,userA,alice);
  await claim(other,userB,bob);
  const linked=await claim(oldOrder.id,userA,alice);
  assert.equal(linked.devices.length,1);
  assert.equal(linked.devices[0].orders.length,2);
  assert.deepEqual((await customer('signed-in',undefined,userA.cookie)).data,{signedIn:true});
  const history=linked.devices[0].orders[1];
  assert.equal(history.number,'0007');
  assert.equal(history.totalKopeks,509905);
  assert.deepEqual(history.parts,[{name:'Дисплей',quantity:1,status:'consumed',statusLabel:'Установлена'}]);
  assert.deepEqual(history.works,[{name:'Замена дисплея',quantity:1},{name:'Очистка',quantity:2}]);
  assert.deepEqual((await session(userB.cookie)).devices.map(d=>d.device),['Планшет']);
  assert.equal((await current(never)).state,'none');
  const expired=await modify('invite',never);
  portalA.prepare('UPDATE customer_invites SET expires=0 WHERE order_id=?').run(never);
  await customer('claim',{code:expired.code},userB.cookie,400,bob);
  assert.equal((await current(never)).state,'none');
  const cancelled=await modify('invite',never);
  await modify('revoke',never);
  await customer('claim',{code:cancelled.code},userB.cookie,400,bob);
  assert.equal(count('customer_links'),3);
  assert.equal(db.sqlite.prepare('SELECT total_changes() AS n').get().n,before);

  // Simulate edits by staff. A customer session always obtains a fresh view.
  state=executeCommand(state,{type:'order.status',payload:{orderId:shared,status:'repair'}},'synthetic').state;
  save(state);
  assert.equal((await session(userA.cookie)).devices[0].orders[0].status,'repair');
  state.orders.push({...oldOrder,legacy:false,agreedKopeks:600000});
  save(state);
  assert.equal((await session(userA.cookie)).devices[0].orders[1].totalKopeks,600000);
  state.deletedOrders=[state.orders.pop()];
  save(state);
  assert.equal((await session(userA.cookie)).devices[0].orders.length,1);
  state.orders.find(o=>o.id===shared).customer='Другой клиент';
  save(state);
  assert.equal((await current(shared)).state,'stale');
  assert.equal((await session(userA.cookie)).devices.length,0);
  const reassigned=await modify('invite',never);
  state.orders.find(o=>o.id===never).phone='Смена номера';
  save(state);
  await customer('claim',{code:reassigned.code},userB.cookie,400,bob);
  assert.equal((await current(never)).state,'stale');
  for(let i=0;i<8;i++){
    const attempt=await site.handle(request(origin+'/api/customer/claim',{code:randomUUID()},userB.cookie),'192.0.2.'+(i+25));
    if(i===7)assert.equal(attempt.status,429);
  }

  await customer('login',{...profileA,password:otherPassword},'',401);
  const second=await customer('login',{...profileA,login:' тест-а '});
  await customer('password',{oldPassword:otherPassword,password:nextPassword},userA.cookie,400);
  await customer('password',{oldPassword:password,password:nextPassword},userA.cookie,403,alice,{origin:'null'});
  const changed=await customer('password',{oldPassword:password,password:nextPassword},userA.cookie);
  for(const old of [userA,second])assert.equal((await session(old.cookie)).user,null);
  assert.equal((await session(changed.cookie)).user.login,profileA.login);
  assert.equal((await session(userB.cookie)).user.login,profileB.login);
  await customer('login',profileA,'',401);
  await customer('logout',{},changed.cookie);
  assert.equal((await session(changed.cookie)).user,null);
  const secure='https://service.invalid';
  const secured=await inspect(await siteApi(secure).handle(request(secure+'/api/customer/login',{...profileA,password:nextPassword}),alice),200);
  assert.ok(secured.flags.includes('Secure')&&secured.cookie.startsWith('__Host-'));
  assert.equal((await session(secured.cookie)).user,null);
  assert.equal((await session(customerCookieName(origin)+'='+secured.cookie.split('=')[1])).user,null);
  for(let i=0;i<8;i++){
    const result=await site.handle(request(origin+'/api/customer/login',{...profileA,password:otherPassword}),'192.0.2.'+(i+40));
    if(i===7)assert.equal(result.status,429);
  }
  const feedback={name:'Тест',contact:'+7 (000) 000-00-00',message:'Вопрос про экран',consent:true,website:''};
  await customer('feedback',{...feedback,consent:false},'',400);
  await customer('feedback',{...feedback,website:'bot'},'',400);
  await customer('feedback',{...feedback,contact:'not-an-email'},'',400);
  assert.equal(count('customer_feedback'),0);
  portalA.exec(`CREATE TEMP TRIGGER fail_feedback BEFORE INSERT ON customer_feedback BEGIN
    SELECT RAISE(ABORT,'SELECT SQL Error'); END`);
  const secondFeedback={...feedback,contact:'qa@example.invalid',message:'Вторая заявка'};
  await customer('feedback',secondFeedback,'',503,bob);
  assert.equal(count('customer_feedback'),0);
  portalA.exec('DROP TRIGGER fail_feedback');
  await customer('feedback',feedback);
  await customer('feedback',feedback,'',429,bob);
  await customer('feedback',secondFeedback);
  await customer('feedback',feedback,'',429);
  const inbox=await employee('feedback?offset=0');
  assert.equal(inbox.total,2);
  const {id}=inbox.items[0];
  await employee('feedback',{id},401,manager,()=>{throw Error();});
  assert.equal((await employee('feedback')).items[0].processedAt,null);
  await employee('feedback',{id},200,admin);
  const processed=(await employee('feedback')).items[1];
  assert.ok(processed.processedAt&&processed.id===id);
  await employee('feedback',{id},200,owner);
  assert.equal((await employee('feedback?offset=1')).items[0].processedAt,processed.processedAt);
  assert.equal(portalA.prepare('SELECT processed_by FROM customer_feedback WHERE id=?').get(id).processed_by,admin.id);
  portalA.prepare('UPDATE customer_sessions SET expires=0').run();
  assert.equal((await session(userB.cookie)).user,null);
  assert.equal(count('customer_accounts'),2);
  console.log('Customer API OK: isolated storage, two clients, staff permissions, current and archived repairs, one-time codes, races, sessions, throttling and feedback.');
}finally{
  portalA.close();portalB.close();crmReader.close();db.close();
  for(const file of [crmFile,portalFile])for(const suffix of ['','-wal','-shm']){
    if(existsSync(file+suffix))unlinkSync(file+suffix);
  }
  rmdirSync(dir);
}
