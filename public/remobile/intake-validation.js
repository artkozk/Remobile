// Preserve native constraints and put an actionable error next to the exact input.
export function installIntakeValidation(drawer){
  const intake=field=>field.form?.matches('#intake-form,#edit-order-form');
  function clear(field){
    if(!intake(field))return;
    if(field.name==='customer')field.setCustomValidity('');
    if(!field.matches('[aria-invalid=true]'))return;
    field.removeAttribute('aria-invalid');
    const id=field.getAttribute('aria-describedby');
    if(id?.startsWith('intake-error-')){
      document.getElementById(id)?.remove();
      field.removeAttribute('aria-describedby');
    }
  }
  drawer.addEventListener('input',event=>{
    const field=event.target;
    clear(field);
    if(intake(field)&&field.name==='dueAt')showIntakeDate(field);
  });
  drawer.addEventListener('invalid',event=>{
    const field=event.target;
    if(!intake(field))return;
    const label=field.closest('.field');if(!label)return;
    const id='intake-error-'+field.name;
    let message=label.querySelector('.field-error');
    if(!message){
      message=document.createElement('small');message.className='field-error';message.id=id;message.role='alert';
      label.append(message);
    }
    message.textContent=field.name==='customer'?'Укажите имя клиента':field.type==='number'?'Введите сумму от нуля с точностью до копейки':field.validationMessage;
    field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',id);
    event.preventDefault();
    if(field.form.querySelector(':invalid')===field){
      const section=field.closest('details');if(section)section.open=true;
      field.focus({preventScroll:true});label.scrollIntoView({block:'center'});
    }
  },true);
}
export function showIntakeDate(field){
  if(!field)return;
  const hint=field.closest('label')?.querySelector('.intake-date-hint');
  if(!hint)return;
  const date=field.valueAsDate;
  field.classList.toggle('date-blank',!date&&!field.validity.badInput);
  // The date picker uses OS conventions. Echo the exact calendar date in Russian.
  hint.textContent=date?new Intl.DateTimeFormat('ru-RU',{dateStyle:'long',timeZone:'UTC'}).format(date):'';
}

export function intakeReady(form){
  const name=form.elements.namedItem('customer');
  if(name?.required&&!name.value.trim())name.setCustomValidity('Укажите имя клиента');
  return form.reportValidity();
}
