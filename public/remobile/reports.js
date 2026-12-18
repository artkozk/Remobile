import {countLabel} from './ui-utils.js';
import {accountLabel,importedLabel,journal,ledgerStatus,ledgerDate} from './finance-history.js';
import {searchText} from './adaptive-search.js';
import {rub,balance} from './shared.js';
import {btn,e,empty,icon,options,pageHeading,search} from './ui-utils.js';
import {includesDay,periodFor,periodOptions,reportDay} from './report-data.js';
import {documentLinks,financeEntry,metricButton,metricCard} from './report-links.js';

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

function periodCards(figures,busy,overview=false){
  const sales=countLabel(figures.sales,'продажа','продажи','продаж');
  return `<dl class="stats-grid">${metricCard('received','Принято',figures.received,'По дате приёма',busy)}
    ${metricCard('issued','Выдано',figures.issued,rub(figures.repairValue)+(overview?' по заказам':' по дате выдачи'),busy)}
    ${metricCard('saleValue',overview?'Продажи за вычетом возвратов':'Розничные продажи',rub(figures.saleValue),sales+(overview?'':' · за вычетом возвратов'),busy)}
    ${metricCard('movement','Движение по кассам',rub(figures.cashIn-figures.cashOut),overview?'По операциям этого месяца':'Без внутренних переводов и начальных остатков',busy)}</dl>`;
}

export function currentMonthOverview(u){
  const figures=u.overviewData?.totals;
  return `<section id="month-overview" aria-busy="${Boolean(u.overviewLoading)}"><div class="panel-heading">
    <h2>Статистика за текущий месяц</h2>${btn('nav','Выбрать период','data-page="reports" data-report-range="month"','sm action-link')}</div>
    ${figures?periodCards(figures,u.overviewLoading||u.overviewError,true)
    :`<div class="stats-grid metric-placeholder" role="status"><p class="stat-card">${e(u.overviewError||'Обновляем месячную статистику…')}</p>${u.overviewError?'':'<span class="stat-card" aria-hidden="true"></span>'.repeat(3)}</div>`}</section>`;
}

