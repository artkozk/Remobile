import {STATUS,dueFor,isClosed,paid,rub,total} from './shared.js';
import {btn,e,field,input,notice} from './ui-utils.js';
import {frame} from './forms.js';

const methodLabels={cash:'Наличные',bank:'Безналичная оплата',split:'Наличные и безналичные',paid:'Без доплаты'};

function blockingReason(order,due){
  if(isClosed(order))return 'Заказ уже закрыт.';
  if(order.parts.some(line=>line.status==='pending'))return 'Сначала отметьте получение деталей в заказе.';
  if(order.parts.some(line=>line.status==='needs-stock'))return 'Сначала восстановите резерв деталей в заказе.';
  if(order.priceConfirmed===false)return 'Укажите итоговую стоимость в карточке заказа перед выдачей.';
  if(due<0)return 'Есть переплата. Проверьте стоимость и внесённые платежи перед выдачей.';
  return '';
}

export function issueForm(state,order){
  if(!order)return frame('Заказ не найден','','');
  const due=dueFor(state,order),stage=STATUS[order.status].label;
  const subtitle='Заказ №'+e(order.number)+' · '+e(order.device);
  const reason=blockingReason(order,due);
  if(reason)return frame('Выдача устройства',subtitle,notice((due<0&&order.priceConfirmed!==false?'Переплата '+rub(-due)+'. ':'')+reason),{back:order.id,
    footer:order.priceConfirmed===false&&!isClosed(order)?btn('order-edit','Указать стоимость','data-id="'+e(order.id)+'"','primary'):''});
  const reserved=order.parts.reduce((n,line)=>n+(line.status==='reserved'?line.quantity:0),0);
  const split=name=>field(methodLabels[name]+', ₽',input(name,'','text','inputmode="decimal" autocomplete="off" placeholder="0,00"'));
  const early=order.status!=='ready';
  const identity=[order.customer,order.phone,order.color,order.serial,order.kit&&'В комплекте '+order.kit,order.appearance||order.condition].filter(Boolean).map(e).join(' · ');
  const content=`<p class="issue-identity">${identity}</p><div class="issue-summary">
      <div><span>Стоимость ремонта</span><strong>${rub(total(order))}</strong></div>
      <div><span>Уже оплачено</span><strong>${rub(paid(state,order.id))}</strong></div>
      <div><span>К получению</span><strong>${rub(due)}</strong></div>
    </div>
    ${early?`<label class="issue-stage"><input type="checkbox" name="confirmStage" required>
      <span>Подтверждаю выдачу со стадии «${stage}» без перехода в «Готов».</span></label>`:'<div>Статус изменится с «Готов» на «Выдан».</div>'}
    ${reserved?'<div class="issue-stock">После выдачи со склада спишется резерв по заказу · '+reserved+' шт.</div>':''}
    ${due?`${field('Способ расчёта','<select name="paymentMethod" required><option value="">Выберите способ</option><option value="cash">Наличные</option><option value="bank">Безналичная оплата</option><option value="split">Наличные и безналичные</option></select>')}
      <div data-issue-split hidden>${split('cash')}${split('bank')}</div>`:'<div>Доплата не требуется. Нового платежа в кассе не будет.</div>'}
    <div data-issue-message role="status" aria-live="polite"></div>`;
  return frame('Выдача устройства',subtitle,content,{back:order.id,form:'order-issue-form',submit:'Подтвердить выдачу',submitDisabled:true});
}

function kopecks(value){
  const match=/^(\d{1,10})(?:[,.](\d{1,2}))?$/.exec(value.trim());
  return match?Number(match[1])*100+Number((match[2]||'').padEnd(2,'0')):0;
}

export function refreshIssue(form,state,order){
  if(!form||!order)return;
  const fields=form.elements,button=form.closest('#drawer').querySelector('[form="order-issue-form"]');
  const due=dueFor(state,order),method=fields.namedItem('paymentMethod')?.value??'paid';
  const split=form.querySelector('[data-issue-split]');
  if(split)split.hidden=method!=='split';
  let message=blockingReason(order,due);
  const payments=[];
  if(!message&&due>0){
    if(method==='split'){
      for(const account of ['cash','bank'])payments.push({account,amount:kopecks(fields.namedItem(account).value)});
      const diff=due-payments[0].amount-payments[1].amount;
      if(payments.some(line=>!line.amount))message='Укажите обе суммы с точностью до копейки.';
      else if(diff!==0)message=(diff>0?'Осталось распределить ':'Лишняя сумма ')+rub(Math.abs(diff));
    }else if(['cash','bank'].includes(method))payments.push({account:method,amount:due});
    else message='Выберите способ расчёта на '+rub(due)+'.';
  }
  const confirmed=fields.namedItem('confirmStage')?.checked===true;
  if(!message&&order.status!=='ready'&&!confirmed)message='Подтвердите досрочную выдачу.';
  const summary=payments.map(({account,amount})=>methodLabels[account]+' · '+rub(amount)).join(' + ');
  form.querySelector('[data-issue-message]').textContent=message||summary;
  button.disabled=!!message;
  if(message)return;
  return {orderId:order.id,expectedStatus:order.status,confirmStage:confirmed,expectedDueKopeks:due,paymentMethod:method,payments};
}
