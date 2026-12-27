import {deviceInputValues} from './device-suggestions.js';
import {deviceTypes} from './device-types.js';
import {deviceExamples} from './service-lookup.js';
import {deviceField,e,field,input,options} from './ui-utils.js';

export function intakeLookup(prefix,name,label,value,attributes){
  const id=prefix+'-'+name;
  const contact=name==='customer'||name==='phone';
  const action=name==='phone'?'Найти клиента по телефону':name==='customer'?'Выбрать клиента':'Выбрать из списка · '+label;
  const control=input(name,value,name==='phone'?'tel':'text','id="'+id+'" data-intake-list role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" '+attributes);
  return `<div class="field"><span><label for="${id}">${e(label)}</label></span>
    <span class="source-entry">${control}<button type="button" tabindex="-1" aria-haspopup="listbox" aria-expanded="false"
      data-intake-open="${name}" aria-label="${e(action)}" title="${e(action)}" ${contact?'hidden':''}>
      <span class="choice-chevron" aria-hidden="true"></span>
    </button></span></div>`;
}

export function orderDeviceFields(order,prefix,{type=order?.deviceType||'Смартфон',appearanceDefault=''}={}){
  const {brand,model}=deviceInputValues(order?.brand,order?.deviceModel||order?.device,type);
  const examples=deviceExamples(type);
  const types=deviceTypes.includes(type)?deviceTypes:type?[...deviceTypes,type]:[['','Не указан'],...deviceTypes];
  const saved=order?.id?' data-device-order="'+e(order.id)+'"':'';
  return field('Серийный номер / IMEI',input('serial',order?.serial,'text','maxlength="100"'))
    +field('Тип устройства',`<select name="deviceType" id="${prefix}-device-type"${saved}>${options(types,type)}</select>`)
    +field('Марка',deviceField(prefix+'-brand',brand,examples[0],{name:'brand',label:'Марка',kind:'brand'}))
    +field('Модель',deviceField(prefix+'-device',model,examples[1],{label:'Модель'}))
    +intakeLookup(prefix,'color','Цвет',order?.color,'maxlength="60" placeholder="Выберите или введите"')
    +intakeLookup(prefix,'advertisingSource','Рекламный источник',order?.advertisingSource,'maxlength="80" placeholder="Выберите или введите"')
    +intakeLookup(prefix,'appearance','Внешний вид',order?.appearance??order?.condition??appearanceDefault,'maxlength="400" placeholder="Например, скол на рамке"')
    +intakeLookup(prefix,'fault','Неисправность',order?.fault,'maxlength="1000" placeholder="Со слов клиента"');
}
