import {e,field,input,options,icon,date} from './ui-utils.js';
import {rub} from './shared.js';
const accounts={cash:'Наличные',bank:'Расчётный счёт / карта'};
export function backupLink(mode='real',primary=true){
  if(!['real','demo'].includes(mode))throw new Error('Неизвестная база.');
  return `<button type="button" class="btn${primary?' primary':''}" data-action="download-backup">${icon('export')}Скачать копию данных (JSON)</button>`;
}
export function launchSection(s,mode='real'){
  const saved=s.openingBalances||{},pending=Object.keys(accounts).filter(key=>!Object.hasOwn(saved,key));
  const applied=Object.entries(accounts).filter(([key])=>Object.hasOwn(saved,key)).map(([key,label])=>
    `<div class="summary-row"><span>${e(label)}<small class="cell-sub">Сохранён ${date(saved[key].at,true,true)}</small></span><strong>${rub(saved[key].amount)}</strong></div>`).join('');
  return `<section class="settings-layout settings-section"><h2>Начальные остатки касс</h2>
    <p class="settings-note">Укажите сумму на момент перехода в Remobile. История LiveSklad не меняет остаток. Последующие операции учитываются отдельно.</p>
    ${applied}
    ${pending.length?`<form id="opening-balance-form"><div class="form-grid">
      ${field('Касса',`<select name="account" required>${options([['','Выберите кассу'],...pending.map(key=>[key,accounts[key]])],'')}</select>`)}
      ${field('Начальный остаток, ₽',input('amount','','number','required min="0" max="100000000" step="0.01" placeholder="Введите сумму"'))}
      ${field('Примечание',input('reason','','text','maxlength="300" placeholder="Например, остаток на дату перехода"'),true)}
      </div>
      <p class="settings-note">Остаток можно внести только один раз для каждой кассы, в том числе нулевой.</p>
      <div class="form-error" role="alert"></div><button class="btn primary" type="submit">Сохранить начальный остаток</button>
    </form>`:'<p class="settings-note">Начальные остатки обеих касс сохранены.</p>'}
    </section>
    <section class="settings-layout settings-aside"><h2>Резервная копия</h2>
      <p>${mode==='real'?'Включает рабочие заказы, склад, кассы и все сохранённые исходные записи импорта LiveSklad.':'Включает только учебную базу.'}</p>
      <p class="settings-note">Файл содержит данные клиентов. Учётные записи и права сотрудников сохраняются только в серверной копии SQLite.</p>
      ${backupLink(mode,!pending.length)}
    </section>`;
}
