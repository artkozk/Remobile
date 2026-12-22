// Real migrations, archive projection and domain commands, all in memory.
import assert from 'node:assert/strict';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {workspaceResponse} from '../server/self-host/access.mjs';
import {hydrateLegacy} from '../server/legacy.mjs';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {printMarkup,printRevision,matchesPrintCustomer} from '../public/remobile/print.js';

const at='2026-03-10T09:00:00Z';
const text=html=>html.replace(/<[^>]*>/g,'').replace(/\s/g,'');
const db=openDatabase(':memory:');
try{
  const examples=[[1500,'1500'],['1 200,50 — 2 300 ₽','1200,50—2300₽'],['500+300','500+300'],[0,'0'],
    [null,null],['=IMPORT(12345)',null],['1200-1500 2000',null],['<i>123</i>',null]];
  db.sqlite.prepare('INSERT INTO remobile_imports VALUES (?,?,?,?,?)').run('run','orders',examples.length,1,at);
  const insert=db.sqlite.prepare('INSERT INTO remobile_legacy VALUES (?,?,?,?,?,?,?,?)');
  for(const [i,[estimate]] of examples.entries()){
    const id='old-'+i;
    const data={id,legacy:true,number:'A'+i,createdAt:at,status:'issued',issuedAt:at,customer:'Пример',device:'Телефон',
      workName:'Стоимость по архиву',agreedKopeks:987654,paidKopeks:987654,parts:[],sourceFields:{
        'Ориентировочная цена':estimate,'Комментарий приемщика':'PRIVATE','Пароль':'PRIVATE','Комплектация':'Чехол'}};
    insert.run(id,'run','orders','Сервис',id,at,'тест',JSON.stringify(data));
  }
  const {state}=await hydrateLegacy(db,{state:emptyState()});
  assert.equal(state.orders.length,examples.length);
  for(const [i,[,expected]] of examples.entries()){
    const o=state.orders.find(row=>row.id==='old-'+i);
    const intake=text(printMarkup(state,o,'intake'));
    assert.ok(intake.includes('Ориентировочнаястоимостьремонта:'+(expected??'')+'Ориентировочнаядатаготовности:'));
    assert.match(intake,/Предоплата:Ориентировочнаястоимостьремонта:/);
    assert.doesNotMatch(intake,/выгрузке|Предоплата:0/);
    assert.match(intake,/Комплектация:Чехол/);
    assert.doesNotMatch(intake,/PRIVATE|9876|IMPORT/);
    const issue=text(printMarkup(state,o,'package'));
    assert.match(issue,/Оплаченодопереноса:9876,54₽/);
    assert.match(issue,/Остатоккоплате:0₽/);
    assert.doesNotMatch(issue,/PRIVATE|Стоимостьпоархиву/);
  }
  assert.equal(state.transactions.length,0);
  // This closed order can be in the local working copy even before the
  // historical archive has loaded. Older copies had copied the staff note.
  const stored=await loadWorkspace(db,'real',false);
  stored.state.orders=['old-0','old-1'].map((id,i)=>({
    ...state.orders.find(o=>o.id===id),legacy:false,importSource:'LiveSklad',notes:[],parts:[],
    comment:i?'Принести чехол':'PRIVATE',intakeEstimate:undefined
  }));
  db.sqlite.prepare('UPDATE remobile_workspaces SET data=? WHERE id=?').run(JSON.stringify(stored.state),'real');
  for(const scope of ['active',true]){
    const projected=await loadWorkspace(db,'real',scope);
    const live=projected.state.orders.find(o=>o.id==='old-0');
    assert.equal(live.intakeEstimate,'1500');
    assert.equal(projected.state.orders.find(o=>o.id==='old-1').comment,'Принести чехол');
    assert.ok(!printMarkup(projected.state,live,'intake').includes('PRIVATE'));
    const tech=workspaceResponse(projected,{role:'technician',scope:'all',masters:[]});
    assert.ok(!JSON.stringify(tech.state).includes('PRIVATE'));
  }
  const compact=await mutateWorkspace(db,'real',{revision:0,requestId:'old-order-comment-01',
    command:{type:'order.note',payload:{orderId:'old-0',text:'Заметка'}}},'Мастер',{compact:true});
  const reply=compact.changes.collections.orders.upsert[0].row;
  assert.equal(reply.intakeEstimate,'1500');
  assert.equal(reply.comment,'');
  assert.equal((await loadWorkspace(db,'real',false)).state.orders[0].comment,'PRIVATE');

}finally{db.close();}

