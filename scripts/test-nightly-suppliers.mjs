import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {openDatabase} from '../server/self-host/database.mjs';

// Import the singleton only after isolating its transport and credentials.
let externalCalls=0;
globalThis.fetch=async()=>{externalCalls++;throw new Error('Unexpected request');};
const marker=randomUUID();
process.env.REMOBILE_SMART48_REQUIRE_ACCOUNT='1';
process.env.REMOBILE_SMART48_EMAIL='synthetic@example.invalid';
process.env.REMOBILE_SMART48_PASSWORD=marker;
const {createSmart48Session,smart48Session}=await import('../server/suppliers/smart48-session.mjs');
const {smart48Status}=await import('../server/suppliers/smart48-status.mjs');
const {searchSupplier}=await import('../server/suppliers/catalog.mjs');
const {refreshSupplierSnapshots,searchRememberedSuppliers}=await import('../server/suppliers/snapshots.mjs');
assert.equal(smart48Session.configured,true);
assert.equal(createSmart48Session(),null);
for(const credentials of [{},{email:'synthetic@example.invalid'},{email:' ',password:marker}]){
  const session=createSmart48Session({...credentials,requireAccount:true});
  assert.equal(session.configured,false);
  assert.equal(session.cacheAllowed,false);
  const result=await searchSupplier('smart48','iphone 11',{session});
  assert.equal(result.priceChannel,'account');
  assert.equal(result.errors[0].code,'smart48_auth');
  assert.deepEqual(result.offers,[]);
}

// A bad configuration exits before any attempt to initialize a database.
const cli=fileURLToPath(new URL('./refresh-supplier-snapshots.mjs',import.meta.url));
for(const [flag,message] of [['1',/Smart48/],['invalid',/Smart48/],['0',/REMOBILE_DB/]]){
  const env={REMOBILE_SMART48_REQUIRE_ACCOUNT:flag,REMOBILE_DB:':memory:'};
  if(process.platform==='win32')env.SystemRoot=process.env.SystemRoot;
  const sqliteFlag=process.execArgv.filter(option=>option==='--experimental-sqlite');
  const run=spawnSync(process.execPath,[...sqliteFlag,cli],{env,encoding:'utf8'});
  assert.equal(run.status,2);
  assert.match(run.stderr,message);
  assert.equal(run.stdout,'');
}

const db=openDatabase(':memory:');
try{
  let time=Date.parse('2026-12-22T00:00:00Z'),mode='ok';
  const now=()=>time,seen=[];
  const search=async options=>{
    seen.push(options);
    const supplierId=options.supplier,smart=supplierId==='smart48';
    const priceChannel=smart&&mode!=='guest'?'account':'public';
    const checkedAt=new Date(time).toISOString();
    if(smart&&mode==='offline')throw new Error(marker);
    const errors=smart&&['timeout','smart48_auth'].includes(mode)?[{code:mode,message:marker}]:[];
    const status=errors.length?'partial':'ok';
    return {checkedAt,suppliers:[{supplierId,priceChannel,checkedAt,status,errors}],
      offers:[{id:priceChannel+'_'+supplierId+'_1',supplierId,price:mode==='ok'?172000:190000}]};
  };
  const run=()=>refreshSupplierSnapshots(db,{search,now,details:true,pause:async()=>{}});
  const orders=[
    {device:'iPhone 11 '+marker,serviceId:'display'},
    {device:'Xiaomi Redmi Note 12 Pro',serviceId:'charging'},
    {device:'Samsung Galaxy A52 5G',serviceId:'battery'},
    {device:'Sony DualSense',serviceId:'joystick'},
    {device:'Honor 90 Иван +7 000 000-00-00'},
    {device:'Redmi Note 12 '+marker},
    {device:'Test 25 private@example.invalid'},
    {device:'123456789012345'},
    {device:'iPhone 15',status:'issued'},
  ].map(row=>({status:'repair',client:marker,comment:marker,...row}));
  const workspace=JSON.stringify({orders});
  db.sqlite.prepare("INSERT INTO remobile_workspaces VALUES ('real',0,?,?)").run(workspace,new Date(time).toISOString());
  const add=db.sqlite.prepare("INSERT INTO remobile_supplier_snapshots(model,component,supplier_id,last_requested_at) VALUES (?,?,'liberti',?)");
  add.run('redmi note 12 '+marker,'display',time);
  add.run('samsung a52 5g '+marker,'battery',time);
  add.run('iphone 12',marker,time);
  add.run('pixel 7 pro','camera',time);
  add.run('iphone 14','display',time-31*86400000);
  const initial=await run();
  assert.deepEqual(seen.map(item=>item.query),['iphone 11','xiaomi redmi note 12 pro','samsung a52 5g','sony dualsense','pixel 7 pro'].flatMap(query=>[query,query]));
  assert.ok(!JSON.stringify(seen).includes(marker));
  assert.equal(initial.updated,10);
  assert.equal(initial.failed,0);
  assert.equal(initial.suppliers.smart48.channel,'account');
  assert.equal(initial.suppliers.liberti.channel,'public');
  const snapshot=()=>db.sqlite.prepare("SELECT checked_at,data FROM remobile_supplier_snapshots WHERE supplier_id='smart48' ORDER BY model").all();
  const original=snapshot(),confirmed=smart48Status(db,{now});
  assert.equal(confirmed.status,'verified');
  for(mode of ['offline','timeout','guest','smart48_auth']){
    time+=60_000;
    const report=await run(),status=smart48Status(db,{now});
    assert.equal(report.suppliers.liberti.updated,5);
    assert.equal(report.suppliers.smart48.failed,5);
    assert.equal(report.failed,5);
    const auth=['guest','smart48_auth'].includes(mode);
    assert.equal(report.suppliers.smart48.authErrors,auth?5:0);
    assert.equal(status.status,auth?'auth_error':'unavailable');
    assert.equal(status.lastSuccessAt,confirmed.lastSuccessAt);
    assert.deepEqual(snapshot(),original);
    for(const text of [marker,'iphone',smart48Session.scope])assert.ok(!JSON.stringify(report).includes(text));
    if(!auth){
      const cached=await searchRememberedSuppliers(db,{supplier:'smart48',query:'iphone 11',component:'display',preview:true},{search,now});
      assert.equal(cached.snapshot,true);
      assert.equal(cached.offers[0].price,172000);
    }
  }
  assert.equal(db.sqlite.prepare("SELECT data FROM remobile_workspaces WHERE id='real'").get().data,workspace);
  mode='ok';
  seen.length=0;
  orders.push({status:'repair',device:'Samsung Galaxy A34',serviceId:'other',workName:'Переклейка стекла дисплея',
    workLines:[{component:'backGlass',name:marker},{component:'frontGlass'},{component:marker}]});
  db.sqlite.prepare("UPDATE remobile_workspaces SET data=? WHERE id='real'").run(JSON.stringify({orders}));
  add.run('samsung a56','cameraGlass',time);
  const updated=await run();
  assert.equal(updated.failed,0);
  for(const supplier of ['smart48','liberti']){
    const components=model=>seen.filter(item=>item.query===model&&item.supplier===supplier).map(item=>item.component).sort();
    assert.deepEqual(components('samsung a34'),['backGlass','frontGlass']);
    assert.deepEqual(components('samsung a56'),['cameraGlass']);
  }
  assert.ok(!JSON.stringify(seen).includes(marker));
  assert.equal(externalCalls,0);
}finally{db.close();}
console.log('Ночное обновление · кабинет, безопасные модели, раздельные ошибки и сохранение последней цены проверены.');
