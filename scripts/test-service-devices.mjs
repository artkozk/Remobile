import assert from 'node:assert/strict';
import {serviceBrands,serviceDevices} from '../public/remobile/service-devices.js';
import {describeDevice,deviceTypes,serviceOptions} from '../public/remobile/device-types.js';
import {findModelCodes,loadModelCodes} from '../public/remobile/model-codes.js';

// Check the catalog's own keys, independent of fuzzy matching and order history.
const key=value=>value.toLowerCase().replace(/[-\s]/gu,'');
const names=new Map(),types=new Map(),brandNames=new Map();
for(const {type,brand,aliases} of serviceBrands){
  assert.ok(deviceTypes.includes(type)&&type!=='Смартфон',type);
  const pair=type+' / '+brand;
  assert.ok(!types.has(pair),'Повтор марки в типе '+pair);
  types.set(pair,0);
  assert.ok(Array.isArray(aliases)&&aliases.length,pair);
  const spellings=new Set();
  for(const name of [brand,...aliases]){
    assert.ok(name&&name===name.trim(),pair);
    const id=key(name);
    assert.ok(!spellings.has(id),'Повтор написания марки '+name);
    spellings.add(id);
    if(brandNames.has(id))assert.equal(brandNames.get(id),brand,'Разные марки по ключу '+name);
    brandNames.set(id,brand);
  }
}

for(const device of serviceDevices){
  const {type,brand,model,aliases}=device;
  const pair=type+' / '+brand;
  assert.ok(types.has(pair),'Не задана марка '+pair);
  types.set(pair,types.get(pair)+1);
  const label=describeDevice(brand,model);
  assert.ok(!label.toLowerCase().startsWith((brand+' '+brand+' ').toLowerCase()),label);
  assert.ok(Array.isArray(aliases)&&aliases.some(name=>/[а-я]/iu.test(name)),label);
  const forms=new Set([model,label]);
  for(const name of [...forms,...aliases]){
    assert.ok(name&&name===name.trim(),label);
    const id=key(name);
    assert.ok(!brandNames.has(id),'Марка выдана за модель '+name);
    assert.ok(!names.has(id),'Повтор модели или синонима '+name);
    names.set(id,device);
  }
}
for(const [pair,count] of types)assert.ok(count,'Нет моделей '+pair);
for(const type of deviceTypes.filter(type=>type!=='Смартфон')){
  assert.ok(serviceDevices.some(device=>device.type===type),type);
}

for(const query of ['PS','пс','сони','PlayStation','плойка']){
  assert.equal(brandNames.get(key(query)),'Sony');
  assert.ok(!names.has(key(query)),query);
  for(const type of ['Игровая приставка','Геймпад']){
    assert.ok(serviceBrands.some(row=>row.type===type&&row.brand==='Sony'&&row.aliases.includes(key(query))),query);
  }
}
for(const query of ['ps pro','пс про','Slim','геймпад','приставка','DS','PS6','пс4 1 ТБ','DualShock']){
  assert.ok(!names.has(key(query)),'Недостаточно данных или потеряно уточнение '+query);
}

for(const [type,brand,model,...queries] of [
  ['Игровая приставка','Sony','PlayStation 4','PS4','пс 4','ПС-4','Sony PlayStation 4','плойка 4'],
  ['Игровая приставка','Sony','PlayStation 4 Slim','PS4 Slim','пс4 слим','плейстейшен 4 слим'],
  ['Игровая приставка','Sony','PlayStation 4 Pro','PS4 Pro','PS Pro 4','пс про 4','пс4 про'],
  ['Игровая приставка','Sony','PlayStation 5','PS5','пс5'],
  ['Игровая приставка','Sony','PlayStation 5 Pro','PS5 Pro','PS Pro 5','пс5 про'],
  ['Геймпад','Sony','DualShock 4','DS4','дс 4','DualShock 4','дуал шок 4','геймпад пс4','джойстик PS4'],
  ['Геймпад','Sony','DualSense','DualSense','дуалсенс','геймпад PS5','DS5'],
  ['Геймпад','Sony','DualSense Edge','DualSense Edge','дуалсенс эдж'],
  ['Игровая приставка','Xbox','Series S','Xbox Series S','иксбокс сериес эс'],
  ['Игровая приставка','Xbox','Series X','Xbox Series X','иксбокс сериес икс'],
  ['Геймпад','Xbox','Wireless Controller','геймпад Xbox','Xbox Controller'],
  ['Игровая приставка','Nintendo','Switch','Nintendo Switch','нинтендо свитч'],
  ['Игровая приставка','Nintendo','Switch OLED','свитч олед'],
  ['Геймпад','Nintendo','Joy-Con','джойкон','Nintendo Joy-Con'],
  ['Геймпад','Nintendo','Switch Pro Controller','Nintendo Switch Pro Controller'],
  ['Игровая приставка','Valve','Steam Deck','стим дек'],
  ['Ноутбук','Apple','MacBook Air','макбук эйр'],
  ['Ноутбук','Lenovo','Legion 5','легион 5'],
  ['Планшет','Samsung','Galaxy Tab A9','галакси таб а9'],
  ['Планшет','Apple','iPad Pro','айпад про'],
  ['Колонка','Яндекс','Станция Мини 3','алиса мини 3'],
  ['Колонка','JBL','Charge 5','чардж 5'],
  ['Другое','Apple','AirPods Pro','эйрподс про'],
]){
  for(const query of queries){
    const item=names.get(key(query));
    assert.ok(item,query);
    assert.deepEqual([item.type,item.brand,item.model],[type,brand,model],query);
  }
}
assert.ok(serviceOptions(names.get('ds4').type).some(([work])=>work==='joystick'));
assert.ok(!serviceOptions(names.get('ps4').type).some(([work])=>work==='joystick'));

// The lazy tables must not turn these short game-device aliases into phones.
assert.ok(await loadModelCodes()>10000);
for(const query of ['PS4','пс4','PS5','PS4 Slim','DS4','DS5','DualSense','Nintendo Switch']){
  assert.ok(!findModelCodes(query).exact,'Совпадение с кодом или моделью телефона '+query);
}
console.log('Проверено моделей',serviceDevices.length,'сочетаний типа и марки',types.size,'ключей моделей',names.size);
