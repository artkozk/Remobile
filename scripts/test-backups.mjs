import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {createApplication} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {importBatch} from '../server/legacy.mjs';
import {createBackupResponse} from '../server/launch.mjs';
import {balance,available,dueFor} from '../public/remobile/shared.js';

const folder=mkdtempSync(join(tmpdir(),'remobile-backup-'));
const path=name=>join(folder,name);
const employees=['Мастер тестовой смены'];
const origin='http://127.0.0.1:12160',password=randomUUID();
const config={origin,localOnly:true,username:'test-owner',hash:passwordHash(password),secret:randomUUID()};
const runEnv={...process.env,REMOBILE_DB:path('source.sqlite'),REMOBILE_BACKUPS:folder};
const restoreArgs=(source,target)=>['scripts/restore-self-host.mjs',path(source),path(target)];
function restore(source,target){
  const stdout=execFileSync(process.execPath,restoreArgs(source,target),{env:runEnv,encoding:'utf8'});
  return JSON.parse(stdout);
}
function reject(source,target){
  const command=spawnSync(process.execPath,restoreArgs(source,target),{env:runEnv,encoding:'utf8'});
  assert.equal(command.status,1);
  assert.doesNotMatch(command.stderr,/private-test-record/);
}
const call=(app,route,headers={},body)=>app(new Request(origin+route,{
  headers:{origin,...headers},...(body===undefined?{}:{method:'POST',body:typeof body==='string'?body:JSON.stringify(body)}),
}));
async function login(app,username){
  const result=await call(app,'/api/login',{},{username,password});
  assert.equal(result.status,200);
  const {client}=await result.json();
  return {cookie:result.headers.get('set-cookie').split(';',1)[0],...(client?{'x-remobile-client':client}:{})};
}

async function exerciseSource(db){
  const app=createApplication({db,...config});
  const owner=await login(app,config.username);
  const add=await call(app,'/api/staff',owner,{action:'create',username:'test-tech',name:'Тестовый мастер',password,role:'technician'});
  assert.equal(add.status,200);
  const tech=await login(app,'test-tech');
  const invitation=await call(app,'/api/staff/invitations',owner,{action:'create',name:'Ожидает регистрации',role:'manager'});
  assert.equal(invitation.status,200);
  const {code}=await invitation.json();
  assert.ok(code);
  let {state}=await loadWorkspace(db,'real',false);
  state.settings.employees=employees;
  db.sqlite.prepare('UPDATE remobile_workspaces SET data=? WHERE id=?').run(JSON.stringify(state),'real');
  const csv='Имя;Телефон\r\nТест обмена;+70000000075';
  const preview=await (await call(app,'/api/transfer/preview?kind=clients',owner,csv)).json();
  assert.equal(preview.inserted,1);
  const applied=await call(app,'/api/transfer/apply?kind=clients',{...owner,'x-transfer-id':preview.ticket},'');
  assert.equal(applied.status,200);
  const source=await loadWorkspace(db,'real',false);
  let current=source;
  const command=async(type,payload)=>{
    current=await mutateWorkspace(db,'real',{requestId:randomUUID(),revision:current.revision,command:{type,payload}},'qa');
    assert.ok(!current.conflict);
    return current.resultId;
  };
  const stockId=await command('stock.receive',{name:'Аккумулятор',sku:'TEST',quantity:6,unitCost:9000,saleKopeks:10000});
  const intake=(deposit=0)=>command('order.intakeWithPart',{
    order:{customer:'Тест приёмки',device:'Телефон',master:'Тестовый мастер',pricingMode:'included',deposit,account:'cash'},
    selection:{source:'stock',partId:stockId,serviceId:'battery',repairTotalKopeks:30000},
  });
  const orderId=await intake(5001);
  await command('order.status',{orderId,status:'ready'});
  await command('order.issue',{orderId,expectedStatus:'ready',expectedDueKopeks:24999,paymentMethod:'split',
    payments:[{account:'cash',amount:10000},{account:'bank',amount:14999}]});
  const saleId=await command('sale.create',{cashKopeks:19000,discountKopeks:1000,lines:[{kind:'stock',stockId,quantity:2,unitPriceKopeks:10000}]});
  const lineId=current.state.sales[0].lines[0].id;
  await command('sale.refund',{saleId,account:'cash',expectedAmountKopeks:9500,reason:'Синтетический возврат',
    lines:[{lineId,quantity:1,restock:true}]});
  await intake();
  await importBatch(db,{kind:'transactions',runId:'test-archive-1',expected:1,complete:true,records:[{
    id:'test-tx-one',data:{signedKopeks:1500,legacy:true},
  }]});
  await importBatch(db,{kind:'transactions',runId:'test-archive-2',expected:2,complete:false,records:[{
    id:'test-tx-two',data:{signedKopeks:-500,legacy:true},
  }]});
  const snapshot=await loadWorkspace(db,'real',false);
  const json=await (await createBackupResponse(db,'real')).text();
  assert.ok(!json.includes(password)&&!json.includes(config.hash)&&!json.includes(config.secret)&&!json.includes(code));
  assert.doesNotMatch(json,/remobile_staff|remobile_sessions|password_hash/);
  writeFileSync(path('data.json'),json);
  // A raw legacy snapshot may include cookies valid at the time it was taken.
  db.sqlite.prepare('VACUUM INTO ?').run(path('older.sqlite'));
  const protectedName='remobile-1.sqlite.gz';
  writeFileSync(path(protectedName),'unrelated');
  for(let day=1;day<=14;day++)writeFileSync(path('remobile-2000-01-'+String(day).padStart(2,'0')+'T00-00-00-000Z.sqlite.gz'),'test rotation');
  execFileSync(process.execPath,['scripts/backup-self-host.mjs'],{env:runEnv});
  assert.equal(readFileSync(path(protectedName),'utf8'),'unrelated');
  const files=readdirSync(folder).filter(file=>file.endsWith('.sqlite.gz')&&file!==protectedName).sort();
  assert.equal(files.length,14);
  assert.ok(!files.includes('remobile-2000-01-01T00-00-00-000Z.sqlite.gz'));
  assert.equal((await call(app,'/api/session',owner)).status,200);
  assert.equal((await call(app,'/api/session',tech)).status,200);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_staff_invitations').get().n,1);
  assert.deepEqual(await loadWorkspace(db,'real',false),snapshot);
  return {owner,tech,orderId,backup:files.at(-1),snapshot,code};
}

