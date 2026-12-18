import {apiFetch} from './http-client.js';
import {btn,e,icon} from './ui-utils.js';

export function canManagePortal(session,mode){
  return mode==='real'&&session?.portal===true&&session.scope==='all'&&['owner','admin','manager'].includes(session.role);
}

export function feedbackButton(){
  const envelope='<svg class="icon desk-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3z M3 6l9 7 9-7"/></svg>';
  return btn('portal-feedback',envelope+'<span>Заявки<span class="portal-origin"> с сайта</span></span>',
    'aria-haspopup="dialog" aria-label="Заявки с сайта"','ghost');
}

const stamp=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
const when=value=>stamp.format(new Date(value));
const control=(key,label,style='')=>`<button type="button" class="btn sm ${style}" data-portal="${key}">${label}</button>`;
const refresh=()=>control('reload',icon('refresh')+'Обновить','ghost');

async function request(path,signal,body){
  const timeout=AbortSignal.any?AbortSignal.any([signal,AbortSignal.timeout(15000)]):signal;
  const res=await apiFetch('/api/portal/'+path,{signal:timeout,...(body?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  }:{})});
  if(!res.ok)throw Object.assign(new Error(),{status:res.status});
  return res.json();
}

// Never echo a server response, a submitted contact or a code in a toast or error.
function errorText(error,writing){
  if(error.status===401)return 'Войдите заново.';
  if(error.status===403)return 'Доступ закрыт. Проверьте права у владельца.';
  if(error.status===404)return 'Запись не найдена. Обновите базу.';
  if(error.status===409)return 'Данные изменились. Обновите и проверьте состояние.';
  if(error.status===429)return 'Слишком много запросов. Повторите позже.';
  return writing?'Нет подтверждения. Обновите и проверьте результат перед повтором.':'Не удалось загрузить данные. Проверьте соединение.';
}

// The drawer lives on after dialog.close(). Remove sensitive content synchronously,
// and discard late responses on close, tab change, or a switch to another order.
export function mountPortal(drawer,order){
  const inbox=drawer.querySelector('.portal-inbox');
  const info=drawer.querySelector('#order-info > dl');
  if(!inbox&&(!info||!order||order.deletedAt))return;
  const controller=new AbortController();
  const panel=inbox||document.createElement('details');
  if(inbox)mountInbox(panel,controller.signal);
  else{
    info.after(panel);
    mountAccess(panel,order,controller.signal);
  }
  return ()=>{controller.abort();panel.replaceChildren();};
}

// Compare the client shown in this tab with the service's current order, even
// if the client changed before the initial status request was made.
async function orderIdentity(order){
  const data=JSON.stringify([order.id,order.number,order.createdAt,order.customer,order.phone||'']);
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}

