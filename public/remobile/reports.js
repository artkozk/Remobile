import {rub,balance,norm} from './shared.js';
import {btn,date,e,empty,icon,options,pageHeading,search,stat} from './ui-utils.js';
import {includesDay,periodFor,periodOptions,reportDay} from './report-data.js';

const accountName=account=>account==='cash'?'Наличные':'Счёт / карта';
const monthLabel=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'});
export const reportColumns=[
  ['month','Месяц'],['received','Принято'],['issued','Выдано'],['unrepaired','Без ремонта'],
  ['repairValue','Стоимость выданных'],['sales','Продажи'],['saleValue','Розница за вычетом возвратов'],
  ['cashIn','Касса: поступления'],['cashOut','Касса: выбытия'],['transfer','Между кассами'],
  ['legacyIn','LiveSklad: поступления'],['legacyOut','LiveSklad: выбытия'],
];
const countFields=new Set(['received','issued','unrepaired','sales']);
export const reportCsv=result=>[reportColumns.map(c=>c[1]),...result.months.map(r=>reportColumns.map(([key])=>key==='month'||countFields.has(key)?r[key]:r[key]/100))];

function periodControls(ui,prefix){
  const preset=ui[prefix+'Range']||'month';
  const from=ui[prefix+'From']||'',to=ui[prefix+'To']||'';
  return `<div class="period-controls"><label>Период <select id="${prefix}-range" aria-label="Период">${options(periodOptions,preset)}</select></label>${preset==='custom'?'<label>С <input type="date" id="'+prefix+'-from" aria-label="С даты" value="'+e(from)+'"></label><label>По <input type="date" id="'+prefix+'-to" aria-label="По дату" value="'+e(to)+'"></label>':''}</div>`;
}

export function currentMonthOverview(u){
  const figures=u.overviewData?.totals;
  return `<section id="month-overview" aria-busy="${Boolean(u.overviewLoading)}"><div class="panel-heading">
    <h2>Статистика за текущий месяц</h2>${btn('nav','Выбрать период','data-page="reports"','sm')}</div>
    ${figures?`<div class="stats-grid">${stat('Принято',figures.received,'по дате приёма','orders')}${stat('Выдано',figures.issued,rub(figures.repairValue)+' по заказам','check','green')}${stat('Продажи за вычетом возвратов',rub(figures.saleValue),figures.sales+' продаж','wallet','violet','money-card')}${stat('Движение по кассам',rub(figures.cashIn-figures.cashOut),'по операциям этого месяца','transfer','orange','money-card')}</div>`
    :`<p class="month-overview-placeholder small muted" role="status">${e(u.overviewError||'Обновляем месячную статистику…')}</p>`}</section>`;
}

