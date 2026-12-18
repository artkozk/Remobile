import {customer,problem,identity} from './site.js';

const byId=id=>document.getElementById(id);
const root=byId('account');
const updateTabs=typeof BroadcastChannel==='function'?new BroadcastChannel('remobile-customer'):null;
let active=0, signed=false, sending=false;
const price=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2});
const date=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'short',day:'numeric',timeZone:'Europe/Moscow'});
const el=(tag,text,cls='')=>{
  const node=document.createElement(tag);node.textContent=text;node.className=cls;return node;
};
function template(id){
  root.replaceChildren(byId(id+'-view').content.cloneNode(true));
  root.setAttribute('aria-busy','false');
}
function sign(){
  template('auth');
  const f=byId('auth');
  function select(kind){
    if(sending)return;
    const register=kind==='register';
    f.dataset.kind=kind;
    f.action='/api/customer/'+kind;
    f.querySelector('[type=submit]').textContent=register?'Зарегистрироваться':'Войти';
    for(const tab of root.querySelectorAll('[data-tab]'))tab.setAttribute('aria-pressed',String(tab.dataset.tab===kind));
    for(const id of ['terms','repeat','password-hint','login-hint'])byId(id).hidden=!register;
    for(const name of ['confirm','accept']){
      f.elements[name].disabled=!register;
      f.elements[name].required=register;
    }
    f.elements.password.autocomplete=register?'new-password':'current-password';
    f.elements.password.minLength=register?10:1;
    f.elements.password.value=f.elements.confirm.value='';
    f.elements.accept.checked=false;
    f.querySelector('[role=alert]').textContent='';
  }
  select('login');
  for(const tab of root.querySelectorAll('[data-tab]'))tab.addEventListener('click',()=>{
    if(f.dataset.kind!==tab.dataset.tab){select(tab.dataset.tab);f.elements.login.focus();}
  });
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
function profile({user,devices},message=''){
  template('profile');
  byId('identity').textContent='Логин — '+user.login;
  byId('update').textContent=message;
  const list=byId('devices');
  if(!devices.length){
    list.append(el('h2','Ремонтов пока нет'),el('p','Получите одноразовый код у сотрудника и подключите свой первый ремонт. Каждый следующий заказ добавляется по отдельному коду.'));
    byId('claim-box').open=true;
  }
  for(const device of devices){
    const card=el('article','','device');
    card.append(el('h2',device.device));
    if(device.serial)card.append(el('small','Серийный номер или IMEI · '+device.serial));
    for(const order of device.orders)card.append(repair(order));
    list.append(card);
  }
  for(const section of root.querySelectorAll('.manage details'))section.addEventListener('toggle',()=>{
    if(section.open){
      for(const other of root.querySelectorAll('.manage details'))if(other!==section)other.open=false;
    }else section.querySelector('form').reset();
  });
}
function show(data,message=''){
  signed=!!data.user;identity(signed);
  if(signed)profile(data,message);
  else sign();
}
async function refresh(clear=false){
  if(sending)return;
  const run=++active;
  if(clear)root.replaceChildren(el('p','Проверяем вход…'));
  root.setAttribute('aria-busy','true');
  try{
    const reply=await customer('session');
    if(run===active)show(reply);
  }catch(err){
    if(run!==active)return;
    const retry=el('button','Попробовать ещё раз','btn light');
    retry.dataset.action='refresh';
    root.replaceChildren(el('p',problem(err)),retry);
  }finally{if(run===active)root.setAttribute('aria-busy','false');}
}
async function post(action,body,form){
  if(sending)return;
  const run=++active;
  sending=true;
  const error=form?form.querySelector('[role=alert]'):byId('update');
  const button=form?form.querySelector('[type=submit]'):root.querySelector('[data-action=logout]');
  error.textContent='';button.disabled=true;
  try{
    const reply=await customer(action,body);
    if(run!==active)return;
    sending=false;
    show(reply,action==='claim'?'Ремонт добавлен.':action==='password'?'Пароль изменён.':'');
    updateTabs?.postMessage('updated');
    root.querySelector('h1')?.scrollIntoView({block:'nearest'});
  }catch(err){
    if(run!==active)return;
    if(err.status===401&&signed){sending=false;show({user:null});}
    const target=error.isConnected?error:root.querySelector('[role=alert]');
    if(target)target.textContent=problem(err);
  }finally{
    if(form)for(const password of form.querySelectorAll('input[type=password]'))password.value='';
    sending=false;button.disabled=false;
  }
}
root.addEventListener('submit',event=>{
  event.preventDefault();
  const f=event.target;
  const {login,password,confirm,oldPassword,code,accept}=Object.fromEntries(new FormData(f));
  if(confirm!==undefined&&password!==confirm){
    f.querySelector('[role=alert]').textContent='Пароли не совпадают.';f.elements.confirm.focus();return;
  }
  if(f.id==='auth')post(f.dataset.kind,{login,password,...(f.dataset.kind==='register'?{consent:Boolean(accept)}:{})},f);
  if(f.id==='change')post('password',{oldPassword,password},f);
  if(f.id==='claim')post('claim',{code:code.trim()},f);
});
root.addEventListener('click',event=>{
  const action=event.target.closest('button')?.dataset.action;
  if(action==='logout')post('logout',{});
  if(action==='refresh')refresh();
});
if(updateTabs)updateTabs.onmessage=()=>refresh(true);
window.addEventListener('pagehide',()=>{
  ++active;signed=false;sending=false;root.replaceChildren();identity(false);
});
window.addEventListener('pageshow',event=>{if(event.persisted)refresh(true);});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&signed&&!root.querySelector('details[open] input:valid'))refresh();
});
refresh();
