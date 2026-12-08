import {SERVICE_TYPES} from './shared.js';
import {frame} from './forms.js';
import {clientGroups} from './views.js';
import {e,field,input,options,accountSelect,deviceField} from './ui-utils.js';
import {intakeStockSection} from './linked-stock.js';

export function intakeForm(s){
  return frame('Приём устройства','Новый заказ',`<div class="intake-compact"><div class="form-grid">
    ${field('Имя клиента *',input('customer','','text','required maxlength="120" list="existing-clients" autocomplete="off" placeholder="Имя или существующий клиент"'))}
    ${field('Телефон',input('phone','','tel','maxlength="40" placeholder="+7…"'))}
    ${field('Устройство',deviceField('intake-device','','Модель одной строкой, например iPhone 13'),true)}
    ${field('Неисправность',input('fault','','text','maxlength="1000" placeholder="Со слов клиента"'),true)}
    ${field('Что меняем',`<select name="serviceId"><option value="">Определим после диагностики</option>${options(Object.entries(SERVICE_TYPES),'')}</select>`)}
    ${field('Стоимость ремонта целиком, ₽',input('repairTotalKopeks','','number','min="0" step="0.01" placeholder="Пока не согласована"'))}
    ${field('Мастер',`<select name="master">${options(s.settings.employees,s.settings.employees[0])}</select>`)}
    <label class="check-line"><input name="urgent" type="checkbox">Срочно</label>
  </div><datalist id="existing-clients">${clientGroups(s).map(c=>`<option value="${e(c.name)}">${e(c.phone)}</option>`).join('')}</datalist>
  <details class="intake-more"><summary>Предоплата, IMEI и дополнительные сведения</summary><div class="form-grid">
    ${field('Предоплата, ₽',input('deposit','0','number','min="0" step="0.01"'))}${field('Касса',accountSelect())}
    ${field('IMEI / серийный номер',input('serial','','text','maxlength="100"'))}${field('Срок готовности',input('dueAt','','date'))}
    ${field('Комплект и внешний вид','<textarea name="condition" maxlength="1000" rows="2" placeholder="Укажите особенности, если они есть"></textarea>',true)}
  </div></details>${intakeStockSection()}<p class="intake-hint">Если оставить запчасть на потом, после приёма можно открыть подбор из карточки ремонта.</p></div>`,{form:'intake-form',submit:'Принять устройство'});
}
