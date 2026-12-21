import {currentMonthOverview} from './reports.js';
import {documentLinks} from './report-links.js';
import {filteredOrders,activeOrderDue} from './orders-list.js';
import {ACTIVE,purchaseTotal,purchasePaid,rub,dueFor} from './shared.js';
import {e,icon,btn,date,empty,pageHeading,countLabel,today,statusBadge,repairDeadline} from './ui-utils.js';

function orderMetric(status,label,value,detail=''){
  return `<button type="button" class="order-metric" data-action="nav" data-page="orders" data-order-status="${status}" ${detail?'title="'+e(detail)+'"':''}>
    <span class="stat-label">${e(label)}</span><strong class="stat-value">${e(value)}</strong></button>`;
}

function queueRow(s,order,day){
  const ready=order.status==='ready';
  const due=order.dueAt;
  const deadline=repairDeadline(order,day);
  const balance=ready&&order.priceConfirmed!==false?dueFor(s,order):null;
  const payment=balance===null?'Цена не согласована':balance<0?'Переплата '+rub(-balance):balance?'К оплате '+rub(balance):'Оплачен';
  return `<li><button type="button" data-action="order" data-id="${e(order.id)}" class="queue-order">
    <span class="queue-number">№${e(order.number)}${order.urgent?'<small>Срочно</small>':''}</span>
    <span class="queue-device">${e(order.device)}<small>${e(order.customer)}</small></span>
    <span class="queue-stage">${ready?e(order.master||'Без мастера'):statusBadge(order)}</span>
    <span class="queue-detail ${deadline?.tone==='overdue'?'is-late':deadline?.tone==='today'?'is-urgent':''}">
      ${deadline?`<strong>${deadline.label}</strong>`:''}
      ${ready?`<span>${e(payment)}</span>`:deadline?`<time datetime="${e(due)}">${e(deadline.date)}</time>`:'Без срока'}
    </span>${icon('chevron')}
  </button></li>`;
}

function workQueue(s,orders,day,title,emptyLabel){
  const rows=items=>`<ul>${items.map(o=>queueRow(s,o,day)).join('')}</ul>`;
  return `<section class="work-queue ${orders.length?'':'queue-quiet'}"><div class="panel-heading"><h2>${title}</h2><span>${orders.length}</span></div>
    ${orders.length?`<div class="surface-card">${rows(orders.slice(0,5))}
      ${orders.length>5?`<details><summary>Показать ещё ${orders.length-5}</summary>${rows(orders.slice(5))}</details>`:''}</div>`:
      `<p class="queue-empty">${emptyLabel}</p>`}
  </section>`;
}

function masterLoad(s,active){
  const counts=new Map(s.settings.employees.map(name=>[name,0]));
  for(const order of active){
    const master=order.master||'Не назначен';
    counts.set(master,(counts.get(master)||0)+1);
  }
  const names=[...counts].sort((a,b)=>b[1]-a[1]);
  const list=rows=>rows.map(([master,count])=>`<div class="summary-row">
    <span>${e(master)}</span><strong>${countLabel(count,'заказ','заказа','заказов')}</strong></div>`).join('');
  const idle=names.filter(([,n])=>!n);
  return `<section class="shift-load"><div class="panel-heading"><h2>Загрузка мастеров</h2></div>
    <div class="master-load">
      ${active.length?list(names.filter(([,n])=>n)):'<p class="small muted">Активных заказов нет</p>'}
      ${idle.length?`<details><summary>Без заказов · ${idle.length}</summary>${list(idle)}</details>`:''}
      ${active.length?'<p class="small muted">Включая готовые к выдаче</p>':''}
    </div></section>`;
}

export function overviewView(s,u){
  const links=documentLinks(s,u.session);
  const day=today(),working=filteredOrders(s,{status:'repair'}),ready=filteredOrders(s,{status:'ready'});
  const active=s.orders.filter(o=>ACTIVE.includes(o.status));
  const attention=working.filter(o=>o.urgent||o.dueAt&&o.dueAt<=day)
    .sort((a,b)=>(a.dueAt||'9999').localeCompare(b.dueAt||'9999')||Number(!!b.urgent)-Number(!!a.urgent));
  const due=active.reduce((n,o)=>n+activeOrderDue(s,o),0);
  const supplyDue=s.purchases.filter(b=>['ordered','partial','received'].includes(b.status)).reduce((n,b)=>n+purchaseTotal(b)-purchasePaid(s,b.id),0);
  return `<div class="overview-layout management-overview">${pageHeading('Рабочий стол','',btn('intake',icon('plus')+'Принять устройство','','primary'))}
    <section class="current-orders" aria-label="Актуальные заказы">
      ${orderMetric('repair','В работе',working.length,'Включая ожидание запчастей')}
      ${orderMetric('waiting','Из них ждут запчасти',filteredOrders(s,{status:'waiting'}).length,'Заказы, ожидающие запчастей')}
      ${orderMetric('ready','Готовы к выдаче',ready.length)}
      ${orderMetric('due','К получению',rub(due),'Остаток оплаты активных заказов')}
    </section>
    <div class="overview-work">
      <div class="order-queues">
        ${workQueue(s,attention,day,'Требуют внимания','Срочных заказов и сроков на сегодня нет.')}
        ${workQueue(s,ready,day,'Готовы к выдаче','Пока нет готовых заказов.')}
      </div>
      <div class="overview-side">
        ${masterLoad(s,active)}
        <button type="button" class="overview-supplier" data-action="nav" data-page="purchases" data-purchase-status="due">
          К оплате поставщикам<strong class="money">${rub(supplyDue)}</strong>${icon('chevron')}
        </button>
        ${currentMonthOverview(u)}
      </div>
      <section class="overview-activity"><div class="panel-heading"><h2>Последние действия</h2>${btn('activity','Вся история','','sm action-link')}</div>
        ${s.activity.length?`<ul class="overview-log">${s.activity.slice(0,7).map(a=>`<li><span>${links.activity(a)}</span><time datetime="${e(a.at)}">${date(a.at,true,true)} · ${e(a.actor)}</time></li>`).join('')}</ul>`:empty('Действий пока нет','')}
      </section>
    </div>
  </div>`;
}
