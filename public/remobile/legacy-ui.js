import {apiFetch} from './http-client.js';
import {e,btn,date,search,options,notice,pageHeading,filePicker} from './ui-utils.js';
import {rub,total} from './shared.js';
import {frame} from './forms.js';
export async function fetchArchive(kind,offset,q,signal){const res=await apiFetch('/api/migration?'+new URLSearchParams({kind,offset,q}),{cache:'no-store',signal});if(!res.ok)throw new Error('Не удалось открыть историю импорта.');return res.json();}
export function archiveView(s,u){
  const counts=s.legacyCounts||{},archive=u.archive||{total:0,records:[]},kind=u.archiveKind||'transactions',offset=Number(u.archiveOffset||0);
  const kinds=[['transactions','Транзакции'],['orders','Заказы'],['stock','Исходный склад']];
  return pageHeading('Архив импорта','')+`<div class="archive-toolbar">${search(u.q,'Заказ, клиент или статья')}
    <select id="archive-kind" aria-label="Раздел архива">${options(kinds,kind)}</select>
    <span class="small muted">LiveSklad · Заказы ${counts.orders||0} · Транзакции ${counts.transactions||0} · Остатки ${counts.stock||0}</span></div>
    <section id="archive-results" class="panel"><div class="table-scroll"><table><thead><tr><th>Дата / код</th><th>Локация / назначение</th>
    <th>Данные</th><th class="money">Сумма</th><th><span class="sr-only">Действия</span></th></tr></thead><tbody>
    ${archive.records.map(record=>`<tr><td>${e(kind==='stock'?record.externalId||record.sourceCode:date(record.at||record.createdAt,true))}<span class="cell-sub">${e(record.document||record.number||'')}</span></td>
      <td>${e(record.location||'Не указана')}<span class="cell-sub">${e(record.category||record.device||record.name)}</span></td>
      <td>${e(record.description||record.customer||record.model||'')}<span class="cell-sub">${e(record.method||record.phone||'')}</span></td>
      <td class="money">${kind==='orders'&&record.priceConfirmed===false?'Не согласована':rub(kind==='transactions'?record.signedKopeks:kind==='stock'?record.unitCost:total(record))}</td>
      <td>${btn('archive-record','Исходные поля',`data-id="${e(record.id)}"`,'sm')}</td></tr>`).join('')||'<tr><td colspan="5">Нет записей в выбранном разделе.</td></tr>'}</tbody></table></div>
    <div class="archive-pagination"><span>${archive.total?offset+1:0}–${offset+archive.records.length} из ${archive.total}</span><div>
      ${offset>0?btn('archive-page','Назад',`data-offset="${Math.max(0,offset-100)}"`,'sm'):''}
      ${offset+100<archive.total?btn('archive-page','Далее',`data-offset="${offset+100}"`,'sm'):''}</div></div></section>
    <details class="archive-load spaced"><summary>Загрузить архив LiveSklad</summary>
      ${filePicker('migration-bundle','Подготовленный пакет LiveSklad','application/json,.json',true)}
      <p class="analytics-note">Нужен подготовленный JSON remobile-livesklad-v1 до 40 МБ. Проверьте разделы перед подтверждением. Исторические операции не увеличивают текущие кассы.</p>
      <section id="migration-review" aria-live="polite"></section></details>`;
}
export function archiveDetail(r){
  const fields=r.sourceFields,ready=r.status==='ready';
  const summary=notice(ready?'Заказ перенесён из LiveSklad. При выдаче учтём уже внесённую оплату.':'Историческая запись из LiveSklad.')
    +`<div class="detail-value" style="margin:16px 0">${e(r.customer||r.name||r.category||'')}<br>${e(r.device||r.description||'')}<br>${e(r.phone||'')}</div>`;
  const original=fields?`<dl class="legacy-fields">${Object.entries(fields).map(([k,v])=>`<dt>${e(k)}</dt><dd>${e(v===null?'':String(v))}</dd>`).join('')}</dl>`
    :btn('archive-record','Показать все исходные поля',`data-id="${e(r.id)}"`,r.number?'':'primary');
  const attrs=`data-id="${e(r.id)}"`;
  const actions=r.number?btn('order','Открыть заказ',attrs,'primary'):'';
  return frame(r.number?'Заказ '+e(r.number):'Исходная запись LiveSklad',e(r.location||'Локация не указана'),summary+original,
    {footer:actions+(ready?btn('issue','Выдать',attrs):['issued','cancelled','lost'].includes(r.status)&&r.paidKopeks>0?btn('order-refund','Возврат средств',attrs):'')});
}
const sections={orders:'Заказы',transactions:'Транзакции',stock:'Склад'};
const uploadChunk=480000;
function encodeChunk(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.addEventListener('load',()=>resolve(reader.result.split(',')[1]));
    reader.addEventListener('error',()=>reject(new Error('Не удалось прочитать файл. Выберите его заново.')));
    reader.readAsDataURL(blob);
  });
}
async function archiveRequest(body){
  const res=await apiFetch('/api/migration?mode=real',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  });
  const result=await res.json().catch(()=>({}));
  if(!res.ok||!result||!Object.keys(result).length)throw new Error(result.error||'Не удалось проверить результат загрузки. Обновите архив и проверьте его повторно.');
  return result;
}
function confirmArchive(panel,summary){
  const rows=summary.map(part=>`<li>${e(sections[part.kind])} · добавить ${part.inserted} · уже есть ${part.duplicates}</li>`).join('');
  panel.innerHTML=`<h3>Импорт в рабочую базу</h3><ul>${rows}</ul>
    <p>${summary.some(s=>s.kind==='stock'&&s.inserted)?'Новые позиции добавятся к текущим остаткам. ':''}Исторические оплаты не изменят баланс касс.</p>
    <div class="row-actions"><button type="button" class="btn primary" data-archive-apply>Добавить в рабочую базу</button>
      <button type="button" class="btn" data-archive-cancel>Отмена</button></div>`;
  return new Promise(resolve=>{
    const finish=value=>{
      observer.disconnect();
      panel.querySelector('[data-archive-apply]')?.classList.remove('primary');
      resolve(value);
    };
    const observer=new MutationObserver(()=>{if(!panel.isConnected)finish(false);});
    observer.observe(document.body,{childList:true,subtree:true});
    panel.querySelector('[data-archive-apply]').onclick=()=>finish(true);
    const cancel=panel.querySelector('[data-archive-cancel]');
    cancel.onclick=()=>finish(false);
    cancel.focus();
  });
}

