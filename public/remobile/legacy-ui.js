import {apiFetch} from './http-client.js';
import {e,btn,search,options,notice,pageHeading,filePicker} from './ui-utils.js';
import {rub,total,hasUnallocatedArchivePayment,unallocatedPaymentNotice} from './shared.js';
import {frame} from './forms.js';
export async function fetchArchive(kind,offset,q,signal){
  try{
    const res=await apiFetch('/api/migration?'+new URLSearchParams({kind,offset,q}),{cache:'no-store',signal});
    if(!res.ok)throw new Error();
    const data=await res.json();
    if(!Array.isArray(data.records)||!Number.isSafeInteger(data.total))throw new Error();
    return data;
  }catch(error){
    if(signal?.aborted)throw error;
    // Replace rows from the previous section as well as its column headings on a failed request.
    return {failed:true,records:[],total:0};
  }
}
const archiveClock=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
const archiveDate=value=>value&&Number.isFinite(Date.parse(value))?archiveClock.format(new Date(value)):'—';
const money=value=>Number.isSafeInteger(value)?rub(value):'—';
const pair=(title,extra)=>`<td>${e(title||'—')}${extra&&title!==extra?`<span class="cell-sub">${e(extra)}</span>`:''}</td>`;
const headers={
  transactions:['Дата и время','Документ и статья','Назначение','Касса','Сумма'],
  orders:['Дата приёма','Заказ','Устройство','Клиент','Сумма заказа'],
  stock:['Код и артикул','Наименование','Склад и поставщик','Остаток','Закупка за шт.','Стоимость остатка'],
};
function archiveCells(r,kind){
  if(kind==='stock'){
    const qty=Number.isSafeInteger(r.quantity)?r.quantity:null;
    const cost=qty!==null&&Number.isSafeInteger(r.unitCost)?qty*r.unitCost:null;
    return pair(r.sourceCode||r.externalId,r.sku)+pair(r.name,r.model)+pair(r.location,r.supplier)+
      `<td class="numeric">${qty===null?'—':qty+' шт.'}</td><td class="money">${money(r.unitCost)}</td><td class="money">${money(cost)}</td>`;
  }
  if(kind==='orders'){
    return pair(archiveDate(r.createdAt),r.location)+pair(r.number,r.master)+pair(r.device,r.fault)+pair(r.customer,r.phone)+
      `<td class="money">${r.priceConfirmed===false?'Не согласована':money(total(r))}</td>`;
  }
  return pair(archiveDate(r.at),r.location)+pair(r.document||r.category,r.category)+pair(r.recipient||r.description,r.description)+pair(r.cashbox||r.method,r.method)+
    `<td class="money">${money(r.signedKopeks)}</td>`;
}
function archiveResults(archive,kind,offset,query,mode){
  if(mode==='demo')return '<div class="archive-empty" role="status">Архив импорта доступен только в рабочей базе.</div>';
  if(!archive)return '<div class="archive-empty" role="status">Загружаем архив…</div>';
  if(archive.failed)return `<div class="archive-empty" role="alert">Не удалось загрузить архив.
    ${btn('archive-page','Повторить',`data-offset="${offset}"`,'sm')}</div>`;
  if(!archive.records.length)return query?.trim()
    ?'<div class="archive-empty" role="status"><strong>Поиск не дал результатов</strong><p>Нет записей в выбранном разделе. Измените запрос или очистите поиск.</p></div>'
    :'<div class="archive-empty" role="status"><strong>Нет записей в выбранном разделе.</strong><p>Здесь появятся исходные записи после переноса данных из LiveSklad.</p></div>';
  const columns=headers[kind];
  return `<div class="table-scroll"><table><thead><tr>
    ${columns.map((title,i)=>`<th${i>=(kind==='stock'?3:4)?' class="money"':''}>${title}</th>`).join('')}
    <th><span class="sr-only">Действия</span></th></tr></thead><tbody>
    ${archive.records.map((record,i)=>`<tr>${archiveCells(record,kind)}
      <td>${btn('archive-record','Исходные поля',`data-id="${e(record.id)}" aria-label="Исходные поля, строка ${offset+i+1}"`,'sm')}</td></tr>`).join('')}</tbody></table></div>
    <div class="archive-pagination"><span>${archive.total===1?'1 запись':`${offset+1}–${offset+archive.records.length} из ${archive.total}`}</span><div>
      ${offset>0?btn('archive-page','Назад',`data-offset="${Math.max(0,offset-100)}"`,'sm'):''}
      ${offset+100<archive.total?btn('archive-page','Далее',`data-offset="${offset+100}"`,'sm'):''}</div></div>`;
}
export function archiveView(s,u){
  const counts=s.legacyCounts||{},kind=u.archiveKind||'transactions',offset=Number(u.archiveOffset||0);
  const kinds=[['transactions','Транзакции'],['orders','Заказы'],['stock','Исходный склад']];
  return pageHeading('Архив импорта','')+`<div class="archive-toolbar">${search(u.q,'Заказ, клиент, статья или товар')}
    <select id="archive-kind" aria-label="Раздел архива">${options(kinds,kind)}</select>
    <span class="small muted">LiveSklad · Заказы ${counts.orders||0} · Транзакции ${counts.transactions||0} · Остатки ${counts.stock||0}</span></div>
    <section id="archive-results" class="panel" data-kind="${e(kind)}">${archiveResults(u.archive,kind,offset,u.q,u.mode)}</section>`+
    (u.mode==='demo'?'':`<details class="archive-load spaced"><summary>Загрузить архив LiveSklad</summary>
      ${filePicker('migration-bundle','Подготовленный пакет LiveSklad','application/json,.json',true)}
      <p class="analytics-note">Нужен подготовленный JSON remobile-livesklad-v1 до 40 МБ. Проверьте разделы перед подтверждением. Исторические операции не увеличивают текущие кассы.</p>
      <section id="migration-review" aria-live="polite"></section></details>`);
}
export function archiveDetail(r){
  const fields=r.sourceFields,ready=r.status==='ready';
  const timestamp=archiveDate(r.at||r.createdAt);
  const summary=notice(hasUnallocatedArchivePayment(r)?unallocatedPaymentNotice:
    ready?'Заказ перенесён из LiveSklad. При выдаче учтём уже внесённую оплату.':'Историческая запись из LiveSklad.')
    +`<div class="detail-value" style="margin:16px 0">${e(r.customer||r.name||r.category||'')}<br>${e(r.device||r.description||'')}<br>${e(r.phone||'')}</div>`;
  const original=fields?`<dl class="legacy-fields">${Object.entries(fields).map(([k,v])=>`<dt>${e(k)}</dt><dd>${e(v===null?'':String(v))}</dd>`).join('')}</dl>`
    :btn('archive-record','Показать все исходные поля',`data-id="${e(r.id)}"`,r.number?'':'primary');
  const attrs=`data-id="${e(r.id)}"`;
  const actions=r.number?btn('order','Открыть заказ',attrs,'primary'):'';
  return frame(r.number?'Заказ '+e(r.number):'Исходная запись LiveSklad',e(r.location||'Локация не указана')+(timestamp==='—'?'':' · '+e(timestamp)+' МСК'),summary+original,
    {footer:actions+(ready?btn('issue','Выдать',attrs):['issued','cancelled','lost'].includes(r.status)&&r.paidKopeks>0&&!hasUnallocatedArchivePayment(r)?btn('order-refund','Возврат средств',attrs):'')});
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
