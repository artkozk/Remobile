// Simulate TLS termination using real loopback HTTP listeners and reserved
// .invalid names. Only temporary databases and random test accounts are used.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {request} from 'node:http';
import {createServer} from 'node:net';
import {mkdtempSync,realpathSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename,dirname,join} from 'node:path';
import {portalOrigins} from '../server/http.mjs';
import {startPortal} from '../server/portal/index.mjs';
import {startServer} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {openDatabase} from '../server/self-host/database.mjs';
import {emptyState} from '../server/domain.mjs';
import {printMarkup} from '../public/remobile/print.js';

const loop='127.0.0.1',old='https://old.invalid',main='https://new.invalid';
const root=realpathSync(tmpdir()),folder=mkdtempSync(join(root,'remobile-alias-'));
process.env={REMOBILE_LOCAL_ONLY:'1',REMOBILE_UNIFIED_LOGIN:'1',TMP:root,TEMP:root};
const dbPath=join(folder,'crm.sqlite'),portalDbPath=join(folder,'portal.sqlite');
const owner={login:'owner-'+randomUUID(),password:randomUUID()};
const customer={login:'guest-'+randomUUID(),password:randomUUID()};
const staffSetup={username:owner.login,hash:passwordHash(owner.password),secret:randomUUID()};
const state=emptyState(),createdAt=new Date().toISOString();
const order={id:randomUUID(),number:2001,customer:'Учебный клиент',device:'Телефон',createdAt,
  status:'new',parts:[],workLines:[],notes:[],priceConfirmed:false};
