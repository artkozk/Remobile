import {rememberClient} from './http-client.js';

const login=document.getElementById('login-form');
const register=document.getElementById('register-form');
const success=document.getElementById('login-success');
const tabs=document.querySelectorAll('[data-auth]');
const office=document.body.hasAttribute('data-office');
const returnToSignIn=()=>location.replace('/cabinet/#login');
let busy=false;

function clearSecrets(){
  for(const field of document.querySelectorAll('input[type="password"]'))field.value='';
}
function select(name){
  clearSecrets();
  login.hidden=name!=='login';
  register.hidden=name!=='register';
  if(success)success.textContent='';
  for(const alert of document.querySelectorAll('[role="alert"]'))alert.textContent='';
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.auth===name));
  document.title=(login.hidden?'Регистрация':'Вход')+' · Remobile';
}
for(const tab of tabs)tab.onclick=()=>{
  if(busy||tab.getAttribute('aria-pressed')==='true')return;
  select(tab.dataset.auth);
  (login.hidden?register.elements.code:login.elements.username).focus();
};
if(office&&location.hash!=='#register')returnToSignIn();
window.addEventListener('pagehide',clearSecrets);

async function submit(event){
  event.preventDefault();
  if(busy)return;
  const form=event.currentTarget,fields=form.elements;
  const alert=form.querySelector('[role="alert"]');
  alert.textContent='';
  if(success)success.textContent='';
  const body={username:fields.username.value,password:fields.password.value};
  if(form===register){
    if(body.password!==fields.confirm.value){
      alert.textContent='Пароли не совпадают. Повторите пароль.';
      fields.confirm.focus();
      return;
    }
    body.code=fields.code.value.trim();
  }
  busy=true;
  const controls=[...tabs,...fields];
  for(const element of controls)element.disabled=true;
  let created=false;
  try{
    const response=await fetch(form.action,{
      method:'POST',mode:'same-origin',redirect:'error',cache:'no-store',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
    });
    const data=await response.json();
    if(!response.ok||!data.ok){
      alert.textContent=data.error||'Проверьте введённые данные.';
      return;
    }
    if(form===register){
      register.reset();
      if(office){returnToSignIn();return;}
      select('login');
      login.elements.username.value=body.username.trim();
      success.textContent='Учётная запись создана. Введите свой пароль для входа.';
      created=true;
    }else{
      try{rememberClient(data.client);}
      catch(error){alert.textContent=error.message;return;}
      location.replace('/');
    }
  }catch{
    alert.textContent='Не удалось связаться с Remobile. Проверьте подключение и повторите попытку.';
  }finally{
    for(const element of controls)element.disabled=false;
    busy=false;
    if(created)login.elements.password.focus();
  }
}
login?.addEventListener('submit',submit);
register.addEventListener('submit',submit);
