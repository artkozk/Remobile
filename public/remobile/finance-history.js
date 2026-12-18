import {searchText} from './adaptive-search.js';
import {norm,rub} from './shared.js';
import {btn,e} from './ui-utils.js';
import {reportDay} from './report-data.js';

const displayedDate=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
export const ledgerDate=t=>displayedDate.format(new Date(t.at));
const knownAccounts=new Map([['наличными','cash'],['наличные','cash'],['покарте','bank'],['картой','bank'],['безналичными','bank']]);
const wages=new Set(['выплатазаработнойплаты','выплатазарплаты']);

// Keep the imported document and amount separate from editable CRM transactions.
// Only unambiguous method names can participate in cash/card filtering.
export function projectHistory(records){
  return records.map(row=>{
    const {id,at,method,cashbox,category,document,description,recipient,signedKopeks}=row;
    const day=reportDay(at);
    if(!day||!Number.isSafeInteger(signedKopeks)||!id)throw Error('Некорректная запись в архиве');
    const text=description||document||category||'Операция';
    return {id,at,day,method,cashbox,category,document,recipient,description:text,legacy:true,
      kind:/перевод|перемещение|между кассами/i.test(category||'')?'transfer':'import',account:knownAccounts.get(norm(method))||'other',wage:wages.has(norm(category)),
      direction:signedKopeks<0?'out':'in',amount:Math.abs(signedKopeks),time:Date.parse(at),
      keywords:norm([description,document,category,recipient,method,cashbox].join(' '))};
  }).sort((a,b)=>b.time-a.time);
}

export const accountLabel=t=>t.legacy?(t.method||t.cashbox||'Не указана'):t.account==='cash'?'Наличные':'Счёт / карта';
export function sourceLink(t,text=t.description){
  return `<button type="button" class="report-link" data-action="archive-record" data-id="${e(t.id)}">${e(text)}</button>`;
}
export function importedLabel(t){
  const secondary=[t.document,t.recipient].filter(value=>value&&value!==t.description);
  return `${sourceLink(t)}<span class="cell-sub">${e(['Лайвсклад',...new Set(secondary)].join(' · '))}</span>`;
}
export function journal(s,u,source=''){
  const history=source==='current'?[]:u.ledger||[];
  const current=source==='legacy'?[]:s.transactions.filter(t=>!t.legacy);
  if(!current.length)return history;
  const time=t=>t.time??Date.parse(t.at);
  return current.concat(history).sort((a,b)=>time(b)-time(a));
}
export function ledgerStatus(u){
  if(u.ledgerLoading)return '<p class="ledger-note" role="status">Загружаем историю Лайвсклада…</p>';
  if(u.ledgerError)return `<div class="ledger-note" role="alert">История Лайвсклада недоступна. ${btn('ledger-retry','Повторить','','sm action-link')}</div>`;
  return '';
}
export function previousWages(u,query){
  const all=(u.ledger||[]).filter(t=>t.wage&&t.direction==='out');
  if(!all.length)return ledgerStatus(u);
  const matches=searchText(query);
  const items=query?all.filter(t=>matches(t.keywords)):all;
  return `<section class="panel spaced salary-archive"><div class="panel-heading"><h2>Выплаты из Лайвсклада</h2>
    ${btn('ledger-wages','Все выплаты · '+all.length,'','sm action-link')}</div>
    <p class="ledger-note">По кассовым операциям. Эти выплаты уже проведены и не меняют начисления Remobile.</p>
    ${items.length?`<div class="table-scroll"><table><thead><tr><th>Дата</th><th>Получатель или документ</th><th>Касса</th><th class="money">Выплачено</th></tr></thead>
    <tbody>${items.slice(0,6).map(t=>`<tr><td>${ledgerDate(t)}</td><td>${sourceLink(t,t.recipient||t.description)}</td><td>${e(accountLabel(t))}</td><td class="money">${rub(t.amount)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="ledger-note">Нет выплат по этому запросу.</p>'}
    </section>`;
}
