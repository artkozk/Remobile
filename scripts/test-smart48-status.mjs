import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {smart48Summary} from '../public/remobile/smart48-status.js';

// Install the synthetic transport before the supplier singleton is imported.
// No real supplier login, process credentials, CRM account or browser is used.
process.env.REMOBILE_SMART48_EMAIL='synthetic@invalid.test';
process.env.REMOBILE_SMART48_PASSWORD=randomUUID();
const privateMarker='private-'+randomUUID();
let contacted=0,fail=false;
globalThis.fetch=async (input,options)=>{
  const url=new URL(input);
  contacted++;
  assert.equal(url.origin,'https://smart-48.ru');
  if(url.pathname==='/login'){
    if(options.method==='POST')return new Response(null,{status:302,headers:{location:'/my-account','set-cookie':'OCSESSID='+privateMarker}});
    return new Response('<form action="https://smart-48.ru/login" method="post"></form>',{headers:{'set-cookie':'OCSESSID=guest'}});
  }
  assert.equal(url.pathname,'/index.php');
  assert.equal(url.searchParams.get('route'),'product/search');
  assert.equal(url.searchParams.get('search').toLowerCase(),'iphone 11');
  assert.equal(options.method,'GET');
  assert.equal(options.headers.Cookie,'OCSESSID='+privateMarker);
  const html=(fail?'<a href="/login">Войти</a>':'<a href="/my-account">Кабинет</a>')+
    '<div id="prod123_wrap" class="product-layout"><h4 class="product-name">Дисплей iPhone 11 OLED</h4>'+
    '<div class="product_model">код: 234</div><p class="regular-price">1720₽</p>'+
    '<p class="text-available">В наличии</p></div>Показано с 1 по 1 из 1 (всего 1 страниц)';
  return new Response(html,{headers:{'content-type':'text/html'}});
};

