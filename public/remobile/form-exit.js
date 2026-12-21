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
  window.addEventListener('beforeunload',event=>{
    if(changed()){event.preventDefault();event.returnValue=true;}
  });
  return {reset,allow:()=>!changed()||window.confirm('В форме есть несохранённые изменения. Закрыть без сохранения?')};
}
