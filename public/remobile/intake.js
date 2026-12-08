import {frame} from './forms.js';
import {clientGroups} from './views.js';
import {e,field,input,options,accountSelect,deviceField} from './ui-utils.js';
import {intakeStockSection} from './linked-stock.js';
import {deviceTypes,serviceOptions} from './device-types.js';
import {total} from './shared.js';

function section(title,body){
  return `<section class="intake-section"><h3>${title}</h3><div class="form-grid">${body}</div></section>`;
}

export function intakeFields(s,o){
  const type=o?.deviceType||'Смартфон';
  const idPrefix=o?'edit':'intake';
  const clients=o?'':`<datalist id="existing-clients">${clientGroups(s).slice(0,500).map(c=>`<option value="${e(c.name)}">${e(c.phone)}</option>`).join('')}</datalist>`;
  return `<div class="intake-compact">
    ${section('Клиент',field('Имя клиента *',input('customer',o?.customer,'text',`required maxlength="120" autocomplete="off" ${o?'':'list="existing-clients"'}`))
      +field('Телефон',input('phone',o?.phone,'tel','maxlength="80" placeholder="+7…"')))}
    ${clients}
    ${section('Устройство и неисправность',
      field('Тип устройства',`<select name="deviceType" id="${idPrefix}-device-type">${options(deviceTypes,type)}</select>`)
      +field('Тип заказа',`<select name="orderType">${options(['Платный','Гарантийный'],o?.orderType||'Платный')}</select>`)
      +field('Марка',deviceField(idPrefix+'-brand',o?.brand,'Например, Samsung',{name:'brand',label:'Марка',kind:'brand'}))
      +field('Модель',deviceField(idPrefix+'-device',o?.deviceModel||o?.device,'Например, Galaxy A54',{label:'Модель'}))
      +field('Неисправность',input('fault',o?.fault,'text','maxlength="1000" placeholder="Со слов клиента"'),true)
      +field('Что делаем',`<select name="serviceId" id="${idPrefix}-work"><option value="">Выбрать работу</option>${options(serviceOptions(type),o?.serviceId)}</select>`)
      +field('Внешний вид',input('appearance',o?.appearance??o?.condition??'Потёртости, царапины','text','maxlength="400"'))
      +field('Комплектация',input('kit',o?.kit,'text','maxlength="300"'))
      +field('Серийный номер / IMEI',input('serial',o?.serial,'text','maxlength="100"')))}
    ${o?'':intakeStockSection()}
    ${section('Цена и срок',
      field('Стоимость ремонта, ₽',input('repairTotalKopeks',o?total(o)/100:'','number','min="0" step="0.01" placeholder="0"'))
      +(o?'':field('Предоплата, ₽',input('deposit','','number','min="0" step="0.01" placeholder="0"'))+
        `<div data-deposit-account hidden>${field('Касса предоплаты',accountSelect())}</div>`)
      +field('Мастер',`<select name="master">${options([...new Set([...(o?[o.master]:[]),...s.settings.employees].filter(Boolean))],o?.master||s.settings.employees[0])}</select>`)
      +field('Крайний срок',input('dueAt',o?.dueAt?.slice(0,10),'date')))}
    <details class="intake-more"><summary>Дополнительно</summary><div class="form-grid">
      ${field('Цвет',input('color',o?.color,'text','maxlength="60"'))}
      ${field('ИНН',input('inn',o?.inn,'text','inputmode="numeric" maxlength="20"'))}
      ${field('Рекламный источник',input('advertisingSource',o?.advertisingSource,'text','maxlength="80"'))}
      ${field('Пароль устройства',input('unlockCode',o?.unlockCode,'text','maxlength="80" autocomplete="off"'))}
      ${field('Комментарий приёмщика',`<textarea name="comment" maxlength="1000" rows="2">${e(o?.comment)}</textarea>`,true)}
      <label class="check-line"><input name="urgent" type="checkbox" ${o?.urgent?'checked':''}>Срочно</label>
    </div></details>
  </div>`;
}

export function intakeForm(s){
  return frame('Принять устройство','',intakeFields(s),{form:'intake-form',submit:'Принять устройство'});
}
