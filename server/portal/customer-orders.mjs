import {randomBytes} from 'node:crypto';
import {orderWorkItems,total} from '../../public/remobile/shared.js';
import {digest,fail,timestamp,transaction} from './customer-store.mjs';

const labels={
  new:'Принят', diagnostics:'Диагностика', approval:'На согласовании', waiting:'Ожидаем запчасть',
  repair:'В работе', ready:'Готов к выдаче', issued:'Выдан', cancelled:'Без ремонта', lost:'Закрыт без ремонта',
};
const partLabels={pending:'Ожидаем',reserved:'Подготовлена',consumed:'Установлена','needs-stock':'Ожидаем'};
const text=value=>typeof value==='string'?value.trim():'';
const date=value=>text(value)&&Number.isFinite(Date.parse(value))?timestamp(Date.parse(value)):null;
const codeInvalid=()=>fail(400,'Код неверный или уже недействителен. Попросите новый код в сервисе.');
const noAccess={state:'none',expiresAt:null,linkedAt:null};

// Only an already selected order is compared. Names, telephone numbers and serials
// are never lookup keys. A reassignment in CRM must not expose the new customer's work.
function identity(order){
  return digest(JSON.stringify([order.id,order.number,order.createdAt,order.customer,order.phone||'']));
}

function canShowArchive(order){
  return Object.hasOwn(labels,order.status)&&!['cancelled','lost'].includes(order.status);
}

// Only these two worksheet cells are offered for staff review. Never copy a
// source cell to a link by default, even when it happens to contain plain text.
function archiveDraft(order){
  if(order?.legacy!==true||!canShowArchive(order))return null;
  const field=name=>typeof order.sourceFields?.[name]==='string'?order.sourceFields[name]:'';
  const works=field('Выполненные работы'),parts=field('Установленные запчасти');
  return works.trim()||parts.trim()?{works,parts}:null;
}

function reviewedSummary(order,summary){
  if(summary===undefined)return null;
  const valid=value=>typeof value==='string'&&value.length<=600&&!/\p{C}/u.test(value.replace(/[\t\n\r]/g,''));
  if(!archiveDraft(order)||!summary||typeof summary!=='object'||Array.isArray(summary)||
      Object.keys(summary).some(key=>key!=='works'&&key!=='parts')||!valid(summary.works)||!valid(summary.parts)||
      !(summary.works.trim()||summary.parts.trim())){
    fail(400,'Проверьте описание архивного ремонта. Заполните хотя бы одно поле, до 600 символов в каждом.');
  }
  return {works:summary.works.trim(),parts:summary.parts.trim()};
}

function publicOrder(order,row){
  const closedWithoutRepair=['cancelled','lost'].includes(order.status);
  // Saved edits can turn a legacy order into its working LiveSklad copy.
  // Keep the reviewed text on that same repair, never on a cancelled order.
  const published=canShowArchive(order)&&(order.legacy===true||order.importSource==='LiveSklad')&&
    (row.archive_works||row.archive_parts);
  const diagnostic=order.status==='cancelled'&&Boolean(order.returnedAt);
  const status=Object.hasOwn(labels,order.status)?order.status:'unknown';
  const amount=total(order);
  const confirmed=order.priceConfirmed!==false&&Number.isSafeInteger(amount)&&amount>=0&&
    (!closedWithoutRepair||diagnostic||order.legacy||order.importSource);
  const works=closedWithoutRepair&&!diagnostic?[]:orderWorkItems(order)
    .filter(line=>!published||text(line.name)!=='Стоимость по архиву')
    .filter(line=>text(line.name)&&Number.isSafeInteger(line.quantity)&&line.quantity>0)
    .map(line=>({name:text(line.name),quantity:line.quantity}));
  const parts=closedWithoutRepair?[]:order.parts
    .filter(line=>Object.hasOwn(partLabels,line.status)&&text(line.name)&&Number.isSafeInteger(line.quantity)&&line.quantity>0)
    .map(line=>({name:text(line.name),quantity:line.quantity,status:line.status,statusLabel:partLabels[line.status]}));
  return {
    number:String(order.number),status,statusLabel:labels[status]||'Уточните статус в сервисе',
    createdAt:date(order.createdAt),readyAt:date(order.readyAt),issuedAt:date(order.issuedAt),
    totalKopeks:confirmed?amount:null,works,parts,
    ...(published?{archiveSummary:{works:row.archive_works||'',parts:row.archive_parts||''}}:{}),
  };
}

