import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {createApplication} from '../server/self-host/index.mjs';
import {passwordHash} from '../server/self-host/auth.mjs';
import {projectHistory,journal} from '../public/remobile/finance-history.js';
import {focusedTransactions,transactionList,reversible} from '../public/remobile/reports.js';
import {emptyState} from '../server/domain.mjs';
import {payrollProjection} from '../public/remobile/payroll.js';

const db=openDatabase(':memory:'),sql=db.sqlite,origin='https://service.invalid';
const at='2025-03-31T21:15:00Z',pay='Выплата заработной платы';
const password=randomUUID(),username=randomUUID();
const handle=createApplication({db,origin,username,hash:passwordHash(password),secret:randomUUID()});
const path='/api/finance/history';
const call=(cookie='',url=path,body)=>handle(new Request(origin+url,{headers:{origin,cookie},
  ...(body?{method:'POST',body:JSON.stringify(body)}:{})}));
try{
  sql.prepare('INSERT INTO remobile_imports VALUES (?,?,?,?,?)').run('complete','transactions',4,1,at);
  sql.prepare('INSERT INTO remobile_imports VALUES (?,?,?,?,?)').run('partial','transactions',2,0,at);
  for(const [id,method,category,signedKopeks,run='complete'] of [
    ['cash','Наличными','Оплата',50000],['wages','По карте',pay,-12000],['unknown','Другое','Покупки',-4000],
    ['transfer','Наличными','Перевод между кассами',-1500],['partial','По карте',pay,-25000,'partial'],
  ]){
    const row={at,description:'<img src=x>',category,method,signedKopeks,document:'Документ '+id,
      recipient:'Тестовый получатель',sourceFields:{private:'Не в списке'}};
    sql.prepare('INSERT INTO remobile_legacy VALUES (?,?,?,?,?,?,?,?)')
      .run(id,run,'transactions','Сервис',id,at,'тест',JSON.stringify(row));
  }
  assert.equal((await call()).status,401);
  const login=async name=>(await call('','/api/login',{username:name,password})).headers.get('set-cookie').split(';')[0];
  const owner=await login(username);
  for(const role of ['manager','technician','admin']){
    const user='test-'+role;
    assert.equal((await call(owner,'/api/staff',{action:'create',username:user,password,role,name:user})).status,200);
    assert.equal((await call(await login(user))).status,role==='admin'?200:403);
  }
  assert.equal((await call(owner,path+'?mode=demo')).status,403);
  const response=await call(owner);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const {records}=await response.json();
  assert.equal(records.length,4);
  assert(!JSON.stringify(records).includes('sourceFields'));
  const s=emptyState(),u={ledger:projectHistory(records),financeRange:'all',q:''};
  const before=JSON.stringify(s);
  assert.equal(journal(s,u).length,4);
  for(const item of u.ledger)assert(!reversible(item));
  assert.equal(focusedTransactions(s,{...u,financeAccount:'bank'}).length,1);
  assert.equal(focusedTransactions(s,{...u,financeAccount:'cash'}).length,2);
  assert.equal(focusedTransactions(s,{...u,financeSource:'wages'})[0].amount,12000);
  assert.equal(focusedTransactions(s,{...u,financeSource:'current'}).length,0);
  assert.equal(focusedTransactions(s,{...u,financeDirection:'transfer'}).length,1);
  assert.equal(focusedTransactions(s,{...u,financeDirection:'out'}).length,2);
  assert.equal(focusedTransactions(s,{...u,financeRange:'custom',financeFrom:'2025-04-01',financeTo:'2025-04-01'}).length,4);
  assert.equal(focusedTransactions(s,{...u,financeRange:'custom',financeFrom:'2025-03-31',financeTo:'2025-03-31'}).length,0);
  assert(!transactionList(s,u).includes('<img'));
  assert.equal(payrollProjection(s).rows.length,0);
  assert.equal(JSON.stringify(s),before);
  assert.equal(sql.prepare('SELECT count(*) n FROM remobile_workspaces').get().n,0);
  assert.throws(()=>projectHistory([{id:'invalid',at,signedKopeks:0.1}]));
  console.log('Finance history OK: permissions, completed imports, Moscow dates, unknown methods, source filters and immutable cash/payroll.');
}finally{db.close();}
