// Operator-only transition from a single trial issue to three authoritative
// exports. Never used by the incremental importer or by any HTTP handler.
import {createHash,randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {applyOpeningBalance} from '../server/launch.mjs';
import {balance,paid,dueFor} from '../public/remobile/shared.js';
import {decode,snapshot,inspectSection,workingStock} from './live-refresh.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
function guard(ok,reason){if(!ok)throw new Error('snapshot:'+reason);}

function matchIssue(s,plans){
  guard(s.orders.length===1&&s.transactions.length===1&&!Object.keys(s.openingBalances||{}).length&&
    !s.sales?.length&&!s.purchases?.length&&!s.movements.length,'unexpected-local-activity');
  const [o]=s.orders,[t]=s.transactions;
  const source=plans.orders.updates.get(o.id)?.data;
  guard(source&&o.legacy===false&&o.importSource==='LiveSklad'&&o.status==='issued'&&
    !o.parts.length&&!o.notes.length&&!o.workLines?.length&&!o.importedPaidKopeks&&
    !o.refundedAfterIssue&&!o.reconciledPaymentIds,'unexpected-order');
  const sourceOnly=['sourceFields','paidKopeks','legacy','issuedAt','updatedAt'];
  guard(Object.keys(source).every(k=>sourceOnly.includes(k)||equal(source[k],o[k])),'different-order-fields');
  const doc=o.documents?.issue;
  guard(doc?.order&&['id','customer','phone','number','createdAt'].every(k=>doc.order[k]===o[k])&&
    !doc.order.importedPaidKopeks&&doc.transactions?.length===1,'issue-copy');
  const [line]=doc.transactions;
  guard(t.id&&t.orderId===o.id&&t.kind==='payment'&&t.account==='bank'&&t.direction==='in'&&
    t.amount>0&&t.amount===source.paidKopeks&&t.amount===o.agreedKopeks&&dueFor(s,o)===0&&
    ['id','kind','orderId','account','amount'].every(k=>t[k]===line[k]),'local-payment');
  const linked=plans.transactions.additions.filter(r=>r.location===o.location&&r.data.document===o.number);
  const payment=linked[0]?.data;
  guard(linked.length===1&&payment.method==='По карте'&&payment.category==='Оплата за заказ'&&
    payment.signedKopeks===t.amount&&Math.abs(Date.parse(payment.at)-Date.parse(t.at))<300000,'archive-payment');
  return {source,transactionId:linked[0].id};
}

function review(before,sets,cash,bank,bytes){
  const s=before.state;
  const plans=Object.fromEntries(sets.map(set=>[set.kind,inspectSection(before,set)]));
  const {orders,transactions,stock}=plans;
  guard(orders&&transactions&&stock&&sets.length===3&&
    [...before.imports.values()].every(row=>Object.hasOwn(plans,row.kind)),'all-three-sections');
  guard(equal(orders.report.conflicts,{localOrder:1})&&orders.report.localOverrides===0&&
    !orders.report.reopened&&!orders.report.paymentDecreases,'order-conflict');
  guard(equal(transactions.report.conflicts,{})&&!transactions.report.ledger.all.other.count,'ledger-conflict');
  guard(equal(stock.report.conflicts,{missing:1})&&!stock.report.localOverrides&&
    stock.report.previous===s.stock.length,'stock-conflict');
  const stockIds=new Set(sets.find(section=>section.kind==='stock').records.map(row=>row.id));
  const removed=s.stock.filter(item=>!stockIds.has(item.id));
  guard(removed.length===1&&removed[0].quantity===1,'stock-removal');
  const deleted=new Set((s.deletedOrders||[]).map(o=>o.id));
  guard(sets.find(section=>section.kind==='orders').records.every(r=>!deleted.has(r.id)),'deleted-order');
  const match=matchIssue(s,plans);
  const basis={revision:before.revision,archiveSha256:before.archiveSha256,
    workspaceSha256:before.workspaceSha256,sha256:hash(bytes),cash,bank};
  const totals=Object.values(plans).map(({report:r})=>({kind:r.kind,previous:r.previous,count:r.count,
    inserted:r.inserted,changed:r.changed,unchanged:r.unchanged,after:r.after}));
  const ledger=transactions.report.ledger.all;
  const historyStart={};
  for(const [key,value] of Object.entries({cash,bank})){
    guard(Number.isSafeInteger(value)&&value>=0&&value<=10000000000,'counted-balance');
    historyStart[key]=value-ledger[key].incomeKopeks+ledger[key].expenseKopeks;
  }
  return {match,report:{status:'preview',revision:before.revision,confirmation:hash(JSON.stringify(basis)),
    totals,cash,bank,historyStart,removedStockId:removed[0].id,matchedKopeks:s.transactions[0].amount}};
}

function project(before,sets,match,report,now){
  let s=structuredClone(before.state);
  const [o]=s.orders,[t]=s.transactions;
  // Retain documents.issue with its original transaction. Only the corresponding
  // imported row belongs to the new ledger. Historical receipts remain immutable.
  Object.assign(o,{issuedAt:match.source.issuedAt,importedPaidKopeks:t.amount,
    reconciledPaymentIds:[t.id],reconciledHistoryId:match.transactionId});
  if(match.source.updatedAt)o.updatedAt=match.source.updatedAt;
  s.transactions=[];
  const actor='Сверка при переходе из Лайвсклада';
  for(const account of ['cash','bank']){
    const amount=report[account];
    s=applyOpeningBalance(s,{account,amount,currentAmount:amount,
      reason:'Остаток по кассе Лайвсклада на момент перехода'},now,actor);
  }
  s.stock=sets.find(x=>x.kind==='stock').records.map(workingStock);
  const orders=sets.find(x=>x.kind==='orders');
  for(const r of orders.records)if(/^\d+$/.test(r.externalId))s.nextOrder=Math.max(s.nextOrder,Number(r.externalId)+1);
  const counts=Object.fromEntries(sets.map(x=>[x.kind,x.expected]));
  s.activity.unshift({id:'ev_'+randomUUID(),actor,at:now,entityId:'finance',
    message:'Полная замена выгрузок. Заказы — '+counts.orders+', операции — '+counts.transactions+
      ', позиции склада — '+counts.stock+'. Одна оплата совпала и учтена однократно.'});
  return s;
}

function replaceRows(db,sets,now){
  const putRun=db.prepare('INSERT INTO remobile_imports(id,kind,expected,completed,created_at) VALUES(?,?,?,1,?)');
  const put=db.prepare('INSERT INTO remobile_legacy(id,run_id,kind,location,external_id,sort_at,search_text,data) VALUES(?,?,?,?,?,?,?,?)');
  for(const {kind,runId,records,expected} of sets){
    db.prepare('DELETE FROM remobile_legacy WHERE kind=?').run(kind);
    db.prepare('DELETE FROM remobile_imports WHERE kind=?').run(kind);
    putRun.run(runId,kind,expected,now);
    for(const r of records)put.run(r.id,runId,kind,r.location,r.externalId,r.sortAt,r.searchText,JSON.stringify(r.data));
  }
}

export function replaceSnapshot(db,bytes,{cash,bank,confirmation}={}){
  guard(Buffer.isBuffer(bytes)&&bytes.length&&bytes.length<=40000000,'size');
  const sets=decode(bytes);
  const apply=confirmation!==undefined;
  db.exec(apply?'BEGIN IMMEDIATE':'BEGIN');
  try{
    const before=snapshot(db);
    const {report,match}=review(before,sets,cash,bank,bytes);
    if(apply){
      guard(confirmation===report.confirmation,'stale-preview');
      const now=new Date().toISOString();
      const state=project(before,sets,match,report,now);
      replaceRows(db,sets,now);
      const result=db.prepare("UPDATE remobile_workspaces SET data=?,revision=revision+1,updated_at=? WHERE id='real' AND revision=?")
        .run(JSON.stringify(state),now,before.revision);
      guard(result.changes===1,'concurrent-write');
      const after=snapshot(db);
      const s=after.state,[o]=s.orders;
      guard(after.revision===before.revision+1&&equal(state,s)&&equal(o.documents,before.state.orders[0].documents)&&
        paid(s,o.id)===report.matchedKopeks&&dueFor(s,o)===0&&balance(s,'cash')===cash&&balance(s,'bank')===bank,
        'working-state');
      for(const set of sets){
        const {report:r}=inspectSection(after,set);
        guard(!Object.keys(r.conflicts).length&&r.unchanged===set.expected&&r.previous===set.expected&&
          after.imports.get(set.runId)?.expected===set.expected,'replay');
      }
      guard(!db.prepare('PRAGMA foreign_key_check').get()&&db.prepare('PRAGMA integrity_check(1)').get().integrity_check==='ok','integrity');
      Object.assign(report,{status:'applied',revision:after.revision,at:now,verified:true});
    }
    db.exec('COMMIT');
    return report;
  }catch(error){db.exec('ROLLBACK');throw error;}
}
