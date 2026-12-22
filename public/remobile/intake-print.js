import {icon} from './ui-utils.js';

// Only a copy count is persistent. No device, order or customer information.
const storageKey=operator=>'remobile.intake.copies.'+operator;
function savedCopies(operator){
  try{
    const value=localStorage.getItem(storageKey(operator));
    return value==='1'||value==='2'?Number(value):0;
  }catch{return 0;}
}
export function intakePrintMenu(operator){
  const count=savedCopies(operator);
  return `<details class="intake-print"><summary class="btn">${icon('print')}<span>Печать (<span data-copy-count>${count}</span>)</span></summary>
    <fieldset><legend>После создания заказа</legend>
      ${['Без печати','Квитанция о приёме','Квитанция в двух экземплярах'].map((label,i)=>
        `<label><input type="radio" name="intake-copies" value="${i}" ${count===i?'checked':''}>${label}</label>`).join('')}
    </fieldset></details>`;
}
export function intakeCopies(drawer){
  return Number(drawer.querySelector('.intake-print input:checked')?.value)||0;
}
export function bindIntakePrint(footer,operator){
  const menu=footer.querySelector('.intake-print');
  footer.append(menu);
  menu.addEventListener('change',()=>{
    const copies=intakeCopies(footer);
    menu.querySelector('[data-copy-count]').textContent=copies;
    try{localStorage.setItem(storageKey(operator),String(copies));}catch{/* Setting still applies to this intake. */}
  });
}
