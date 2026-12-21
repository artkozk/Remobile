import {countLabel} from './ui-utils.js';
import {accountLabel,sourceLink,journal,ledgerStatus,ledgerDate} from './finance-history.js';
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
const compactColumns={repairValue:'Выдано, ₽',saleValue:'Розница, ₽',cashIn:'Приход',cashOut:'Расход',transfer:'Переводы',legacyIn:'Архив +',legacyOut:'Архив −'};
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
    ${result.months.length?`<div class="table-scroll"><table class="report-table" role="table"><thead role="rowgroup"><tr role="row">${reportColumns.map(([key,label])=>`<th role="columnheader" scope="col"${key==='month'?'':' class="numeric"'}><span title="${e(label)}">${e(compactColumns[key]||label)}</span></th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${result.months.map(r=>`<tr role="row">${reportColumns.map(([key,label])=>`<td role="cell"${key==='month'?'':' class="money"'}>${key==='month'?'':`<span class="report-cell-label" aria-hidden="true">${e(label)}</span>`}${rowValue(r,key)}${key==='month'?'<details class="month-more"><summary>Все показатели</summary></details>':''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty('Нет данных за период','Выберите другой период.')}</section>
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

// Group only the two actual entries of the same Remobile transfer. No inference
// from amount or timestamp for historical entries from separate cashbooks.
function movementRows(s,u,items,full=false){
  const links=documentLinks(s,u.session),sales=saleNumbers(s);
  const transfers=new Map();
  for(const t of s.transactions)if(t.kind==='transfer'&&t.transferId){
    const pair=transfers.get(t.transferId)||{};
    pair[t.direction]=accountLabel(t);
    transfers.set(t.transferId,pair);
  }
  const actionColumn=full&&items.some(reversible);
  return `<div class="table-scroll movement-list ${full?'journal-scroll':''}"><table><thead><tr>
    <th>Дата</th><th>Источник</th><th>Назначение</th><th>Получатель, документ</th>${full?'<th>Статья</th>':''}
    <th>Касса</th><th class="money">Сумма</th>${actionColumn?'<th><span class="sr-only">Действия</span></th>':''}</tr></thead><tbody>
    ${items.map(t=>{
      const incoming=t.direction==='in',pair=!t.legacy&&t.kind==='transfer'&&transfers.get(t.transferId);
      const route=pair?.in&&pair?.out?pair.out+' → '+pair.in:'';
      const text=transactionLabel(t,sales)||t.category||'Операция';
      const who=[...new Set([t.document,t.recipient,t.employee].filter(value=>value&&value!==text))].join(' · ');
      const label=t.legacy?sourceLink(t,text):links.transaction(t,route&&!t.reversesId?route:text);
      return `<tr><td class="move-date muted">${ledgerDate(t)}</td><td class="move-source">${t.legacy?'Лайвсклад':'Remobile'}</td>
        <td class="move-doc">${label}${t.reversedAt?'<span class="cell-sub">Сторнировано</span>':''}${t.reversesId?`<span class="cell-sub">Сторно ${e(route)}</span>`:''}</td>
        <td class="move-who">${e(who)}</td>${full?`<td class="move-category">${text===t.category?`<span class="sr-only">${e(t.category)}</span>`:e(t.category)}</td>`:''}
        <td class="move-account">${e(accountLabel(t))}</td><td class="money strong ${incoming?'positive':'negative'}">${incoming?'+':'−'}${rub(t.amount)}</td>
        ${actionColumn?`<td class="move-action">${reversible(t)?btn('finance-reverse','Сторнировать','data-id="'+e(t.id)+'"','sm'):''}</td>`:''}</tr>`;
    }).join('')}</tbody></table></div>`;
}

const sources=[['','Все источники'],['current','Remobile'],['legacy','Лайвсклад'],['wages','Выплаты Лайвсклада']];
const directions=[['','Все операции'],['in','Поступления'],['out','Выбытия'],['transfer','Переводы']];
const accounts=[['','Все кассы'],['cash','Наличные'],['bank','Счёт / карта']];
function selectionTotals(tx,transfersOnly){
  const groups=[];
  for(const legacy of [false,true]){
    const items=tx.filter(t=>Boolean(t.legacy)===legacy);
    if(!items.length)continue;
    // A transfer-only view reconciles each signed side. Do not mix it into receipts or expenses.
    const sum=d=>items.reduce((n,t)=>n+(t.direction===d&&(transfersOnly?t.kind==='transfer':t.kind!=='transfer'&&t.kind!=='opening')?t.amount:0),0);
    groups.push(`<div><strong>${legacy?'Лайвсклад':'Remobile'} · ${items.length}</strong>
      <span>${transfersOnly?'Зачислено':'Поступления'} <b>${rub(sum('in'))}</b></span><span>${transfersOnly?'Списано':'Выбытия'} <b>${rub(sum('out'))}</b></span></div>`);
  }
  return groups.length?`<section class="selection-sums"><h2>По отбору журнала</h2>${groups.join('')}
    <small>${transfersOnly?'Внутренние перемещения не меняют общий остаток.':'Без переводов и начальных остатков. Архив Лайвсклада не меняет остатки Remobile.'}</small></section>`:'';
}

export function transactionList(s,u,summary=''){
  const tx=focusedTransactions(s,u),pageSize=40,last=Math.max(0,Math.ceil(tx.length/pageSize)-1);
  const page=Math.max(0,Math.min(u.financePage||0,last)),start=page*pageSize;
  const shown=tx.slice(start,start+pageSize);
  const filters=[...sources,...directions,...accounts].filter(([key])=>key&&[u.financeSource,u.financeDirection,u.financeAccount].includes(key)).map(([,label])=>label);
  if(u.financeCategory)filters.push(u.financeCategory);
  return `<div id="transaction-list" class="finance-layout">
    <aside class="ledger-aside">${summary}${selectionTotals(tx,u.financeDirection==='transfer')}</aside>
    <section class="journal-main">${ledgerStatus(u)}
      <div class="transaction-count small muted" role="status"><span>Найдено операций · ${tx.length}${filters.length?' · '+e(filters.join(' · ')):''}</span>
      ${u.q||filters.length||u.financeRange&&u.financeRange!=='all'?btn('ledger-all','Сбросить всё','','sm action-link'):''}</div>
      ${shown.length?movementRows(s,u,shown,true):u.ledgerLoading||u.ledgerError?'':empty('Операций не найдено','Измените период или фильтры журнала.')}
      ${last?`<div class="archive-pagination"><span class="small muted">${start+1}–${start+shown.length} из ${tx.length}</span><div>${page?btn('finance-page','← Назад','data-page="'+(page-1)+'"','sm'):''}${page<last?btn('finance-page','Далее →','data-page="'+(page+1)+'"','sm'):''}</div></div>`:''}
    </section>
  </div>`;
}

export function financeView(s,u){
  if(u.financeTab!=='transactions'){
    const cash=balance(s,'cash'),bank=balance(s,'bank'),recent=journal(s,u).slice(0,8);
    const opening=key=>{
      const entry=s.openingBalances?.[key];
      return entry?`Старт ${ledgerDate(entry)} · ${rub(entry.amount)}`:'Начальный остаток не задан';
    };
    return pageHeading('Кассы','')+`<section class="cash-workspace">
      <div class="cash-actions">${btn('finance-contribution',icon('plus')+'Внесение','','primary')}
        ${btn('finance-expense','Выдача')}${btn('finance-transfer',icon('transfer')+'Перевод')}</div>
      <div class="finance-layout">
        <aside class="ledger-aside"><dl class="cash-balances">
          <div class="cash-total"><dt>Всего в кассах</dt><dd>${rub(cash+bank)}</dd></div>
          <div><dt>Наличные</dt><dd>${rub(cash)}</dd><small>${opening('cash')}</small></div>
          <div><dt>Счёт и карта</dt><dd>${rub(bank)}</dd><small>${opening('bank')}</small></div>
        </dl>
        ${u.ledger?.length?'<p class="ledger-note">Остатки по операциям Remobile. История Лайвсклада показана для сверки.</p>':''}</aside>
        <section class="panel ledger-recent"><div class="panel-heading"><h2>Последние операции</h2>
          ${btn('ledger-all','Все транзакции '+icon('arrow'),'','sm action-link')}</div>
          ${ledgerStatus(u)}${recent.length?movementRows(s,u,recent):u.ledgerLoading||u.ledgerError?'':empty('Пока нет операций','Здесь появятся оплаты заказов, продажи и движения между кассами.')}
        </section>
      </div>
    </section>`;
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
  const summary=selected.valid?(!hasOperating&&u.ledger?.length?'<p class="ledger-note">За период нет оплат, закупок и расходов Remobile.</p>':`<div class="period-sums">
    <h2>Remobile за период</h2><dl class="stats-grid">
    ${metricCard('payments','Оплаты за вычетом возвратов',rub(result.payments))}${metricCard('purchases','Оплаты закупок',rub(result.purchases))}
    ${metricCard('expenses','Расходы и выплаты',rub(result.expenses))}${metricCard('flow','Денежный поток',rub(result.payments-result.purchases-result.expenses))}</dl>
    <small>Фильтры журнала не меняют итоги периода.</small></div>`):'<p class="report-status" role="status">Укажите обе даты в правильном порядке.</p>';
  return pageHeading('Транзакции','',btn('export-finance',icon('export')+'Экспорт',u.ledgerLoading||u.ledgerError||!selected.valid?'disabled':'','primary'))+`
    <div class="table-toolbar journal-filters">${periodControls(u,'finance')}${search(u.q,'Документ, получатель или статья')}
      <input class="sr-only" type="checkbox" id="toggle-journal" aria-controls="journal-more"><label class="btn" for="toggle-journal">Фильтры</label>
      <div id="journal-more">
      ${u.ledger?.length?`<select id="finance-source" aria-label="Источник">${options(sources,u.financeSource||'')}</select>`:''}
      <select id="finance-direction" aria-label="Тип операции">${options(directions,u.financeDirection||'')}</select>
      <select id="finance-account" aria-label="Касса">${options(accounts,u.financeAccount||'')}</select>
      <select id="finance-category" aria-label="Статья">${options([['','Все статьи'],...cats.map(c=>[c,c])],u.financeCategory||'')}</select></div>
    </div>${transactionList(s,u,summary)}`;
}
