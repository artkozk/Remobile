// Real HTTP on two disposable listeners behind the same synthetic HTTPS origin.
// No operator secrets are inherited or printed. Run this in the unpacked server release.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {request} from 'node:http';
import {createServer} from 'node:net';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {passwordHash} from '../server/self-host/auth.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {emptyState} from '../server/domain.mjs';
import {startServer} from '../server/self-host/index.mjs';
import {startPortal} from '../server/portal/index.mjs';
import {snapshot,restore} from './portal-backup.mjs';

const temporaryRoot=tmpdir();
process.env={REMOBILE_LOCAL_ONLY:'1'};
const folder=mkdtempSync(join(temporaryRoot,'unified-entry-'));
const dbPath=join(folder,'crm.sqlite'),portalDbPath=join(folder,'customer.sqlite');
const origin='https://service.invalid',host='service.invalid',loop='127.0.0.1';
const username='owner-'+randomUUID(),password=randomUUID(),clientPassword=randomUUID();
const orderId=randomUUID();
let crm,portal,officePort;
const getPort=async()=>{
  const probe=createServer();probe.listen(0,loop);await once(probe,'listening');
  const port=probe.address().port;await new Promise(r=>probe.close(r));return port;
};
function send(port,path,body,more={}){
  return new Promise((resolve,reject)=>{
    const req=request({host:loop,port,path,method:body?'POST':'GET',headers:{
      host,origin,'content-type':'application/json','x-real-ip':'192.0.2.11',...more,
    }},res=>{
      const bytes=[];
      res.on('data',data=>bytes.push(data));
      res.on('end',()=>{
        const raw=Buffer.concat(bytes).toString('utf8');
        const set=res.headers['set-cookie']?.[0]||'';
        resolve({status:res.statusCode,headers:res.headers,raw,json:()=>JSON.parse(raw),set,cookie:set.split(';')[0]});
      });
    });
    req.on('error',reject);req.end(body?JSON.stringify(body):undefined);
  });
}
try{
  const db=openDatabase(dbPath);
  const state=emptyState();
  const order={id:orderId,number:10501,createdAt:new Date().toISOString(),customer:'Учебный клиент',
    phone:'+7 000 000-00-12',status:'new',device:'Планшет',parts:[],workLines:[],notes:[],priceConfirmed:false};
  state.orders.push(order,{...order,id:randomUUID(),number:10502});
  db.sqlite.prepare("INSERT INTO remobile_workspaces(id,data,updated_at) VALUES ('real',?,?)")
    .run(JSON.stringify(state),order.createdAt);
  db.close();
  officePort=await getPort();
  crm=startServer({dbPath,portalDbPath,portalOrigin:origin,officePort,host:loop,port:0,
    username,hash:passwordHash(password),secret:randomUUID(),origin:'http://127.0.0.3:12161'});
  await once(crm,'listening');
  portal=startPortal({dbPath,portalDbPath,origin,staffLogin:true,trustProxy:true,port:0});
  await once(portal,'listening');
  const site=(...args)=>send(portal.address().port,...args);
  const office=(...args)=>send(officePort,...args);
  const form=await site('/cabinet/');
  assert.equal(form.status,200);
  assert.doesNotMatch(form.raw,/data-tab="staff"|staff-fields/);
  assert.match(form.raw,/action="\/api\/sign-in"/);
  assert.match(form.raw,/api\/customer\/activate/);
  assert.equal((await site('/api/workspace')).status,404);
  assert.equal((await office('/office/')).headers.location,origin+'/cabinet/#login');
  assert.match((await office('/login')).raw,/data-office/);
  assert.equal((await office('/remobile/http-client.js')).status,200);
  assert.equal((await office('/api/login',{username,password},{origin:'https://other.invalid'})).status,403);
  assert.equal((await office('/api/session',null,{host:'other.invalid'})).status,403);
  for(const name of [host,host+':443',host.toUpperCase()+':443']){
    const headers={host:name};
    assert.equal((await site('/cabinet/',null,headers)).status,200);
    assert.equal((await site('/api/customer/signed-in',null,headers)).status,200);
    assert.equal((await office('/office/',null,headers)).headers.location,origin+'/cabinet/#login');
    assert.equal((await office('/api/session',null,headers)).status,401);
    assert.equal((await office('/remobile/http-client.js',null,headers)).status,200);
    assert.equal((await office('/api/sign-in',{login:username,password},{...headers,origin:'https://other.invalid'})).status,403);
  }
  for(const name of ['other.invalid',host+':80',host+':8443',host+'.invalid',host+':0443']){
    const headers={host:name,'x-forwarded-host':host};
    assert.equal((await site('/cabinet/',null,headers)).status,403);
    assert.equal((await office('/office/',null,headers)).status,403);
  }
  const signed=await office('/api/sign-in',{login:username,password});
  assert.equal(signed.status,200);
  assert.equal(signed.json().scope,'staff');
  assert.ok(signed.set.startsWith('__Host-remobile_office=')&&signed.set.includes('Secure')&&signed.set.includes('HttpOnly'));
  const staff={cookie:signed.cookie,'x-remobile-client':signed.json().client};
  assert.equal((await office('/api/workspace',null,{cookie:signed.cookie})).status,401);
  assert.equal((await office('/office/',null,staff)).status,200);
  const session=(await office('/api/session',null,staff)).json().session;
  assert.equal(session.role,'owner');assert.equal(session.portalOrigin,origin);
  const ensure=async id=>(await office('/api/portal/ensure-id',{orderId:id},staff)).json().customerId;
  const customerId=await ensure(orderId);
  assert.match(customerId,/^[1-9]\d{7}$/);assert.equal(await ensure(state.orders[1].id),customerId);
  const info=(await office('/api/portal/order?orderId='+orderId,null,staff)).json();
  assert.equal(info.customerId,customerId);
  const invite=(await office('/api/portal/invite',{orderId,revision:info.revision},staff)).json();
  assert.equal(invite.customerId,customerId);
  const activation={customerId,password:clientPassword,consent:true,code:invite.code};
  const activated=await site('/api/customer/activate',activation);
  assert.equal(activated.status,200);
  assert.ok(activated.set.startsWith('__Host-remobile_customer=')&&activated.set.includes('Secure')&&activated.set.includes('HttpOnly'));
  assert.equal(activated.json().devices.flatMap(d=>d.orders).length,1);
  assert.equal((await office('/api/session',null,{cookie:activated.cookie})).status,401);
  assert.equal((await site('/api/customer/signed-in',null,staff)).json().signedIn,false);
  const both={...staff,cookie:activated.cookie+'; '+signed.cookie};
  assert.equal((await office('/api/session',null,both)).json().session.role,'owner');
  assert.equal((await site('/api/customer/session',null,both)).json().user.customerId,customerId);
  assert.equal((await office('/api/logout',{},both)).status,200);
  assert.equal((await office('/api/session',null,both)).status,401);
  assert.equal((await site('/api/customer/signed-in',null,both)).json().signedIn,true);
  const renew=await office('/api/sign-in',{login:customerId,password:clientPassword},both);
  assert.equal(renew.status,200);
  assert.equal(renew.json().scope,'customer');
  assert.equal(renew.json().user.customerId,customerId);
  assert.equal(renew.json().devices.flatMap(d=>d.orders).length,1);
  assert.equal((await site('/api/customer/signed-in',null,both)).json().signedIn,false);
  assert.equal((await site('/api/customer/signed-in',null,{cookie:renew.cookie})).json().signedIn,true);
  assert.equal((await office('/api/session',null,{cookie:renew.cookie})).status,401);
  assert.equal((await site('/api/customer/login',{login:customerId,password:clientPassword})).status,200);
  const file=await snapshot(portalDbPath,folder),out=join(folder,'restored.sqlite');
  await restore(file,out);
  const recovered=new DatabaseSync(out,{readOnly:true});
  assert.equal(recovered.prepare('SELECT count(*) n FROM customer_identifiers WHERE customer_id=? AND account_id IS NOT NULL').get(customerId).n,1);
  assert.equal(recovered.prepare('SELECT count(*) n FROM customer_sessions').get().n,0);
  recovered.close();
  console.log('Unified entry OK: owner, ID, invitation, activation, isolation, sign out, backup and restore.');
}finally{
  if(portal?.listening)await new Promise(done=>portal.close(done));
  if(crm?.listening)await new Promise(done=>crm.remobileShutdown(done));
  rmSync(folder,{recursive:true,force:true});
}