let state=emptyState(),day=10;
function command(type,payload){
  const result=executeCommand(state,{type,payload},'Смена','2026-03-'+(day++)+'T09:00:00Z');
  state=result.state;
  return result.resultId;
}
const sample={customer:'Тестовый клиент',device:'Samsung A54',fault:'Дисплей',pricingMode:'included',account:'cash'};
const orderId=command('order.create',{...sample,repairTotalKopeks:200000,deposit:100000});
const order=()=>state.orders.find(row=>row.id===orderId);
const print=(kind,options)=>printMarkup(state,order(),kind,'real',undefined,options);
const intake=print('intake');
assert.match(text(intake),/Предоплата:1000,00Ориентировочнаястоимостьремонта:2000,00/);
assert.equal(printRevision(state,order(),'intake'),null);
// Direct print and preview both initialise the checkbox from printRevision.
// Exercise the real edit command without changing the later issue scenario.
{
  const snapshot=structuredClone(order().documents.intake);
  const revised=executeCommand(state,{type:'order.edit',payload:{orderId,device:'Samsung Galaxy A54',
    repairTotalKopeks:250000}},'Смена','2026-03-10T10:00:00Z').state;
  const edited=executeCommand(revised,{type:'order.payment',payload:{orderId,amount:90000,account:'bank'}},
    'Смена','2026-03-10T10:30:00Z').state;
  edited.settings.name='Обновлённое название';
  edited.settings.intakeTerms='Новые условия';
  const corrected=edited.orders[0];
  const revision=o=>printRevision(edited,o,'intake');
  const preview=(o,current=revision(o)?.current===true)=>printMarkup(edited,o,'intake','real',undefined,{current});
  assert.equal(revision(corrected).current,true);
  const updated=preview(corrected);
  assert.match(updated,/Уточнённая копия/);
  assert.match(updated,/Samsung Galaxy A54/);
  assert.match(text(updated),/Предоплата:1000,00Ориентировочнаястоимостьремонта:2000,00/);
  assert.doesNotMatch(updated,/Samsung A54|Обновлённое название|Новые условия/);
  assert.equal(preview(corrected,false),intake);
  assert.equal(printMarkup(edited,corrected,'intake'),intake);
  for(const key of ['id','number','createdAt','customer','phone']){
    const changed={...corrected,[key]:'changed'};
    assert.equal(preview(changed),intake);
    assert.doesNotMatch(printMarkup(edited,changed,'intake','real',undefined,{
      current:true,portalOrigin:'https://test.example',customerId:'32107654'
    }),/32107654/);
  }
  for(const change of [{serial:'DEMO-123'},{comment:'Перед выдачей позвонить'},{device:''}]){
    const changed={...order(),...change};
    assert.equal(revision(changed).current,false);
    assert.equal(preview(changed),intake);
  }
  assert.deepEqual(corrected.documents.intake,snapshot);
}
command('order.issue',{orderId,finalTotalKopeks:250000,amount:50000,account:'cash',paymentDeferred:true});
const original=print('package');
assert.match(text(original),/Остатоккоплате:1000₽/);
assert.equal(printRevision(state,order(),'settlement'),null);
command('order.payment',{orderId,amount:100000,account:'bank'});
assert.equal(printRevision(state,order(),'package').current,true);
for(const transactions of [undefined,[],state.transactions.slice(0,1)]){
  const partial={...state,transactions};
  assert.equal(printRevision(partial,order(),'settlement'),null);
  const fallback=text(printMarkup(partial,order(),'settlement','real',undefined,{current:true}));
  assert.match(fallback,/Оплачено:1500₽Остатоккоплате:1000₽/);
}
assert.match(text(print('package',{current:true})),/Получено·Счёт\/карта:1000₽Оплачено:2500₽Остатоккоплате:0₽/);
command('order.refund',{orderId,amount:25001,account:'bank'});
const current=text(print('settlement',{current:true}));
assert.match(current,/Возвращено·Счёт\/карта:250,01₽Оплаченозавычетомвозвратов:2249,99₽/);
assert.match(current,/Стоимостьпослевозвратаповыданномузаказу:2249,99₽Остатоккоплате:0₽/);
assert.match(text(print('settlement',{current:false})),/Остатоккоплате:1000₽/);
assert.equal(print('package'),original);
assert.equal(print('intake'),intake);
for(const key of ['id','number','createdAt','customer','phone']){
  const stale={...order(),[key]:'changed'};
  for(const kind of ['intake','package']){
    assert.equal(matchesPrintCustomer(stale,kind),false);
    assert.ok(!printMarkup(state,stale,kind,'real',undefined,{portalOrigin:'https://test.example',customerId:'32107654',current:true}).includes('32107654'));
  }
}
const refused=command('order.create',{...sample,repairTotalKopeks:100000,deposit:70000});
command('order.returnUnrepaired',{orderId:refused,amount:50000,account:'cash',reason:'Без замены'});
const refusal=options=>text(printMarkup(state,state.orders.find(row=>row.id===refused),'refusal','real',undefined,options));
const initial=refusal();
assert.match(initial,/Возвращено·Наличные:500₽Оплаченозавычетомвозвратов:200₽/);
command('order.refund',{orderId:refused,amount:20000,account:'cash'});
assert.match(refusal({current:true}),/Возвращено·Наличные:700₽Оплаченозавычетомвозвратов:0₽Остатоккоплате:0₽/);
assert.equal(refusal(),initial);
command('order.create',sample);
assert.match(text(printMarkup(state,state.orders[0],'intake')),/Предоплата:0,00Ориентировочнаястоимостьремонта:Согласуемпоследиагностики/);
// The final archive contains an issue payment that used to be a local row.
// Check both a full payment and a payment added to an earlier imported advance.
for(const base of [0,50000]){
  state=emptyState();
  const id=command('order.create',{...sample,repairTotalKopeks:250000});
  const issued=()=>state.orders.find(o=>o.id===id);
  Object.assign(issued(),{legacy:false,importSource:'LiveSklad',importedPaidKopeks:base});
  command('order.issue',{orderId:id,amount:250000-base,account:'cash'});
  const snapshot=structuredClone(issued().documents.issue);
  const payment=snapshot.transactions[0];
  const markup=(kind,options)=>printMarkup(state,issued(),kind,'real',undefined,options);
  const receipt=markup('settlement'),bundle=markup('package');
  Object.assign(issued(),{importedPaidKopeks:250000,reconciledPaymentIds:[payment.id]});
  state.transactions=[{id:'opening',kind:'opening',direction:'in',amount:50000,account:'cash'}];
  assert.equal(printRevision(state,issued(),'settlement'),null);
  assert.equal(markup('settlement',{current:true}),receipt);
  command('order.refund',{orderId:id,amount:25001,account:'cash'});
  for(const kind of ['package','settlement']){
    assert.equal(printRevision(state,issued(),kind).current,true);
    const updated=text(markup(kind,{current:true}));
    assert.match(updated,/Оплаченодопереноса:2500₽Возвращено·Наличные:250,01₽Оплаченозавычетомвозвратов:2249,99₽/);
    assert.match(updated,/Стоимостьпослевозвратаповыданномузаказу:2249,99₽Остатоккоплате:0₽/);
    assert.doesNotMatch(updated,/Получено·Наличные/);
  }
  assert.equal(markup('settlement'),receipt);
  assert.equal(markup('package'),bundle);
  assert.match(text(markup('settlement',{current:false})),/Расчётнамоментвыдачи/);
  assert.deepEqual(issued().documents.issue,snapshot);
  for(const change of [
    {importSource:'CSV'},{legacy:true},{importedPaidKopeks:249999},{reconciledPaymentIds:undefined},
    {reconciledPaymentIds:[payment.id,payment.id]},{reconciledPaymentIds:['other-id']},
  ]){
    const changed={...issued(),...change};
    assert.equal(printRevision({...state,orders:[changed]},changed,'settlement'),null);
  }
  for(const change of [{orderId:'other-id'},{kind:'refund'},{amount:payment.amount+1}]){
    const changed=structuredClone(issued());
    Object.assign(changed.documents.issue.transactions[0],change);
    assert.equal(printRevision({...state,orders:[changed]},changed,'settlement'),null);
  }
  assert.equal(printRevision({...state,transactions:[...state.transactions,payment]},issued(),'package'),null);
  assert.equal(printRevision({...state,transactions:[]},issued(),'settlement'),null);
}
console.log('Archive estimates, advance, deferred settlement, two types of refunds, identity changes and frozen copies verified.');
