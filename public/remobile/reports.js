import {countLabel} from './ui-utils.js';
import {accountLabel,sourceLink,journal,ledgerStatus,ledgerDate} from './finance-history.js';
import {reversible,reversalLines} from './finance-reversal.js';
import {searchText} from './adaptive-search.js';
import {rub,balance} from './shared.js';
import {btn,date,e,empty,icon,options,pageHeading,search} from './ui-utils.js';
import {includesDay,periodFor,periodOptions,reportDay} from './report-data.js';
import {documentLinks,financeEntry,metricButton,metricCard} from './report-links.js';

const monthLabel=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'});
export const reportColumns=[
  ['month','Месяц'],['received','Принято'],['issued','Выдано'],['unrepaired','Без ремонта'],
  ['repairValue','Стоимость выданных'],['sales','Продажи'],['saleValue','Розница за вычетом возвратов'],
  ['cashIn','Касса: поступления'],['cashOut','Касса: выбытия'],['transfer','Между кассами'],
  ['legacyIn','LiveSklad: поступления'],['legacyOut','LiveSklad: выбытия'],
];
const compactColumns={repairValue:'Выдано, ₽',saleValue:'Розница, ₽',cashIn:'Приход',cashOut:'Расход',transfer:'Переводы',legacyIn:'Архив приход',legacyOut:'Архив расход'};
const countFields=new Set(['received','issued','unrepaired','sales']);
export const reportCsv=result=>[reportColumns.map(c=>c[1]),...result.months.map(r=>reportColumns.map(([key])=>key==='month'||countFields.has(key)?r[key]:r[key]/100))];

function periodControls(ui,prefix){
  const preset=ui[prefix+'Range']||'month';
  const from=ui[prefix+'From']||'',to=ui[prefix+'To']||'';
  return `<div class="period-controls"><label>Период <select id="${prefix}-range" aria-label="Период">${options(periodOptions,preset)}</select></label>${preset==='custom'?'<label>С <input type="date" id="'+prefix+'-from" aria-label="С даты" value="'+e(from)+'"></label><label>По <input type="date" id="'+prefix+'-to" aria-label="По дату" value="'+e(to)+'"></label>':''}</div>`;
}

function periodCards(figures,busy){
  const sales=countLabel(figures.sales,'продажа','продажи','продаж');
  return `<dl class="stats-grid">${metricCard('received','Принято',figures.received,'По дате приёма',busy)}
    ${metricCard('issued','Выдано',figures.issued,rub(figures.repairValue)+' по дате выдачи',busy)}
    ${metricCard('saleValue','Розничные продажи',rub(figures.saleValue),sales+' · за вычетом возвратов',busy)}
    ${metricCard('movement','Движение по кассам',rub(figures.cashIn-figures.cashOut),'Без внутренних переводов и начальных остатков',busy)}</dl>`;
}

// The bars share the same scale. The exact counts stay available without a
// pointer, and the four totals still lead to the corresponding documents.
function monthBars(days,busy){
  if(!days?.length)return '';
  const peak=Math.max(...days.flatMap(d=>[d.received,d.issued]));
  if(!peak)return '';
  const step=Math.ceil(days.length/8);
  return `<div class="shift-plot" role="group" aria-label="Принято и выдано по дням">
    <div class="shift-axis" aria-hidden="true"><span>${peak}</span><span>0</span></div>
    ${days.map(({day,received,issued},i)=>{
      const label=Number(day.slice(8));
      const tick=i===days.length-1||i%step===0&&days.length-1-i>=Math.max(1,step-1);
      return `<button type="button" class="shift-day" tabindex="${i===0?0:-1}" data-action="report-detail" data-metric="received" data-scope="orders-day" data-day="${e(day)}" aria-label="${e(day)}. Принято ${received}, выдано ${issued}"${busy?' disabled':''}>
        <i style="height:${received*100/peak}%"></i><i style="height:${issued*100/peak}%"></i>
        ${tick?`<small>${label}</small>`:''}
        <span class="shift-point" aria-hidden="true">${date(day)} · принято ${received} · выдано ${issued}</span>
      </button>`;
    }).join('')}
  </div>`;
}

