import {apiFetch} from './http-client.js';
import {e,icon,options,date} from './ui-utils.js';

const labels={owner:'Владелец',admin:'Администратор',manager:'Приёмщик',technician:'Мастер'};
export function canPage(session,page){
  return !session||session.permissions.includes(page);
}

async function logout(button){
  button.disabled=true;
  try{
    const response=await apiFetch('/api/logout',{method:'POST'});
    if(response.ok||response.status===401){return;}
    throw new Error();
  }catch{
    button.disabled=false;
    button.title='Не удалось выйти. Проверьте подключение и повторите.';
    button.querySelector('span').textContent='Повторить выход';
  }
}

export function applyAccess(root,session){
  if(!session||!root)return;
  const foot=root.querySelector('.desk-side-foot');
  if(foot){
    let button=foot.querySelector('.staff-logout');
    if(!button){
      button=document.createElement('button');
      button.type='button';
      button.className='btn desk-nav-item staff-logout';
      button.innerHTML=icon('logout','desk-icon')+'<span>Выйти</span>';
      button.addEventListener('click',()=>logout(button));
      foot.append(button);
    }
    button.title='Выйти · '+session.name+' · '+labels[session.role];
    button.setAttribute('aria-label',button.title);
  }
  for(const link of root.querySelectorAll('[data-action="nav"][data-page]')){
    const group=link.closest('.desk-nav-group')||link;
    group.classList.toggle('staff-hidden',!canPage(session,link.dataset.page));
  }
  if(canPage(session,'settings'))return;
  const remove=selector=>root.querySelectorAll(selector).forEach(node=>node.remove());
  const actions=names=>remove(names.split(' ').map(name=>'[data-action="'+name+'"]').join(','));
  actions('order-delete order-restore order-payroll payroll-pay archive-record purchase-pay catalog-import catalog-template backup');
  remove('[data-action^="export-"],[data-status="deleted"],[data-tab="deleted"]');
  for(const field of root.querySelectorAll('#stock-intake-form [name="payNow"], #stock-intake-form [name="account"]')){
    field.closest('label')?.remove();
  }
  if(session.role!=='technician')return;
  actions('intake order-edit order-device-edit order-pay order-refund order-return issue order-part-receive order-reopen order-stock-receipt stock-intake stock-writeoff sale-new client print');
  remove('.order-doc-menu,[data-action="choose-status"]:is([data-status="cancelled"],[data-status="lost"],[data-status="issued"]),#status-select option:is([value="cancelled"],[value="lost"],[value="issued"])');
  remove('.stage-menu-divider');
  const master=root.querySelector('#order-card-master');
  if(master)master.disabled=true;
}

export function mountStaff(view,session,{toast,mode,onChange}){
  const panel=view.querySelector('#staff-panel');
  if(!panel||!session||!canPage(session,'settings'))return;
  panel.className='staff-panel panel settings-layout spaced';
  if(mode!=='real'){
    panel.innerHTML='<h2>Сотрудники</h2><p class="muted">Управление доступом доступно только в рабочей базе.</p>';
    return;
  }
  void renderStaff(panel,session,toast,onChange);
}


const changes={invite:'Выдано приглашение',cancelInvite:'Приглашение отменено',register:'Регистрация по приглашению',create:'Добавлен',update:'Изменены права или имя',reset:'Изменены данные и пароль',revoke:'Завершены сеансы',disable:'Доступ закрыт',enable:'Доступ открыт'};
const messages={create:'Сотрудник добавлен',update:'Данные сотрудника сохранены',disable:'Доступ закрыт',enable:'Доступ открыт',revoke:'Сеансы завершены'};
const hints={
  technician:'Меняет этап ремонта, добавляет комментарии, работы и детали. Видит остатки и прайсы. Без контактов клиента, оплат и выдачи.',
  manager:'Работает со всеми заказами, оплатами клиентов, продажами, складом и закупками. Без зарплаты, настроек и оплаты поставщикам.',
  admin:'Получает полный доступ к данным сервиса, финансам, импорту и экспорту. Управляет приёмщиками и мастерами.',
};

const invitationPath='/api/staff/invitations';
async function staffRequest(body,path='/api/staff'){
  const res=await apiFetch(path,{cache:'no-store',...(body?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  }:{})});
  if(res.status===401){throw new Error('Войдите заново.');}
  const data=await res.json();
  if(!res.ok)throw new Error(data.error||'Не удалось обновить список.');
  return data;
}