// Read the two CRM representations in one snapshot. A working copy shadows
// its archived original, even after deletion. Do not initialize empty workspaces.
function orderReader(crm){
  const read=crm.prepare(`
    WITH requested(id) AS (SELECT value FROM json_each(?)),
    current AS (
      SELECT json_extract(o.value,'$.id') AS id,o.value AS data
      FROM remobile_workspaces w, json_each(w.data,'$.orders') o
      WHERE w.id='real' AND json_extract(o.value,'$.id') IN (SELECT id FROM requested)
    ),
    removed AS (
      SELECT json_extract(o.value,'$.id') AS id
      FROM remobile_workspaces w, json_each(w.data,'$.deletedOrders') o WHERE w.id='real'
    ),
    available AS (
      SELECT id,data FROM current
      UNION ALL
      SELECT l.id,l.data FROM remobile_legacy l
      JOIN remobile_imports r ON r.id=l.run_id AND r.completed=1 AND r.kind='orders'
      WHERE l.kind='orders' AND l.id IN (SELECT id FROM requested)
        AND NOT EXISTS (SELECT 1 FROM current c WHERE c.id=l.id)
    )
    SELECT id,data FROM available a WHERE NOT EXISTS (SELECT 1 FROM removed r WHERE r.id=a.id)
  `);
  return ids=>{
    const orders=new Map();
    if(ids.length)for(const {id,data} of read.all(JSON.stringify(ids))){
      const order=JSON.parse(data);
      if(order.id!==id||(!Number.isSafeInteger(order.number)&&!text(order.number))||!date(order.createdAt))continue;
      orders.set(id,order);
    }
    return orders;
  };
}

