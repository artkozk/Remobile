import {STATUS,TRANSITIONS,STAGE_OPTIONS,canEditOrder,dueFor,isClosed,paid,rub,total,orderWorkItems,hasUnallocatedArchivePayment,unallocatedPaymentNotice} from './shared.js';
import {badge,btn,e,empty,field,icon,input,options,statusBadge,dueView,date,notice} from './ui-utils.js';
import {frame} from './forms.js';
import {orderDeviceFields} from './device-fields.js';

const dataId=id=>`data-id="${e(id)}"`;
const partStates={
  pending:['Ожидает поступления','orange'],
  reserved:['Со склада','blue'],
  consumed:['Установлена','green'],
  'needs-stock':['Резерв не восстановлен','orange'],
  released:['Резерв снят','gray'],
};

function orderDocuments(o){
  const types=o.status==='issued'
    ?[['package','Комплект на выдачу'],['act','Акт выполненных работ'],['warranty','Гарантийный талон'],['settlement','Расчёт по заказу']]
    :o.status==='cancelled'&&o.returnedAt?[['refusal','Отказной лист']]:[];
  types.push(['intake','Квитанция о приёме']);
  return `<details class="order-doc-menu" name="order-footer"><summary class="btn">${icon('print')}Печать</summary>
    <div class="order-doc-items">${types.map(([kind,label])=>{
      const attrs=`${dataId(o.id)} data-kind="${kind}"`;
      return btn('print',label,attrs)+btn('print-preview','Просмотр',
        `${attrs} aria-label="Просмотр и настройки печати · ${label}" title="Просмотр и настройки печати"`);
    }).join('')}</div>
  </details>`;
}

function orderHistory(s,o){
  const events=s.activity.filter(item=>item.entityId===o.id).slice(0,25);
  const log=events.length?events:[{at:o.createdAt,message:'Заказ создан'}];
  return `<aside class="order-history"><h3>${icon('clock')}История</h3><ol class="order-events">${log.map(event=>
    `<li><time datetime="${e(event.at)}">${orderDate(event.at)}</time><p>${e(event.message)}</p></li>`).join('')}</ol></aside>`;
}

const historyDate=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
const orderDate=value=>value&&Number.isFinite(Date.parse(value))?historyDate.format(new Date(value)):'—';
const itemsAttrs=(o,line)=>`${dataId(o.id)} data-line="${e(line.id)}"`;

function partRow(o,part,editable){
  const attrs=itemsAttrs(o,part);
  const [name,tone]=partStates[part.status]||['','gray'];
  return `<tr${['pending','needs-stock'].includes(part.status)?' data-unreceived tabindex="-1"':''}><td><span class="order-line-kind">Запчасть</span>${e(part.name)}<small>${e([part.sku,part.supplier===name?'':part.supplier||'Свой склад'].filter(Boolean).join(' · '))} ${badge(name,tone)}</small><div class="order-row-actions">${editable&&part.status==='pending'&&part.purchaseId?btn('order-part-receive','Деталь получена',attrs,'sm'):''}
    ${editable&&part.status==='needs-stock'?btn('order-part-reserve','Восстановить резерв',attrs,'sm'):''}
    ${editable&&part.status!=='consumed'?btn('remove-part','Удалить',attrs,'sm danger'):''}</div></td>
    <td>${part.quantity}</td><td>${e(part.warranty||'—')}</td><td class="money">${rub(part.saleKopeks)}</td><td class="money">${rub(part.saleKopeks*part.quantity)}</td></tr>`;
}