function mountAccess(panel,order,signal){
  const {id:orderId,number}=order;
  panel.className='portal-access';
  panel.innerHTML=`<summary><span>Доступ клиента</span><span class="portal-status" role="status">Проверяем…</span>${icon('down')}</summary>
    <div class="portal-controls"></div>`;
  const status=panel.querySelector('.portal-status');
  const content=panel.querySelector('.portal-controls');
  let busy=false,expiryTimer,state;
  signal.addEventListener('abort',()=>clearTimeout(expiryTimer));

  function render(){
    const {state:kind,linkedAt,expiresAt}=state;
    const pending=kind==='pending',linked=kind==='linked',stale=kind==='stale';
    status.textContent=pending?'Код выдан':linked?'Подключён':stale?'Данные изменились':'Не выдан';
    status.classList.toggle('positive',linked);
    const description=linked?`Ремонт подключён к кабинету клиента ${when(linkedAt)} мск.`
      :stale?'Данные клиента изменились. Отзовите прежний доступ, чтобы выдать новый код.'
      :pending?`Код действует до ${when(expiresAt)} мск. Клиент может использовать его один раз.`
      :`Код откроет в кабинете клиента только заказ №${e(number)}. Срок действия — 30 минут.`;
    content.innerHTML=`<p>${description}</p><div class="portal-buttons">
      ${pending?control('replace','Новый код','action-link'):kind==='none'?control('invite','Выдать код','action-link'):''}
      ${kind!=='none'?control('revoke','Отозвать','danger-text'):''}${refresh()}</div>`;
  }

  function showCode(code){
    // Use only the live input value. Never put it in HTML attributes, history or app state.
    content.insertAdjacentHTML('beforeend',`<div class="portal-code">
      <label for="portal-code">Одноразовый код</label>
      <div class="portal-buttons"><input id="portal-code" readonly autocomplete="off" spellcheck="false">
        ${control('copy','Копировать','action-link')}${control('hide','Скрыть','ghost')}${control('revoke','Отозвать','danger-text')}</div>
      <p role="status">При закрытии код исчезнет. Передайте его только клиенту этого заказа.</p>
      <p>В личном кабинете выберите «Добавить ремонт», введите код и нажмите «Подключить ремонт».</p>
    </div>`);
    content.querySelector('#portal-code').value=code;
    content.querySelector('.portal-buttons').hidden=true;
    content.scrollIntoView({block:'nearest'});
    content.querySelector('[data-portal=copy]').focus();
  }

  async function load(action='order',initial=false){
    if(busy||signal.aborted)return;
    const write=action!=='order';
    busy=true;
    clearTimeout(expiryTimer);
    content.querySelectorAll('button').forEach(button=>button.disabled=true);
    status.textContent=write?'Сохраняем…':'Проверяем…';
    status.classList.remove('positive');
    try{
      const data=await request(write?action:'order?orderId='+encodeURIComponent(orderId),signal,write?{orderId,revision:state.revision}:null);
      const mismatch=!write&&data.identityDigest!==await orderIdentity(order);
      if(signal.aborted)return;
      if(mismatch){
        status.textContent='Клиент изменился';
        content.innerHTML='<p class="negative" role="alert">Закройте карточку, обновите базу и проверьте данные клиента перед выдачей кода.</p>';
        return;
      }
      if(!data.revision||!['none','pending','linked','stale'].includes(data.state))throw new Error();
      state={state:data.state,expiresAt:data.expiresAt,linkedAt:data.linkedAt,revision:data.revision};
      render();
      if(data.state==='pending'){
        const delay=Date.parse(data.expiresAt)-Date.now();
        if(delay>0)expiryTimer=setTimeout(()=>{render();void load('order',true);},delay+250);
      }
      if(action==='invite'&&panel.open){
        if(data.state!=='pending'||!data.code)throw new Error();
        showCode(data.code);
        return;
      }
    }catch(error){
      if(signal.aborted)return;
      status.textContent='Нет данных';
      content.innerHTML=`<p role="alert" class="negative">${errorText(error,write)}</p>${refresh()}`;
    }finally{busy=false;}
    if(panel.open&&!initial)content.querySelector('button')?.focus();
  }

  panel.addEventListener('toggle',()=>{
    if(!panel.open&&!busy&&content.querySelector('.portal-code,.portal-confirm'))render();
  });
  panel.addEventListener('click',async event=>{
    const button=event.target.closest('button[data-portal]');
    if(!button||busy||signal.aborted)return;
    const action=button.dataset.portal;
    if(action==='reload')return load();
    if(action==='copy'){
      const input=content.querySelector('#portal-code'),note=content.querySelector('.portal-code [role=status]');
      try{
        await navigator.clipboard.writeText(input.value);
        note.textContent='Код скопирован. Передайте его только клиенту этого заказа.';
      }catch{
        input.select();
        note.textContent='Скопируйте выделенный код вручную.';
      }
      return;
    }
    if(action==='hide'){
      render();content.querySelector('button').focus();return;
    }
    if(action==='cancel'){
      const confirm=button.closest('.portal-confirm');
      const previous=confirm.previousElementSibling;
      previous.hidden=false;
      previous.querySelector('[data-portal="'+confirm.dataset.from+'"]').focus();
      confirm.remove();
      return;
    }
    if(action==='revoke'||action==='replace'){
      const revoke=action==='revoke';
      const text=revoke?'Клиент потеряет доступ к этому ремонту. Выданный код перестанет действовать.'
        :'Прежний код перестанет действовать. Передайте клиенту новый код.';
      (button.closest('.portal-code')||button.closest('.portal-buttons')).hidden=true;
      content.insertAdjacentHTML('beforeend',`<div class="portal-confirm" data-from="${action}"><p>${text}</p><div class="portal-buttons">
        ${control('cancel','Отмена')}${revoke?control('confirm-revoke','Отозвать доступ','danger'):control('invite','Выдать новый код','action-link')}</div></div>`);
      content.querySelector('[data-portal=cancel]').focus();
      return;
    }
    if(action==='invite'||action==='confirm-revoke')await load(action==='invite'?'invite':'revoke');
  });
  void load('order',true);
}

