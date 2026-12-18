// Exercise both account stores and the HTTPS handler in memory, without a listener.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../server/self-host/database.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {createApplication} from '../server/self-host/index.mjs';
import {createCustomerApi} from '../server/portal/customer.mjs';
const origin='https://service.invalid',username='owner-'+randomUUID(),password=randomUUID();
const db=openDatabase(':memory:'),sqlite=new DatabaseSync(':memory:');
const portal=createCustomerApi({origin,db,sqlite});
const setup={origin,username,hash:passwordHash(password),db,secret:randomUUID(),localOnly:true,office:true};
const office=createApplication({...setup,portal});
const path='/api/sign-in';
const request=(url,body,headers={})=>new Request(origin+url,{
  method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...headers},
  ...(body?{body:JSON.stringify(body)}:{}),
});
const access=(login,password,ip='test',headers={})=>office(request(path,{login,password},headers),{ip});
const cookie=res=>res.headers.get('set-cookie').split(';')[0];
const session=(headers)=>office(request('/api/session',null,headers));
const active=async value=>(await (await portal.handle(request('/api/customer/signed-in',null,{cookie:value}))).json()).signedIn;
try{
  const owner={login:username,password};
  for(const headers of [{origin:'https://other.invalid'},{'sec-fetch-site':'same-site'},{'sec-fetch-site':'cross-site'}]){
    assert.equal((await office(request(path,owner,headers))).status,403);
  }
  assert.equal((await office(request(path,owner,{'content-type':'text/plain'}))).status,415);
  for(const body of [{...owner,scope:'staff'},{...owner,role:'owner'},{login:{},password},{login:username,password:'x'.repeat(5100)}])
    assert.equal((await office(request(path,body))).status,400);
  assert.equal((await office(request(path+'?mode=demo',owner))).status,400);
  assert.equal((await createApplication({...setup,portal,office:false})(request(path,owner))).status,401);
  const signed=await access('  '+username.toUpperCase()+' ',password);
  const profile=await signed.json();
  assert.equal(profile.scope,'staff');
  assert.equal(profile.ok,true);
  assert.match(profile.client,/^[\w-]{43}$/);
  assert.equal(await active(cookie(signed)),false);
  assert.equal((await session({cookie:cookie(signed)})).status,401);
  const staff={cookie:cookie(signed),'x-remobile-client':profile.client};
  assert.equal((await (await session(staff)).json()).session.role,'owner');
  const login='12345678',employeePassword=randomUUID(),customerPassword=randomUUID();
  const api=async payload=>office(request('/api/staff',payload,staff));
  const created=await api({action:'create',name:'Тестовый мастер',username:login,password:employeePassword,role:'technician',scope:'own'});
  assert.equal(created.status,200);
  const record=(await created.json()).users.find(row=>row.username===login);
  const worker=await access(login,employeePassword);
  assert.equal(worker.status,200);
  const workerHeaders={cookie:cookie(worker),'x-remobile-client':(await worker.json()).client};
  assert.equal((await (await session(workerHeaders)).json()).session.role,'technician');
  assert.equal((await office(request('/api/staff',null,workerHeaders))).status,403);
  assert.equal((await api({action:'disable',id:record.id,revision:record.revision})).status,200);
  assert.equal((await session(workerHeaders)).status,401);
  const wrong=[];
  for(const id of [username,login,'unknown']){
    const denied=await access(id,id===login?employeePassword:randomUUID(),'denied');
    assert.equal(denied.status,401);
    assert.equal(denied.headers.has('set-cookie'),false);
    wrong.push(await denied.text());
  }
  assert.equal(new Set(wrong).size,1);
  // A legacy customer may have the very same login as a staff account.
  const register=async login=>portal.handle(request('/api/customer/register',{login,password:customerPassword,consent:true}),'new');
  const legacy=await register(username);
  assert.equal(legacy.status,200);
  const customer=await access(username,customerPassword,'legacy',{cookie:cookie(legacy)});
  assert.equal(customer.status,200);
  assert.deepEqual(await customer.json(),{ok:true,scope:'customer',user:{login:username},devices:[]});
  assert.equal(await active(cookie(legacy)),false);
  assert.equal(await active(cookie(customer)),true);
  assert.equal((await session({...staff,cookie:cookie(customer)})).status,401);
  assert.equal((await session(staff)).status,200);
  assert.equal((await (await access(username,password,'legacy')).json()).scope,'staff');
  // Valid unrelated customer logins do not eat the owner's five attempts.
  assert.equal((await register('учебный-клиент')).status,200);
  for(let i=0;i<6;i++)assert.equal((await access(' Учебный-Клиент ',customerPassword,'shared')).status,200);
  assert.equal((await access(username,password,'shared')).status,200);
  // A valid customer password on a colliding name cannot reset staff throttling.
  for(let i=0;i<5;i++)assert.equal((await access(username,customerPassword,'collision')).status,200);
  assert.equal((await office(request('/api/login',{username,password}),{ip:'collision'})).status,429);
  assert.equal((await access(username,password,'collision')).status,429);
  assert.equal((await access(username,password,'elsewhere')).status,200);
  assert.equal((await createApplication(setup)(request(path,owner))).status,200);
  console.log('Shared sign-in passed: owner, numeric employee, customer, collisions, isolation, revocation and throttling.');
}finally{
  sqlite.close();db.close();
}
