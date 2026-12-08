import {STATUS,TRANSITIONS,STAGE_OPTIONS,dueFor,isClosed,paid,rub,total,workAmount} from './shared.js';
import {badge,btn,date,e,empty,icon,options,statusBadge} from './ui-utils.js';
import {frame} from './forms.js';

const dataId=id=>`data-id="${e(id)}"`;
const partStates={
  pending:['Ожидает поступления','orange'],
  reserved:['Со склада','blue'],
  consumed:['Установлена','green'],
  released:['Резерв снят','gray'],
};

function orderDocuments(o){
  const types=o.status==='issued'
    ?[['package','Комплект на выдачу'],['act','Акт выполненных работ'],['warranty','Гарантийный талон'],['settlement','Расчёт по заказу']]
    :o.status==='cancelled'&&o.returnedAt?[['refusal','Отказной лист']]:[];
  types.push(['intake','Квитанция о приёме']);
  return `<details class="order-doc-menu"><summary class="btn">${icon('print')}Документы${icon('down','sm')}</summary>
    <div class="order-doc-items">${types.map(([kind,label])=>btn('print',label,`${dataId(o.id)} data-kind="${kind}"`)).join('')}</div>
  </details>`;
}

function orderHistory(s,o){
  const events=s.activity.filter(item=>item.entityId===o.id).slice(0,25);
  return `<section class="order-history">
    <h3>История</h3><ol class="order-events">${events.map(event=>`<li><time>${date(event.at,true)}</time><p>${e(event.message)}</p></li>`).join('')
      ||`<li><time>${date(o.createdAt,true)}</time><p>Заказ создан</p></li>`}</ol>
    <form id="note-form" class="comment-form" data-id="${e(o.id)}">
      <input name="text" aria-label="Комментарий к ремонту" placeholder="Добавить комментарий" maxlength="2000" required>
      <button class="btn" type="submit" aria-label="Добавить комментарий">${icon('arrow','sm')}</button>
    </form>
  </section>`;
}

function partRow(o,part,editable){
  const attrs=`${dataId(o.id)} data-line="${e(part.id)}"`;
  const [name,tone]=partStates[part.status]||['','gray'];
  return `<tr><td><strong>${e(part.name)}</strong><small>${e([part.sku,part.supplier||'Свой склад'].filter(Boolean).join(' · '))}</small></td>
    <td>${part.quantity}</td><td>${badge(name,tone)}</td><td class="money">${rub(part.saleKopeks*part.quantity)}</td>
    <td><div class="order-row-actions">${editable&&part.status==='pending'&&part.purchaseId?btn('order-part-receive','Деталь получена',attrs,'sm'):''}
    ${editable&&part.status!=='consumed'?btn('remove-part','Удалить',attrs,'sm ghost'):''}</div></td></tr>`;
}

function orderItems(s,o,open){
  const editable=open&&o.status!=='ready',parts=o.parts.filter(part=>part.status!=='released');
  const work=o.workName||((workAmount(o)||o.serviceId)?'Работа по ремонту':'');
  const add=editable?(parts.length?`<details class="order-add-menu"><summary class="btn">Добавить ещё</summary>
      <div class="order-doc-items">${btn('order-parts','Добавить запчасть',dataId(o.id))}${btn('order-stock-receipt','Принять новую запчасть на склад',dataId(o.id))}</div>
    </details>`:btn('order-parts',icon('plus')+'Выбрать запчасть',dataId(o.id),'primary')):'';
  return `<section class="order-items-panel" id="order-items" role="tabpanel" aria-labelledby="order-tab-items">
    <div class="order-items-toolbar"><h3>Работы и материалы</h3>${add}</div>
    <div class="table-scroll"><table class="order-items-table"><thead><tr><th>Наименование</th><th>Кол-во</th><th>Наличие</th><th class="money">Сумма</th><th><span class="sr-only">Действия</span></th></tr></thead>
    <tbody>${work?`<tr><td><strong>${e(work)}</strong><small>Работа</small></td><td>1</td><td>—</td><td class="money">${rub(workAmount(o))}</td><td></td></tr>`:''}
      ${parts.map(part=>partRow(o,part,open)).join('')}
      ${work||parts.length?'':'<tr><td colspan="5" class="muted">Работы и запчасти пока не добавлены</td></tr>'}</tbody></table></div>
    <div class="order-amounts"><div><span>Стоимость ремонта</span><strong>${rub(total(o))}</strong></div>
      <div><span>Оплачено</span><strong>${rub(paid(s,o.id))}</strong></div>
      <div class="order-amount-due"><span>К оплате</span><strong>${rub(Math.max(0,dueFor(s,o)))}</strong></div></div>
  </section>`;
}