function weekFigures(week){
  const sum=key=>week.reduce((s,d)=>s+d[key],0);
  const income=sum('cashIn'),expense=sum('cashOut');
  return {income,expense,net:income-expense};
}

function weekCaption(week){
  const day=d=>Number(d.day.slice(-2))+'.'+d.day.slice(5,7);
  return week.length===1?day(week[0]):day(week[0])+' – '+day(week.at(-1));
}

export function overviewWeek(u){
  const days=u.overviewData?.week;
  if(u.overviewError||!days?.length)return '<div id="shift-week"></div>';
  const {income,expense,net}=weekFigures(days);
  return `<button id="shift-week" type="button" class="shift-week" data-action="overview-mode" data-mode="money">
    <span>Эта неделя · ${weekCaption(days)}</span><strong>${net>0?'+':''}${rub(net)}</strong>
    <small>Приход ${rub(income)} · Расход ${rub(expense)}</small>
  </button>`;
}

function weekPlot(days,busy){
  if(!days?.length)return '<p class="shift-hint">Обновите сводку за неделю</p>';
  const {income,expense,net}=weekFigures(days);
  const peak=Math.max(1,...days.flatMap(d=>[d.cashIn,d.cashOut]));
  const figure=(label,metric,amount)=>`<span>${label} <strong><button type="button" class="report-link" data-action="report-detail" data-scope="week" data-metric="${metric}" aria-label="${label} за неделю · ${rub(amount)}"${busy?' disabled':''}>${rub(amount)}</button></strong></span>`;
  return `<div class="week-chart">
    <div class="week-legend">${figure('Приход','cashIn',income)}${figure('Расход','cashOut',expense)}${figure('Разница','movement',net)}</div>
    <div class="shift-plot" role="group" aria-label="Приход и расход по дням недели">
      ${days.map(({day,cashIn,cashOut},i)=>{
        const exact=`${date(day)} · приход ${rub(cashIn)} · расход ${rub(cashOut)}`;
        return `<button type="button" class="shift-day" tabindex="${i===0?0:-1}" data-action="report-detail" data-scope="week" data-metric="movement" data-day="${e(day)}" aria-label="${e(exact)}"${busy?' disabled':''}>
          <i style="height:${cashIn*100/peak}%"></i><i style="height:${cashOut*100/peak}%"></i>
          <small>${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]}</small>
          <span class="shift-point" aria-hidden="true">${e(exact)}</span></button>`;
      }).join('')}
    </div><small>Движение в Remobile с понедельника. Без переводов и начальных остатков.</small>
  </div>`;
}

function sourcesPlot(items,busy){
  if(!items?.length)return '<p class="shift-hint">В этом месяце ещё не принимали заказы.</p>';
  const peak=Math.max(1,...items.map(s=>s.count));
  return `<div class="channel-chart"><div class="channel-grid channel-head">
      <span>Откуда пришли</span><span>Заказов</span><span>На сумму</span></div>
    <div class="channel-list" role="region" aria-label="Источники заказов">
      ${items.map(s=>`<button type="button" class="channel-grid" data-action="report-detail" data-scope="source" data-metric="received" data-channel="${e(s.label)}"${busy?' disabled':''}><span>${e(s.label)}<i aria-hidden="true" style="width:${100*s.count/peak}%"></i></span>
        <strong>${s.count}</strong><span>${s.priced?rub(s.value):'—'}${s.priced<s.count?`<small>Без цены · ${s.count-s.priced}</small>`:''}</span>
      </button>`).join('')}
    </div><small>По дате приёма за месяц. Суммы заказов с подтверждённой ценой.</small>
  </div>`;
}

