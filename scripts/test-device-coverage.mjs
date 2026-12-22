// Offline inventory of the exact source rows. Does not read customer data.
import assert from 'node:assert/strict';
import android from '../public/remobile/model-codes.android.json' with {type:'json'};
import {appleCodes} from '../public/remobile/model-codes.apple.js';
import {pixelCodes} from '../public/remobile/model-codes.pixel.js';
import {deviceCatalog} from '../public/remobile/device-catalog.js';
import {serviceDevices} from '../public/remobile/service-devices.js';
import {describeDevice} from '../public/remobile/device-types.js';
import {identifyDevice,deviceInputValues,modelChoices} from '../public/remobile/device-suggestions.js';
import {findModelCodes,loadModelCodes} from '../public/remobile/model-codes.js';

const indexed=await loadModelCodes();
let spellings=0;
for(const {brand,type,model,aliases} of serviceDevices){
  const contextual=identifyDevice(model,brand,type);
  assert.deepEqual([contextual?.brand,contextual?.type,contextual?.model],[brand,type,model],model);
  for(const name of [describeDevice(brand,model),...aliases]){
    const item=identifyDevice(name);
    assert.deepEqual([item?.brand,item?.type,item?.model],[brand,type,model],name);
    spellings++;
  }
}

for(const query of ['PС4','ПC4','ПS4','зЫ4','пс-4','PS4','ПС4']){
  assert.equal(identifyDevice(query)?.label,'Sony PlayStation 4',query);
}
for(const [query,suffix] of [
  ['см-A525F','(SM-A525F)'],['SM-Х710','(SM-X710)'],['ыь-ф525а','(SM-A525F)'],
  ['iPhone 13 Pro Max 512 GB','Pro Max 512 GB'],['PS4 Pro 1 TB','Pro 1 TB'],
]){
  assert.ok(identifyDevice(query)?.model.endsWith(suffix),query);
}
for(const name of ['Неизвестный терминал ZX-77','Модель EU (ревизия 2)','PS4 Rev B · 1 ТБ']){
  assert.equal(deviceInputValues('',name).model,name);
}

const legacy=[],unresolved=[];
for(const {brand,models} of deviceCatalog){
  for(const model of models){
    const name=describeDevice(brand,model);
    legacy.push(name);
    // Historical rows include arbitrary descriptions and inverted names.
    // Count exact recognition separately from merely offering a suggestion.
    if(!identifyDevice(name))unresolved.push(name);
  }
}
const review=new Set(['Ноутбук MSI','Spark Tecno']);
for(const [spelling,label] of [
  ['BV9300 Blackview','Blackview BV9300'],['S21 FE Samsung','Samsung S21 FE'],
  ['Huawei P Smart (2021)','Huawei P Smart (2021)'],['Xiaomi Redmi 12C (22126RN91Y)','Xiaomi Redmi 12C (22126RN91Y)'],
])assert.equal(identifyDevice(spelling)?.label,label);
assert.equal(identifyDevice('Xiaomi Redmi 12C (99999X)'),null);
assert.equal(identifyDevice('Huawei P Smart (2099)'),null);
assert.deepEqual(unresolved.filter(name=>!review.has(name)),[],'New unresolved catalog rows need review');

const key=code=>code.toLowerCase().replace(/[-‐‑–—.\s_]/gu,'');
const rows=[...appleCodes,...pixelCodes,...android];
const checked=new Map();
for(const code of new Set(rows.map(row=>row[0]))){
  const found=findModelCodes(code);
  assert.ok(found.exact,code);
  const {exact,items}=modelChoices(code);
  assert.ok(exact&&items.length,code);
  for(const candidate of found.items){
    assert.ok(items.some(item=>item.code===candidate.code&&item.label===candidate.label),code);
  }
  const item=identifyDevice(code);
  if(items.length>1){
    assert.equal(item,null,code);
    checked.set(key(code),items.some(row=>!row.code)?'competing':'several');
  }else{
    assert.equal(item?.code,found.items[0].code,code);
    assert.ok(deviceInputValues(item.brand,item.model,item.type).device.includes('('+item.code+')'),code);
    checked.set(key(code),'unique');
  }
}
assert.equal(checked.size,indexed);
const codesOf=type=>[...checked].filter(([,kind])=>kind===type).map(([code])=>code);
assert.ok(codesOf('competing').includes('a14'));
console.log({serviceModels:serviceDevices.length,spellings,legacy:legacy.length,
  recognized:legacy.length-unresolved.length,unresolved,codeRows:rows.length,indexed,
  unique:codesOf('unique').length,several:codesOf('several').length,competing:codesOf('competing')});
