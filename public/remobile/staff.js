import {e,icon,options,date} from './ui-utils.js';

const labels={owner:'Владелец',admin:'Администратор',manager:'Приёмщик',technician:'Мастер'};
export function canPage(session,page){
  return !session||session.permissions.includes(page);
}

async function logout(button){
  button.disabled=true;
  try{
    const response=await fetch('/api/logout',{method:'POST'});
    if(response.ok||response.status===401){location.replace('/login');return;}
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
  if(mode==='demo'){
    panel.innerHTML='<h2>Сотрудники</h2><p class="muted">Управление доступом доступно только в рабочей базе.</p>';
    return;
  }
  void renderStaff(panel,session,toast,onChange);
}


const changes={create:'Добавлен',update:'Изменены права или имя',reset:'Изменены данные и пароль',revoke:'Завершены сеансы',disable:'Доступ закрыт',enable:'Доступ открыт'};
const messages={create:'Сотрудник добавлен',update:'Данные сотрудника сохранены',disable:'Доступ закрыт',enable:'Доступ открыт',revoke:'Сеансы завершены'};
const hints={
  technician:'Меняет этап ремонта, добавляет комментарии, работы и детали. Видит остатки и прайсы. Без контактов клиента, оплат и выдачи.',
  manager:'Работает со всеми заказами, оплатами клиентов, продажами, складом и закупками. Без зарплаты, настроек и оплаты поставщикам.',
  admin:'Получает полный доступ к данным сервиса, финансам, импорту и экспорту. Управляет приёмщиками и мастерами.',
};

async function staffRequest(body){
  const res=await fetch('/api/staff',{cache:'no-store',...(body?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  }:{})});
  if(res.status===401){location.replace('/login');throw new Error('Войдите заново.');}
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

function editForm(user,session){
  const roles=session.role==='owner'?['technician','manager','admin']:['technician','manager'];
  const role=user?.role||'technician';
  const scope=user?.role==='technician'?user.scope:'own';
  const toggle=user?.enabled?'disable':'enable';
  return `<form id="staff-form" autocomplete="off">
    <h3>${user?'Изменить сотрудника':'Новый сотрудник'}</h3>
    <div class="form-grid">
      <label class="field"><span>Имя в заказах</span><input name="name" value="${e(user?.name)}" maxlength="100" placeholder="Имя и фамилия" required></label>
      <label class="field"><span>Логин</span><input name="username" value="${e(user?.username)}" minlength="3" maxlength="100" autocomplete="off" spellcheck="false" ${user?'readonly':'required'}></label>
      <label class="field"><span>Роль</span><select name="role">${options(roles.map(key=>[key,labels[key]]),role)}</select></label>
      <label class="field" data-staff-scope><span>Заказы мастера</span><select name="scope">${options([['own','Только свои'],['all','Все заказы']],scope)}</select></label>
      <label class="field wide"><span>${user?'Новый пароль':'Пароль'}</span><input name="password" type="password" minlength="12" maxlength="200" autocomplete="new-password" placeholder="${user?'Пусто — без изменений':'От 12 символов'}" ${user?'':'required'}></label>
    </div>
    <p class="staff-desc"></p>
    <p class="muted" data-staff-note>Имя связывает мастера с заказами. Проверьте совпадение со старыми записями. Переименование не изменит прежние заказы.</p>
    ${user?'<p class="muted">После сохранения сотруднику нужно будет войти заново.</p>':''}
    <div role="alert" class="form-error"></div>
    <div class="staff-actions">
      <button class="btn primary" type="submit">${user?'Сохранить':'Добавить'}</button>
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
    <div class="staff-actions"><button class="btn primary" type="submit">${title}</button>
    <button class="btn" type="button" data-staff="cancel">Отмена</button></div>
  </form>`;
}

async function renderStaff(panel,session,toast,onChange){
  panel.innerHTML='<h2>Сотрудники</h2><p role="status">Загружаем сотрудников…</p>';
  let data;
  try{data=await staffRequest();}
  catch(error){
    panel.innerHTML=`<h2>Сотрудники</h2><p class="form-error" role="alert">${e(error.message)}</p>
      <button class="btn sm" type="button">Повторить</button>`;
    panel.querySelector('button').onclick=()=>renderStaff(panel,session,toast,onChange);
    return;
  }
  if(!panel.isConnected)return;
  let active=null,action='',pending=false;
  function showList(){
    panel.innerHTML=`<div class="panel-heading"><h2>Сотрудники</h2>
      <button type="button" class="btn sm" data-staff="create">${icon('plus','sm')}Добавить сотрудника</button></div>
      <div class="staff-editor"></div>
      <ul class="staff-list">${data.users.map(user=>staffRow(user,session)).join('')}</ul>
      ${data.history.length?`<details class="staff-log"><summary>Последние изменения доступа</summary>
        <ol>${data.history.map(entry=>`<li><time>${e(date(entry.at,true))}</time>
          <span>${e(entry.actor)} · ${e(changes[entry.action])} · ${e(entry.username)} (${e(labels[entry.role])}${entry.role==='technician'?entry.scope==='all'?', все заказы':', свои заказы':''})</span></li>`).join('')}</ol>
        </details>`:''}`;
    active=null;action='';
  }
  showList();
  panel.onclick=event=>{
    const button=event.target.closest('[data-staff]');
    if(!button||pending)return;
    action=button.dataset.staff;
    if(action==='cancel'){
      const id=active?.id;
      showList();
      panel.querySelector(id?'[data-account="'+CSS.escape(id)+'"] button':'[data-staff="create"]')?.focus();
      return;
    }
    const editor=panel.querySelector('.staff-editor');
    if(action==='create'||action==='update'){
      const id=button.closest('[data-account]')?.dataset.account;
      active=data.users.find(user=>user.id===id);
      editor.innerHTML=editForm(active,session);
      const form=editor.querySelector('form');
      form.elements.role.onchange=()=>updateHint(form);
      updateHint(form);
      form.elements.name.focus();
    }else{
      editor.innerHTML=confirmation(action,active);
      editor.querySelector('[data-staff="cancel"]').focus();
    }
    for(const item of panel.querySelectorAll('.panel-heading button,.staff-row button'))item.disabled=true;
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
    }finally{pending=false;}
  };
}