function orderItems(s,o,open){
  const editable=open&&o.status!=='ready',parts=o.parts.filter(part=>part.status!=='released');
  const work=orderWorkItems(o),attrs=dataId(o.id),master=o.master||'Не назначен';
  const masters=[...new Set([master,'Не назначен',...s.settings.employees])];
  const masterField=canEditOrder(o)?`<select id="order-card-master" aria-label="Мастер" ${attrs}>${options(masters,master)}</select>`:`<span>${e(master)}</span>`;
  const add=editable?(parts.length?`<details class="order-add-menu"><summary class="btn">Добавить запчасть${icon('down','sm')}</summary>
      <div class="order-doc-items">${btn('order-parts','Выбрать со склада или у поставщика',dataId(o.id))}${btn('order-stock-receipt','Принять новую запчасть на склад',dataId(o.id))}</div>
    </details>`:btn('order-parts','Добавить запчасть',attrs,'action-link')):'';
  return `<section class="order-items-panel" id="order-items" role="tabpanel" aria-labelledby="order-tab-items">
    <div class="order-items-toolbar"><label class="order-master-field"><span>Мастер</span>${masterField}</label>
      <div class="order-items-actions">${open?btn('order-work','Добавить работу',attrs,'action-link'):''}${add}</div></div>
    <div class="table-scroll"><table class="order-items-table"><thead><tr><th>Наименование</th><th>Кол-во</th><th>Гарантия</th><th class="money">Цена, ₽</th><th class="money">Сумма, ₽</th></tr></thead>
    <tbody>${work.map(line=>`<tr><td><span class="order-line-kind">Работа</span>${e(line.name)}${open&&line.id?`<div class="order-row-actions">${btn('order-work','Изменить',itemsAttrs(o,line),'sm ghost')}${btn('order-work-remove','Удалить',itemsAttrs(o,line),'sm danger')}</div>`:''}</td>
      <td>${line.quantity}</td><td>${e(line.warranty||'—')}</td><td class="money">${rub(line.price)}</td><td class="money">${rub(line.price*line.quantity)}</td></tr>`).join('')}
      ${parts.map(part=>partRow(o,part,open)).join('')}
      ${work.length||parts.length?'':'<tr><td colspan="5" class="muted">Работы и запчасти пока не добавлены</td></tr>'}</tbody></table></div>
    <div class="order-amounts"><div><span>Всего</span><strong>${o.priceConfirmed===false?'Не указано':rub(total(o))}</strong></div>
      ${paid(s,o.id)?`<div><span>${o.priceConfirmed===false?'Аванс':'Оплачено'}</span><strong>${rub(paid(s,o.id))}</strong></div>`:''}
      ${o.priceConfirmed!==false&&dueFor(s,o)<0&&!isClosed(o)?`<div class="order-amount-due"><span>Переплата</span><strong>${rub(-dueFor(s,o))}</strong></div>`:o.priceConfirmed!==false&&dueFor(s,o)>0?`<div class="order-amount-due"><span>К оплате</span><strong>${rub(dueFor(s,o))}</strong></div>`:''}</div>
    <form id="note-form" class="order-note-form" ${attrs}>
      <label class="field"><span>Комментарий к заказу</span><textarea name="text" rows="2" maxlength="2000" required></textarea></label>
      <small data-draft-status role="status"></small><button class="btn sm" type="submit">Сохранить комментарий</button>
    </form>
  </section>`;
}

