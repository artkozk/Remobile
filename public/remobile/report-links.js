import {rub,total} from './shared.js';
import {btn,e,empty} from './ui-utils.js';
import {includesDay,periodFor,reportDay,sourceLabel,sourceKey,visitReportEntries} from './report-data.js';

const allowed=(session,page)=>!session||session.permissions?.includes(page);
const direct=(action,id,label)=>`<button type="button" class="report-link" data-action="${action}" data-id="${e(id)}">${e(label)}</button>`;

// Index the records already visible to this session. Activity text, timestamps
// and coinciding amounts must never be treated as document identifiers.
export function documentLinks(s,session){
  const index=new Map(),types=[
    ['orders','order','Заказ №',s.orders],
    ['sales','sale-detail','Продажа П-',s.sales],
    ['purchases','purchase-detail','Закупка З-',s.purchases],
    ['stock','stock-detail','',s.stock],
  ];
  for(const [page,action,prefix,records] of types){
    if(!allowed(session,page))continue;
    for(const record of records||[]){
      const id=record.id;
      if(!id)continue;
      const title=page==='stock'?record.sku||record.name:prefix+(page==='purchases'?String(record.number).padStart(4,'0'):record.number);
      index.set(id,index.has(id)?null:{page,action,title});
    }
  }
  function link(id,text,page){
    const doc=index.get(id);
    return doc&&(!page||page===doc.page)?direct(doc.action,id,text||doc.title):e(text||'');
  }
  return {
    activity:event=>link(event.entityId,event.message),
    transaction:(t,text)=>{
      for(const [id,page] of [[t.orderId,'orders'],[t.saleId,'sales'],[t.purchaseId,'purchases']]){
        if(index.get(id)?.page===page)return link(id,text,page);
      }
      return e(text);
    },
  };
}

const labels={
  received:'Принято',issued:'Выдано',unrepaired:'Без ремонта',repairValue:'Стоимость выданных',
  sales:'Продажи',saleValue:'Продажи за вычетом возвратов',cashIn:'Поступления в кассы',
  cashOut:'Выбытия из касс',transfer:'Переводы между кассами',movement:'Движение по кассам',
  payments:'Оплаты ремонтов и продаж',purchases:'Оплаты закупок',expenses:'Расходы сервиса и выплаты',
  flow:'Денежный поток от операций',
};
const counts=new Set(['received','issued','unrepaired','sales']);
const cashFields=new Set(['cashIn','cashOut','transfer','movement']);
const financeFields=new Set(['payments','purchases','expenses','flow']);
const notes={
  received:'Заказы по дате приёма. Выданные в этом же периоде входят и в число выдач.',
  issued:'По дате выдачи. Стоимость заказа может отличаться от суммы поступлений за период.',
  unrepaired:'Закрытые без ремонта и потерянные заказы по дате закрытия.',
  repairValue:'Стоимость по дате выдачи, включая ранее оплаченные заказы.',
  sales:'По дате продажи. Возвраты меняют сумму розницы, но не количество продаж.',
  saleValue:'Продажи и возвраты по дате операции. Возврат уменьшает сумму периода.',
  movement:'Поступления за вычетом выбытий. Переводы между кассами и начальные остатки исключены.',
  transfer:'Каждый перевод учтён один раз по кассе списания.',
  flow:'Оплаты заказов и продаж за вычетом возвратов, закупок, расходов и выплат.',
};

export function metricButton(key,value,{month='',busy=false}={}){
  if(!Object.hasOwn(labels,key))return e(value);
  const title=labels[key]+(month?' · '+month:'')+' · '+value;
  return `<button type="button" class="report-link report-value" data-action="report-detail" data-metric="${key}" data-month="${e(month)}" aria-label="${e(title)}"${busy?' disabled':''}>${e(value)}</button>`;
}
export function metricCard(key,label,value,detail='',busy=false){
  return `<div class="stat-card report-metric"><dt class="stat-label">${e(label)}</dt><dd class="stat-value money">${metricButton(key,value,{busy})}</dd>${detail?`<dd class="stat-sub">${e(detail)}</dd>`:''}</div>`;
}

