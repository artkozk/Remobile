import assert from 'node:assert/strict';
import {once} from 'node:events';
import {request as httpRequest} from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {createApplication,startServer} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {importBatch} from '../server/legacy.mjs';
import {mutateWorkspace} from '../server/workspace.mjs';

const db=openDatabase(':memory:');
const origin='http://127.0.0.1:12160';
const username='owner@example.test',password=randomBytes(24).toString('hex');
const config={origin,username,hash:passwordHash(password),secret:randomBytes(32).toString('hex')};
const app=createApplication({db,...config});
const path='/api/workspace';
const staff='/api/staff';

function call(route,cookie,body,options={}){
  const headers={origin,...options.headers};
  if(cookie)headers.cookie=cookie;
  const init={headers};
  if(body!==undefined){
    headers['content-type']='application/json';
    init.method='POST';
    init.body=JSON.stringify(body);
  }
  return app(new Request(origin+route,init),{ip:options.ip||'tests',trustedStaff:true});
}
async function result(route,cookie,body,expected=200){
  const response=await call(route,cookie,body);
  assert.equal(response.status,expected,route+' returned '+response.status+', expected '+expected);
  return response.json();
}
async function login(username,pass=password){
  const response=await call('/api/login',null,{username,password:pass});
  assert.equal(response.status,200);
  return response.headers.get('set-cookie').split(';')[0];
}
function seed(){
  let state=emptyState();
  const command=(type,payload)=>{
    const data=executeCommand(state,{type,payload},'test');
    state=data.state;
    return data.resultId;
  };
  const id=command('order.create',{customer:'contact-secret',phone:'phone-secret',unlockCode:'pin-secret',master:'Иван М.',device:'Телефон',deposit:700});
  const other=command('order.create',{customer:'private-contact',master:'Мария',device:'device-secret',deposit:200});
  const stock=command('stock.receive',{name:'Деталь',sku:'test',quantity:3,unitCost:5000});
  command('order.addPart',{orderId:other,source:'stock',partId:stock});
  command('order.note',{orderId:other,text:'other-secret'});
  // Keep the repair quote usable without exposing a vendor order or its journal.
  state.orders.find(o=>o.id===id).parts.push({id:'repair-line',name:'Проверка',status:'pending',
    purchaseId:'purchase-secret',offerId:'offer-secret',sourceFields:{test:'source-secret'},unitCost:7000,saleKopeks:8000,quantity:1});
  state.purchases.push({id:'purchase-secret',reference:'purchase-reference-secret',lines:[]});
  state.transactions.push({id:'purchase-op',kind:'purchase',account:'bank',amount:7000,purchaseId:'purchase-secret',
    description:'internal-payment-secret',actor:'finance-contact-secret'});
  state.catalog.push({id:'manual',price:7000,sourceFields:{test:'source-secret'},credentialScope:'scope-secret'});
  command('finance.contribution',{account:'cash',amount:1000,description:'finance-secret'});
  state.transactions.push({id:'salary-secret',kind:'salary',amount:100});
  state.activity.push({id:'pay',message:'payroll-secret',entityId:'payroll'});
  state.orders.find(row=>row.id===id).payroll={employee:'rate-secret'};
  state.deletedOrders=[{id:'deleted-secret'}];
  state.clients=[{id:'client-secret'}];
  state.requestIds=['request-replay-identifier'];
  db.sqlite.prepare('INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES(?,?,?,?)')
    .run('real',1,JSON.stringify(state),new Date().toISOString());
  return {id,other};
}
const {id,other}=seed();
await importBatch(db,{kind:'orders',runId:'test-import-01',expected:2,complete:true,records:[
  {id:'legacy-secret',data:{id:'legacy-secret',legacy:true,master:'Мария',status:'new',parts:[],notes:[]}},
  {id:'legacy-own',data:{id:'legacy-own',legacy:true,master:'Иван М.',status:'new',parts:[],notes:[],sourceFields:{test:'source-secret'}}},
]});

const post=(type,payload={},revision=1,requestId=randomUUID())=>({revision,requestId,command:{type,payload}});
const create=(username,name,role,scope='own')=>({action:'create',username,name,role,scope,password});
const account=(data,login)=>data.users.find(row=>row.username===login);
const update=(user,action,fields={})=>({id:user.id,revision:user.revision,action,...fields});
const restricted=data=>assert.doesNotMatch(JSON.stringify(data),/secret|password_hash|request-replay-identifier|private-contact/);

