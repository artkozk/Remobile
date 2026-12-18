import {apiFetch} from './http-client.js';
import {e} from './ui-utils.js';

const endpoint='/api/suppliers/smart48/status';
const clock=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const descriptions={
  verified:'Цены подтверждены',
  stale:'Сведения устарели',
  pending:'Проверок пока не было',
  incomplete:'Настройка кабинета не завершена',
  auth_error:'Вход не подтверждён',
  unavailable:'Каталог недоступен',
  no_prices:'Цены не подтверждены',
};
const when=at=>clock.format(new Date(at))+' МСК';

export function smart48Summary(info){
  const channel=info.channel==='account'?'Цены кабинета':'Розничные цены';
  const lines=[info.lastSuccessAt?'Обновлено '+when(info.lastSuccessAt):'Успешных обновлений пока нет'];
  if(info.checkedAt&&info.checkedAt!==info.lastSuccessAt)lines.push('Проверено '+when(info.checkedAt));
  if(info.retrySeconds)lines.push('Повторите через '+info.retrySeconds+' с');
  return `<strong>${e(descriptions[info.status]||'Статус неизвестен')}</strong>
    <div>${channel}</div>
    ${lines.map(text=>`<div class="small muted">${e(text)}</div>`).join('')}`;
}

export function mountSmart48(view,session,mode){
  const panel=view.querySelector('#smart48-status');
  if(!panel||session?.role!=='owner'||mode!=='real')return;
  const button=panel.querySelector('button'),status=panel.querySelector('[role=status]');
  async function update(check){
    button.disabled=true;
    button.setAttribute('aria-busy','true');
    if(check)button.textContent='Проверяем…';
    try{
      const response=await apiFetch(endpoint,{cache:'no-store',...(check?{
        method:'POST',headers:{'Content-Type':'application/json'},body:'{}',
      }:{})});
      if(response.status===401){return;}
      if(!response.ok)throw new Error();
      const info=await response.json();
      status.innerHTML=smart48Summary(info);
    }catch{
      status.textContent='Не удалось получить статус. Повторите проверку.';
    }finally{
      button.textContent='Проверить Smart48';
      button.removeAttribute('aria-busy');
      button.disabled=false;
    }
  }
  button.addEventListener('click',()=>update(true));
  void update(false);
}