function staffRow(user,session){
  const self=user.id===session.id;
  const editable=!self&&user.role!=='owner'&&(session.role==='owner'||user.role!=='admin');
  const scope=user.role==='technician'?(user.scope==='own'?'Свои заказы':'Все заказы'):'';
  return `<li class="staff-row" data-account="${e(user.id)}">
    <div><strong>${e(user.name)}${self?' · вы':''}</strong><small>${e(user.username)}</small></div>
    <div>${e(labels[user.role])}<small>${scope}</small></div>
    <div><span class="staff-state ${user.enabled?'enabled':''}">${user.enabled?'Активен':'Отключён'}</span>
      <small>Сеансов · ${user.sessions}</small></div>
    ${editable?`<button class="btn sm" type="button" data-staff="update" aria-label="Изменить данные сотрудника ${e(user.name)}">Изменить</button>`:
      `<small>${user.role==='owner'?'На сервере':self?'Ваш профиль':'У владельца'}</small>`}
  </li>`;
}

function editForm(user,session,invite=false){
  const roles=session.role==='owner'?['technician','manager','admin']:['technician','manager'];
  const role=user?.role||'technician';
  const scope=user?.role==='technician'?user.scope:'own';
  const toggle=user?.enabled?'disable':'enable';
  return `<form id="staff-form" autocomplete="off">
    <h3>${invite?'Пригласить сотрудника':user?'Изменить сотрудника':'Новый сотрудник'}</h3>
    ${invite?'<p>Сотрудник сам задаст логин и пароль. Одноразовый код действует 24 часа.</p>':''}
    <div class="form-grid">
      <label class="field"><span>Имя в заказах</span><input name="name" value="${e(user?.name)}" maxlength="100" placeholder="Имя и фамилия" required></label>
      ${invite?'':`<label class="field"><span>Логин</span><input name="username" value="${e(user?.username)}" minlength="3" maxlength="100" autocomplete="off" spellcheck="false" ${user?'readonly':'required'}></label>`}
      <label class="field"><span>Роль</span><select name="role">${options(roles.map(key=>[key,labels[key]]),role)}</select></label>
      <label class="field" data-staff-scope><span>Заказы мастера</span><select name="scope">${options([['own','Только свои'],['all','Все заказы']],scope)}</select></label>
      ${invite?'':`<label class="field wide"><span>${user?'Новый пароль':'Пароль'}</span><input name="password" type="password" minlength="12" maxlength="200" autocomplete="new-password" placeholder="${user?'Пусто — без изменений':'От 12 символов'}" ${user?'':'required'}></label>`}
    </div>
    <p class="staff-desc"></p>
    <p class="muted" data-staff-note>Имя связывает мастера с заказами. Проверьте совпадение со старыми записями. Переименование не изменит прежние заказы.</p>
    ${user?'<p class="muted">После сохранения сотруднику нужно будет войти заново.</p>':''}
    <div role="alert" class="form-error"></div>
    <div class="staff-actions">
      <button class="btn primary" type="submit">${invite?'Создать приглашение':user?'Сохранить':'Добавить'}</button>
      <button class="btn" type="button" data-staff="cancel">Отмена</button>
      ${user?`<button class="btn sm ${user.enabled?'danger-text':''}" type="button" data-staff="${toggle}">${user.enabled?'Отключить':'Включить'}</button>
        ${user.enabled?'<button class="btn sm" type="button" data-staff="revoke">Завершить сеансы</button>':''}`:''}
    </div>
  </form>`;
}

function updateHint(form){
  const role=form.elements.role.value;
  form.querySelector('[data-staff-scope]').hidden=role!=='technician';
  form.querySelector('[data-staff-note]').hidden=role!=='technician';
  form.querySelector('.staff-desc').textContent=hints[role];
}

function confirmation(action,user){
  const title={disable:'Отключить доступ',enable:'Включить доступ',revoke:'Завершить все сеансы'}[action];
  const note=action==='disable'?'Все сеансы будут завершены. История и заказы сохранятся.':
    action==='enable'?'Сотрудник сможет войти со своим паролем.':'Сотруднику потребуется снова войти на всех устройствах.';
  return `<form id="staff-form">
    <h3>${title} · ${e(user.name)}?</h3>
    <p>${note}</p><div role="alert" class="form-error"></div>
    <div class="staff-actions"><button class="btn ${action==='enable'?'primary':'danger'}" type="submit">${title}</button>
    <button class="btn" type="button" data-staff="cancel">Отмена</button></div>
  </form>`;
}