export async function importBundle(file,mode,toast){
  const input=document.getElementById('migration-bundle'),panel=document.getElementById('migration-review');
  if(!panel||!input||input.disabled)throw new Error('Обновите страницу архива и повторите выбор файла.');
  input.value='';
  input.disabled=true;
  input.closest('.file-picker').classList.remove('action-file');
  panel.closest('details').open=true;
  let ticket;
  try{
    if(mode!=='real')throw new Error('Для импорта выберите рабочую базу.');
    if(!file.size||file.size>40000000)throw new Error('Выберите непустой файл до 40 МБ.');
    let summary;
    for(let offset=0;offset<file.size;offset+=uploadChunk){
      if(!panel.isConnected)return;
      panel.textContent='Проверяем файл · '+Math.floor(100*offset/file.size)+' %';
      const end=Math.min(offset+uploadChunk,file.size);
      const chunk=await encodeChunk(file.slice(offset,end));
      ({ticket,summary}=await archiveRequest({phase:'preview',ticket,offset,chunk,more:end<file.size}));
    }
    if(!panel.isConnected)return;
    if(!Array.isArray(summary))throw new Error('Не удалось получить сводку проверки.');
    if(!ticket){
      toast('Все записи архива уже в базе. Повторных операций нет.');
      return;
    }
    if(!await confirmArchive(panel,summary)||!panel.isConnected){
      toast('Импорт отменён. Изменений нет.');
      return;
    }
    panel.textContent='Сохраняем проверенные разделы…';
    const result=await archiveRequest({phase:'apply',ticket});
    ticket=null;
    if(!result.completed)throw new Error('Проверьте итоговое состояние архива.');
    toast('Архив сохранён. Добавлено записей · '+summary.reduce((n,r)=>n+r.inserted,0));
  }catch(error){
    panel.textContent=error.message||'Обновите архив и проверьте результат загрузки.';
    throw error;
  }finally{
    input.disabled=false;
    input.closest('.file-picker').classList.add('action-file');
    if(ticket)void archiveRequest({phase:'cancel',ticket}).catch(()=>{});
  }
}
