import {apiFetch} from './http-client.js';
import {e,icon,options,filePicker,download,today} from './ui-utils.js';
import {chunkSize,maxBytes,transfers} from './transfer-data.js';

const button=(action,label,image='',primary=false)=>'<button type="button" class="btn'+(primary?' primary':'')+'" data-transfer="'+action+'">'+(image?icon(image):'')+e(label)+'</button>';
export function transferSection(){
  return '<section id="transfer-panel" class="settings-layout settings-section" aria-labelledby="transfer-title">'+
    '<h2 id="transfer-title">Обмен данными</h2><div class="transfer-toolbar">'+
    '<label class="field"><span>Раздел</span><select id="transfer-kind" aria-label="Раздел для обмена данными">'+
    options(Object.entries(transfers).map(([key,v])=>[key,v.label]),'clients')+'</select></label>'+
    '<button type="button" class="btn primary" data-transfer="import" aria-controls="transfer-in" aria-expanded="false">'+icon('upload')+'Импорт</button>'+
    button('export','Экспорт','export')+'</div>'+
    '<p class="transfer-hint" id="transfer-help">'+e(transfers.clients.help)+'</p>'+
    '<div id="transfer-in" hidden><div class="transfer-toolbar">'+button('template','Скачать шаблон','table')+
    filePicker('transfer-file','Файл CSV','.csv,.tsv,text/csv,text/tab-separated-values')+button('preview','Проверить файл','check')+'</div>'+
    '<p class="transfer-hint">CSV или TSV в UTF-8, до 32 МБ и 30 000 строк. Даты в формате ДД.ММ.ГГГГ. Для проверки файл передаётся на сервер. База изменится только после подтверждения.</p>'+
    '<div id="transfer-preview"></div><div class="transfer-toolbar transfer-confirm">'+button('cancel','Отмена')+'</div></div>'+
    '<div role="status" id="transfer-status" tabindex="-1"></div></section>';
}

function previewHTML(result,mode){
  const {count,duplicates,errors,inserted,examples,issues}=result;
  return '<h3>Предпросмотр · '+(mode==='real'?'Рабочая база':'Учебная база')+'</h3>'+
    '<div class="transfer-counts"><span>Всего <b>'+count+'</b></span><span>Новых <b>'+inserted+'</b></span>'+
    '<span>Дублей <b>'+duplicates+'</b></span><span>Ошибок <b>'+errors+'</b></span></div>'+
    (issues.length?'<div class="transfer-issues" tabindex="0">'+issues.map(item=>'<p class="'+(item.error?'transfer-error':'transfer-duplicate')+'">Строка '+item.line+' · '+e(item.message)+'</p>').join('')+'</div>':'')+
    (errors+duplicates>issues.length?'<p class="transfer-hint">Показаны первые '+issues.length+' сообщений. Исправьте ошибки и проверьте файл ещё раз.</p>':'')+
    (examples.length?'<div class="transfer-sample"><strong>Первые новые записи</strong>'+examples.map(item=>'<p>'+item.line+' · '+e(item.label)+'</p>').join('')+'</div>':'')+
    '<p class="transfer-hint">'+(errors?'Исправьте ошибки и заново выберите файл. Ничего не сохранено.':inserted?'Существующие записи сохранятся, дубли будут пропущены. Подтвердите в течение 10 минут.':'Новых записей нет. Изменений не будет.')+'</p>';
}

async function fetchResult(url,options={},csv=false){
  const response=await apiFetch(url,{cache:'no-store',...options});
  if(response.ok&&csv&&response.headers.get('Content-Type')?.startsWith('text/csv'))return {file:await response.blob(),count:Number(response.headers.get('X-Transfer-Count'))};
  if(response.status===401)throw new Error('Войдите заново и проверьте файл ещё раз.');
  let data;
  try{data=await response.json();}catch{throw new Error('Ответ сервера не получен. Обновите базу и повторите проверку.');}
  if(!response.ok||csv)throw new Error(data.error||'Не удалось выполнить действие.');
  return data;
}

async function upload(file,url,status){
  if(!file?.size)throw new Error('Выберите непустой CSV или TSV.');
  if(file.size>maxBytes)throw new Error('Разделите файл на части до 32 МБ.');
  let ticket='';
  for(let offset=0;offset<file.size;offset+=chunkSize){
    const end=Math.min(offset+chunkSize,file.size),more=end<file.size;
    status.textContent='Проверяем файл… '+Math.round(offset/file.size*100)+' %';
    const result=await fetchResult(url+'&offset='+offset+'&more='+(more?1:0),{
      method:'POST',headers:{'Content-Type':'text/csv',...(ticket?{'X-Transfer-Id':ticket}:{})},body:file.slice(offset,end),
    });
    if(!more)return result;
    ticket=result.ticket;
  }
}