function orderInformation(o){
  const fields=[
    ['Тип заказа',o.orderType],['Тип устройства',o.deviceType],['Серийный номер / IMEI',o.serial],
    ['Неисправность',o.fault],['Внешний вид',o.appearance||o.condition],['Комплектация',o.kit],
    ['Цвет',o.color],['Комментарий приёмщика',o.comment],
  ].filter(([,value])=>value);
  return `<section class="order-info-panel" id="order-info" role="tabpanel" aria-labelledby="order-tab-info">
    <h3>Информация о заказе</h3><dl>${fields.map(([label,value])=>`<div><dt>${label}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>
    ${o.legacy||o.importSource==='LiveSklad'?btn('archive-record','Исходные данные LiveSklad',dataId(o.id),'sm'):''}
  </section>`;
}

export function orderDetail(s,o,tab='items'){
  if(!o)return frame('Заказ не найден','',empty('Обновите список заказов',''));
  const open=!isClosed(o),attrs=dataId(o.id),stageOptions=(TRANSITIONS[o.status]||[])
    .filter(key=>STAGE_OPTIONS.includes(key)).map(key=>[key,STATUS[key].label]);
  const tabs=[['items','Работы и материалы'],['info','Информация о заказе']];
  const status=open?`<select id="status-select" ${attrs} aria-label="Изменить статус"><option value="">${STATUS[o.status].label}</option>
    ${options(stageOptions,'')}</select>`:statusBadge(o);
  const paymentAllowed=(open||o.status==='issued'&&o.paymentDeferred)&&(dueFor(s,o)>0||o.priceConfirmed===false);
  const actions=[open?btn('order-edit',icon('settings')+'Изменить',attrs):'',paymentAllowed?btn('order-pay',icon('wallet')+'Оплата',attrs):'',
    orderDocuments(o),open?btn('issue','Выдать',attrs,'primary'):''].join('');
  const body=`<div class="order-card">
    <div class="order-card-head"><div><h3>${e(o.device||'Устройство')}</h3>${o.fault?`<p>${e(o.fault)}</p>`:''}</div><div class="order-card-actions">${actions}</div></div>
    <dl class="order-meta"><div><dt>Клиент</dt><dd>${e(o.customer)}${o.phone?`<a href="tel:${e(o.phone.replace(/[^+\d]/g,''))}">${e(o.phone)}</a>`:''}</dd></div>
      <div><dt>Мастер</dt><dd>${e(o.master||'Не назначен')}</dd></div><div><dt>Дата приёма</dt><dd>${date(o.createdAt,true)}</dd></div>
      <div class="order-meta-stage"><dt>Статус</dt><dd>${status}</dd></div></dl>
    <div class="order-card-grid"><div><div class="order-card-tabs" role="tablist" aria-label="Разделы заказа">
    ${tabs.map(([key,label])=>`<button type="button" role="tab" id="order-tab-${key}" aria-controls="order-${key}" aria-selected="${tab===key}" data-action="order-tab" data-tab="${key}">${label}</button>`).join('')}
    </div>${tab==='info'?orderInformation(o):orderItems(s,o,open)}</div>${orderHistory(s,o)}</div>
  </div>`;
  const footer=`<div class="order-footer-actions">
    ${open?btn('order-delete','Удалить заказ',attrs,'danger-text'):''}
    ${open?btn('order-return','Вернуть без ремонта',attrs,'ghost'):''}
    ${paid(s,o.id)>0?btn('order-refund','Возврат средств',attrs,'ghost'):''}
  </div>`;
  return frame('Заказ № '+e(o.number),'',body,{footer});
}
