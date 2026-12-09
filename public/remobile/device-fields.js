import {deviceInputValues} from './device-suggestions.js';
import {deviceTypes} from './device-types.js';
import {deviceField,field,input,options} from './ui-utils.js';

export function orderDeviceFields(order,prefix,{type=order?.deviceType||'Смартфон',appearanceDefault='Потёртости, царапины'}={}){
  const {brand,model}=deviceInputValues(order?.brand,order?.deviceModel||order?.device);
  const types=deviceTypes.includes(type)?deviceTypes:type?[...deviceTypes,type]:[['','Не указан'],...deviceTypes];
  return field('Серийный номер / IMEI',input('serial',order?.serial,'text','maxlength="100"'))
    +field('Тип устройства',`<select name="deviceType" id="${prefix}-device-type">${options(types,type)}</select>`)
    +field('Марка',deviceField(prefix+'-brand',brand,'Например, Samsung',{name:'brand',label:'Марка',kind:'brand'}))
    +field('Модель',deviceField(prefix+'-device',model,'Например, Galaxy A54',{label:'Модель'}))
    +field('Цвет',input('color',order?.color,'text','maxlength="60"'))
    +field('Комплектация',input('kit',order?.kit,'text','maxlength="300"'))
    +field('Внешний вид',input('appearance',order?.appearance??order?.condition??appearanceDefault,'text','maxlength="400"'))
    +field('Неисправность',input('fault',order?.fault,'text','maxlength="1000" placeholder="Со слов клиента"'));
}
