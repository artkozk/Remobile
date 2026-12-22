import {currentMonthOverview,overviewWeek} from './reports.js';
import {filteredOrders,activeOrderDue} from './orders-list.js';
import {ACTIVE,STATUS,purchaseTotal,purchasePaid,rub} from './shared.js';
import {e,icon,btn,date,pageHeading,countLabel,today,statusBadge,repairDeadline} from './ui-utils.js';

// The queue, stage links and chart use the same tones, even if a tone changes.
const stageClass=id=>'sector-'+id+' stage-'+STATUS[id].tone;
const stages=[
  ['new','Новые'],['approval','На согласовании'],['repair','В ремонте'],['waiting','Ждут запчастей']
];

// A segment and its link always use the same subset. Diagnostics shares the
// existing "Новый" order filter. No capacity target is inferred from volume.
function pipeline(working){
  const total=working.length;
  const counts=stages.map(([id])=>working.filter(o=>(o.status==='diagnostics'?'new':o.status)===id).length);
  let offset=0;
  const arcs=counts.map((count,i)=>{
    const part=total?100*count/total:0,start=offset;
    offset+=part;
    if(!part)return '';
    const span=part===100?part:part-Math.min(.6,part*.15);
    return `<circle class="${stageClass(stages[i][0])}" pathLength="100" cx="60" cy="60" r="52" stroke="currentColor"
      stroke-dasharray="${span} ${100-span}" stroke-dashoffset="${-start}"/>`;
  }).join('');
  return `<section class="shift-panel shift-stages">
    <div class="shift-head"><h2>Заказы в работе</h2>
      <button class="shift-link" type="button" data-action="nav" data-page="orders" data-order-status="repair">К заказам ${icon('arrow')}</button>
    </div>
    <div class="shift-distribution">
      <div class="shift-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke-width="11">
          <circle cx="60" cy="60" r="52" stroke="#edf1f7"/>${arcs}
        </svg>
        <span><strong>${total}</strong>${countLabel(total,'заказ','заказа','заказов').replace(/^\S+\s*/,'')}</span>
      </div>
      <div class="stage-breakdown">
        ${stages.map(([id,label],i)=>`<button type="button" data-action="nav" data-page="orders" data-order-status="${id==='waiting'?'waiting':'repair'}"
          data-order-stage="${id==='waiting'?'':id}" class="shift-stage ${stageClass(id)}">
          <span class="shift-dot"></span><span>${label}</span><strong>${counts[i]}</strong>${icon('chevron')}
        </button>`).join('')}
      </div>
    </div>
  </section>`;
}

function masterLoad(s,working){
  const counts=new Map(s.settings.employees.map(name=>[name,0]));
  for(const order of working){
    const master=order.master||'';
    counts.set(master,(counts.get(master)||0)+1);
  }
  const names=[...counts].sort((a,b)=>b[1]-a[1]);
  const list=rows=>rows.map(([name,count])=>{
    const row=`<span class="shift-worker">${e(name||'Без мастера')}</span>
      <span class="shift-count">${countLabel(count,'заказ','заказа','заказов')}</span>
      <span class="shift-share" aria-hidden="true"><i style="width:${100*count/(working.length||1)}%"></i></span>`;
    return name&&count?`<button class="shift-member" type="button" data-action="nav" data-page="orders" data-order-status="repair"
      data-order-master="${e(name)}" title="Открыть заказы мастера">${row}</button>`:`<div class="shift-member">${row}</div>`;
  }).join('');
  const idle=names.filter(([,n])=>!n),assigned=names.filter(([,n])=>n);
  return `<section class="shift-panel shift-load"><div class="shift-head"><h2>Заказы по мастерам</h2></div>
    <div class="master-load">
      ${assigned.length?list(assigned.slice(0,4)):'<p class="shift-hint">У мастеров нет заказов в работе</p>'}
      ${assigned.length>4?`<details><summary>Ещё мастера · ${assigned.length-4}</summary>${list(assigned.slice(4))}</details>`:''}
      ${idle.length?`<details><summary>Без заказов · ${idle.length}</summary>${list(idle)}</details>`:''}
    </div></section>`;
}

function priorities(orders,day){
  if(!orders.length)return '';
  const row=order=>{
    const deadline=repairDeadline(order,day);
    return `<li><button type="button" data-action="order" data-id="${e(order.id)}" class="queue-order">
      <span class="queue-number">№${e(order.number)}${order.urgent?'<small>Срочно</small>':''}</span>
      <span class="queue-device">${e(order.device)}<small>${e(order.customer)}</small></span>
      <span class="queue-stage">${statusBadge(order)}</span>
      <span class="queue-detail ${deadline?.tone==='overdue'?'is-late':''}">${deadline?`<strong>${deadline.label}</strong><time datetime="${e(order.dueAt)}">${e(deadline.date)}</time>`:'Без срока'}</span>${icon('chevron')}
    </button></li>`;
  };
  return `<section class="shift-panel work-queue"><div class="shift-head"><h2>Требуют внимания · ${orders.length}</h2></div>
    <div class="queue-columns" aria-hidden="true"><span>Заказ</span><span>Устройство и клиент</span><span>Статус</span><span>Срок ремонта</span></div>
    <ul>${orders.slice(0,4).map(row).join('')}</ul>
    ${orders.length>4?`<details><summary>Показать ещё ${orders.length-4}</summary><ul>${orders.slice(4).map(row).join('')}</ul></details>`:''}
  </section>`;
}

export function overviewView(s,u){
  const day=today(),working=filteredOrders(s,{status:'repair'});
  const active=s.orders.filter(o=>ACTIVE.includes(o.status));
  const attention=working.filter(o=>o.urgent||o.dueAt&&o.dueAt<=day)
    .sort((a,b)=>(a.dueAt||'9999').localeCompare(b.dueAt||'9999')||Number(!!b.urgent)-Number(!!a.urgent));
  const due=active.reduce((n,o)=>n+activeOrderDue(s,o),0);
  const supplyDue=s.purchases.filter(b=>['ordered','partial','received'].includes(b.status)).reduce((n,b)=>n+purchaseTotal(b)-purchasePaid(s,b.id),0);
  return `<div class="overview-layout management-overview">
    ${pageHeading('Главная','',btn('intake',icon('plus')+'Принять устройство','','primary'))}
    <div class="shift-board">
      ${priorities(attention,day)}
      ${pipeline(working)}
      ${masterLoad(s,working)}
      ${currentMonthOverview(u)}
      <section class="shift-panel shift-balances">
        <div class="shift-head"><h2>Расчёты</h2><time datetime="${day}">${date(day,false,true)}</time></div>
        ${overviewWeek(u)}
        <button type="button" class="shift-balance" data-action="nav" data-page="orders" data-order-status="due">
          <span>К получению по заказам</span><strong>${rub(due)}</strong>${icon('chevron')}
        </button>
        <button type="button" class="shift-balance overview-supplier" data-action="nav" data-page="purchases" data-purchase-status="due">
          <span>К оплате поставщикам</span><strong class="money">${rub(supplyDue)}</strong>${icon('chevron')}
        </button>
      </section>
    </div>
  </div>`;
}