try{
  for(const endpoint of [path,staff,'/api/transfer/export','/api/session','/api/migration','/api/backup']){
    await result(endpoint,null,undefined,401);
  }
  assert.equal((await call('/api/login',null,{username,password},{headers:{origin:'https://example.test'}})).status,403);
  const owner=await login(username);
  assert.equal((await call('/data/livesklad.json',owner)).status,404);
  assert.equal((await call('/remobile/staff.js',owner)).status,200);
  assert.equal((await result('/api/session',owner)).session.role,'owner');
  await result(staff,owner,create(username,'Дубликат','manager'),400);
  await result(staff,owner,create('bad_role','Тест','owner'),400);
  await result(staff,owner,{...create('short','Тест','manager'),password:'short'},400);
  await result(staff+'?mode=demo',owner,create('bad_mode','Тест','manager'),400);
  await result(staff,owner,create('admin','Администратор','admin'));
  const admin=await login('admin');
  await result(staff,admin,create('another','Ещё один','admin'),403);
  await result(staff,admin,{action:'disable',id:'owner'},403);
  const adminUser=account(await result(staff,owner),'admin');
  await result(staff,admin,update(adminUser,'disable'),403);
  await result(staff,admin,create('manager','Приёмщик','manager'));
  const team=await result(staff,admin,create('master','Иван М.','technician'));
  assert.ok(!JSON.stringify(team).includes(password)&&!JSON.stringify(team).includes('hash'));
  const technician=account(team,'master');
  assert.equal(technician.scope,'own');
  await result(staff,admin,create('MASTER','Тёзка','technician'),400);
  await result(staff,admin,create('another',' иван  м. ','technician'),400);
  await result(staff,admin,update(technician,'update',{name:'Кто-то',role:'admin'}),403);
  const manager=await login('manager'),master=await login('MASTER');
  const service=await result(path,manager);
  assert.equal(service.state.orders.length,4);
  const vendorPayment=service.state.transactions.find(t=>t.kind==='purchase');
  assert.equal(vendorPayment.amount,7000);
  assert.equal(vendorPayment.account,undefined);
  assert.doesNotMatch(JSON.stringify(vendorPayment),/internal-payment-secret|finance-contact-secret/);
  assert.equal(service.state.purchases.length,1);
  assert.ok(service.state.settings.employees.includes('Иван М.'));
  assert.ok(!service.state.settings.manualEmployees.includes('Иван М.'));
  assert.doesNotMatch(JSON.stringify(service),/rate-secret|finance-secret|salary-secret|payroll-secret|deleted-secret|source-secret/);
  for(const cookie of [master,manager]){
    for(const endpoint of [staff,'/api/backup','/api/migration','/api/reports','/api/transfer/export','/api/transfer/template']){
      await result(endpoint,cookie,undefined,403);
    }
    for(const endpoint of [staff,'/api/transfer/apply','/api/transfer/preview','/api/migration']){
      await result(endpoint,cookie,{},403);
    }
    for(const type of ['settings.save','finance.opening','finance.transfer','payroll.pay','order.payroll','order.delete','purchase.pay','catalog.import']){
      await result(path,cookie,post(type,{orderId:id}),403);
    }
    await result(path,cookie,post('stock.receive',{payNow:true}),403);
  }
  await result('/api/procurement',master,{},403);
  for(const type of ['order.issue','order.create','order.edit','order.editWithPart','order.intakeWithPart','order.payment','stock.writeoff','sale.create','purchase.receive']){
    await result(path,master,post(type,{orderId:id}),403);
  }
  await result(path,master,post('order.status',{orderId:id,status:'lost'}),403);
  for(const orderId of [other,'legacy-secret']){
    await result(path,master,post('order.note',{orderId,text:'нет'}),403);
  }
  const own=await result(path,master);
  assert.equal(own.state.orders.length,2);
  assert.equal(own.state.stock[0].quantity,2);
  assert.equal(own.state.transactions.length,1);
  assert.equal(own.state.purchases.length,0);
  assert.equal(own.state.catalog[0].price,7000);
  assert.equal(own.state.orders.find(o=>o.id===id).parts[0].unitCost,7000);
  assert.ok(JSON.stringify((await result(path,owner)).state).includes('internal-payment-secret'));
  assert.equal(own.session.role,'technician');
  restricted(own);
  for(const view of ['active','history','changes'])restricted(await result(path+'?view='+view,master));
  const note={orderId:id,text:'Согласовать ремонт'};
  const command=post('order.note',note);
  restricted(await result(path+'?view=changes',master,post('order.note',note,0),409));
  restricted(await result(path+'?view=changes',master,post('order.note',note,1,'request-replay-identifier')));
  const saved=await result(path+'?view=changes',master,command);
  restricted(saved);
  assert.equal(saved.session.scope,'own');
  assert.equal(saved.state.orders.find(o=>o.id===id).notes[0].actor,'master');
  restricted(await result(path+'?view=changes',master,command));
  const imported=await result(path,master,post('order.note',{orderId:'legacy-own',text:'Повторная диагностика'},2));
  restricted(imported);
  assert.equal(imported.revision,3);
  const paid=await result(path,manager,post('order.payment',{orderId:id,amount:200,account:'cash'},3));
  assert.equal(paid.state.activity[0].actor,'manager');
  assert.equal(paid.revision,4);
  await assert.rejects(mutateWorkspace(db,'real',post('order.note',note,4),'master',{
    beforeCommit(){throw new Error('revoked');},
  }),/revoked/);
  assert.equal((await result(path,owner)).revision,4);

  const changed=await result(staff,owner,update(technician,'update',{name:'Иван М.',role:'technician',scope:'all'}));
  await result(path,master,undefined,401);
  await result(staff,owner,update(technician,'disable'),409);
  const all=await login('master');
  const wider=await result(path,all);
  assert.equal(wider.state.orders.length,4);
  assert.doesNotMatch(JSON.stringify(wider),/finance-secret|phone-secret|contact-secret|pin-secret|salary-secret|client-secret/);
  await result(path,all,post('order.note',{orderId:other,text:'Проверено'},4));
  const revoked=await result(staff,admin,update(account(changed,'master'),'revoke'));
  await result(path,all,undefined,401);
  const newPassword=randomBytes(24).toString('hex');
  const next=await login('master');
  const reset=await result(staff,admin,update(account(revoked,'master'),'update',{name:'Иван М.',role:'manager',password:newPassword}));
  await result(path,next,undefined,401);
  await result('/api/login',null,{username:'master',password},401);
  const one=await login('master',newPassword),two=await login('master',newPassword);
  assert.notEqual(one,two);
  await result('/api/logout',one,{});
  await result(path,one,undefined,401);
  assert.equal((await result(path,two)).session.role,'manager');
  const disabled=await result(staff,owner,update(account(reset,'master'),'disable'));
  await result(path,two,undefined,401);
  await result('/api/login',null,{username:'master',password:newPassword},401);
  await result(staff,owner,update(account(disabled,'master'),'enable'));
  await login('master',newPassword);
  await result(path,two,undefined,401);
  assert.ok((await result(staff,owner)).history.some(row=>row.action==='reset'));
  assert.doesNotMatch(JSON.stringify(await result('/api/backup',owner)),/password_hash|remobile_sessions|staff_log/);
  const restart=createApplication({db,...config});
  assert.equal((await restart(new Request(origin+path,{headers:{cookie:owner}}))).status,200);
  const rotated=createApplication({db,...config,hash:passwordHash(randomUUID())});
  assert.equal((await rotated(new Request(origin+path,{headers:{cookie:owner}}))).status,401);
}finally{db.close();}