// The file label, validation and confirmation are successive actions.
function highlightStep(panel){
  const closed=panel.querySelector('#transfer-in').hidden;
  const selected=panel.querySelector('#transfer-file').files.length>0;
  const reviewed=panel.querySelector('#transfer-preview').childElementCount>0;
  panel.querySelector('[data-transfer="import"]').setAttribute('aria-expanded',String(!closed));
  panel.querySelector('[data-transfer="import"]').classList.toggle('primary',closed);
  panel.querySelector('.file-picker').classList.toggle('action-file',!closed&&!selected);
  panel.querySelector('[data-transfer="preview"]').classList.toggle('primary',!closed&&selected&&!reviewed);
}

export function installTransfer({mode,refresh,toast}){
  const previews=new WeakMap();
  function reset(panel){
    previews.delete(panel);
    panel.querySelector('[data-transfer="apply"]')?.remove();
    panel.querySelector('#transfer-preview').replaceChildren();
    panel.querySelector('#transfer-status').textContent='';
  }
  document.addEventListener('change',event=>{
    const panel=event.target.closest('#transfer-panel');
    if(!panel)return;
    reset(panel);
    if(event.target.id==='transfer-kind'){
      panel.querySelector('#transfer-help').textContent=transfers[event.target.value].help;
      panel.querySelector('#transfer-file').value='';
      panel.querySelector('.file-name').textContent='Файл не выбран';
    }
    highlightStep(panel);
  });
  document.addEventListener('click',async event=>{
    const trigger=event.target.closest('[data-transfer]'),panel=trigger?.closest('#transfer-panel');
    if(!panel||panel.ariaBusy==='true')return;
    const action=trigger.dataset.transfer,input=panel.querySelector('#transfer-in'),file=panel.querySelector('#transfer-file');
    const status=panel.querySelector('#transfer-status'),preview=panel.querySelector('#transfer-preview');
    const kind=panel.querySelector('#transfer-kind').value,base=mode();
    const url=op=>'/api/transfer/'+op+'?mode='+base+'&kind='+kind;
    status.className='';status.textContent='';
    if(action==='import'||action==='cancel'){
      if(action==='import'&&!input.hidden){file.focus();return;}
      reset(panel);
      input.hidden=action==='cancel';
      if(input.hidden){
        file.value='';panel.querySelector('.file-name').textContent='Файл не выбран';
        panel.querySelector('[data-transfer="import"]').focus();
      }else file.focus();
      highlightStep(panel);
      return;
    }
    const controls=panel.querySelectorAll('button,select,input');
    panel.ariaBusy='true';
    controls.forEach(control=>control.disabled=true);
    try{
      if(action==='export'||action==='template'){
        status.textContent='Готовим файл…';
        const {file:data,count}=await fetchResult(url(action),{},true);
        download(['Remobile',base,kind,action,today()].join('-')+'.csv',data,'text/csv;charset=utf-8');
        status.textContent=action==='template'?'Шаблон подготовлен. Заполните его, сохранив заголовки.':count?'Выгружено записей — '+count+'. Храните файл в защищённом месте.':'Раздел пуст. Скачан файл с заголовками.';
      }
      if(action==='preview'){
        reset(panel);
        const result=await upload(file.files[0],url('preview'),status);
        previews.set(panel,{kind,base,ticket:result.ticket});
        preview.innerHTML=previewHTML(result,base);
        if(result.ticket)panel.querySelector('.transfer-confirm').insertAdjacentHTML('afterbegin',button('apply','Добавить '+result.inserted,'check',true));
        status.textContent='';
        preview.setAttribute('tabindex','-1');preview.focus();
      }
      if(action==='apply'){
        const check=previews.get(panel);
        reset(panel);
        if(!check?.ticket||check.kind!==kind||check.base!==base)throw new Error('Проверьте файл ещё раз.');
        status.textContent='Сохраняем записи…';
        const result=await fetchResult(url('apply'),{method:'POST',headers:{'X-Transfer-Id':check.ticket}});
        toast('Добавлено записей — '+result.inserted+'. Пропущено дублей — '+result.duplicates+'.');
        if(base===mode())await refresh();
      }
    }catch(error){
      status.className='transfer-error';
      status.textContent=error instanceof TypeError?'Нет связи с сервером. Обновите базу и повторите проверку.':error.message;
      if(!panel.isConnected)toast(status.textContent,true);
      else status.focus();
    }finally{
      panel.ariaBusy='false';
      controls.forEach(control=>control.disabled=false);
      highlightStep(panel);
    }
  });
}
