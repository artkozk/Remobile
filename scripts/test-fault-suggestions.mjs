import assert from 'node:assert/strict';
import {deviceCatalog} from '../public/remobile/device-catalog.js';
import {deviceTypes} from '../public/remobile/device-types.js';
import {faultSuggestions as suggest} from '../public/remobile/fault-suggestions.js';

const defaults={
  'Смартфон':'Разбит экран','Телефон':'Разбит экран','Планшет':'Не работает стилус',
  'Ноутбук':'Не работает клавиатура','ПК':'Не видит накопитель',
  'Геймпад':'Дрифт левого стика','Игровая приставка':'Не читает диски',
  'Колонка':'Хрипит динамик','Наушники':'Не работает один наушник',
  'Телевизор':'Нет изображения по HDMI','Часы':'Не подключается по Bluetooth',
  'Другое':'Не включается',
};
for(const type of new Set([...deviceTypes,...deviceCatalog.map(row=>row.type),...Object.keys(defaults)])){
  const first=suggest(type),full=suggest(type,'',200);
  assert.equal(first.length,12,type);
  assert.deepEqual(suggest(type,'  '),first);
  assert.deepEqual(first,full.slice(0,12));
  assert.ok(first.includes(defaults[type]),type);
  assert.ok(full.includes('Не включается'),type);
  assert.ok(full.includes('Попала жидкость'),type);
  assert.equal(full.length,new Set(full).size,type);
  for(const label of full){
    assert.ok(label.length<=50&&!/[<>₽\r\n]|замен|ремонт|диагноз/iu.test(label),label);
    assert.equal(suggest(type,label)[0],label,type+' → '+label);
  }
  assert.deepEqual(suggest(type,'Необычная жалоба со слов клиента'),[]);
}

// A code for one button or stick must never suggest the opposite side.
const pad='Геймпад',consoleType='Игровая приставка',phone='Смартфон';
const drift=['Дрифт левого стика','Дрифт правого стика'];
for(const name of ['Джойстик','Контроллер Xbox','DualSense PS5','DualShock 4','Joy-Con','гейм-пад']){
  assert.deepEqual(suggest(name),suggest(pad),name);
}
for(const query of ['дрейф','дрифт','дрифтит','стик','ВЕДЁТ СТИК','LHban','drift','грибок','стик уводит','дрейф стиков','тянет влево']){
  assert.deepEqual(suggest(pad,query,2),drift,query);
}
assert.deepEqual(suggest(pad,'дрифт правого'),[drift[1]]);
assert.deepEqual(suggest(pad,'левый тянет'),[drift[0]]);
assert.deepEqual(suggest(pad,'дрифт левого стика'),[drift[0]]);
assert.deepEqual(suggest(pad,'курки'),['Не работает левый курок','Не работает правый курок']);
for(const [query,side,part] of [
  ['L2','левый','курок'],['RT','правый','курок'],['р2','правый','курок'],['LT','левый','курок'],
  ['залипает R2','правый','курок'],['левый триггер','левый','курок'],['L3','левый','стик'],
  ['R3','правый','стик'],['L1','левый','бампер'],['RB','правый','бампер'],
]){
  const result=suggest(pad,query);
  assert.ok(result.length&&result.every(label=>label.includes(side+' '+part)),query);
}
assert.equal(suggest(pad,'R2')[0],'Не работает правый курок');
assert.equal(suggest(pad,'залипает R2')[0],'Залипает правый курок');
assert.deepEqual(suggest(pad,'R4'),[]);
assert.deepEqual(suggest(pad,'дрифт курка'),[]);
assert.equal(suggest(pad,'крестовина')[0],'Не работает крестовина');
assert.equal(suggest(pad,'не работает кнопка')[0],'Не работает кнопка');
assert.equal(suggest(pad,'залипает кнопка')[0],'Залипают кнопки');
assert.equal(suggest(pad,'бт')[0],'Не подключается по Bluetooth');
assert.equal(suggest(pad,'вибро')[0],'Нет вибрации');

for(const name of ['Игровая консоль','PlayStation 5','Xbox','Nintendo Switch']){
  assert.deepEqual(suggest(name),suggest(consoleType));
}
for(const query of ['диск','привод','не видит диск'])assert.equal(suggest(consoleType,query)[0],'Не читает диски');
for(const query of ['HDMI','хдми','рвьш'])assert.deepEqual(suggest(consoleType,query),['Нет изображения по HDMI']);
assert.equal(suggest(consoleType,'джойстик')[0],'Не подключается геймпад');
assert.equal(suggest('ПК','диск')[0],'Не видит накопитель');
assert.deepEqual(suggest('Компьютер'),suggest('ПК'));
assert.deepEqual(suggest('ПК','зарядка'),[]);
assert.equal(suggest('Ноутбук','клава')[0],'Не работает клавиатура');
assert.equal(suggest('Наушники','кейс')[0],'Не заряжается кейс');
assert.equal(suggest('Колонка','блютуз')[0],'Не подключается по Bluetooth');
assert.equal(suggest('Планшет','pencil')[0],'Не работает стилус');
assert.equal(suggest('Телефон','разъём')[0],suggest(phone,'разъем')[0]);
for(const [query,expected] of [
  ['дисплей','Разбит экран'],['  ТАЧ ','Не работает сенсор'],['акб','Быстро разряжается'],
  ['не держит заряд','Быстро разряжается'],['н/в','Не включается'],['н/з','Не заряжается'],
  ['н/р микрофон','Не работает микрофон'],['yt pfh','Не заряжается'],['камреа','Не работает камера'],
  ['вода','Попала жидкость'],['вай фай','Не подключается к Wi-Fi'],['симка','Не видит SIM-карту'],
])assert.equal(suggest(phone,query)[0],expected,query);
for(const [type,query] of [[phone,'дрифт'],[phone,'дисковод'],[pad,'разбит экран'],['Колонка','сенсор'],[consoleType,'курки']]){
  assert.deepEqual(suggest(type,query),[],type+' → '+query);
}

// The common defaults are short. Unknown imports can still find a specific
// request without reading a prior order or mutating the next call's result.
for(const type of [undefined,null,'Другое','Старинное устройство','__proto__']){
  assert.deepEqual(suggest(type),suggest('Другое'));
  assert.deepEqual(suggest(type,'дрифт'),drift);
  assert.equal(suggest(type,'клава')[0],'Не работает клавиатура');
  assert.deepEqual(suggest(type,'<script>произвольная строка</script>'),[]);
  assert.deepEqual(suggest(type,','),[]);
}
assert.deepEqual(suggest(pad,'',1),[drift[0]]);
assert.deepEqual(suggest(pad,'стик',0),[]);
assert.deepEqual(suggest(pad,'стик',-1),[]);
assert.deepEqual(suggest(pad,'стик',NaN),[]);
suggest(pad).pop();
assert.equal(suggest(pad).length,12);
console.log('Fault suggestions passed for device types, import aliases, controls, layouts, ordering and free text.');