function invitationRow(invitation){
  const {id,name,role,scope,expiresAt}=invitation;
  return `<li class="staff-row" data-invitation="${e(id)}">
    <strong>${e(name)}</strong>
    <div>${e(labels[role])}<small>${role==='technician'?scope==='own'?'Свои заказы':'Все заказы':''}</small></div>
    <small>До ${e(date(expiresAt,true))} мск</small>
    <button type="button" class="btn sm danger-text" data-staff="cancelInvite" aria-label="Отменить приглашение · ${e(name)}">Отменить</button>
  </li>`;
}

function showCode(editor,{invitation,code}){
  editor.innerHTML=`<div class="staff-code">
    <h3>Приглашение · ${e(invitation.name)}</h3>
    <p>${e(labels[invitation.role])}${invitation.role==='technician'?invitation.scope==='all'?' · все заказы':' · только свои заказы':''}</p>
    <p>Передайте код лично сотруднику. Он действует до ${e(date(invitation.expiresAt,true))} мск. После закрытия код больше не показывается.</p>
    <code data-invitation-code tabindex="0"></code>
    <div class="staff-actions">
      <button type="button" class="btn primary" data-invitation-copy>Скопировать код</button>
      <button type="button" class="btn" data-staff="refresh">Готово</button>
    </div>
    <p role="status"></p>
  </div>`;
  const output=editor.querySelector('[data-invitation-code]');
  output.textContent=code;
  const copy=editor.querySelector('[data-invitation-copy]');
  copy.focus();
  copy.onclick=async()=>{
    const status=editor.querySelector('[role="status"]');
    try{
      await navigator.clipboard.writeText(output.textContent);
      status.textContent='Код скопирован.';
      copy.classList.remove('primary');
      editor.querySelector('[data-staff="refresh"]')?.classList.add('primary');
    }catch{
      const selection=window.getSelection();
      selection.selectAllChildren(output);
      status.textContent='Скопируйте выделенный код вручную.';
    }
  };
}

