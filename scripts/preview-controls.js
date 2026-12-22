import {connectPreview,resetPreview} from '/remobile/http-client.js';

const labels={owner:'Владелец',admin:'Администратор',manager:'Приёмщик',technician:'Мастер'};
const key='remobile-preview.role';
let current='owner';
try{
  const saved=sessionStorage.getItem(key);
  if(Object.hasOwn(labels,saved))current=saved;
}catch{ /* The owner can still inspect the preview in a private tab. */ }

const panel=document.createElement('dialog');
panel.id='preview-controls';
panel.setAttribute('aria-labelledby','preview-title');
panel.innerHTML=`<div class="preview-content">
  <h2 id="preview-title">Тестовая версия Remobile</h2>
  <p>Пробная смена с вымышленными данными. Не вводите реальные сведения. У поставщиков учебные цены. Вместо принтера откроется образец бланка. Звонки и обмен файлами отключены.</p>
  <div class="preview-roles" role="group" aria-label="Роль этой вкладки">
    ${Object.entries(labels).map(([role,label])=>`<button type="button" class="btn" data-preview-role="${role}" aria-pressed="${role===current}">${label}</button>`).join('')}
  </div>
  <p class="muted">Смена роли откроет список заказов заново. Сохранённые операции останутся во всех вкладках до сброса или остановки стенда.</p>
  <p class="preview-reference">Новый заказ · Samsung A34 → замена дисплея<br>№12560 · iPhone 13 Pro Max → дисплей со склада<br>1 шт. в резерве, к оплате 5 000 ₽</p>
  <div class="preview-actions">
    <button class="btn primary" type="button" data-preview-close>Продолжить</button>
    <button class="btn" type="button" data-preview-reset>Сбросить данные</button>
  </div>
  <div data-preview-confirm hidden>
    <p>Вернуть исходные заказы, склад и кассу? Все пробные изменения во всех вкладках будут потеряны.</p>
    <div class="preview-actions">
      <button class="btn" type="button" data-preview-back>Отмена</button>
      <button class="btn danger" type="button" data-preview-apply>Да, сбросить</button>
    </div>
  </div>
  <p role="alert" class="form-error"></p>
</div>`;
document.body.append(panel);
const get=attribute=>panel.querySelector('[data-preview-'+attribute+']');
const alert=panel.querySelector('[role=alert]');
let resetting=false;
function openPanel(){
  get('confirm').hidden=true;
  get('reset').hidden=false;
  alert.textContent='';
  panel.showModal();
}
get('close').onclick=()=>panel.close();
get('reset').onclick=()=>{
  get('confirm').hidden=false;
  get('reset').hidden=true;
  get('back').focus();
};
get('back').onclick=()=>{
  get('confirm').hidden=true;
  get('reset').hidden=false;
  get('reset').focus();
};
get('apply').onclick=async()=>{
  if(resetting)return;
  resetting=true;
  for(const button of panel.querySelectorAll('button'))button.disabled=true;
  try{
    const response=await resetPreview();
    if(response.ok||response.status===401){location.reload();return;}
    throw Error();
  }catch{
    alert.textContent='Не удалось сбросить смену. Проверьте запуск стенда.';
    for(const button of panel.querySelectorAll('button'))button.disabled=false;
    resetting=false;
  }
};
panel.oncancel=event=>{if(resetting)event.preventDefault();};
for(const button of panel.querySelectorAll('[data-preview-role]')){
  button.onclick=()=>{
    if(button.dataset.previewRole===current){panel.close();return;}
    try{
      sessionStorage.setItem(key,button.dataset.previewRole);
      location.reload();
    }catch{alert.textContent='Для смены роли разрешите временные данные сайта.';}
  };
}

function marker(mobile){
  const button=document.createElement('button');
  button.type='button';
  button.className='btn preview-marker '+(mobile?'preview-mobile':'preview-desktop');
  button.title='Тестовая версия · '+labels[current]+' · Сменить роль или сбросить данные';
  button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-haspopup','dialog');
  button.innerHTML='Тест'+(mobile?'':'<span> · '+labels[current]+'</span>');
  button.onclick=openPanel;
  return button;
}
const sidebar=marker(false),mobile=marker(true);
const disabled='.staff-logout,[data-action=backup],[data-action=catalog-import],[data-action=catalog-template],'+
  '[data-action=procurement-operator-copy],[data-action=sale-print],'+
  '[data-action=purchase-checkout],[data-action=purchase-confirm],[data-action=purchase-pay],[data-action=purchase-copy],'+
  '[data-action^="export-"],[data-transfer],[data-staff],#smart48-status button,[form=settings-form],input[type=file]';
function adjustScreen(){
  const session=document.querySelector('.desk-session');
  const title=document.querySelector('#workspace-view h1');
  if(session&&!session.contains(sidebar))session.append(sidebar);
  if(title&&!title.contains(mobile))title.append(mobile);
  for(const element of document.querySelectorAll(disabled)){
    element.disabled=true;
    element.title='Отключено в тестовой версии';
  }
  for(const link of document.querySelectorAll('a[href]:not([href^="#"])')){
    link.removeAttribute('href');
    link.title='Внешние действия недоступны';
  }
}
function blocked(){
  const message=document.createElement('div');
  message.className='toast';
  message.textContent='В тестовой версии это действие отключено.';
  document.getElementById('toasts').append(message);
  setTimeout(()=>message.remove(),3200);
}
// Show the exact submitted markup, including both copies, without invoking
// the system printer. Only the isolated preview loads this module.
window.print=()=>{
  const area=document.getElementById('print-area');
  if(!area?.childElementCount)return blocked();
  const proof=document.createElement('dialog');
  proof.id='preview-paper';
  proof.setAttribute('aria-labelledby','preview-paper-title');
  proof.innerHTML='<header><strong id="preview-paper-title">Учебная печать</strong><button type="button" class="btn" autofocus>Закрыть</button></header><div class="print-preview"></div>';
  proof.querySelector('.print-preview').append(...area.children);
  proof.querySelector('button').onclick=()=>proof.close();
  proof.addEventListener('keydown',event=>event.stopPropagation());
  proof.onclose=()=>{
    proof.remove();
    window.dispatchEvent(new Event('afterprint'));
  };
  document.body.append(proof);
  proof.showModal();
};
for(const event of ['click','auxclick']){
  document.addEventListener(event,e=>{
    if(e.target.closest('a[href]:not([href^="#"]),'+disabled)){
      e.preventDefault();e.stopImmediatePropagation();blocked();
    }
  },true);
}
new MutationObserver(adjustScreen).observe(document.getElementById('app'),{subtree:true,childList:true});
new MutationObserver(adjustScreen).observe(document.getElementById('drawer-body'),{subtree:true,childList:true});

try{
  await connectPreview(current);
  await import('/remobile/app.js');
}catch{
  document.getElementById('app').innerHTML='<div class="error-screen"><h2>Пробная смена не загрузилась</h2><p>Проверьте, что стенд запущен, и повторите попытку.</p><button class="btn primary">Обновить</button></div>';
  document.querySelector('#app button').onclick=()=>location.reload();
}
