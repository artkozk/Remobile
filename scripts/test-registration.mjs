import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {createApplication} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {emptyState,executeCommand} from '../server/domain.mjs';

// No sockets, real credentials or CRM data. Never print a request or credential.
const db=openDatabase(':memory:');
const origin='http://127.0.0.1:12160',password=' '+randomUUID()+' ',workerPassword=' '+randomUUID()+' ';
const config={origin,localOnly:true,username:'Test.Owner',hash:passwordHash(password),secret:randomUUID()};
const invites='/api/staff/invitations',register='/api/register';
let app=createApplication({db,...config});
function request(path,headers={},body,ip='test'){
  const init={headers:{origin,'content-type':'application/json',...headers}};
  if(body!==undefined)Object.assign(init,{method:'POST',body:JSON.stringify(body)});
  return app(new Request(origin+path,init),{ip,trustedStaff:true});
}
async function result(path,status,headers={},body,ip){
  const res=await request(path,headers,body,ip);
  assert.equal(res.status,status,path+' HTTP '+res.status);
  if(path===register)assert.ok(!res.headers.has('set-cookie'));
  assert.equal(res.headers.get('cache-control'),'no-store');
  return res.json();
}
async function login(username,pass){
  const response=await request('/api/login',{},{username,password:pass});
  assert.equal(response.status,200);
  const {client}=await response.json();
  assert.ok(client);
  return {cookie:response.headers.get('set-cookie').split(';')[0],'x-remobile-client':client};
}
const create=(name,role='technician',scope='own')=>({action:'create',name,role,scope});
const claim=(code,username='new-user')=>({username,password:workerPassword,code});
const count=table=>db.sqlite.prepare('SELECT count(*) n FROM '+table).get().n;
const remaining=()=>count('remobile_staff_invitations');