async function renderStaff(panel,session,toast,onChange){
  panel.innerHTML='<h2>Сотрудники</h2><p role="status">Загружаем сотрудников…</p>';
  const owner=session.role==='owner';
  let data,invites;
  try{
    [data,invites]=await Promise.all([
      staffRequest(),owner?staffRequest(null,invitationPath).catch(()=>null):null,
    ]);
  }
  catch(error){
    panel.innerHTML=`<h2>Сотрудники</h2><p class="form-error" role="alert">${e(error.message)}</p>
      <button class="btn sm primary" type="button">Повторить</button>`;
    panel.querySelector('button').onclick=()=>renderStaff(panel,session,toast,onChange);
    return;
  }
  if(!panel.isConnected)return;
  let active=null,action='',pending=false,returnTo=null;
  function showList(){
    const expanded=panel.querySelector('.staff-log')?.open??matchMedia('(min-width: 1200px)').matches;
    panel.innerHTML=`<div class="staff-main"><div class="panel-heading"><h2>Сотрудники</h2>
      <div class="staff-actions">
        ${owner?'<button type="button" class="btn sm primary" data-staff="invite">Пригласить сотрудника</button>':''}
        <button type="button" class="btn sm${owner?'':' primary'}" data-staff="create">${icon('plus','sm')}Добавить сотрудника</button>
        <button type="button" class="btn sm" data-staff="refresh" aria-label="Обновить список" title="Обновить список">${icon('refresh','sm')}</button>
      </div></div>
      <div class="staff-editor"></div>
      ${owner&&!invites?'<p role="alert" class="form-error">Не удалось загрузить приглашения. Обновите список.</p>':''}
      ${invites?.invitations.length?`<section class="staff-invitations"><h3>Ожидают регистрации</h3>
        <ul class="staff-list">${invites.invitations.map(invitationRow).join('')}</ul></section>`:''}
      <ul class="staff-list" aria-label="Учётные записи">${data.users.map(user=>staffRow(user,session)).join('')}</ul></div>
      ${data.history.length?`<details class="staff-log" ${expanded?'open':''}><summary>Последние изменения доступа</summary>
        <ol>${data.history.map(entry=>`<li><time>${e(date(entry.at,true,true))}</time>
          <span>${entry.action==='register'?'':e(entry.actor)+' · '}${e(changes[entry.action])} · ${e(entry.username)} (${e(labels[entry.role])}${entry.role==='technician'?entry.scope==='all'?', все заказы':', свои заказы':''})</span></li>`).join('')}</ol>
        </details>`:''}`;
    active=null;action='';
  }
  showList();
  const masters=data.users.filter(user=>user.enabled&&user.role==='technician').map(user=>user.name);
  onChange(masters);
  panel.onclick=event=>{
    const button=event.target.closest('[data-staff]');
    if(!button||pending)return;
    action=button.dataset.staff;
    if(action==='refresh'){
      void renderStaff(panel,session,toast,onChange);
      return;
    }
    if(action==='cancel'){
      panel.querySelector('.staff-editor').replaceChildren();
      for(const item of panel.querySelectorAll('.panel-heading button,.staff-row button'))item.disabled=false;
      panel.querySelector(owner?'[data-staff="invite"]':'[data-staff="create"]').classList.add('primary');
      returnTo?.focus();
      returnTo=null;active=null;action='';
      return;
    }
    const editor=panel.querySelector('.staff-editor');
    if(!editor.contains(button))returnTo=button;
    if(['create','update','invite'].includes(action)){
      const id=button.closest('[data-account]')?.dataset.account;
      active=data.users.find(user=>user.id===id);
      editor.innerHTML=editForm(active,session,action==='invite');
      const form=editor.querySelector('form');
      form.elements.role.onchange=()=>updateHint(form);
      updateHint(form);
      // Only a browser editor needs DOM-based choices. The access helpers are also used without a DOM.
      void import('./choices.js').then(({enhanceChoices})=>{if(form.isConnected)enhanceChoices(form);});
      form.elements.name.focus();
    }else if(action==='cancelInvite'){
      const id=button.closest('[data-invitation]').dataset.invitation;
      active=invites.invitations.find(item=>item.id===id);
      editor.innerHTML=`<form id="staff-form">
        <h3>Отменить приглашение?</h3>
        <p>${e(active.name)} · ${e(labels[active.role])}</p>
        <p>Сотрудник не сможет зарегистрироваться по этому коду.</p>
        <div role="alert" class="form-error"></div>
        <div class="staff-actions"><button class="btn danger" type="submit">Отменить приглашение</button>
          <button class="btn" type="button" data-staff="cancel">Назад</button></div>
      </form>`;
      editor.querySelector('[data-staff="cancel"]').focus();
    }else{
      editor.innerHTML=confirmation(action,active);
      editor.querySelector('[data-staff="cancel"]').focus();
    }
    for(const item of panel.querySelectorAll('.panel-heading button,.staff-row button')){
      item.disabled=true;
      item.classList.remove('primary');
    }
  };
  panel.onsubmit=async event=>{
    event.preventDefault();
    event.stopPropagation();
    if(pending)return;
    const form=event.target;
    const body={action,...(active?{id:active.id,revision:active.revision}:{}),...Object.fromEntries(new FormData(form))};
    const alert=form.querySelector('[role="alert"]');
    alert.textContent='';
    pending=true;
    for(const input of form.elements)input.disabled=true;
    try{
      if(action==='invite'){
        const result=await staffRequest({...body,action:'create'},invitationPath);
        if(panel.isConnected)showCode(panel.querySelector('.staff-editor'),result);
        return;
      }
      if(action==='cancelInvite'){
        await staffRequest({action:'cancel',id:active.id},invitationPath);
        toast('Приглашение отменено');
        await renderStaff(panel,session,toast,onChange);
        return;
      }
      data=await staffRequest(body);
      const reload=action!=='revoke';
      toast(messages[action]);
      showList();
      if(reload&&panel.isConnected){
        const masters=data.users.filter(user=>user.enabled&&user.role==='technician').map(user=>user.name);
        await onChange(masters);
      }
    }catch(error){
      alert.textContent=error.message;
      for(const input of form.elements)input.disabled=false;
      alert.tabIndex=-1;
      alert.focus();
    }finally{pending=false;}
  };
}
