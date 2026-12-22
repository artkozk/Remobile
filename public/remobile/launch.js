import {e,field,input,options,icon,date} from './ui-utils.js';
import {rub} from './shared.js';
const accounts={cash:'Наличные',bank:'Расчётный счёт / карта'};
export function backupLink(mode='real',primary=true){
  if(!['real','demo'].includes(mode))throw new Error('Неизвестная база.');
  return `<button type="button" class="btn${primary?' primary':''}" data-action="download-backup">${icon('export')}Скачать копию данных (JSON)</button>`;
}
// Keep the preview tied to the same workspace snapshot as the rendered form.
// The archive is a different ledger. Do not mix in legacy order prepayments.
function movementAttributes(s,pending){
  return pending.map(account=>{
    let incoming=0,outgoing=0;
    for(const entry of s.transactions||[]){
      if(entry.account!==account||entry.legacy||entry.kind==='opening')continue;
      if(!Number.isSafeInteger(entry.amount)||entry.amount<0||!['in','out'].includes(entry.direction))return '';
      if(entry.direction==='in')incoming+=entry.amount;
      else outgoing+=entry.amount;
    }
    return `data-${account}-in="${incoming}" data-${account}-out="${outgoing}"`;
  }).join(' ');
}

function countedKopeks(value){
  const parts=/^(\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.](\d{1,2}))?$/.exec(value.trim());
  if(!parts)return null;
  const kopeks=Number(parts[1].replace(/\s/g,'')+(parts[2]||'').padEnd(2,'0'));
  return Number.isSafeInteger(kopeks)?kopeks:null;
}

export function updateOpeningPreview(form){
  const account=form.elements.namedItem('account').value;
  const input=form.elements.namedItem('amount');
  if(form.dataset.countedAccount&&form.dataset.countedAccount!==account)input.value='';
  form.dataset.countedAccount=account;
  const currentAmount=countedKopeks(input.value);
  const selected=Object.hasOwn(accounts,account),incoming=Number(form.dataset[account+'In']),outgoing=Number(form.dataset[account+'Out']);
  const complete=selected&&Number.isSafeInteger(incoming)&&Number.isSafeInteger(outgoing);
  const amount=complete&&currentAmount!==null?currentAmount-(incoming-outgoing):null;
  let error='';
  if(selected&&!complete)error='Проверьте движения кассы. Расчёт недоступен.';
  else if(input.value&&currentAmount===null)error='Укажите сумму в рублях без знака, не больше двух цифр после запятой.';
  else if(amount!==null&&amount<0)error='Начальный остаток получился отрицательным. Проверьте сумму, кассу и операции.';
  else if(amount>10000000000)error='Начальный остаток превышает 100 000 000 ₽. Сверьте сумму и операции.';
  const preview=form.querySelector('[data-opening-preview]');
  preview.hidden=!complete;
  for(const [key,value] of Object.entries({actual:currentAmount,in:incoming,out:outgoing,result:amount})){
    preview.querySelector('[data-opening-'+key+']').textContent=Number.isSafeInteger(value)?rub(value):'—';
  }
  form.querySelector('.form-error').textContent=error;
  input.setAttribute('aria-invalid',String(Boolean(error)));
  const ready=!error&&amount!==null;
  const submit=form.querySelector('[type=submit]');
  submit.disabled=!ready||submit.hasAttribute('aria-busy');
  form.dataset.reviewed=ready?[account,currentAmount,amount].join('/'):'';
  return ready?{account,currentAmount,amount,reason:form.elements.namedItem('reason').value}:null;
}

export function openingPayload(form){
  const reviewed=form.dataset.reviewed;
  const payload=updateOpeningPreview(form);
  // An autofill or a programmatic edit may have skipped the input event.
  if(payload&&reviewed!==form.dataset.reviewed){
    form.querySelector('.form-error').textContent='Расчёт изменился. Проверьте суммы перед сохранением.';
    return null;
  }
  return payload;
}

export function launchSection(s,mode='real'){
  const saved=s.openingBalances||{},pending=Object.keys(accounts).filter(key=>!Object.hasOwn(saved,key));
  const applied=Object.entries(accounts).filter(([key])=>Object.hasOwn(saved,key)).map(([key,label])=>
    `<div class="summary-row"><span>${e(label)}<small class="cell-sub">Сохранён ${date(saved[key].at,true,true)}${Number.isSafeInteger(saved[key].currentAmount)?' · При сверке '+rub(saved[key].currentAmount):''}</small></span><strong>${rub(saved[key].amount)}</strong></div>`).join('');
  return `<section class="settings-layout settings-section"><h2>Начальные остатки касс</h2>
    ${pending.length?'<p class="settings-note">Пересчитайте наличные или сверьте счёт с выпиской. Введите текущую сумму. Remobile рассчитает начальный остаток по всем операциям выбранной кассы.</p>':''}
    ${applied}
    ${pending.length?`<form id="opening-balance-form" ${movementAttributes(s,pending)}><div class="form-grid">
      ${field('Касса',`<select name="account" required>${options([['','Выберите кассу'],...pending.map(key=>[key,accounts[key]])],'')}</select>`)}
      ${field('Фактический остаток сейчас, ₽',input('amount','','text','required inputmode="decimal" autocomplete="off" placeholder="Введите сумму" aria-describedby="opening-error"'))}
      ${field('Примечание',input('reason','','text','maxlength="300" placeholder="Необязательно"'),true)}
      </div>
      <div data-opening-preview role="status" aria-atomic="true" hidden>
        <dl>
          <div><dt>Фактическая сумма</dt><dd data-opening-actual>—</dd></div>
          <div><dt>− Поступления</dt><dd data-opening-in>—</dd></div>
          <div><dt>+ Выбытия</dt><dd data-opening-out>—</dd></div>
          <div><dt>Начальный остаток</dt><dd data-opening-result>—</dd></div>
        </dl>
        <p class="settings-note">Переводы и сторно учтены. Архив Лайвсклада в расчёт не входит.</p>
      </div>
      <p class="settings-note">Остаток сохраняется один раз для каждой кассы, в том числе нулевой.</p>
      <div id="opening-error" class="form-error" role="alert"></div><button class="btn primary" type="submit" disabled>Сохранить начальный остаток</button>
    </form>`:'<p class="settings-note">Начальные остатки обеих касс сохранены.</p>'}
    </section>
    <section class="settings-layout settings-aside"><h2>Резервная копия</h2>
      <p>${mode==='real'?'Включает рабочие заказы, склад, кассы и все сохранённые исходные записи импорта LiveSklad.':'Включает только учебную базу.'}</p>
      <p class="settings-note">Файл содержит данные клиентов. Учётные записи и права сотрудников сохраняются только в серверной копии SQLite.</p>
      ${backupLink(mode,!pending.length)}
    </section>`;
}