export function currentMonthOverview(u){
  const figures=u.overviewData?.totals, days=u.overviewData?.days, busy=u.overviewLoading;
  const caption=monthLabel.format(new Date(days?.[0]?.day||periodFor('month').from)).replace(/ г\.$/,'');
  const label=caption[0].toLocaleUpperCase('ru-RU')+caption.slice(1);
  const mode=u.overviewMode||'orders',money=mode==='money',sources=mode==='sources';
  const heading=money&&u.overviewData?.week?.length?'Неделя · '+weekCaption(u.overviewData.week):label;
  const switcher=[['orders','Заказы'],['money','Деньги'],['sources','Источники']].map(([key,title])=>
    `<button type="button" data-action="overview-mode" data-mode="${key}" aria-pressed="${key===mode}">${title}</button>`).join('');
  return `<section class="shift-panel" id="month-overview" aria-busy="${Boolean(busy)}" data-chart="${mode}"><div class="shift-head">
    <h2>${e(heading)}</h2>${btn('nav','Выбрать период '+icon('arrow'),'data-page="reports" data-report-range="'+(money&&u.overviewData?.week?.length?'current-week':'month')+'"','sm shift-link')}</div>
    <div class="chart-modes" role="group" aria-label="Диаграмма">${switcher}</div>
    ${u.overviewError?`<p role="alert">${e(u.overviewError)} ${btn('refresh','Повторить','','sm')}</p>`:
      money?weekPlot(u.overviewData?.week,busy):sources?sourcesPlot(u.overviewData?.sources,busy):
      figures?`<dl class="stats-grid">
        ${metricCard('received','Принято',figures.received,'',busy)}
        ${metricCard('issued','Выдано',figures.issued,'',busy)}
        ${metricCard('saleValue','Продажи',rub(figures.saleValue),'',busy)}
        ${metricCard('movement','Движение по кассам',rub(figures.cashIn-figures.cashOut),'',busy)}
      </dl>${monthBars(days,busy)}`:'<p class="shift-hint" role="status">Обновляем итоги месяца…</p>'}
  </section>`;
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
    <p class="analytics-note">Стоимость заказов учитывается в день выдачи, движение денег — в день операции. Операции Лайвсклада доступны в «Архиве импорта» и не меняют остатки касс.</p>`:'<div class="report-placeholder panel"></div>'}</div>`;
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
     && includesDay(period,t.day||reportDay(t.at)) && matches(t.keywords??
       [t.description,transactionLabel(t,sales),t.category,t.document,t.recipient,t.employee,accountLabel(t)].join(' '));
  }):[];
}
export {reversible};