function feedbackRow(item){
  return `<details name="portal-request" class="portal-request">
    <summary><span class="portal-who">${e(item.name||'Без имени')}</span>
      <span class="${item.processedAt?'muted':'blue-text'}">${item.processedAt?'Обработана':'Новая'}</span>
      <span class="portal-preview"><time datetime="${e(item.createdAt)}">${when(item.createdAt)}</time>
        <span aria-hidden="true">${e(item.message)}</span></span>${icon('down')}</summary>
    <div class="portal-message">
      <div><span class="muted">Для связи</span> <bdi>${e(item.contact)}</bdi></div>
      <p>${e(item.message)}</p>
      ${item.processedAt?`<p class="muted">Обработана ${when(item.processedAt)}</p>`:control('process','Отметить обработанной','action-link')}
    </div>
  </details>`;
}

function mountInbox(panel,signal){
  panel.innerHTML='<div class="portal-buttons"></div><p role="status"></p><div class="portal-requests"></div>';
  const toolbar=panel.querySelector('.portal-buttons'),note=panel.querySelector('[role=status]'),list=panel.querySelector('.portal-requests');
  let offset=0,busy=false,items=[];
  async function load(start=0,item=null,initial=false){
    if(busy||signal.aborted)return;
    busy=true;
    panel.querySelectorAll('button').forEach(button=>button.disabled=true);
    note.classList.remove('negative');
    note.textContent=item?'Сохраняем…':'Загружаем заявки…';
    let processed=false;
    try{
      if(item){
        const result=await request('feedback',signal,{id:item.id});
        if(signal.aborted)return;
        if(!result.ok)throw new Error();
        processed=true;
      }
      const page=await request('feedback?offset='+start,signal);
      if(signal.aborted)return;
      items=page.items;offset=page.offset;
      const last=offset+items.length;
      const range=!page.total?'Пока нет заявок':page.total===items.length?'Всего '+page.total
        :`${items.length===1?last:(offset+1)+'–'+last} из ${page.total}`;
      toolbar.innerHTML=`<span>${range}</span>${offset?control('prev','Назад'):''}${offset+items.length<page.total?control('next','Далее'):''}${refresh()}`;
      list.innerHTML=items.map(feedbackRow).join('');
      note.textContent=processed?'Заявка обработана':!page.total?'Здесь появятся обращения из формы на сайте.':'';
    }catch(error){
      if(signal.aborted)return;
      items=[];list.replaceChildren();toolbar.innerHTML=refresh();
      note.textContent=(processed?'Заявка обработана. ':'')+errorText(error,item&&!processed);
      note.classList.add('negative');
    }finally{busy=false;}
    panel.parentElement.scrollTop=0;
    if(!initial)toolbar.querySelector('button')?.focus({preventScroll:true});
  }
  panel.addEventListener('click',event=>{
    const button=event.target.closest('button[data-portal]');
    if(!button||busy)return;
    const action=button.dataset.portal;
    if(action==='reload')void load();
    if(action==='prev')void load(Math.max(0,offset-50));
    if(action==='next')void load(offset+items.length);
    if(action==='process'){
      const item=items[Array.from(list.children).indexOf(button.closest('details'))];
      if(item&&!item.processedAt)void load(offset,item);
    }
  });
  void load(0,null,true);
}