process.env.REMOBILE_LOCAL_ONLY='1';
process.env.REMOBILE_TRUST_PROXY='1';
process.env.REMOBILE_BRIDGE_KEY='must-not-start';
process.env.REMOBILE_BRIDGE_PORT='invalid';
const server=startServer({...config,host:'0.0.0.0',dbPath:':memory:',port:0});
await once(server,'listening');
function localRequest(host,login=false,ip='127.0.0.1'){
  return new Promise((resolve,reject)=>{
    const request=httpRequest({
      host:'127.0.0.1',port:server.address().port,path:login?'/api/login':'/health',method:login?'POST':'GET',
      headers:{host,origin,'x-forwarded-host':new URL(origin).host,'x-real-ip':ip},
    },response=>{response.resume();resolve(response.statusCode);});
    request.on('error',reject);
    request.end(login?'{}':undefined);
  });
}
try{
  assert.equal(server.address().address,'127.0.0.1');
  assert.equal(await localRequest('localhost:12160'),403);
  assert.equal(await localRequest('127.0.0.1:2160'),403);
  assert.equal(await localRequest('127.0.0.1:12160'),200);
  for(let i=1;i<=6;i++)assert.equal(await localRequest('127.0.0.1:12160',true,'127.0.0.'+i),i<=5?401:429);
}finally{await new Promise(resolve=>server.remobileShutdown(resolve));}
console.log('Проверены роли, свои и все заказы, архив, данные ответов, отзыв сессий, логин и локальный SSH-режим.');