export function reportsView(s,u){
  const result=u.reportData,p=u.reportLoading;
  const figures=result?.totals;
  const rowValue=(r,key)=>key==='month'?e(monthLabel.format(new Date(r.month+'-01T12:00:00Z')))
    :metricButton(key,countFields.has(key)?r[key]:rub(r[key]),{month:r.month,busy:p});
  return pageHeading('Аналитика','',`<div class="row-actions">
    ${btn('export-report',icon('export')+'Экспорт по месяцам',result&&!p?'':'disabled','primary')}</div>`)+`<div class="table-toolbar">${periodControls(u,'report')}</div><div id="report-results" aria-busy="${Boolean(p)}">
    <p class="report-status small muted" role="status">${e(u.reportError||(p?'Обновляем статистику…':''))}</p>
    ${figures?`${periodCards(figures,p)}
    <section class="panel"><div class="panel-heading"><h2>По месяцам</h2></div>
    ${result.months.length?`<div class="table-scroll"><table class="report-table" role="table"><thead role="rowgroup"><tr role="row">${reportColumns.map(([key,label])=>`<th role="columnheader" scope="col"${key==='month'?'':' class="numeric"'}>${e(label)}</th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${result.months.map(r=>`<tr role="row">${reportColumns.map(([key,label])=>`<td role="cell"${key==='month'?'':' class="money"'}>${key==='month'?'':`<span class="report-cell-label" aria-hidden="true">${e(label)}</span>`}${rowValue(r,key)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty('Нет данных за период','Выберите другой период.')}</section>
    <p class="analytics-note">Стоимость выданных заказов считается по дате выдачи. Касса учитывает фактические операции. Суммы LiveSklad показаны отдельно и не меняют остатки рабочих касс. Исходные операции доступны в «Архиве импорта».</p>`:'<div class="report-placeholder panel"></div>'}</div>`;
}

const saleNumbers=s=>new Map((s.sales||[]).map(sale=>[sale.id,sale.number]));
const transactionLabel=(t,sales)=>sales.has(t.saleId)?`${t.kind==='sale_refund'?'Возврат продажи':'Продажа'} П-${sales.get(t.saleId)}`:t.description;

export function focusedTransactions(s,u,sales=saleNumbers(s)){
  const period=periodFor(u.financeRange,u.financeFrom,u.financeTo);
  const matches=searchText(u.q);
  return period.valid?journal(s,u,u.financeSource).filter(t=>{
    if(u.financeSource==='wages'&&!(t.wage&&t.direction==='out'))return false;
    const transfer=t.kind==='transfer';
    const direction=!u.financeDirection || u.financeDirection==='transfer'&&transfer || !transfer&&u.financeDirection===t.direction;
    return direction&&(!u.financeAccount||t.account===u.financeAccount)&&(!u.financeCategory||t.category===u.financeCategory)
     && includesDay(period,t.day||reportDay(t.at)) && matches(t.keywords??[t.description,transactionLabel(t,sales),t.category].join(' '));
  }):[];
}
export const reversible=t=>Boolean(t&&!t.legacy&&!t.reversedAt&&!t.reversesId&&['transfer','expense','contribution'].includes(t.kind));

export function transactionList(s,u){
  const links=documentLinks(s,u.session);
  const sales=saleNumbers(s),description=t=>transactionLabel(t,sales);
  const tx=focusedTransactions(s,u,sales),pageSize=40,last=Math.max(0,Math.ceil(tx.length/pageSize)-1);
  const page=Math.max(0,Math.min(u.financePage||0,last)),start=page*pageSize;
  const shown=tx.slice(start,start+pageSize);
  const fromArchive=tx.filter(t=>t.legacy);
  const sum=d=>fromArchive.reduce((total,t)=>total+(t.kind!=='transfer'&&t.direction===d?t.amount:0),0);
  return `<div id="transaction-list">${ledgerStatus(u)}<div class="transaction-count small muted" role="status">Найдено операций: ${tx.length}${fromArchive.length?` · Лайвсклад · ${fromArchive.length} · поступления ${rub(sum('in'))} · выбытия ${rub(sum('out'))}`:''}</div>
    ${shown.length?`<div class="table-scroll journal-scroll"><table><thead><tr><th>Дата</th><th>Назначение</th><th>Статья</th><th>Касса</th><th class="money">Сумма</th><th><span class="sr-only">Действия</span></th></tr></thead><tbody>
    ${shown.map(t=>`<tr><td class="muted">${ledgerDate(t)}</td><td>${t.legacy?importedLabel(t):`<span class="cell-title" title="${e(description(t))}">${links.transaction(t,description(t))}</span>`}${t.reversedAt?'<span class="cell-sub">Сторнировано</span>':''}${t.reversesId?'<span class="cell-sub">Сторно</span>':''}</td><td>${e(t.category)}</td><td>${e(accountLabel(t))}</td><td class="money strong ${t.direction==='in'?'positive':'negative'}">${t.direction==='in'?'+':'−'}${rub(t.amount)}</td><td>${reversible(t)?btn('finance-reverse','Сторнировать','data-id="'+e(t.id)+'"','sm'):''}</td></tr>`).join('')}</tbody></table></div>`:u.ledgerLoading||u.ledgerError?'':empty('Операций не найдено','Измените период или фильтры журнала.')}`
    + `<div class="archive-pagination"><span class="small muted">${tx.length?start+1:0}–${start+shown.length} из ${tx.length}</span><div>${page?btn('finance-page','← Назад','data-page="'+(page-1)+'"','sm'):''}${page<last?btn('finance-page','Далее →','data-page="'+(page+1)+'"','sm'):''}</div></div></div>`;
}

export function financeView(s,u){
  if(u.financeTab!=='transactions'){
    const links=documentLinks(s,u.session);
    const cash=balance(s,'cash'),bank=balance(s,'bank');
    const sales=saleNumbers(s);
    const recent=journal(s,u).slice(0,8);
    return pageHeading('Кассы','')+`<section class="cash-workspace">
      <div class="cash-actions">${btn('finance-contribution',icon('plus')+'Внесение','','primary')}
        ${btn('finance-expense','Выдача')}${btn('finance-transfer',icon('transfer')+'Перевод')}</div>
      <dl class="cash-balances">
        <div class="cash-total"><dt>Всего в кассах</dt><dd>${rub(cash+bank)}</dd></div>
        <div><dt>Наличные</dt><dd>${rub(cash)}</dd></div>
        <div><dt>Счёт и карта</dt><dd>${rub(bank)}</dd></div>
      </dl>
      ${u.ledger?.length?`<p class="ledger-note">Остаток по операциям Remobile. История Лайвсклада показана для сверки и не меняет остаток.</p>`:ledgerStatus(u)}
      <section class="panel ledger-recent">
        <div class="panel-heading"><h2>Последние операции</h2>
          ${btn('ledger-all','Все транзакции '+icon('arrow'),'','sm action-link')}</div>
        ${recent.length?`<div class="table-scroll"><table><thead><tr><th>Дата</th><th>Назначение</th><th>Касса</th>
          <th class="money">Сумма</th></tr></thead><tbody>${recent.map(t=>{
            // Transfers have two cash-book entries. Show the sign of each entry
            // just like the full journal, without inventing a second account.
            const incoming=t.direction==='in',account=e(accountLabel(t));
            return `<tr><td class="muted">${ledgerDate(t)}</td><td>${t.legacy?importedLabel(t):links.transaction(t,transactionLabel(t,sales)||t.category)}
              ${t.reversedAt?'<span class="cell-sub">Сторнировано</span>':''}</td><td>${account}</td>
              <td class="money strong ${incoming?'positive':'negative'}">${incoming?'+':'−'}${rub(t.amount)}</td></tr>`;
          }).join('')}</tbody></table></div>`:u.ledgerLoading||u.ledgerError?'':empty('Пока нет операций','Здесь появятся оплаты заказов, продажи и движения между кассами.')}
      </section></section>`;
  }
  const selected=periodFor(u.financeRange,u.financeFrom,u.financeTo);
  const period=selected.valid?s.transactions.filter(t=>includesDay(selected,reportDay(t.at))):[];
  const result=period.reduce((a,t)=>{
    const entry=financeEntry(t);
    if(entry)a[entry.key]+=entry.amount;
    return a;
  },{payments:0,purchases:0,expenses:0});
  const hasOperating=period.some(t=>financeEntry(t));
  const cats=[...new Set(s.transactions.concat(u.ledger||[]).map(t=>t.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
  return pageHeading('Транзакции','',btn('export-finance',icon('export')+'Экспорт',u.ledgerLoading||u.ledgerError||!selected.valid?'disabled':'','primary'))+
    `<section class="panel"><div class="panel-heading"><h2>Движение денег в Remobile</h2>${periodControls(u,'finance')}</div>${selected.valid?(!hasOperating&&u.ledger?.length?`<p class="ledger-note">За период нет оплат, закупок и расходов Remobile. Операции Лайвсклада доступны ниже.</p>`:`<dl class="stats-grid">
    ${metricCard('payments','Оплаты ремонтов и продаж',rub(result.payments),'За вычетом возвратов')}${metricCard('purchases','Оплаты закупок',rub(result.purchases))}
    ${metricCard('expenses','Расходы сервиса и выплаты',rub(result.expenses))}${metricCard('flow','Денежный поток от операций',rub(result.payments-result.purchases-result.expenses))}</dl>`):
    `<p class="report-status" role="status">Укажите обе даты в правильном порядке.</p>`}</section>
    <section class="panel spaced"><div class="panel-heading"><h2>Журнал операций</h2><span class="small muted">Фильтры журнала не меняют итоги Remobile</span></div>
    <div class="table-toolbar journal-filters">${search(u.q,'Документ, получатель или статья')}
      ${u.ledger?.length?`<select id="finance-source" aria-label="Источник">${options([['','Все источники'],['current','Remobile'],['legacy','Лайвсклад'],['wages','Выплаты Лайвсклада']],u.financeSource||'')}</select>`:''}<select id="finance-direction" aria-label="Тип операции">${options([['','Все операции'],['in','Поступления'],['out','Выбытия'],['transfer','Переводы']],u.financeDirection||'')}</select><select id="finance-account" aria-label="Касса">${options([['','Все кассы'],['cash','Наличные'],['bank','Счёт / карта']],u.financeAccount||'')}</select><select id="finance-category" aria-label="Статья">${options([['','Все статьи'],...cats.map(c=>[c,c])],u.financeCategory||'')}</select></div>${transactionList(s,u)}</section>`;
}