export function ordersFor(crm,sqlite,limit,identifiers){
  const read=orderReader(crm);
  const link=sqlite.prepare('SELECT identity_digest,linked_at,account_id FROM customer_links WHERE order_id=?');
  const pending=sqlite.prepare('SELECT identity_digest,expires,digest FROM customer_invites WHERE order_id=? AND expires>?');
  const access=sqlite.prepare('SELECT order_id,identity_digest,archive_works,archive_parts FROM customer_links WHERE account_id=?');
  function devices(accountId){
    const links=access.all(accountId);
    const orders=read(links.map(row=>row.order_id));
    const groups=new Map();
    const matching=links.map(row=>{
      const order=orders.get(row.order_id);
      return order&&identity(order)===row.identity_digest?{order,row}:null;
    }).filter(Boolean).sort((a,b)=>Date.parse(b.order.createdAt)-Date.parse(a.order.createdAt));
    for(const {order,row} of matching){
      const serial=text(order.serial),device=text(order.device)||'Устройство';
      // Two identical models with no serial may belong to different devices.
      const key=serial?JSON.stringify([device.toLowerCase(),serial.toLowerCase()]):'order:'+order.id;
      if(!groups.has(key))groups.set(key,{device,serial,orders:[]});
      groups.get(key).orders.push(publicOrder(order,row));
    }
    return [...groups.values()];
  }
  function prepareClaim(code){
    const value=text(code);
    if(!/^[a-zA-Z0-9_-]{24}$/.test(value))codeInvalid();
    const key=digest(value);
    sqlite.prepare('DELETE FROM customer_invites WHERE expires<=?').run(Date.now());
    const invite=sqlite.prepare('SELECT order_id,identity_digest FROM customer_invites WHERE digest=? AND expires>?')
      .get(key,Date.now());
    if(!invite)codeInvalid();
    const order=read([invite.order_id]).get(invite.order_id);
    if(!order||identity(order)!==invite.identity_digest)codeInvalid();
    // Both entry points consume the same one-time grant. Binding an ID never
    // copies another account's links, even after the original repair was revoked.
    return (accountId,expectedId)=>{
      const now=Date.now();
      const number=expectedId?identifiers.existing(order):identifiers.ensure(order);
      if(!number||expectedId&&number.customer_id!==expectedId||!identifiers.bind(number,accountId))codeInvalid();
      const row=sqlite.prepare(`DELETE FROM customer_invites WHERE digest=? AND expires>?
        RETURNING order_id,identity_digest,issued_by,archive_works,archive_parts`).get(key,now);
      if(!row||row.order_id!==order.id||row.identity_digest!==identity(order)||link.get(row.order_id))codeInvalid();
      sqlite.prepare(`INSERT INTO customer_links (order_id,identity_digest,account_id,linked_at,issued_by,archive_works,archive_parts)
        VALUES (?,?,?,?,?,?,?)`).run(row.order_id,row.identity_digest,accountId,now,row.issued_by,row.archive_works,row.archive_parts);
    };
  }
  function claim(user,code,ip){
    limit('code-ip:'+ip,20);
    limit('code-account:'+user.id,8);
    const connect=prepareClaim(code);
    transaction(sqlite,()=>{
      if(!sqlite.prepare('SELECT 1 FROM customer_sessions WHERE digest=? AND account_id=? AND expires>?')
        .get(user.key,user.id,Date.now()))fail(401,'Войдите заново.');
      connect(user.id);
    });
  }
  function status(id,order){
    const linked=link.get(id),invite=linked?null:pending.get(id,Date.now());
    const existing=linked||invite;
    const fingerprint=order?identity(order):null;
    const revision=digest(JSON.stringify([id,fingerprint,linked?.linked_at,linked?.account_id,invite?.digest,archiveDraft(order)]));
    const customerId=identifiers.existing(order)?.customer_id;
    const info={...noAccess,revision,identityDigest:fingerprint,...(customerId?{customerId}:{})};
    if(!existing)return info;
    if(existing.identity_digest!==fingerprint)return {...info,state:'stale'};
    return linked?{...info,state:'linked',linkedAt:timestamp(linked.linked_at)}
      :{...info,state:'pending',expiresAt:timestamp(invite.expires)};
  }
  function manage(action,id,user,verify,revision,archiveSummary){
    if(!text(id)||id.length>150||text(id)!==id)fail(400,'Выберите заказ.');
    const order=read([id]).get(id);
    if(!order&&action!=='revoke')fail(404,'Заказ не найден.');
    verify();
    if(action==='order'){
      const draft=archiveDraft(order);
      return {...status(id,order),...(draft?{archiveDraft:draft}:{})};
    }
    return transaction(sqlite,()=>{
      if(action==='ensure-id'){
        const number=identifiers.ensure(order),linked=link.get(id);
        // A pre-upgrade, explicit link is proof for this one repair. Never
        // extend access based on a phone number or a name match.
        if(linked?.identity_digest===identity(order)&&!identifiers.bind(number,linked.account_id)){
          fail(409,'Номер уже относится к другому кабинету. Проверьте получателя.');
        }
        return {customerId:number.customer_id,identityDigest:identity(order)};
      }
      if(revision!==status(id,order).revision)fail(409,'Данные изменились. Обновите заказ и проверьте доступ.');
      if(action==='revoke'){
        const linked=link.get(id);
        if(linked&&order&&linked.identity_digest===identity(order)){
          identifiers.bind(identifiers.ensure(order),linked.account_id);
        }
        sqlite.prepare('DELETE FROM customer_invites WHERE order_id=?').run(id);
        sqlite.prepare('DELETE FROM customer_links WHERE order_id=?').run(id);
        return status(id,order);
      }
      if(link.get(id))fail(409,'Заказ уже привязан. Сначала отзовите доступ.');
      const summary=reviewedSummary(order,archiveSummary);
      identifiers.ensure(order);
      const now=Date.now(),expires=now+30*60*1000,code=randomBytes(18).toString('base64url');
      sqlite.prepare('DELETE FROM customer_invites WHERE expires<=? OR order_id=?').run(now,id);
      sqlite.prepare(`INSERT INTO customer_invites (order_id,digest,identity_digest,expires,issued_by,archive_works,archive_parts)
        VALUES (?,?,?,?,?,?,?)`).run(id,digest(code),identity(order),expires,user.id,summary?.works??null,summary?.parts??null);
      return {...status(id,order),code};
    });
  }
  return {devices,claim,prepareClaim,manage};
}