try{
  let state=emptyState();
  for(const [master,device] of [['Алина Смирнова','Телефон'],['Другой мастер','Планшет']]){
    state=executeCommand(state,{type:'order.create',payload:{master,device,customer:'Закрытый контакт'}},'qa').state;
  }
  db.sqlite.prepare('INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES(?,?,?,?)')
    .run('real',1,JSON.stringify(state),new Date().toISOString());
  for(const url of ['/login','/remobile/login.css','/remobile/login.js','/remobile/http-client.js']){
    assert.equal((await request(url)).status,200);
  }
  for(const path of [invites,'/api/workspace','/api/staff','/api/suppliers','/api/backup','/api/session','/api/transfer/export','/api/reports']){
    await result(path,401);
  }
  assert.equal((await request('/remobile/staff.js')).status,302);
  await result('/api/login',401,{},{username:config.username,password:password.trim()});
  const owner=await login('  test.OWNER ',password);
  const ownerSession=(await result('/api/session',200,owner)).session;
  assert.equal(ownerSession.role,'owner');
  assert.equal(ownerSession.username,config.username);
  const basic=create('  Алина    Смирнова  ');
  await result(invites,401,{cookie:owner.cookie},basic);
  await result(invites,403,{...owner,origin:'https://other.invalid'},basic);
  for(const suffix of ['?mode=demo','?mode=real&mode=demo']){
    await result(invites+suffix,400,owner);
    await result(invites+suffix,400,owner,basic);
  }
  for(const body of [create('Тест','owner'),create('Не назначен'),create('А, Б'),create('Тест','technician','unknown'),{action:'create',name:'Без роли'}]){
    await result(invites,400,owner,body);
  }
  const now=Date.now();
  const {code,invitation}=await result(invites,200,owner,basic);
  assert.ok(/^[A-Za-z0-9_-]{32}$/.test(code));
  assert.equal(invitation.name,'Алина Смирнова');
  assert.equal(invitation.scope,'own');
  const expires=Date.parse(invitation.expiresAt);
  assert.ok(expires>=now+86400000&&expires<=Date.now()+86400000);
  assert.equal(remaining(),1);
  assert.equal(count('remobile_staff'),0);
  assert.equal(count('remobile_sessions'),1);
  await result('/api/login',401,{},claim(code));
  await result(invites,400,owner,create('алина смирнова'));
  await result('/api/staff',400,owner,{...basic,username:'direct',password});
  assert.deepEqual((await result(invites,200,owner)).invitations,[invitation]);
  const stored=db.sqlite.prepare('SELECT * FROM remobile_staff_invitations').get();
  const logged=db.sqlite.prepare('SELECT * FROM remobile_staff_log').all();
  assert.ok(!JSON.stringify([stored,logged]).includes(code));
  for(const path of [invites,'/api/staff','/api/session','/api/workspace','/api/backup']){
    const response=await request(path,owner);
    assert.equal(response.status,200);
    const text=await response.text();
    for(const hidden of [code,stored.digest,stored.issuer_key,password,config.secret])assert.ok(!text.includes(hidden));
  }
  await result(register,403,{origin:'https://other.invalid'},claim(code));
  await result(register,403,{origin:''},claim(code));
  await result(register+'?mode=demo',400,{},claim(code));
  for(const patch of [{role:'owner'},{name:'Другой мастер'},{scope:'all'},{enabled:true},{action:'update'}]){
    await result(register,400,{},{...claim(code),...patch},'forged');
  }
  for(let n=0;n<5;n++)await result(register,400,{},claim(randomUUID().replaceAll('-','')),'limited');
  await result(register,429,{},claim(code),'limited');
  await result('/api/login',200,{},{username:config.username,password},'limited');
  for(const patch of [{username:'test.owner'},{username:'!foo'},{password:'short'}]){
    await result(register,400,{},{...claim(code),...patch},'invalid-fields');
  }
  assert.equal(remaining(),1);
  assert.equal(count('remobile_staff'),0);
  // A failure after INSERT must not leave an account, consume a code or return session data.
  db.sqlite.exec("CREATE TRIGGER broken_audit BEFORE INSERT ON remobile_staff_log WHEN NEW.action='register' BEGIN SELECT RAISE(ABORT,'test failure'); END");
  await result(register,400,{},claim(code),'audit');
  assert.equal(remaining(),1);
  assert.equal(count('remobile_staff'),0);
  db.sqlite.exec('DROP TRIGGER broken_audit');
  const sessions=count('remobile_sessions');
  const contenders=['new-user','other-user'];
  const race=await Promise.all(contenders.map(name=>request(register,{},claim(' '+code+' ',name))));
  assert.deepEqual(race.map(r=>r.status).sort(),[200,400]);
  for(const response of race){
    assert.ok(!response.headers.has('set-cookie'));
    if(response.ok)assert.deepEqual(await response.json(),{ok:true});
  }
  assert.equal(count('remobile_staff'),1);
  assert.equal(count('remobile_sessions'),sessions);
  assert.equal(remaining(),0);
  const winner=contenders[race.findIndex(response=>response.ok)];
  const history=(await result('/api/staff',200,owner)).history;
  assert.equal(history.find(row=>row.action==='invite').actor,config.username);
  assert.equal(history.find(row=>row.action==='register').actor,winner);
  await result(register,400,{},claim(code,'retry'),'replay');
  await result('/api/login',401,{},{username:winner,password:workerPassword.trim()});
  const tech=await login('  '+winner.toUpperCase()+' ',workerPassword);
  const {session,state:visible}=await result('/api/workspace',200,tech);
  assert.equal(session.role,'technician');
  assert.equal(session.scope,'own');
  assert.equal(session.name,invitation.name);
  assert.deepEqual(visible.orders.map(order=>order.master),[invitation.name]);
  assert.ok(!JSON.stringify(visible).includes('Закрытый контакт'));
  for(const path of ['/api/backup','/api/staff','/api/reports','/api/transfer/export','/api/suppliers/smart48/status']){
    await result(path,403,tech);
  }
  await result(invites,400,owner,basic);
  for(const [role,scope] of [['manager','all'],['technician','all'],['admin','all']]){
    const next=await result(invites,200,owner,create('Имя '+role,role,scope));
    await result(register,400,{},claim(next.code,winner),role);
    const username='user-'+role;
    await result(register,200,{},claim(next.code,username),role);
    const actor=await login(username,workerPassword);
    const {session}=await result('/api/session',200,actor);
    assert.equal(session.role,role);
    assert.equal(session.scope,scope);
    await result(invites,403,actor);
    await result(invites,403,actor,create('Нельзя'));
    await result(invites,403,actor,{action:'cancel',id:invitation.id});
  }
  const pending=create('Приглашённый');
  const cancel=await result(invites,200,owner,pending);
  const admin=await login('user-admin',workerPassword);
  const historyAdmin=(await result('/api/staff',200,admin)).history;
  assert.ok(historyAdmin.every(row=>!['invite','cancelInvite'].includes(row.action)));
  const reserved=await result('/api/staff',400,admin,{...pending,username:'reserved',password});
  const occupied=await result('/api/staff',400,admin,{...basic,username:'occupied',password});
  assert.equal(reserved.error,occupied.error);
  await result(invites,200,owner,{action:'cancel',id:cancel.invitation.id});
  await result(invites,409,owner,{action:'cancel',id:cancel.invitation.id});
  await result(register,400,{},claim(cancel.code,'unused'),'cancelled');
  const expired=await result(invites,200,owner,pending);
  db.sqlite.prepare('UPDATE remobile_staff_invitations SET created_at=1,expires=2 WHERE id=?').run(expired.invitation.id);
  assert.equal((await result(invites,200,owner)).invitations.length,0);
  await result(register,400,{},claim(expired.code,'unused'),'expired');
  const old=await result(invites,200,owner,pending);
  app=createApplication({db,...config});
  assert.equal((await result(invites,200,owner)).invitations.length,1);
  app=createApplication({db,...config,hash:passwordHash(randomUUID())});
  assert.equal(remaining(),0);
  await result(register,400,{},claim(old.code,'unused'));
  await result('/api/session',401,owner);
  await result('/api/session',200,tech);
  app=createApplication({db,...config});
  const rotated=await result(invites,200,owner,pending);
  app=createApplication({db,...config,secret:randomUUID()});
  assert.equal(remaining(),0);
  await result(register,400,{},claim(rotated.code,'unused'));
  // An owner rename colliding with an existing employee must never enable ambiguous aliases.
  app=createApplication({db,...config,username:winner.toUpperCase()});
  await result('/api/login',401,{},{username:winner,password});
  const exact=await login(winner.toUpperCase(),password);
  assert.equal((await result('/api/session',200,exact)).session.role,'owner');
  assert.equal(db.sqlite.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  console.log('Verified owner login, invitations, expiry, cancellation, rollback, single use, role checks and key rotation.');
}finally{db.close();}
