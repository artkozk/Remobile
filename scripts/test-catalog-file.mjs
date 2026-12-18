import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {importForm} from '../public/remobile/forms.js';
import {partsView} from '../public/remobile/views.js';
import {modelCatalog} from '../public/remobile/repair-flow.js';

// Use the actual form's template, including UTF-8 BOM, semicolons and CRLF.
const header=load(importForm())('#catalog-csv').attr('placeholder');
assert.equal(header,'supplier;sku;name;model;quality;price;stock;updated_at;price_scope');
const file=rows=>'\uFEFF'+[header,...rows].join('\r\n')+'\r\n';
const now='2026-12-18T12:00:00.000Z';
const apply=(state,csv)=>executeCommand(state,{type:'catalog.import',payload:{csv}},'Учебный мастер',now).state;
const first='Тестовый прайс;00017;"Кнопка; громкость";iPhone 12|iPhone 13;Копия;1250,45;3;2026-12-15;Розница';
const unavailable='Тестовый прайс;00018;Крепление камеры;iPhone 13;;950;0;2026-12-15;Розница';
const unassigned='Тестовый прайс;КР-019;Корпус чёрный;;;890;1;;Розница';
const activityFree=({catalog,activity,...rest})=>rest;
const ledger=(state,filters={})=>load(partsView(state,{q:'',...filters}))('#catalog-ledger');
const state=apply(emptyState(),file([first,unavailable,unassigned]));
assert.deepEqual(activityFree(state),activityFree(emptyState()));
assert.equal(state.catalog.length,3);
const [item,zero,unknown]=state.catalog;
assert.equal(item.sku,'00017');
assert.equal(item.name,'Кнопка; громкость');
assert.equal(item.price,125045);
assert.equal(item.model,'iPhone 12|iPhone 13');
assert.equal(zero.stock,0);
assert.equal(unknown.model,'');
const list=ledger(state);
assert.equal(list.find('tbody tr').length,3);
assert.deepEqual(list.find('[data-model]').map((_,el)=>el.attribs['data-model']).get(),['iPhone 12','iPhone 13','iPhone 13']);
assert.match(list.text(),/Нет в наличии/);
assert.match(list.text(),/Модель не указана/);
assert.match(ledger(state,{fileQuery:'кр-019'}).text(),/Корпус чёрный/);
assert.equal(ledger(state,{fileQuery:'00017'}).find('tbody tr').length,1);

for(const model of ['iPhone 12','iPhone 13']){
  const order={id:'training',device:model,deviceType:'Смартфон',parts:[],priceConfirmed:false};
  for(const markup of [partsView(state,{q:model}),modelCatalog(state,model,'',{order})]){
    const $=load(markup);
    const action=p=>$('[data-action="quote-select"]').filter((_,el)=>el.attribs['data-id']===p.id);
    assert.equal(action(item).length,1,model);
    assert.equal(action(item).is(':disabled'),false);
    assert.equal(action(item).attr('data-source'),'catalog');
    assert.equal(action(item).attr('data-part-price'),'125045');
    assert.equal(action(unknown).length,0);
    assert.equal(action(zero).length,Number(model==='iPhone 13'));
    if(model==='iPhone 13'){
      assert.ok(action(zero).is(':disabled'));
      assert.match(action(zero).closest('tr').text(),/Нет в наличии/);
    }
  }
}

// Non-empty balances and inventory must survive both a valid update and a failed batch.
const funded=executeCommand(state,{type:'finance.contribution',payload:{account:'cash',amount:150000,description:'Учебный остаток'}},'Тест',now).state;
const stocked=executeCommand(funded,{type:'stock.receive',payload:{name:'Кнопка',sku:'00017',model:'iPhone 13',quantity:2,
  unitCost:90000,saleKopeks:150000,supplier:'Тестовый прайс'}},'Тест',now).state;
const priceUpdate=first.replace('1250,45','1320,90').replace('2026-12-15','2026-12-17');
const changed=apply(stocked,file([priceUpdate]));
assert.deepEqual(activityFree(changed),activityFree(stocked));
assert.equal(changed.catalog.length,3);
assert.equal(changed.catalog[0].id,item.id);
assert.equal(changed.catalog[0].price,132090);
assert.deepEqual(changed.catalog.slice(1),[zero,unknown]);
assert.match(ledger(changed,{fileQuery:'00017'}).text().replace(/\s/g,''),/1320,90₽/);
assert.equal(apply(changed,file([first.replace('Тестовый прайс','Другой поставщик')])).catalog.length,4);

function rejected(rows,reason){
  const before=structuredClone(changed);
  assert.throws(()=>apply(changed,file(rows)),reason);
  assert.deepEqual(changed,before);
}
rejected([priceUpdate,priceUpdate],/повторный артикул/);
rejected([first.replace('00017','99999'),first],/Более старый прайс/);
rejected([first.replace('2026-12-15','')],/Более старый прайс/);
rejected([unavailable.replace(';0;',';;')],/точный остаток/);
rejected([unavailable.replace(';950;',';;')],/проверьте цену/);

const rows=Array.from({length:501},(_,i)=>'Учебный прайс;'+String(i+1).padStart(5,'0')+';Кнопка;iPhone 13;;50;2;;Розница');
const batch=apply(emptyState(),file(rows.slice(0,500)));
assert.equal(batch.catalog.length,500);
assert.deepEqual(activityFree(batch),activityFree(emptyState()));
const rendered=[];
for(let filePage=0;filePage<20;filePage++){
  const page=ledger(batch,{filePage});
  rendered.push(...page.find('tbody tr td:first-child .cell-sub').map((_,el)=>load(el).text()).get());
}
assert.deepEqual(rendered,batch.catalog.map(p=>p.sku));
assert.equal(load(modelCatalog(batch,'iPhone 13'))('[data-action="quote-select"]').length,500);
rejected(rows,/от 1 до 500/);
console.log('CSV прайса: 500 строк на 20 страницах, обе модели, нули, цена, дубли и отсутствие движений проверены.');
