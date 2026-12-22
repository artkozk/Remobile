import {deviceInputValues} from './device-suggestions.js';
import {deviceTypes} from './device-types.js';
import {deviceField,field,input,options} from './ui-utils.js';

export function intakeLookup(name,value,attributes){
  return input(name,value,'text',`data-intake-list role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" ${attributes}`);
}

function advertisingSourceField(current=''){
  return field('Рекламный источник',`<span class="source-entry">${intakeLookup('advertisingSource',current,
    'maxlength="80" placeholder="Выберите или введите"')}<span class="choice-chevron" aria-hidden="true"></span></span>`);
}

export function orderDeviceFields(order,prefix,{type=order?.deviceType||'Смартфон',appearanceDefault=''}={}){
  const {brand,model}=deviceInputValues(order?.brand,order?.deviceModel||order?.device);
  const types=deviceTypes.includes(type)?deviceTypes:type?[...deviceTypes,type]:[['','Не указан'],...deviceTypes];
  return field('Тип устройства',`<select name="deviceType" id="${prefix}-device-type">${options(types,type)}</select>`)
    +field('Серийный номер / IMEI',input('serial',order?.serial,'text','maxlength="100"'))
    +field('Марка',deviceField(prefix+'-brand',brand,'Например, Samsung',{name:'brand',label:'Марка',kind:'brand'}))
    +field('Модель',deviceField(prefix+'-device',model,'Galaxy A52 или SM-A525F',{label:'Модель'}))
    +field('Неисправность',input('fault',order?.fault,'text','maxlength="1000" placeholder="Со слов клиента"'))
    +field('Внешний вид',input('appearance',order?.appearance??order?.condition??appearanceDefault,'text','maxlength="400" placeholder="Например, скол на рамке"'))
    +field('Цвет',input('color',order?.color,'text','maxlength="60"'))
    +advertisingSourceField(order?.advertisingSource);
}