// Financial cards cover the whole chosen period. Journal filters only affect
// the list underneath. Keep expense signs consistent with their own card.
export function financeEntry(t){
  const signed=t.direction==='in'?t.amount:-t.amount;
  const kind=t.originalKind||t.kind;
  if(['payment','sale','refund','sale_refund'].includes(kind))return {key:'payments',amount:signed};
  if(kind==='purchase')return {key:'purchases',amount:-signed};
  if(['expense','salary'].includes(kind))return {key:'expenses',amount:-signed};
  return null;
}
const dateLabel=day=>day.split('-').reverse().join('.');
const cashbox=t=>t.account==='cash'?'Наличные':'Счёт / карта';
const money=amount=>Number.isSafeInteger(amount)?rub(amount):'Цена не согласована';
function line(entry,links,key){
  const {source:r,amount,day}=entry;
  let title='',description='',value=money(amount);
  if(cashFields.has(key)||financeFields.has(key)){
    title=links.transaction(r);
    const operation=r.saleId?r.kind==='sale_refund'?'Возврат продажи':'Оплата продажи':r.description||r.category;
    description=[operation,cashbox(r)].filter(Boolean).join(' · ');
  }else if(key==='saleValue'||key==='sales'){
    title=direct('sale-detail',r.id,'Продажа П-'+r.number);
    description=amount<0?'Возврат продажи':'Продажа';
    if(key==='sales')value=money(r.totalKopeks);
  }else{
    title=direct('order',r.id,'Заказ №'+r.number);
    description=entry.event?[entry.event,r.device].filter(Boolean).join(' · '):r.device;
    if(counts.has(key))value=r.priceConfirmed===false?'Цена не согласована':money(total(r));
  }
  return `<li><div>${title}<span>${e(description)}</span><time datetime="${day}">${dateLabel(day)}</time></div><strong>${e(value)}</strong></li>`;
}
function periodLabel(period,month){
  if(month){
    const first=month+'-01';
    const last=new Date(Date.parse(first+'T00:00:00Z'));
    last.setUTCMonth(last.getUTCMonth()+1,0);
    const end=last.toISOString().slice(0,10);
    return periodLabel({from:period.from>first?period.from:first,to:period.to&&period.to<end?period.to:end});
  }
  return period.from&&period.to?dateLabel(period.from)+' — '+dateLabel(period.to):'За всё время';
}