export function transactionDrawer(s,u,open,frame){
  const t=(open.legacy?u.ledger:s.transactions)?.find(item=>item.id===open.id&&Boolean(item.legacy)===Boolean(open.legacy));
  if(!t||u.session&&!u.session.permissions?.includes('finance'))return frame('Операция недоступна','','Обновите журнал и выберите операцию ещё раз.');
  const lines=reversalLines(s.transactions,t);
  const deleting=open.type==='finance-reverse'&&lines.length>0;
  const transfer=t.kind==='transfer',action=transfer?'Удалить перевод':'Удалить операцию';
  const title=deleting?action+'?':t.reversesId?'Сторно':t.reversedAt?'Отменённая операция':t.category||'Операция';
  const source=t.legacy?'Лайвсклад':'Remobile';
  const label=lines.length===2?accountLabel(lines[1])+' → '+accountLabel(lines[0]):transactionLabel(t,saleNumbers(s));
  const row=(key,value)=>value?`<div><dt>${key}</dt><dd>${e(value)}</dd></div>`:'';
  const movement=`<section class="transaction-info">
    <div class="tx-money"><span>${e(accountLabel(t))}</span><strong class="${t.direction==='in'?'positive':'negative'}">${t.direction==='in'?'+':'−'}${rub(t.amount)}</strong></div>
    <dl>${row(lines.length===2?'Перевод':'Назначение',label!==title&&label)}${row('Статья',!transfer&&t.category!==title&&t.category!==label&&t.category)}
      ${row('Документ',t.document!==label&&t.document)}${row('Получатель',t.recipient||t.employee)}
      ${row('Касса',t.cashbox!==accountLabel(t)&&t.cashbox)}
      ${row('Отменена',t.reversedAt&&ledgerDate({at:t.reversedAt}))}</dl>`;
  let note='',link='',controls={};
  if(t.legacy){
    note='Архивная запись. Она не меняет остатки Remobile. Исправления вносят в Лайвскладе и переносят при следующей сверке.';
    if(!u.session||u.session.permissions.includes('archive'))link=sourceLink(t,'Открыть запись в архиве');
  }else if(t.reversedAt||t.reversesId){
    const related=s.transactions.find(item=>!item.legacy&&(t.reversesId?item.id===t.reversesId:item.reversesId===t.id));
    note=t.reversesId?'Эта запись компенсирует исходную операцию.':'Операция уже отменена. Её сумма компенсирована обратной записью.';
    if(related)link=btn('transaction-detail',t.reversesId?'Открыть исходную операцию':'Показать сторно и причину',`data-id="${e(related.id)}"`,'sm action-link');
  }else if(lines.length){
    if(!deleting){
      note=transfer?'Удаление отменит обе стороны перевода.':t.direction==='out'?'При удалении деньги вернутся в кассу.':'При удалении сумма будет списана из кассы.';
      controls.footer=btn('finance-reverse',action,`data-id="${e(t.id)}"`,'tx-delete');
    }else{
      const changes=lines.map(line=>{
        const before=balance(s,line.account);
        return {key:accountLabel(line),before,after:before+(line.direction==='in'?-line.amount:line.amount)};
      });
      const shortfall=changes.find(change=>change.after<0);
      link=`<h3>Остатки после отмены</h3><dl class="tx-changes">${changes.map(change=>row(e(change.key),rub(change.before)+' → '+rub(change.after))).join('')}</dl>`;
      if(shortfall){
        note=`Для отмены в кассе «${shortfall.key}» не хватает ${rub(-shortfall.after)}.`;
      }else{
        note=(transfer?'Обе стороны перевода будут отменены. ':'')+'В журнале сохранятся исходная операция, сторно и причина отмены.';
        link+='<label class="field"><span>Причина удаления</span><input name="reason" required pattern=".*\\S.*" maxlength="240" autocomplete="off"></label>';
        controls={form:'finance-reverse-form',submit:action,submitPrimary:false};
      }
    }
  }else if(t.kind==='salary'){
    note='Эта выплата связана с начислениями за работы. Удалять её отдельно от расчёта зарплаты нельзя.';
    if(!u.session||u.session.permissions.includes('payroll'))link=btn('finance-section','Открыть зарплату','data-tab="payroll"','sm action-link');
  }else if(t.kind==='opening'){
    note='Начальный остаток зафиксирован при запуске кассы. Изменения учитывайте отдельным внесением или выдачей с указанием причины.';
  }else{
    link=documentLinks(s,u.session).transaction(t);
    note=t.orderId?'Оплата и возвраты влияют на долг клиента. Для возврата откройте заказ и выберите «Возврат средств», если есть оплата.'
      :t.saleId?'Возврат денег и товара оформляется в продаже через «Оформить возврат», если остались позиции для возврата.'
      :t.purchaseId?'Платёж связан с расчётами поставщика. Удаление отдельно от закупки изменило бы долг.'
      :transfer?'Не удалось сверить обе стороны перевода. Удаление заблокировано.'
      :'Для этой операции удаление недоступно.';
  }
  return frame(e(title),source+' · '+ledgerDate(t),movement+'<p>'+e(note)+'</p>'+link+'</section>',controls);
}