state.orders.push(order);
let portal,crm,officePort;
async function start(primary,alias=''){
  process.env.REMOBILE_PORTAL_ORIGIN=primary;
  process.env.REMOBILE_PORTAL_ALIAS=alias;
  const probe=createServer();
  probe.listen(0,loop);await once(probe,'listening');
  officePort=probe.address().port;
  await new Promise(resolve=>probe.close(resolve));
  crm=startServer({...staffSetup,dbPath,portalDbPath,officePort,host:loop,port:0,origin:'http://127.0.0.3:12161'});
  await once(crm,'listening');
  portal=startPortal({dbPath,portalDbPath,port:0,trustProxy:true});
  await once(portal,'listening');
}
async function stop(){
  if(portal?.listening)await new Promise(resolve=>portal.close(resolve));
  if(crm?.listening)await new Promise(resolve=>crm.remobileShutdown(resolve));
}
function send(origin,path,body,more={}){
  const host=new URL(origin).host;
  const site=path.startsWith('/api/customer/')||!/^\/(api\/|office\/|login)/.test(path);
  const port=site?portal.address().port:officePort;
  const headers={host,origin,'x-forwarded-host':host,'x-forwarded-proto':'https','content-type':'application/json',...more};
  if(headers.origin===undefined)delete headers.origin;
  return new Promise((resolve,reject)=>{
    const req=request({host:loop,port,path,method:body?'POST':'GET',headers,agent:false},res=>{
      const chunks=[];
      res.on('data',chunk=>chunks.push(chunk));
      res.on('end',()=>{
        const html=Buffer.concat(chunks).toString('utf8');
        const set=res.headers['set-cookie']?.[0]||'';
        resolve({status:res.statusCode,headers:res.headers,html,json:()=>JSON.parse(html),set,cookie:set.split(';')[0]});
      });
    });
    req.on('error',reject);req.end(body?JSON.stringify(body):undefined);
  });
}
function cookieHeaders(response,scope){
  assert.equal(response.status,200);
  assert.ok(response.set.startsWith('__Host-remobile_'+scope+'='));
  assert.match(response.set,/; Secure/);
  assert.match(response.set,/; HttpOnly/);
  assert.match(response.set,/; Path=\//);
  assert.doesNotMatch(response.set,/Domain=/i);
  return {cookie:response.cookie,...(scope==='office'?{'x-remobile-client':response.json().client}:{})};
}
const staffAt=async(origin,headers)=>(await send(origin,'/api/session',null,headers)).json().session;
const customerAt=async(origin,headers)=>(await send(origin,'/api/customer/signed-in',null,headers)).json().signedIn;
try{
  for(const alias of [main,main+':8888','http://old.invalid',old+'/',old+'/cabinet',old+'?x',old+'#x',
    'https://user@old.invalid','https://*.invalid','https://old.invalid.']){
    assert.throws(()=>portalOrigins(main,alias));
  }
  assert.throws(()=>portalOrigins('http://127.0.0.1',old));
  const db=openDatabase(dbPath);
  db.sqlite.prepare("INSERT INTO remobile_workspaces(id,data,updated_at) VALUES ('real',?,?)").run(JSON.stringify(state),createdAt);
  db.close();
  await start(old);
  assert.equal((await send(main,'/')).status,403);
  assert.equal((await send(main,'/api/session')).status,403);
  const oldStaff=cookieHeaders(await send(old,'/api/sign-in',owner),'office');
  const oldCustomer=cookieHeaders(await send(old,'/api/customer/register',{...customer,consent:true}),'customer');
  const customerId=(await send(old,'/api/portal/ensure-id',{orderId:order.id},oldStaff)).json().customerId;
  assert.match(customerId,/^[1-9]\d{7}$/);
  assert.equal((await staffAt(old,oldStaff)).portalOrigin,old);
  await stop();
  await start(main,old);
  // Both old sessions survive the restart, but neither works on the new host.
  assert.equal((await staffAt(old,oldStaff)).role,'owner');
  assert.equal(await customerAt(old,oldCustomer),true);
  assert.equal((await send(main,'/api/session',null,oldStaff)).status,401);
  assert.equal(await customerAt(main,oldCustomer),false);
  const newStaff=cookieHeaders(await send(main,'/api/sign-in',owner),'office');
  const newCustomer=cookieHeaders(await send(main,'/api/sign-in',customer),'customer');
  assert.equal((await send(old,'/api/session',null,newStaff)).status,401);
  assert.equal(await customerAt(old,newCustomer),false);
  for(const [origin,other,staff,guest] of [[main,old,newStaff,newCustomer],[old,main,oldStaff,oldCustomer]]){
    const host=new URL(origin).host;
    const site=await send(origin,'/',null,{host:host.toUpperCase()+':443',origin:undefined});
    assert.equal(site.status,200);
    assert.ok(site.html.includes('rel="canonical" href="'+main+'/"'));
    assert.ok((await send(origin,'/sitemap.xml')).html.includes('<loc>'+main+'/</loc>'));
    assert.equal((await send(origin,'/cabinet')).headers.location,origin+'/cabinet/');
    assert.equal((await send(origin,'/office/')).headers.location,origin+'/cabinet/#login');
    assert.equal((await send(origin,'/office/',null,staff)).status,200);
    assert.equal((await send(origin,'/api/session',null,guest)).status,401);
    const session=await staffAt(origin,staff);
    assert.equal(session.portalOrigin,main);
    assert.equal((await send(origin,'/api/portal/ensure-id',{orderId:order.id},staff)).json().customerId,customerId);
    const receipt=printMarkup(state,order,'intake','real',undefined,{customerId,portalOrigin:session.portalOrigin});
    assert.ok(receipt.includes(main+'/cabinet/')&&!receipt.includes(old));
    for(const headers of [
      {origin:other},{origin:'https://other.invalid'},{origin:'null'},{host:'foreign.invalid'},{host:host+':80'},
      {'x-forwarded-host':new URL(other).host},{'x-forwarded-proto':'http'},{'x-forwarded-port':'8443'},
      {forwarded:'host='+new URL(other).host},{origin:other,'x-forwarded-host':new URL(other).host},
    ]){
      for(const path of ['/cabinet/','/api/customer/session','/office/','/api/session'])
        assert.equal((await send(origin,path,null,headers)).status,403);
    }
    for(const headers of [{origin:other},{origin:undefined},{'sec-fetch-site':'cross-site'}]){
      assert.equal((await send(origin,'/api/sign-in',owner,headers)).status,403);
      assert.equal((await send(origin,'/api/logout',{},{...staff,...headers})).status,403);
      assert.equal((await send(origin,'/api/customer/logout',{},{...guest,...headers})).status,403);
    }
    assert.equal((await staffAt(origin,staff)).role,'owner');
    assert.equal(await customerAt(origin,guest),true);
  }
  assert.equal((await send(main,'/api/logout',{},newStaff)).status,200);
  assert.equal((await send(main,'/api/customer/logout',{},newCustomer)).status,200);
  assert.equal((await send(main,'/api/session',null,newStaff)).status,401);
  assert.equal(await customerAt(main,newCustomer),false);
  assert.equal((await staffAt(old,oldStaff)).role,'owner');
  assert.equal(await customerAt(old,oldCustomer),true);
  const renewed=cookieHeaders(await send(old,'/api/sign-in',customer,oldCustomer),'customer');
  assert.equal(await customerAt(old,oldCustomer),false);
  assert.equal(await customerAt(old,renewed),true);
  const updated=cookieHeaders(await send(old,'/api/sign-in',owner),'office');
  assert.equal((await staffAt(old,updated)).portalOrigin,main);
  for(let i=0;i<6;i++){
    const attempt=await send(i%2?old:main,'/api/login',{username:owner.login,password:randomUUID()});
    assert.equal(attempt.status,i<5?401:429);
  }
  console.log('Portal alias OK: restart, both sessions, origin checks, shared IDs and rate limits, canonical and print.');
}finally{
  await stop();
  const target=realpathSync(folder);
  assert.ok(dirname(target)===root&&/^remobile-alias-[a-zA-Z0-9]{6}$/.test(basename(target)));
  rmSync(target,{recursive:true,force:true});
}