export function reportDetail(s,u,open,frame){
  const {metric:key,month}=open,finance=financeFields.has(key);
  const unavailable=()=>frame('Расшифровка недоступна','','Обновите базу и снова откройте показатель.');
  if(!Object.hasOwn(labels,key)||!allowed(u.session,finance?'finance':'reports'))return unavailable();
  const data=u.page==='overview'?u.overviewData:u.reportData;
  let figures=month?data?.months?.find(r=>r.month===month):data?.totals;
  let period=finance?periodFor(u.financeRange,u.financeFrom,u.financeTo):data?.period;
  const {scope,day:requestedDay,channel}=open;
  let source,daily;
  if(scope){
    if(u.page!=='overview'||month||!allowed(u.session,'overview'))return unavailable();
    if(scope==='week'&&['cashIn','cashOut','movement'].includes(key)){
      // The weekly graph starts on Monday, which can fall in the previous month.
      // "За 7 дней" is a different interval and must not be used here.
      const days=data?.week?.filter(d=>!requestedDay||d.day===requestedDay);
      if(!days?.length||!allowed(u.session,'finance'))return unavailable();
      period=periodFor('custom',days[0].day,days.at(-1).day);
      figures=days.reduce((a,d)=>({cashIn:a.cashIn+d.cashIn,cashOut:a.cashOut+d.cashOut}),{cashIn:0,cashOut:0});
    }else if(scope==='source'&&key==='received'&&allowed(u.session,'orders')){
      source=data?.sources?.find(item=>item.label===channel);
      if(!source)return unavailable();
      figures={received:source.count};
    }else if(scope==='orders-day'&&key==='received'&&allowed(u.session,'orders')){
      daily=data?.days?.find(d=>d.day===requestedDay);
      if(!daily)return unavailable();
      period=periodFor('custom',daily.day,daily.day);
      figures={received:daily.received+daily.issued};
    }else return unavailable();
  }
  if(!period?.valid||!finance&&!figures||month&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return unavailable();
  const rows=[];
  const add=(at,amount,source,event)=>{
    const day=reportDay(at);
    if(includesDay(period,day)&&(!month||day.startsWith(month+'-')))rows.push({source,amount,day,at,event});
  };
  if(finance){
    for(const tx of s.transactions){
      const entry=financeEntry(tx);
      if(entry&&(key===entry.key||key==='flow'))add(tx.at,key==='flow'&&entry.key!=='payments'?-entry.amount:entry.amount,tx);
    }
  }else{
    visitReportEntries(s,[],(at,field,amount,item)=>{
      if(daily){
        if(field==='received'||field==='issued')add(at,amount,item,labels[field]);
      }else if(field===key){
        if(!source||sourceKey(sourceLabel(item))===sourceKey(source.label))add(at,amount,item);
      }
      if(key==='movement'&&['cashIn','cashOut'].includes(field))add(at,field==='cashOut'?-amount:amount,item);
    });
  }
  const sum=rows.reduce((n,r)=>n+r.amount,0);
  const expected=finance?sum:key==='movement'?figures.cashIn-figures.cashOut:figures[key];
  const title=source?'Источник · '+e(source.label):daily?'Приём и выдача':labels[key];
  const metricValue=source?'Заказов '+source.count+' · '+(source.priced?rub(source.value):'Нет подтверждённых цен'):
    daily?'Принято '+daily.received+' · выдано '+daily.issued:counts.has(key)?expected:rub(expected);
  const summary=periodLabel(period,month)+' · '+metricValue;
  // A stale overview can show the same number of documents at another price.
  const prices=source?rows.filter(r=>r.source.priceConfirmed!==false).map(r=>total(r.source)).filter(Number.isSafeInteger):[];
  if(sum!==expected||source&&(prices.length!==source.priced||prices.reduce((n,value)=>n+value,0)!==source.value)
    ||daily&&rows.filter(r=>r.event===labels.issued).length!==daily.issued
    ||scope==='week'&&key==='movement'&&rows.filter(r=>r.source.direction==='in').reduce((n,r)=>n+r.amount,0)!==figures.cashIn){
    return frame(title,summary,empty('Данные ещё не совпадают','Дождитесь загрузки архива или обновите базу и повторите проверку.'));
  }
  const limit=30,last=Math.max(0,Math.ceil(rows.length/limit)-1);
  const page=Math.min(last,Math.max(0,open.page||0)),start=page*limit;
  rows.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  const links=documentLinks(s,u.session);
  const info=source?'Заказы по дате приёма. В сумме учтены только подтверждённые цены.':
    daily?'Если устройство приняли и выдали в один день, показаны оба события.':notes[key]||'Операции за выбранный период.';
  const body=`<section class="report-lines"><p>${info}</p>${rows.length?`<ul>${rows.slice(start,start+limit).map(r=>line(r,links,key)).join('')}</ul>`:empty('Нет операций за этот период','')}</section>`;
  const move=(n,label)=>btn('report-page',label,`data-page="${n}"`,'sm');
  const footer=last?`<div class="report-pages">${page?move(page-1,'Назад'):''}<span>${page+1} / ${last+1}</span>${page<last?move(page+1,'Далее'):''}</div>`:'';
  return frame(title,summary,body,{footer});
}