async function verify(name,source,full){
  const db=openDatabase(path(name));
  try{
    assert.equal(db.sqlite.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_sessions').get().n,0);
    assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_staff_invitations').get().n,0);
    assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_staff').get().n,full?1:0);
    assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_staff_log').get().n,full?2:0);
    assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_imports WHERE completed=0').get().n,1);
    assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_legacy').get().n,2);
    const data=await loadWorkspace(db,'real',false),{state}=data;
    assert.deepEqual(data,source.snapshot);
    assert.deepEqual(state.settings.employees,employees);
    assert.equal(state.clients.length,1);
    assert.equal(balance(state,'cash'),24501);
    assert.equal(balance(state,'bank'),14999);
    assert.equal(state.stock[0].quantity,4);
    assert.equal(available(state,state.stock[0]),3);
    const issued=state.orders.find(row=>row.id===source.orderId);
    assert.equal(issued.status,'issued');
    assert.equal(dueFor(state,issued),0);
    assert.equal(issued.parts[0].status,'consumed');
    assert.equal(state.sales[0].refunds[0].amountKopeks,9500);
    const app=createApplication({db,...config});
    // Same signing key as before rollback. No previous session can come back.
    for(const headers of [source.owner,source.tech])assert.equal((await call(app,'/api/session',headers)).status,401);
    assert.equal((await call(app,'/api/register',{},{code:source.code,username:'resurrected',password})).status,400);
    const owner=await login(app,config.username);
    const csv=await (await call(app,'/api/transfer/export?kind=clients',owner)).text();
    const duplicate=await (await call(app,'/api/transfer/preview?kind=clients',owner,csv)).json();
    assert.equal(duplicate.errors,0);
    assert.equal(duplicate.inserted,0);
    assert.ok(duplicate.duplicates>0);
    if(full){
      const worker=await login(app,'test-tech');
      const session=await (await call(app,'/api/session',worker)).json();
      assert.equal(session.session.scope,'own');
    }else{
      assert.equal((await call(app,'/api/login',{},{username:'test-tech',password})).status,401);
    }
  }finally{db.close();}
}

try{
  const db=openDatabase(path('source.sqlite'));
  let source;
  try{source=await exerciseSource(db);}finally{db.close();}
  writeFileSync(path('unzipped.sqlite'),gunzipSync(readFileSync(path(source.backup))));
  const copied=openDatabase(path('unzipped.sqlite'));
  try{
    assert.equal(copied.sqlite.prepare('SELECT COUNT(*) n FROM remobile_sessions').get().n,0);
    assert.equal(copied.sqlite.prepare('SELECT COUNT(*) n FROM remobile_staff_invitations').get().n,0);
  }finally{copied.close();}
  for(const [input,target,full] of [
    [source.backup,'from-archive.sqlite',true],['older.sqlite','from-legacy.sqlite',true],
    ['data.json','from-json.sqlite',false],['data.json','initialised.sqlite',false],
  ]){
    if(target==='initialised.sqlite')openDatabase(path(target)).close();
    const report=restore(input,target);
    assert.equal(report.revision,source.snapshot.revision);
    assert.equal(report.staff,full?1:0);
    await verify(target,source,full);
  }
  writeFileSync(path('broken.gz'),readFileSync(path(source.backup)).subarray(0,90));
  reject('broken.gz','failed.sqlite');
  assert.equal(existsSync(path('failed.sqlite')),false);
  const json=JSON.parse(readFileSync(path('data.json'),'utf8'));
  json.records[0].run_id='invalid-run';
  writeFileSync(path('broken.json'),JSON.stringify(json));
  reject('broken.json','failed.sqlite');
  assert.equal(existsSync(path('failed.sqlite')),false);
  writeFileSync(path('broken.json'),'{"name":"private-test-record"} trailing');
  reject('broken.json','failed.sqlite');
  writeFileSync(path('blocked.sqlite-wal'),'keep');
  reject(source.backup,'blocked.sqlite');
  assert.equal(readFileSync(path('blocked.sqlite-wal'),'utf8'),'keep');
  const original=readFileSync(path('source.sqlite'));
  for(const file of ['data.json',source.backup,'older.sqlite'])reject(file,'source.sqlite');
  assert.ok(original.equals(readFileSync(path('source.sqlite'))));
  assert.deepEqual(readdirSync(folder).filter(name=>name.startsWith('.remobile-')),[]);
  console.log('Verified JSON, raw and compressed SQLite restoration, staff, session revocation, transfers, issue, sale refund, balances, stock and rejection of damaged archives.');
}finally{
  if(dirname(resolve(folder))===resolve(tmpdir()))rmSync(folder,{recursive:true,force:true});
}
