// Compare in memory only, after automatic defaults and before the first edit.
// Never keep drafts with phone numbers or IMEIs in local storage, URLs or logs.
const editors=['intake-form','edit-order-form','order-device-form','order-work-form','sale-form','stock-intake-form'];
const selector=editors.map(id=>'#'+id).join(',');
function snapshot(form){
  return JSON.stringify([...form.elements].filter(field=>field.matches('select,input:not([type=file]),textarea')&&field.name)
    .map(field=>[field.name,field.value,field.checked]));
}
export function guardEditor(dialog){
  let editor,initial,touched=false;
  function reset(){
    editor=dialog.querySelector(selector);
    touched=false;
    initial=editor?snapshot(editor):null;
  }
  function mark(event){
    if(editor&&editor.contains(event.target))touched=true;
  }
  function changed(){
    return Boolean(dialog.open&&touched&&editor?.isConnected&&initial!==snapshot(editor));
  }
  dialog.addEventListener('input',mark);
  dialog.addEventListener('change',mark);
  dialog.addEventListener('close',()=>{if(!dialog.open){editor=null;initial=null;touched=false;}});
  let signedOut=false;
  window.addEventListener('remobile-session-ended',()=>{signedOut=true;});
  window.addEventListener('beforeunload',event=>{
    if(!signedOut&&changed()){event.preventDefault();event.returnValue=true;}
  });
  return {reset,allow:()=>!changed()||window.confirm('В форме есть несохранённые изменения. Закрыть без сохранения?')};
}


// Restore only the workshop's edited document settings on an in-page refresh.
// A cash count, password, file or invitation must never survive that refresh.
export function guardSettings(root){
  const form=()=>root.querySelector('#settings-form');
  const fields=()=>Array.from(form()?.querySelectorAll('input[name], textarea[name]')||[]);
  const edited=()=>fields().filter(field=>field.defaultValue!==field.value);
  const pending=()=>edited().length>0||Array.from(root.querySelectorAll(
    '#opening-balance-form input[name=amount],#opening-balance-form input[name=reason]'
  )).some(field=>field.value.trim());
  let leaving=false;
  window.addEventListener('remobile-session-ended',()=>{leaving=true;});
  window.addEventListener('beforeunload',event=>{
    if(!leaving&&pending()){event.preventDefault();event.returnValue=true;}
  });
  const allow=()=>!pending()||window.confirm('В настройках есть несохранённые изменения. Уйти без сохранения?');
  root.addEventListener('click',event=>{
    if(event.target.closest('.staff-logout')&&!allow()){
      event.preventDefault();
      event.stopPropagation();
    }
  },true);
  function remember(){
    const saved=edited().map(({name,value,defaultValue,dataset})=>({name,value,defaultValue,conflict:dataset.concurrent==='true'}));
    return ()=>{
      let last;
      for(const savedField of saved){
        const field=form()?.elements.namedItem(savedField.name);
        if(!field||field.value===savedField.value)continue;
        if(savedField.conflict||field.defaultValue!==savedField.defaultValue)field.dataset.concurrent='true';
        field.value=savedField.value;
        last=field;
      }
      last?.dispatchEvent(new Event('input',{bubbles:true}));
    };
  }
  function canSave(){
    const conflicts=edited().filter(field=>field.dataset.concurrent==='true');
    if(!conflicts.length)return true;
    const names=conflicts.map(field=>field.labels?.[0]?.querySelector('span')?.textContent||field.name);
    return window.confirm('Другой сотрудник изменил те же поля ('+names.join(', ')+'). Заменить его изменения вашими?');
  }
  return {allow,remember,canSave};
}