export function reportsView(s,u){
  const result=u.reportData,p=u.reportLoading;
  const figures=result?.totals;
  const rowValue=(r,key)=>key==='month'?e(monthLabel.format(new Date(r.month+'-01T12:00:00Z'))):countFields.has(key)?r[key]:rub(r[key]);
  return pageHeading('Статистика','Заказы, розница и движение денег по выбранному периоду',btn('export-report',icon('export')+'Экспорт по месяцам',result&&!p?'':'disabled','sm'))+
    `<div class="table-toolbar panel period-toolbar">${periodControls(u,'report')}</div><div id="report-results" aria-busy="${Boolean(p)}">
    <p class="report-status small muted" role="status">${e(u.reportError||(p?'Обновляем статистику…':''))}</p>
    ${figures?`<div class="stats-grid">${stat('Принято',figures.received,'по дате приёма','orders')}${stat('Выдано',figures.issued,rub(figures.repairValue)+' по дате выдачи','check','green')}${stat('Розничные продажи',rub(figures.saleValue),figures.sales+' продаж · за вычетом возвратов','wallet','violet','money-card')}${stat('Движение по кассам',rub(figures.cashIn-figures.cashOut),'без внутренних переводов и начальных остатков','transfer','orange','money-card')}</div>
    <section class="panel"><div class="panel-heading"><h2>По месяцам</h2></div>
    ${result.months.length?`<div class="table-scroll"><table class="report-table"><thead><tr>${reportColumns.map(c=>`<th scope="col">${e(c[1])}</th>`).join('')}</tr></thead><tbody>${result.months.map(r=>`<tr>${reportColumns.map(([key])=>`<td${key==='month'?'':' class="money"'}>${rowValue(r,key)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty('Нет данных за период','Выберите другой период.')}</section>
    <p class="analytics-note">Стоимость выданных заказов считается по дате выдачи. Касса учитывает фактические операции. История LiveSklad показана отдельно и не меняет остатки рабочих касс.</p>`:'<div class="report-placeholder panel"></div>'}</div>`;
}

export function focusedTransactions(s,u){
  const period=periodFor(u.financeRange,u.financeFrom,u.financeTo);
  const query=norm(u.q);
  return period.valid?s.transactions.filter(t=>{
    const transfer=t.kind==='transfer';
    const direction=!u.financeDirection || u.financeDirection==='transfer'&&transfer || !transfer&&u.financeDirection===t.direction;
    return direction&&(!u.financeAccount||t.account===u.financeAccount)&&(!u.financeCategory||t.category===u.financeCategory)
     && includesDay(period,reportDay(t.at)) && (!query||norm([t.description,t.category].join(' ')).includes(query));
  }):[];
}
export const reversible=t=>Boolean(t&&!t.reversedAt&&!t.reversesId&&['transfer','expense','contribution'].includes(t.kind));

export function transactionList(s,u){
  const tx=focusedTransactions(s,u),pageSize=40,last=Math.max(0,Math.ceil(tx.length/pageSize)-1);
  const page=Math.max(0,Math.min(u.financePage||0,last)),start=page*pageSize;
  const shown=tx.slice(start,start+pageSize);
  return `<div id="transaction-list"><div class="transaction-count small muted" role="status">Найдено операций: ${tx.length}</div>
    ${shown.length?`<div class="table-scroll journal-scroll"><table><thead><tr><th>Дата</th><th>Назначение</th><th>Статья</th><th>Касса</th><th>Сумма</th><th></th></tr></thead><tbody>
    ${shown.map(t=>`<tr><td class="muted">${date(t.at,true)}</td><td><span class="cell-title">${e(t.description)}</span>${t.orderId?btn('order','Заказ','data-id="'+e(t.orderId)+'"','sm ghost'):''}${t.saleId?btn('sale-detail','Продажа','data-id="'+e(t.saleId)+'"','sm ghost'):''}${t.reversedAt?'<span class="cell-sub">Сторнировано</span>':''}${t.reversesId?'<span class="cell-sub">Сторно</span>':''}</td><td>${e(t.category)}</td><td>${accountName(t.account)}</td><td class="money strong ${t.direction==='in'?'positive':'negative'}">${t.direction==='in'?'+':'−'}${rub(t.amount)}</td><td>${reversible(t)?btn('finance-reverse','Сторнировать','data-id="'+e(t.id)+'"','sm'):''}</td></tr>`).join('')}</tbody></table></div>`:empty('Операций не найдено','Измените период или фильтры журнала.')}`
    + `<div class="archive-pagination"><span class="small muted">${tx.length?start+1:0}–${start+shown.length} из ${tx.length}</span><div>${page?btn('finance-page','← Назад','data-page="'+(page-1)+'"','sm'):''}${page<last?btn('finance-page','Далее →','data-page="'+(page+1)+'"','sm'):''}</div></div></div>`;
}

export function financeView(s,u){
  if(u.financeTab!=='transactions'){
    const cash=balance(s,'cash'),bank=balance(s,'bank');
    return `<section class="cash-workspace"><h1>Кассы</h1><section class="cash-tile" aria-labelledby="cash-tile-title">
      <h2 id="cash-tile-title">Основная касса</h2>
      <dl class="cash-balances"><div><dt>Деньги наличными</dt><dd>${rub(cash)}</dd></div>
        <div><dt>Деньги на счёте</dt><dd>${rub(bank)}</dd></div>
        <div class="cash-total"><dt>Всего денег</dt><dd>${rub(cash+bank)}</dd></div></dl>
      <div class="cash-actions">${btn('finance-expense','Выдача','', 'primary')}${btn('finance-contribution','Внесение','','primary')}
      ${btn('finance-transfer',icon('transfer')+'Перевод','','primary')}</div>
    </section></section>`;
  }
  const selected=periodFor(u.financeRange,u.financeFrom,u.financeTo);
  const period=selected.valid?s.transactions.filter(t=>includesDay(selected,reportDay(t.at))):[];
  const result=period.reduce((a,t)=>{
    const signed=t.direction==='in'?t.amount:-t.amount;
    const kind=t.originalKind||t.kind;
    if(['payment','sale','refund','sale_refund'].includes(kind))a.payments+=signed;
    if(kind==='purchase')a.purchases-=signed;
    if(['expense','salary'].includes(kind))a.expenses-=signed;
    return a;
  },{payments:0,purchases:0,expenses:0});
  const cats=[...new Set(s.transactions.map(t=>t.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
  return pageHeading('Транзакции','',btn('export-finance',icon('export')+'Экспорт','','sm'))+
    `<section class="panel"><div class="panel-heading"><h2>Движение денег</h2>${periodControls(u,'finance')}</div><div class="panel-body">${selected.valid?`
    <div class="summary-row"><span>Оплаты ремонтов и продаж за вычетом возвратов</span><strong class="money">${rub(result.payments)}</strong></div>
    <div class="summary-row"><span>Оплаты закупок</span><strong class="money">${rub(result.purchases)}</strong></div>
    <div class="summary-row"><span>Расходы сервиса и выплаты</span><strong class="money">${rub(result.expenses)}</strong></div>
    <div class="summary-row total"><span>Денежный поток от операций</span><strong class="money">${rub(result.payments-result.purchases-result.expenses)}</strong></div>`:'<p class="small muted">Укажите обе даты в правильном порядке.</p>'}</div></section>
    <section class="panel spaced"><div class="panel-heading"><h2>Журнал операций</h2></div>
    <div class="table-toolbar journal-filters">${search(u.q,'Назначение или статья')}<select id="finance-direction" aria-label="Тип операции">${options([['','Все операции'],['in','Поступления'],['out','Выбытия'],['transfer','Переводы']],u.financeDirection||'')}</select><select id="finance-account" aria-label="Касса">${options([['','Все кассы'],['cash','Наличные'],['bank','Счёт / карта']],u.financeAccount||'')}</select><select id="finance-category" aria-label="Статья">${options([['','Все статьи'],...cats.map(c=>[c,c])],u.financeCategory||'')}</select></div>${transactionList(s,u)}</section>`;
}
