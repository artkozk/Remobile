import {apiFetch} from './http-client.js';
import {e,btn,date,search,options,notice,pageHeading,filePicker} from './ui-utils.js';
import {rub,total} from './shared.js';
import {frame} from './forms.js';
export async function fetchArchive(kind,offset,q,signal){const res=await apiFetch('/api/migration?'+new URLSearchParams({kind,offset,q}),{cache:'no-store',signal});if(!res.ok)throw new Error('Не удалось открыть историю импорта.');return res.json();}
export function archiveView(s,u){
  const counts=s.legacyCounts||{},archive=u.archive||{total:0,records:[]},kind=u.archiveKind||'transactions',offset=Number(u.archiveOffset||0);
  const kinds=[['transactions','Транзакции'],['orders','Заказы'],['stock','Исходный склад']];
  return pageHeading('Архив LiveSklad','')+`<div class="archive-toolbar">${search(u.q,'Заказ, клиент или статья')}
    <select id="archive-kind" aria-label="Раздел архива">${options(kinds,kind)}</select>
    <span class="small muted">Заказы ${counts.orders||0} · Транзакции ${counts.transactions||0} · Остатки ${counts.stock||0}</span></div>
    <section id="archive-results" class="panel"><div class="table-scroll"><table><thead><tr><th>Дата / код</th><th>Локация / назначение</th>
    <th>Данные</th><th class="money">Сумма</th><th><span class="sr-only">Действия</span></th></tr></thead><tbody>
    ${archive.records.map(record=>`<tr><td>${e(kind==='stock'?record.externalId||record.sourceCode:date(record.at||record.createdAt,true))}<span class="cell-sub">${e(record.document||record.number||'')}</span></td>
      <td>${e(record.location||'Не указана')}<span class="cell-sub">${e(record.category||record.device||record.name)}</span></td>
      <td>${e(record.description||record.customer||record.model||'')}<span class="cell-sub">${e(record.method||record.phone||'')}</span></td>
      <td class="money">${rub(kind==='transactions'?record.signedKopeks:kind==='stock'?record.unitCost:total(record))}</td>
      <td>${btn('archive-record','Исходные поля',`data-id="${e(record.id)}"`,'sm')}</td></tr>`).join('')||'<tr><td colspan="5">Нет записей в выбранном разделе.</td></tr>'}</tbody></table></div>
    <div class="archive-pagination"><span>${archive.total?offset+1:0}–${offset+archive.records.length} из ${archive.total}</span><div>
      ${offset>0?btn('archive-page','Назад',`data-offset="${Math.max(0,offset-100)}"`,'sm'):''}
      ${offset+100<archive.total?btn('archive-page','Далее',`data-offset="${offset+100}"`,'sm'):''}</div></div></section>
    <section class="settings-layout spaced"><div class="panel-heading"><h2>Загрузка подготовленной выгрузки</h2></div>
      ${filePicker('migration-bundle','Подготовленный пакет LiveSklad','application/json,.json')}
      <p class="analytics-note">Импорт принимает подготовленный JSON. Исторические операции отображаются отдельно от текущих касс.</p></section>`;
}
export function archiveDetail(r){
  const fields=r.sourceFields,ready=r.status==='ready';
  const summary=notice(ready?'Заказ перенесён из LiveSklad. При выдаче учтём уже внесённую оплату.':'Историческая запись из LiveSklad.')
    +`<div class="detail-value" style="margin:16px 0">${e(r.customer||r.name||r.category||'')}<br>${e(r.device||r.description||'')}<br>${e(r.phone||'')}</div>`;
  const original=fields?`<dl class="legacy-fields">${Object.entries(fields).map(([k,v])=>`<dt>${e(k)}</dt><dd>${e(v===null?'':String(v))}</dd>`).join('')}</dl>`
    :btn('archive-record','Показать все исходные поля',`data-id="${e(r.id)}"`,'primary');
  const attrs=`data-id="${e(r.id)}"`;
  const actions=r.number?btn('order','Открыть заказ',attrs,'primary'):'';
  return frame(r.number?'Заказ '+e(r.number):'Исходная запись LiveSklad',e(r.location||'Локация не указана'),summary+original,
    {footer:actions+(ready?btn('issue','Выдать',attrs):['issued','cancelled','lost'].includes(r.status)&&r.paidKopeks>0?btn('order-refund','Возврат средств',attrs):'')});
}
export async function importBundle(file,mode,toast){if(mode!=='real')throw new Error('Для импорта выберите рабочую базу.');if(file.size>40000000)throw new Error('Слишком большой файл.');const bundle=JSON.parse(await file.text());if(bundle.format!=='remobile-livesklad-v1'||!Array.isArray(bundle.datasets))throw new Error('Ожидается подготовленный пакет Remobile.');for(const set of bundle.datasets){for(let i=0;i<set.records.length;i+=50){const res=await apiFetch('/api/migration',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...set,records:set.records.slice(i,i+50),complete:false})});const d=await res.json();if(!res.ok)throw new Error(d.error);toast(`${set.kind}: ${d.saved} / ${d.expected}`);}const r=await apiFetch('/api/migration',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...set,records:[],complete:true})});const d=await r.json();if(!r.ok)throw new Error(d.error);}toast('Все разделы сохранены в рабочую базу.');}
