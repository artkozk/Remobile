import {total} from './shared.js';

const moscowDate = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Moscow', year:'numeric', month:'2-digit', day:'2-digit'});
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
export function validDay(value){
  return typeof value==='string' && datePattern.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
}
export function reportDay(value){
  if(validDay(value))return value;
  if(!value || !Number.isFinite(Date.parse(value)))return '';
  const parts=Object.fromEntries(moscowDate.formatToParts(new Date(value)).map(p=>[p.type,p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
function shift(value,days){
  const date=new Date(value+'T00:00:00Z');
  date.setUTCDate(date.getUTCDate()+days);
  return date.toISOString().slice(0,10);
}
export function periodFor(preset,from='',to='',now=new Date().toISOString()){
  const today=reportDay(now),start=today.slice(0,7)+'-01';
  if(preset==='custom')return {from,to,valid:validDay(from)&&validDay(to)&&from<=to};
  if(preset==='all')return {from:'',to:'',valid:true};
  if(preset==='today')return {from:today,to:today,valid:true};
  if(preset==='week')return {from:shift(today,-6),to:today,valid:true};
  if(preset==='year')return {from:today.slice(0,4)+'-01-01',to:today,valid:true};
  if(preset==='lastMonth'){const end=shift(start,-1);return {from:end.slice(0,7)+'-01',to:end,valid:true};}
  return {from:start,to:today,valid:true};
}
export function includesDay(period,day){
  return !!day&&(!period.from||day>=period.from)&&(!period.to||day<=period.to);
}
export const periodOptions=[['today','Сегодня'],['week','За 7 дней'],['month','Этот месяц'],['lastMonth','Прошлый месяц'],['year','Этот год'],['all','За всё время'],['custom','Выбранный период']];
const row=month=>({month,received:0,issued:0,unrepaired:0,repairValue:0,sales:0,saleValue:0,cashIn:0,cashOut:0,transfer:0,opening:0,legacyIn:0,legacyOut:0,legacyTransfer:0});
// The summary and the drill-down use the same event dates, refund signs
// and transfer rules. Source objects stay local and never enter report JSON.
export function visitReportEntries(state,legacyTransactions,apply){
  for(const order of state.orders){
    apply(order.createdAt,'received',1,order);
    if(order.status==='issued'){
      apply(order.issuedAt,'issued',1,order);
      const value=total(order);
      if(Number.isSafeInteger(value))apply(order.issuedAt,'repairValue',value,order);
    }
    if(['cancelled','lost'].includes(order.status))apply(order.cancelledAt||order.closedAt||order.updatedAt||order.createdAt,'unrepaired',1,order);
  }
  for(const sale of state.sales||[]){
    apply(sale.at,'sales',1,sale);
    apply(sale.at,'saleValue',sale.totalKopeks||0,sale);
    for(const refund of sale.refunds||[])apply(refund.at,'saleValue',-(refund.amountKopeks??refund.amount??0),sale);
  }
  for(const tx of state.transactions){
    if(tx.kind==='transfer'){if(tx.direction==='out')apply(tx.at,'transfer',tx.amount,tx);continue;}
    if(tx.kind==='opening'){apply(tx.at,'opening',tx.direction==='in'?tx.amount:-tx.amount,tx);continue;}
    apply(tx.at,tx.direction==='in'?'cashIn':'cashOut',tx.amount,tx);
  }
  for(const tx of legacyTransactions){
    if(!Number.isSafeInteger(tx.signedKopeks))continue;
    if(/перевод|перемещение|между кассами/i.test(tx.category||'')){
      if(tx.signedKopeks<0)apply(tx.at,'legacyTransfer',-tx.signedKopeks,tx);
      continue;
    }
    apply(tx.at,tx.signedKopeks>=0?'legacyIn':'legacyOut',Math.abs(tx.signedKopeks),tx);
  }
}
export const sourceLabel=order=>String(order.advertisingSource||'').trim().replace(/\s+/gu,' ')||'Не указан';
export const sourceKey=label=>label.toLocaleLowerCase('ru-RU');

export function summarizePeriods(state,legacyTransactions,period,{daily=false}={}){
  const months=new Map(),totals=row('');
  // Only the current-month overview asks for the two operational series.
  // Fill missing days explicitly. Never send order details to draw a chart.
  const days=new Map();
  if(daily&&validDay(period.from)&&validDay(period.to)&&period.from.slice(0,7)===period.to.slice(0,7)){
    for(let d=period.from;d<=period.to&&days.size<31;d=shift(d,1))days.set(d,{day:d,received:0,issued:0});
  }
  // This week can begin in a different month. Use only actual movements
  // in Remobile. Openings, transfers and the imported archive stay separate.
  const week=new Map(),sources=new Map();
  if(days.size){
    const monday=shift(period.to,-((new Date(period.to+'T00:00:00Z').getUTCDay()+6)%7));
    for(let d=monday;d<=period.to;d=shift(d,1))week.set(d,{day:d,cashIn:0,cashOut:0});
  }
  visitReportEntries(state,legacyTransactions,(value,field,amount,order)=>{
    const day=reportDay(value);
    if(week.has(day)&&(field==='cashIn'||field==='cashOut'))week.get(day)[field]+=amount;
    if(!includesDay(period,day))return;
    if(days.size&&field==='received'){
      const label=sourceLabel(order),key=sourceKey(label);
      if(!sources.has(key))sources.set(key,{label,count:0,priced:0,value:0});
      const item=sources.get(key),price=total(order);
      item.count++;
      if(order.priceConfirmed!==false&&Number.isSafeInteger(price)){
        item.priced++;
        item.value+=price;
      }
    }
    const month=day.slice(0,7);
    if(!months.has(month))months.set(month,row(month));
    months.get(month)[field]+=amount;
    totals[field]+=amount;
    if((field==='received'||field==='issued')&&days.has(day))days.get(day)[field]+=amount;
  });
  if(period.from&&period.to){
    let month=period.from.slice(0,7)+'-01';
    for(let i=0;i<120&&month<=period.to;i++){
      const key=month.slice(0,7);
      if(!months.has(key))months.set(key,row(key));
      const next=new Date(month+'T00:00:00Z');
      next.setUTCMonth(next.getUTCMonth()+1);
      month=next.toISOString().slice(0,10);
    }
  }
  return {totals,months:[...months.values()].sort((a,b)=>b.month.localeCompare(a.month)),
    ...(days.size?{days:[...days.values()],week:[...week.values()],
      sources:[...sources.values()].sort((a,b)=>b.count-a.count||b.value-a.value||a.label.localeCompare(b.label,'ru'))}:{})};
}