const {createApplication}=await import('../server/self-host/index.mjs');
const {passwordHash}=await import('../server/self-host/auth.mjs');
const {openDatabase}=await import('../server/self-host/database.mjs');
const {smart48Session}=await import('../server/suppliers/smart48-session.mjs');
const {searchRememberedSuppliers}=await import('../server/suppliers/snapshots.mjs');
const {checkSmart48,recordSmart48,smart48Status,snapshotTtl}=await import('../server/suppliers/smart48-status.mjs');
const db=openDatabase(':memory:'),origin='https://invalid.test',password=randomUUID();
const app=createApplication({db,origin,username:'owner',hash:passwordHash(password),secret:randomUUID()});
const path='/api/suppliers/smart48/status';
const request=(url,cookie,body,source=origin)=>app(new Request(origin+url,{
  headers:{origin:source,...(cookie?{cookie}:{})},
  ...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)}),
}));
async function login(username){
  const res=await request('/api/login',null,{username,password});
  assert.equal(res.status,200);
  return res.headers.get('set-cookie').split(';',1)[0];
}
function safe(data){
  const serialized=JSON.stringify(data);
  for(const key of [process.env.REMOBILE_SMART48_EMAIL,process.env.REMOBILE_SMART48_PASSWORD,privateMarker,smart48Session.scope,'OCSESSID','prod123']){
    assert.ok(!serialized.includes(key));
  }
}
try{
  assert.equal((await request(path)).status,401);
  const owner=await login('owner');
  const pending=await (await request(path,owner)).json();
  assert.deepEqual(pending,{status:'pending',channel:'account',checkedAt:null,lastSuccessAt:null});
  assert.equal((await request(path,owner,{},'https://cross-origin.invalid')).status,403);
  assert.equal((await request(path+'?mode=demo',owner,{})).status,400);
  assert.equal((await request(path,owner,{query:'another'})).status,400);
  const staff=[];
  for(const role of ['admin','technician','manager']){
    const add=await request('/api/staff',owner,{action:'create',name:role,username:role,role,password});
    assert.equal(add.status,200);
    const user=await login(role);
    staff.push(user);
    assert.equal((await request(path,user)).status,403);
    assert.equal((await request(path,user,{})).status,403);
    const session=await (await request('/api/session',user)).json();
    assert.ok(!JSON.stringify(session).includes('smart48'));
    safe(session);
  }
  assert.equal(contacted,0);
  const [a,b]=await Promise.all([request(path,owner,{}),request(path,owner,{})]);
  const result=await a.json();
  assert.equal(result.status,'verified');
  assert.equal(result.channel,'account');
  assert.equal(result.lastSuccessAt,result.checkedAt);
  assert.ok(Number.isFinite(Date.parse(result.lastSuccessAt)));
  assert.deepEqual(await b.json(),result);
  safe(result);
  assert.equal(contacted,3);
  assert.ok((await (await request(path,owner,{})).json()).retrySeconds>0);
  assert.equal(contacted,3);
  assert.match(smart48Summary(result),/Цены подтверждены[\s\S]+Цены кабинета[\s\S]+МСК/);
  const fresh=Date.parse(result.lastSuccessAt);
  const status=()=>smart48Status(db);
  assert.equal(smart48Status(db,{now:()=>fresh+snapshotTtl}).status,'stale');
  assert.equal(smart48Status(db,{session:null}).status,'pending');
  assert.equal(smart48Status(db,{session:{scope:'another'}}).lastSuccessAt,null);
  assert.equal(smart48Status(db,{session:{scope:'another',configured:false}}).status,'incomplete');
  const options={query:'iphone 11',supplier:'smart48',fresh:true,preview:true};
  const offers=await searchRememberedSuppliers(db,options);
  assert.equal(offers.offers[0].price,172000);
  const confirmed=status();
  assert.equal(confirmed.status,'verified');
  const cached=await searchRememberedSuppliers(db,{...options,fresh:false});
  assert.equal(cached.snapshot,true);
  safe(cached);
  assert.deepEqual(status(),confirmed);
  const lookup='/api/suppliers?supplier=smart48&q=iphone%2011&preview=1';
  for(const user of staff){
    const data=await (await request(lookup,user)).json();
    safe(data);
    assert.equal(data.offers[0].price,172000);
    assert.equal(data.offers[0].priceScope,'Цена кабинета Smart48');
    assert.equal(data.offers[0].stock,null);
    assert.equal(data.offers[0].availability,'in_stock');
    assert.equal(data.suppliers[0].priceChannel,undefined);
  }
  fail=true;
  const rejected=await searchRememberedSuppliers(db,options);
  assert.equal(rejected.suppliers[0].status,'error');
  const blocked=status();
  assert.equal(blocked.status,'auth_error');
  assert.equal(blocked.lastSuccessAt,confirmed.lastSuccessAt);
  safe(blocked);
  for(const user of staff){
    const data=await (await request(lookup,user)).json();
    safe(data);
    assert.deepEqual(data.offers,[]);
    assert.equal(data.suppliers[0].errors[0].code,'supplier_check_failed');
    assert.doesNotMatch(JSON.stringify(data),/smart48_auth|priceChannel|кабинет|вход|lastSuccessAt/i);
  }
  const ownerError=await (await request(lookup,owner)).json();
  assert.equal(ownerError.suppliers[0].errors[0].code,'smart48_auth');
  assert.match(smart48Summary(blocked),/Вход не подтверждён/);
  const fake={suppliers:[{supplierId:'smart48',priceChannel:'public',status:'ok'}],offers:[]};
  const guest={session:null,now:()=>fresh+2000};
  recordSmart48(db,fake,guest);
  assert.equal(smart48Status(db,guest).status,'pending');
  const empty=await checkSmart48(db,{...guest,search:async()=>fake});
  assert.equal(empty.status,'no_prices');
  assert.equal(empty.lastSuccessAt,null);
  fake.offers.push({supplierId:'smart48',id:'public_smart48_123',price:10000});
  recordSmart48(db,fake,guest);
  assert.equal(smart48Status(db,guest).status,'verified');
  const offline=await checkSmart48(db,{session:null,now:()=>fresh+34000,search:async()=>{throw new Error(privateMarker);}});
  assert.equal(offline.status,'unavailable');
  assert.equal(offline.lastSuccessAt,new Date(fresh+2000).toISOString());
  safe(offline);
  recordSmart48(db,{...fake,fromCache:true},{session:null,now:()=>fresh+36000});
  assert.equal(smart48Status(db,guest).status,'unavailable');
  assert.deepEqual(status(),blocked);
  const metadata=db.sqlite.prepare('SELECT * FROM remobile_smart48_status').all();
  assert.equal(metadata.length,2);
  assert.ok(!JSON.stringify(metadata).includes(privateMarker));
  console.log('Smart48 · подтверждение цен, последний успех, ошибки, разделение кабинетов и права владельца проверены.');
}finally{db.close();}
