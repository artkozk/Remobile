import {STATUS,dueFor,isClosed,paid,rub,total} from './shared.js';
import {e,today} from './ui-utils.js';
import {emphasize} from './order-filter.js';

const deadlineDate=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeZone:'Europe/Moscow'});

function deadline(o,day){
  if(o.deletedAt||isClosed(o))return '';
  const date=Date.parse(o.dueAt);
  if(!Number.isFinite(date))return '<span class="mobile-order-due">Без срока</span>';
  const late=o.dueAt<day,now=o.dueAt===day;
  return `<span class="mobile-order-due${late?' due overdue':now?' due today':''}">${late?'Просрочен':now?'Сегодня':'Срок'} <time datetime="${e(o.dueAt)}">${deadlineDate.format(date)}</time></span>`;
}

function details(o,u){
  if(u.session?.role==='technician')return o.fault?`<span class="mobile-order-fault">${emphasize(o.fault,u.q)}</span>`:'';
  const first=String(o.phone||'').trim().split(/[;,/\n]+|\s+(?=\+\d)/u)[0].replace(/\D/g,'');
  const suffix=first.length>=4?` <span aria-label="Телефон оканчивается на ${first.slice(-4)}">…${first.slice(-4)}</span>`:'';
  return `<span class="mobile-order-client">${emphasize(o.customer,u.q)||'Без имени'}${suffix}</span>`;
}

function amounts(s,o){
  const price=total(o),received=paid(s,o.id);
  const payment=received?`<span class="mobile-order-paid">Внесено <bdi>${rub(received)}</bdi></span>`:'';
  const cost=`<span class="mobile-order-total">Всего <bdi>${rub(price)}</bdi></span>`;
  if(o.priceConfirmed===false)return `${payment}<span class="mobile-order-balance">Цена не указана</span>`;
  // A closed repair can retain an estimate without any obligation to pay it.
  if(o.deletedAt||isClosed(o))return cost+payment;
  const due=dueFor(s,o);
  const label=due<0?'Переплата':due>0?'К оплате':price?'Оплачено':'Бесплатно';
  const balance=due?Math.abs(due):price;
  const detail=received&&due?cost+payment:'';
  return `${detail}<span class="mobile-order-balance${due<0?' overpaid':''}">${label} <bdi>${rub(balance)}</bdi></span>`;
}

// One additional, read-only cell per visible row. Order, client and stage controls
// stay in their original cells so tab order, permissions and selection stay shared.
export function mobileOrders(s,u,rows){
  const day=today(),hiddenStage=u.orderColumns?.status?.shown===false;
  return rows.map(o=>{
    const stage=o.deletedAt?{label:'Удалён',tone:'gray'}:STATUS[o.status];
    return `<td role="cell" class="mobile-order">
      <span class="mobile-order-device">${o.urgent?'<span class="mobile-order-urgent">Срочно</span> ':''}${emphasize(o.device||o.deviceType,u.q)||'Устройство не указано'}</span>
      <span class="mobile-order-details">${details(o,u)}${deadline(o,day)}</span>
      ${hiddenStage?`<span class="mobile-order-stage stage-label stage-${stage.tone}">${e(stage.label)}</span>`:''}
      <span class="mobile-order-money">${amounts(s,o)}</span>
    </td>`;
  });
}