function infoRows(fields){
  return `<dl>${fields.filter(([,value])=>value).map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

function orderInformation(o){
  const phone=o.phone?`<a href="tel:${e(o.phone.replace(/[^+\d]/g,''))}">${e(o.phone)}</a>`:'';
  const fields=[
    ['Клиент',e(o.customer)],['Телефон',phone],['Дата приёма',e(orderDate(o.createdAt))],['Тип заказа',e(o.orderType)],
  ];
  const device=[
    ['Марка и модель',o.device||'—'],['Тип устройства',o.deviceType],['Серийный номер / IMEI',o.serial],
    ['Неисправность',o.fault],['Внешний вид',o.appearance||o.condition],['Цвет',o.color],
    ['Рекламный источник',o.advertisingSource||'Не указан'],['Комплектация',o.kit],
  ].map(([label,value])=>[label,e(value)]);
  return `<section class="order-info-panel" id="order-info" role="tabpanel" aria-labelledby="order-tab-info">
    ${infoRows(fields)}
    <section class="order-device-info" aria-labelledby="order-device-heading">
      <div class="detail-section-head"><h3 id="order-device-heading">Устройство</h3></div>
      ${infoRows(device)}
    </section>
    ${o.comment?infoRows([['Примечание в квитанции',e(o.comment)]]):''}
    ${o.legacy||o.importSource==='LiveSklad'?btn('archive-record','Исходные данные LiveSklad',dataId(o.id),'sm'):''}
  </section>`;
}

export function orderWorkForm(o,lineId=''){
  const line=o.workLines?.find(item=>item.id===lineId);
  const fields=field('Название работы',input('name',line?.name,'text','required maxlength="300"'),true)
    +field('Цена за единицу, ₽',input('price',line?line.price/100:'','number','required min="0" step="0.01"'))
    +field('Количество',input('quantity',line?.quantity||1,'number','required min="1" max="10000" step="1"'))
    +field('Гарантия',input('warranty',line?.warranty,'text','maxlength="80" placeholder="Например, 1 месяц"'));
  return frame(line?'Изменить работу':'Добавить работу','Заказ № '+e(o.number),`<div class="form-grid">${fields}</div>`,
    {form:'order-work-form',submit:'Сохранить работу',back:o.id});
}

export function orderDetail(s,o,tab='items',editingDevice=false){
  if(!o)return frame('Заказ не найден','',empty('Обновите список заказов',''));
  const open=!isClosed(o),attrs=dataId(o.id),stageOptions=(TRANSITIONS[o.status]||[])
    .filter(key=>STAGE_OPTIONS.includes(key)).map(key=>[key,STATUS[key].label]);
  const tabs=[['info','Информация о заказе'],['items','Работы и материалы']];
  const oldInstallation=o.status==='ready'&&o.parts.some(line=>line.status==='consumed');
  const status=open&&!oldInstallation?`<select id="status-select" ${attrs} aria-label="Изменить статус"><option value="" data-tone="${STATUS[o.status].tone}">${STATUS[o.status].label}</option>
    ${stageOptions.map(([key,label])=>`<option value="${key}" data-tone="${STATUS[key].tone}">${e(label)}</option>`).join('')}</select>`:statusBadge(o);
  const paymentAllowed=(open||o.status==='issued'&&o.paymentDeferred)&&(dueFor(s,o)>0||o.priceConfirmed===false);
  const missing=o.parts.some(line=>['pending','needs-stock'].includes(line.status));
  const next=o.status==='repair'?'ready':'repair';
  // Keep the original order in memory. Device editing has a single footer,
  // so a phone keyboard never leaves "Issue" or "Delete" as the way out.
  if(tab==='info'&&editingDevice&&canEditOrder(o)){
    return `<form id="order-device-form">
      <header class="drawer-header">
        <div><h2>Изменить устройство</h2><p>Заказ №${e(o.number)} · ${e(o.device||o.deviceType||'Устройство')}</p></div>
        <button type="button" class="icon-button" data-action="close" aria-label="Закрыть карточку">${icon('close','sm')}</button>
      </header>
      <div class="drawer-content"><div class="form-grid">${orderDeviceFields(o,'device-edit',{type:o.deviceType||'',appearanceDefault:''})}</div></div>
      <footer class="drawer-footer"><div class="form-error" role="alert"></div>
        ${btn('order-device-cancel','Отмена')}<button type="submit" class="btn primary">Сохранить устройство</button>
      </footer>
    </form>`;
  }
  const emphasis=preferred=>preferred?'primary':'ghost';
  const priceMissing=o.status==='ready'&&o.priceConfirmed===false;
  const readyToIssue=o.status==='ready'&&!priceMissing&&!missing&&dueFor(s,o)>=0;
  const step=!open||o.status==='ready'?'':missing?btn('check-parts','Проверить детали',attrs,emphasis(true))
    :TRANSITIONS[o.status]?.includes(next)?btn('order-next',next==='ready'?'Отметить готовым':'В работу',attrs+' data-status="'+next+'"',emphasis(true)):'';
  const actions=[canEditOrder(o)?btn('order-edit','Изменить',attrs,emphasis(priceMissing)):'',
    tab==='info'&&canEditOrder(o)?btn('order-device-edit','Устройство','aria-label="Изменить устройство" title="Изменить устройство"','ghost'):'',
    paymentAllowed?btn('order-pay','Оплата',attrs,emphasis(!open)):'',
    step].join('');
  const more=[open?btn('order-return','Вернуть без ремонта',attrs):'',
    paid(s,o.id)>0&&!hasUnallocatedArchivePayment(o)?btn('order-refund','Возврат средств',attrs):'',
    open?btn('order-delete','Удалить заказ',attrs,'danger-text'):''].join('');
  const footer=`<div class="order-footer-actions">
    ${open?btn('issue',o.status==='ready'?'Выдать':'Выдать…',attrs,emphasis(readyToIssue)):''}
    ${btn('close','Закрыть')}
    <div class="order-card-actions">${actions}</div>
    ${orderDocuments(o)}
    ${more?`<details class="order-more-menu" name="order-footer">
      <summary class="btn" aria-label="Другие действия с заказом" title="Другие действия с заказом">${icon('dots')}</summary>
      <div class="order-doc-items">${more}</div>
    </details>`:''}
  </div>`;
  return `<div class="order-card"><div class="order-card-main">
    <header class="drawer-header order-card-head"><div class="order-heading">
      <h2>Заказ №${e(o.number)}</h2>${o.device?'<p>'+e(o.device)+'</p>':''}</div>
    <button class="icon-button" data-action="close" aria-label="Закрыть карточку">${icon('close','sm')}</button></header>
    <div class="drawer-content"><div class="order-card-tabs" role="tablist" aria-label="Разделы заказа">
    ${tabs.map(([key,label])=>`<button type="button" role="tab" id="order-tab-${key}" aria-controls="order-${key}" aria-selected="${tab===key}" data-action="order-tab" data-tab="${key}">${key==='info'?icon('info','sm'):''}<span>${label}</span>${key==='items'?icon('wrench','sm'):''}</button>`).join('')}
    </div><div class="order-stage-row"><div class="order-stage stage-${STATUS[o.status].tone}">${status}</div>
    ${o.dueAt?'<span class="order-stage-due small" title="Срок готовности">'+(dueView(o)||'Плановый срок ремонта · '+date(o.dueAt))+'</span>':''}
    ${oldInstallation?btn('order-reopen','Вернуть в работу',attrs,'sm ghost'):''}</div>
    ${hasUnallocatedArchivePayment(o)?notice(unallocatedPaymentNotice):''}
    ${tab==='info'?orderInformation(o):orderItems(s,o,open)}</div>
    <footer class="drawer-footer order-card-footer"><div class="form-error" role="alert"></div>${footer}</footer>
    </div>${orderHistory(s,o)}</div>`;
}