// Group only the two actual entries of the same Remobile transfer. No inference
// from amount or timestamp for historical entries from separate cashbooks.
function movementRows(s,u,items){
  const links=documentLinks(s,u.session),sales=saleNumbers(s);
  const transfers=new Map();
  for(const t of s.transactions)if(t.kind==='transfer'&&t.transferId){
    const pair=transfers.get(t.transferId)||{};
    pair[t.direction]=accountLabel(t);
    transfers.set(t.transferId,pair);
  }
  const deletable=new Set(items.filter(t=>reversalLines(s.transactions,t).length));
  const actionColumn=deletable.size>0;
  return `<div class="table-scroll movement-list journal-scroll"><table><thead><tr>
    <th>Дата</th><th>Источник</th><th>Назначение</th><th>Получатель, документ</th><th>Статья</th>
    <th>Касса</th><th class="money">Сумма</th>${actionColumn?'<th><span class="sr-only">Действия</span></th>':''}</tr></thead><tbody>
    ${items.map(t=>{
      const incoming=t.direction==='in',pair=!t.legacy&&t.kind==='transfer'&&transfers.get(t.transferId);
      const route=pair?.in&&pair?.out?pair.out+' → '+pair.in:'';
      const text=transactionLabel(t,sales)||t.category||'Операция';
      const who=[...new Set([t.document,t.recipient,t.employee].filter(value=>value&&value!==text))].join(' · ');
      const label=t.legacy?sourceLink(t,text):links.transaction(t,route&&!t.reversesId?route:text);
      const detail=`data-action="transaction-detail" data-id="${e(t.id)}" data-source="${t.legacy?'legacy':'current'}"`;
      return `<tr ${detail}><td class="move-date muted"><button type="button" class="tx-open" ${detail} aria-haspopup="dialog" aria-label="Открыть операцию ${e(text)}, ${ledgerDate(t)}, ${rub(t.amount)}">${ledgerDate(t)}</button></td><td class="move-source">${t.legacy?'Лайвсклад':'Remobile'}</td>
        <td class="move-doc">${label}${t.reversedAt?'<span class="cell-sub">Сторнировано</span>':''}${t.reversesId?`<span class="cell-sub">Сторно ${e(route)}</span>`:''}</td>
        <td class="move-who">${e(who)}</td><td class="move-category">${text===t.category?`<span class="sr-only">${e(t.category)}</span>`:e(t.category)}</td>
        <td class="move-account">${e(accountLabel(t))}</td><td class="money strong ${incoming?'positive':'negative'}">${incoming?'+':'−'}${rub(t.amount)}</td>
        ${actionColumn?`<td class="move-action">${deletable.has(t)?btn('finance-reverse','Удалить',`data-id="${e(t.id)}" aria-haspopup="dialog" aria-label="Удалить ${e(text)}, ${rub(t.amount)}"`,'sm tx-delete'):''}</td>`:''}</tr>`;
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
    groups.push(`<div><strong>${legacy?'Архив Лайвсклада':'Remobile'} · ${items.length}</strong>
      <span>${transfersOnly?'Зачислено':'Поступления'} <b>${rub(sum('in'))}</b></span><span>${transfersOnly?'Списано':'Выбытия'} <b>${rub(sum('out'))}</b></span></div>`);
  }
  const archiveNote=tx.some(t=>t.legacy)?' Архив Лайвсклада не меняет остатки Remobile.':'';
  return groups.length?`<section class="selection-sums"><h2>Итоги журнала</h2>${groups.join('')}
    <small>${transfersOnly?'Внутренние перемещения не меняют общий остаток.':'Без переводов и начальных остатков.'+archiveNote}</small></section>`:'';
}

export function transactionList(s,u){
  const tx=focusedTransactions(s,u),pageSize=40,last=Math.max(0,Math.ceil(tx.length/pageSize)-1);
  const page=Math.max(0,Math.min(u.financePage||0,last)),start=page*pageSize;
  const shown=tx.slice(start,start+pageSize);
  const filters=[...sources,...directions,...accounts].filter(([key])=>key&&[u.financeSource,u.financeDirection,u.financeAccount].includes(key)).map(([,label])=>label);
  if(u.financeCategory)filters.push(u.financeCategory);
  return `<div id="transaction-list" class="finance-layout">
    <aside class="ledger-aside">${selectionTotals(tx,u.financeDirection==='transfer')}</aside>
    <section class="journal-main">${ledgerStatus(u)}
      <div class="transaction-count small muted" role="status"><span>Найдено операций · ${tx.length}${filters.length?' · '+e(filters.join(' · ')):''}</span>
      ${u.q||filters.length||u.financeRange&&u.financeRange!=='all'?btn('ledger-all','Сбросить всё','','sm action-link'):''}</div>
      ${shown.length?movementRows(s,u,shown):u.ledgerLoading||u.ledgerError?'':empty('Операций не найдено','Измените период или фильтры журнала.')}
      ${last?`<div class="archive-pagination"><span class="small muted">${start+1}–${start+shown.length} из ${tx.length}</span><div>${page?btn('finance-page','← Назад','data-page="'+(page-1)+'"','sm'):''}${page<last?btn('finance-page','Далее →','data-page="'+(page+1)+'"','sm'):''}</div></div>`:''}
    </section>
  </div>`;
}

// The only source for amounts in this screen is the working ledger.
// A transfer contributes one leg per account, never an extra opening entry.
function cashView(s,u){
  const active=u.activeCash==='bank'?'bank':'cash';
  const cash=balance(s,'cash'),bank=balance(s,'bank');
  const activeLabel=active==='cash'?'Наличные':'Счёт и карта';
  const opening=s.openingBalances?.[active];
  const movements=s.transactions.filter(t=>t.account===active&&t.kind!=='opening');
  const sum=direction=>movements.reduce((n,t)=>n+(t.direction===direction?t.amount:0),0);
  const allowSetup=!opening&&u.session?.role==='owner'&&u.session.permissions?.includes('settings');
  const account=(key,label,value)=>`<div class="cash-account">
    <dt><button type="button" class="cash-select" data-action="cash-select" data-account="${key}"
      aria-pressed="${key===active}" aria-controls="cash-panel" aria-describedby="balance-${key}"
      title="Выбрать для операции · ${key==='cash'?'Наличные':'Счёт и карта'}">${label}
    </button></dt>
    <dd id="balance-${key}">${rub(value)}</dd>
  </div>`;
  const selection=`data-account="${active}"`;
  const setting=allowSetup?btn('cash-opening','Сверить остаток'+icon('arrow'),selection,'ghost cash-link'):'';
  return `<section class="cash-workspace"><div class="cash-desk">
    ${pageHeading('Кассы','',btn('ledger-all','Все транзакции'+icon('arrow'),'','ghost cash-link'))}
    <section class="cash-board" aria-labelledby="cash-heading">
      <h2 id="cash-heading">Касса${s.settings?.name?' · '+e(s.settings.name):''}</h2>
      <dl class="cash-balances">
        ${account('cash','Денег наличными в кассе',cash)}
        ${account('bank','Денег на счёте',bank)}
        <div class="cash-total"><dt>Всего денег${s.openingBalances?.cash&&s.openingBalances?.bank?'':' <small>до сверки</small>'}</dt><dd>${rub(cash+bank)}</dd></div>
      </dl>
      <div id="cash-panel">
        <div class="cash-actions" role="group" aria-label="Операции · ${activeLabel}">
          ${btn('finance-expense',icon('arrow','cash-up')+'Выдача',selection,'primary')}
          ${btn('finance-contribution',icon('arrow','cash-down')+'Внесение',selection,'primary')}
          ${btn('finance-transfer',icon('transfer')+'Перевод',selection,'primary')}
        </div>
        <dl class="cash-check">
          <div class="cash-opening"><dt>Начальный остаток · ${activeLabel}${opening?`<small>${ledgerDate(opening)}</small>`:''}</dt>
            <dd>${opening?rub(opening.amount):`<span>Не задан</span>${setting}`}</dd></div>
        </dl>
        <details class="cash-reconcile">
          <summary>Обороты за всё время · ${activeLabel}</summary>
          <dl class="cash-check cash-turnover">
            <div><dt>Поступило</dt><dd>${rub(sum('in'))}</dd></div>
            <div><dt>Выбыло</dt><dd>${rub(sum('out'))}</dd></div>
          </dl>
          <small>Включая переводы между кассами</small>
        </details>
      </div>
    </section>
  </div></section>`;
}

// These shortcuts use the same calendar and the same value as the journal
// and its export. The dropdown only presents the three remaining choices.
const fastRanges=[['week','7 дней'],['month','Месяц'],['year','Год'],['all','Всё время']];
function journalPeriods(u){
  const preset=u.financeRange||'month';
  const quick=fastRanges.map(([key,label])=>btn('ledger-period',label,
    `id="ledger-period-${key}" data-range="${key}" aria-pressed="${preset===key}" title="${periodOptions.find(([value])=>value===key)[1]}"`)).join('');
  const more=periodOptions.map(([key,label])=>{
    const shortcut=fastRanges.some(([value])=>key===value);
    return `<option value="${key}"${key===preset?' selected':''}${shortcut?' hidden':''}>${shortcut?'Другие даты':label}</option>`;
  }).join('');
  return `<div class="ledger-shortcuts" role="group" aria-label="Период журнала и итогов">${quick}</div>
    <div class="period-controls"><label><span class="sr-only">Другие даты</span><select id="finance-range" aria-label="Другие даты">${more}</select></label>
      ${preset==='custom'?`<label>С <input type="date" id="finance-from" aria-label="С даты" value="${e(u.financeFrom)}"></label>
        <label>По <input type="date" id="finance-to" aria-label="По дату" value="${e(u.financeTo)}"></label>`:''}
    </div>`;
}

export function financeView(s,u){
  if(u.financeTab!=='transactions')return cashView(s,u);
  const selected=periodFor(u.financeRange,u.financeFrom,u.financeTo);
  const period=selected.valid?s.transactions.filter(t=>!t.legacy&&includesDay(selected,reportDay(t.at))):[];
  const result=period.reduce((a,t)=>{
    const entry=financeEntry(t);
    if(entry)a[entry.key]+=entry.amount;
    return a;
  },{payments:0,purchases:0,expenses:0});
  const cats=[...new Set(s.transactions.concat(u.ledger||[]).map(t=>t.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
  const summary=selected.valid?`<div class="period-sums">
    <dl class="stats-grid">
    ${metricCard('payments','Оплаты за вычетом возвратов',rub(result.payments))}${metricCard('purchases','Оплаты закупок',rub(result.purchases))}
    ${metricCard('expenses','Расходы и выплаты',rub(result.expenses))}${metricCard('flow','Денежный поток',rub(result.payments-result.purchases-result.expenses))}</dl>
    </div>`:'<p class="report-status" role="status">Укажите обе даты в правильном порядке.</p>';
  // Native date controls can display month first even with a Russian locale.
  const rangeLabel=selected.valid&&u.financeRange==='custom'
    ?new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:selected.from.slice(0,4)===selected.to.slice(0,4)?undefined:'numeric',timeZone:'UTC'}).formatRange(new Date(selected.from),new Date(selected.to)):'';
  return pageHeading('Транзакции','',btn('export-finance',icon('export')+'Экспорт',u.ledgerLoading||u.ledgerError||!selected.valid?'disabled':'','primary'))+`
    <section class="journal-period" aria-labelledby="journal-period-label">
      <div class="period-scope"><h2 id="journal-period-label">Итоги Remobile${rangeLabel?' · '+e(rangeLabel):''}</h2>${journalPeriods(u)}</div>
      ${summary}
    </section>
    <div class="table-toolbar journal-filters">${search(u.q,'Документ, имя, статья')}
      <input class="sr-only" type="checkbox" id="toggle-journal" aria-controls="journal-more"><label class="btn" for="toggle-journal">Фильтры</label>
      <div id="journal-more">
      ${u.ledger?.length?`<select id="finance-source" aria-label="Источник">${options(sources,u.financeSource||'')}</select>`:''}
      <select id="finance-direction" aria-label="Тип операции">${options(directions,u.financeDirection||'')}</select>
      <select id="finance-account" aria-label="Касса">${options(accounts,u.financeAccount||'')}</select>
      <select id="finance-category" aria-label="Статья">${options([['','Все статьи'],...cats.map(c=>[c,c])],u.financeCategory||'')}</select></div>
    </div>${transactionList(s,u)}`;
}
