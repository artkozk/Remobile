import {customer,problem,identity,signIn} from './site.js';

const byId=id=>document.getElementById(id);
const root=byId('account');
const pendingAccess=root.querySelector('.boot-retry');
const updateTabs=typeof BroadcastChannel==='function'?new BroadcastChannel('remobile-customer'):null;
let active=0, currentUser=null, sending=false;
const price=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2});
const date=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'short',day:'numeric',timeZone:'Europe/Moscow'});
const el=(tag,text,cls='')=>{
  const node=document.createElement(tag);node.textContent=text;node.className=cls;return node;
};
function template(id){
  root.replaceChildren(byId(id+'-view').content.cloneNode(true));
  root.setAttribute('aria-busy','false');
}
const unified=byId('login-fields').content.querySelector('form').getAttribute('action')==='/api/sign-in';
const loginRequested=()=>unified&&(location.hash==='#login'||location.hash==='#staff');
function sign(kind='login'){
  template('auth');
  byId('auth-body').replaceChildren(byId(kind+'-fields').content.cloneNode(true));
  if(kind==='activate')byId('auth-title').textContent='Первый вход';
  if(kind==='register')byId('auth-title').textContent='Регистрация';
  document.title=byId('auth-title').textContent+' | Remobile';
}
// Old bookmarks and the account switch both open a blank form, even with a live customer session.
async function openAccess(focus=false){
  if(loginRequested()){
    ++active;currentUser=null;identity(false);
    sign();
  }else await refresh(true);
  if(focus){
    root.querySelector('h1')?.scrollIntoView({block:'nearest'});
    root.querySelector('#auth input,.profile-top button')?.focus({preventScroll:true});
  }
}
function switchView(kind){
  if(sending)return;
  if(!['activate','register','login'].includes(kind))return;
  sign(kind);
  byId('auth-title').scrollIntoView({block:'nearest'});
  byId('auth').querySelector('input').focus({preventScroll:true});
}
function itemRows(label,items){
  const block=el('section','');
  block.append(el('h4',label));
  for(const item of items){
    const row=el('div','','line');
    row.append(el('span',item.name+(item.quantity>1?' × '+item.quantity:'')));
    if(item.statusLabel)row.append(el('small',item.statusLabel));
    block.append(row);
  }
  return block;
}
function repair(order){
  const block=el('section','','repair');
  const head=el('div','','repair-title');
  head.append(el('h3','Заказ №'+order.number),el('strong',order.statusLabel,'status '+order.status));block.append(head);
  const timeline=el('ol','','dates');
  for(const [name,value] of [['Принят',order.createdAt],['Готов',order.readyAt],['Выдан',order.issuedAt]]){
    if(value)timeline.append(el('li',name+' '+date.format(new Date(value))));
  }
  block.append(timeline);
  if(order.works.length)block.append(itemRows(order.status==='issued'?'Выполненные работы':'Работы',order.works));
  if(order.parts.length)block.append(itemRows('Детали',order.parts));
  // The workshop can approve a customer-facing explanation of an imported repair.
  // It is plain text, never an HTML fragment or an item to add to the total.
  for(const [key,label] of [['works','Работы из архива'],['parts','Установленные детали из архива']]){
    const text=order.archiveSummary?.[key];
    if(!text)continue;
    const section=el('section','','archive-summary');
    section.append(el('h4',label),el('div',text));
    block.append(section);
  }
  const sum=el('div','','total');
  sum.append(el('span','Стоимость ремонта'),el('strong',order.totalKopeks==null?'Уточняется':price.format(order.totalKopeks/100)));
  block.append(sum);
  return block;
}
function renderDevices(devices){
  const list=byId('devices');
  list.replaceChildren();
  if(!devices.length){
    list.append(el('h2','Ремонтов пока нет'),el('p','Получите одноразовый код у сотрудника и подключите свой первый ремонт. Каждый следующий заказ добавляется по отдельному коду.'));
  }
  for(const device of devices){
    const card=el('article','','device');
    card.append(el('h2',device.device));
    if(device.serial)card.append(el('small','Серийный номер или IMEI · '+device.serial));
    for(const order of device.orders)card.append(repair(order));
    list.append(card);
  }
}
function profile({user,devices},message=''){
  template('profile');
  document.title='Мои устройства | Remobile';
  const credentials=[];
  if(user.customerId)credentials.push('ID клиента — '+user.customerId);
  if(user.login&&user.login!==user.customerId)credentials.push('Логин — '+user.login);
  byId('identity').textContent=credentials.join(' · ');
  byId('update').textContent=message;
  renderDevices(devices);
  if(!devices.length)byId('claim-box').open=true;
  for(const section of root.querySelectorAll('.manage details'))section.addEventListener('toggle',()=>{
    if(section.open){
      for(const other of root.querySelectorAll('.manage details'))if(other!==section)other.open=false;
    }else{
      section.querySelector('form').reset();
      section.querySelector('[role=alert]').textContent='';
    }
  });
}
function show(data,message=''){
  currentUser=data.user;identity(Boolean(currentUser));
  if(currentUser){
    if(loginRequested())history.replaceState(null,'',location.pathname);
    profile(data,message);
  }else sign();
}
function checkingSession(busy){
  root.setAttribute('aria-busy',String(busy));
  // Keep the focused field usable, but don't submit to a session that could
  // already belong to a different customer in another tab.
  for(const button of root.querySelectorAll('.manage [type=submit]'))button.disabled=busy;
}
// The public header links to /cabinet/ for both roles. A browser binding
// alone is not a session. Only an authenticated same-origin response can
// resume work, never on a customer profile or an explicit account switch.
async function resumeOffice(){
  try{
    const key='remobile.client',binding=localStorage.getItem(key);
    if(!binding)return false;
    const response=await fetch('/api/session',{method:'GET',mode:'same-origin',credentials:'same-origin',
      cache:'no-store',redirect:'error',headers:{'x-remobile-client':binding},signal:AbortSignal.timeout(4500)});
    return response.ok&&!!(await response.json()).session?.role&&localStorage.getItem(key)===binding;
  }catch{return false;}
}
async function refresh(clear=false){
  if(sending||loginRequested())return;
  const run=++active;
  if(clear){
    root.replaceChildren(el('p','Проверяем вход…'));
    if(pendingAccess)root.append(pendingAccess.cloneNode(true));
  }
  checkingSession(true);
  try{
    const reply=await customer('session');
    if(run!==active)return;
    if(clear&&unified&&!currentUser&&!reply.user&&!location.hash){
      const resume=await resumeOffice();
      if(run!==active||sending)return;
      if(resume&&!location.hash){location.replace('/office/');return;}
    }
    // A customer can switch apps to fetch a code or password. Refresh the
    // repairs without copying fields or carrying them over to another account.
    if(currentUser?.login&&currentUser.login===reply.user?.login&&
        currentUser.customerId===reply.user.customerId&&root.querySelector('.manage details[open]')){
      renderDevices(reply.devices);
    }else show(reply);
  }catch(err){
    if(run!==active)return;
    const retry=el('button','Повторить','btn light');
    retry.dataset.action='refresh';
    const actions=el('div','','retry-access');
    actions.append(retry);
    if(unified){
      const login=el('a','Войти','btn');
      login.href='#login';actions.append(login);
    }
    root.replaceChildren(el('p',problem(err)),actions);
  }finally{if(run===active)checkingSession(false);}
}
async function post(action,body,form){
  if(sending||form?.querySelector('[type=submit]:disabled'))return;
  const run=++active;
  sending=true;
  const error=form?form.querySelector('[role=alert]'):byId('update');
  const button=form?form.querySelector('[type=submit]'):root.querySelector('[data-action=logout]');
  const controls=form?.id==='auth'?[...root.querySelectorAll('button,input')]:[button];
  error.textContent='';
  for(const field of controls)field.disabled=true;
  try{
    const shared=unified&&action==='login';
    const reply=shared?await signIn(body):await customer(action,body);
    if(run!==active)return;
    if(shared&&reply.scope==='staff'){
      const {rememberClient}=await import('/remobile/http-client.js');
      if(run!==active)return;
      try{rememberClient(reply.client);}
      catch{error.textContent='Разрешите хранение данных сайта в браузере и войдите ещё раз.';return;}
      location.replace('/office/');
      return;
    }
    sending=false;
    show(reply,action==='claim'?'Ремонт добавлен.':action==='password'?'Пароль изменён.':action==='activate'?'Ремонт подключён. В следующий раз войдите по ID клиента и паролю.':'');
    updateTabs?.postMessage('updated');
    root.querySelector('h1')?.scrollIntoView({block:'nearest'});
  }catch(err){
    if(run!==active)return;
    if(err.status===401&&currentUser){sending=false;show({user:null});}
    const target=error.isConnected?error:root.querySelector('[role=alert]');
    if(target)target.textContent=problem(err);
  }finally{
    if(form)for(const password of form.querySelectorAll('input[type=password]'))password.value='';
    for(const field of controls)field.disabled=false;
    if(run===active&&action==='logout')checkingSession(false);
    sending=false;
  }
}
root.addEventListener('submit',event=>{
  // The empty GET form keeps the current path and #login without resending credentials.
  if(event.target.matches('.boot-retry'))return;
  event.preventDefault();
  const f=event.target;
  const {login,customerId,password,confirm,oldPassword,code,accept}=Object.fromEntries(new FormData(f));
  if(confirm!==undefined&&password!==confirm){
    f.querySelector('[role=alert]').textContent='Пароли не совпадают.';f.elements.confirm.focus();return;
  }
  if(f.id==='auth'){
    const action=f.dataset.kind;
    if(action==='activate')post(action,{customerId,code:code.trim(),password,consent:Boolean(accept)},f);
    if(action==='register')post(action,{login,password,consent:Boolean(accept)},f);
    if(action==='login')post(action,{login,password},f);
  }
  if(f.id==='change')post('password',{oldPassword,password},f);
  if(f.id==='claim')post('claim',{code:code.trim()},f);
});
root.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.dataset.tab)switchView(button.dataset.tab);
  const action=button?.dataset.action;
  if(action==='logout')post('logout',{});
  if(action==='refresh')refresh();
});
if(updateTabs)updateTabs.onmessage=()=>refresh(true);
window.addEventListener('pagehide',()=>{
  ++active;currentUser=null;sending=false;root.replaceChildren();identity(false);
});
window.addEventListener('pageshow',event=>{if(event.persisted)openAccess();});
window.addEventListener('hashchange',()=>{
  if(unified&&!sending&&(!location.hash||loginRequested()))openAccess(true);
});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&currentUser)refresh();
});
openAccess();
