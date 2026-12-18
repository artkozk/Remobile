import {randomInt} from 'node:crypto';
import {digest,fail} from './customer-store.mjs';

const normalize=value=>typeof value==='string'?value.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase().replace(/ё/g,'е'):'';

// A matching contact can reuse a printed number. It is never a grant to read an order.
// An ambiguous or incomplete contact is scoped to the individual repair and recipient.
function keyFor(order){
  const name=normalize(order.customer);
  const input=normalize(order.phone);
  let phone=input.replace(/[ ()-]/g,'');
  if(/^\d{10}$/.test(phone))phone='7'+phone;
  else if(/^8\d{10}$/.test(phone))phone='7'+phone.slice(1);
  const full=/^7\d{10}$/.test(phone)||/^\+7\d{10}$/.test(phone)||/^\+[1-689]\d{9,14}$/.test(phone);
  const meaningful=/\p{L}{2}/u.test(name)&&!['клиент','неизвестно','без имени','не указан','розничный покупатель'].includes(name);
  if(full&&meaningful)return digest(JSON.stringify(['contact',name,phone.replace(/^\+/,'')]));
  return digest(JSON.stringify(['order',order.id,order.createdAt,name,input]));
}

export function identifiersFor(sqlite,draw=randomInt){
  const find=sqlite.prepare('SELECT customer_id,account_id FROM customer_identifiers WHERE identity_key=?');
  const primary=sqlite.prepare('SELECT customer_id FROM customer_identifiers WHERE account_id=? AND is_primary=1');
  const allocate=sqlite.prepare(`INSERT INTO customer_identifiers(customer_id,identity_key,created_at)
    SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM customer_accounts WHERE login_key=?)
    ON CONFLICT DO NOTHING`);
  const assign=sqlite.prepare(`UPDATE customer_identifiers SET account_id=?,bound_at=?,is_primary=?
    WHERE customer_id=? AND account_id IS NULL`);
  const existing=order=>order&&find.get(keyFor(order));
  const main=accountId=>primary.get(accountId)?.customer_id;

  // The caller holds BEGIN IMMEDIATE. Both legacy numeric logins and numbers
  // already printed for other customers are excluded by the insert itself.
  function ensure(order){
    const key=keyFor(order);
    const current=find.get(key);
    if(current)return current;
    for(let i=0;i<32;i++){
      const candidate=String(draw(10000000,100000000));
      if(allocate.run(candidate,key,Date.now(),candidate).changes)return {customer_id:candidate,account_id:null};
    }
    fail(503,'Не удалось подготовить номер клиента. Повторите позже.');
  }
  function bind(row,accountId){
    if(row.account_id!==null)return row.account_id===accountId;
    return Boolean(assign.run(accountId,Date.now(),main(accountId)?0:1,row.customer_id).changes);
  }
  return {existing,main,ensure,bind};
}
