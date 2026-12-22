// Real search entry points, synthetic records. No workspace entry or network.
import assert from 'node:assert/strict';
import {adaptiveScore,searchText} from '../public/remobile/adaptive-search.js';
import {canonicalDevice,deviceSearchVariants,normalizeSupplierQuery} from '../public/remobile/device-model.js';
import {matchOrder} from '../public/remobile/order-filter.js';
import {stockView} from '../public/remobile/views.js';
import {saleSuggestions} from '../public/remobile/sale-suggest.js';
import {salesView} from '../public/remobile/sales-ui.js';
import {purchasesView} from '../public/remobile/purchases-ui.js';
import {matchingAvailableParts} from '../public/remobile/linked-stock.js';
import {matchingParts} from '../public/remobile/repair-flow.js';

function check(query,text,expected=true){
  const detail=query+' → '+text;
  assert.equal(searchText(query,{devices:true})(text),expected,'text '+detail);
  for(const protectModel of [false,true]){
    assert.equal(adaptiveScore(query,text,{protectModel})>0,expected,'adaptive '+detail);
  }
  assert.equal(matchOrder({number:4,device:text,master:'Мастер'}, {q:query}),expected,'order '+detail);
}
for(const query of ['PS','пс','PS4','ПС4','пс-4','PS 4','PlayStation 4','плейстейшен 4','плойка 4','зы4']){
  check(query,'Sony PlayStation 4');
  check(query,'Кабель Sony PlayStation 4 Pro');
}
for(const text of ['PS4','ПС-4','пс 4','Плейстейшн 4','Сони ПС4 Slim']){
  check('Sony PlayStation 4',text);
}
for(const query of ['пс4 слим','PS4 Slim','PS4слим'])check(query,'Sony PlayStation 4 Slim');
for(const query of ['ps4 pro','пс4 про','PS Pro 4'])check(query,'Sony PlayStation 4 Pro');
for(const query of ['DS4','дс4','дуал шок 4','дуалшок 4','DualShock','Dual Shock 4'])check(query,'Sony DualShock 4');
check('DualShock 4','Стик DS4');
check('GC4','Кабель GC4');
check('зы4','Отметка зы4');
check('DualShock','Джойстик дс4');
check('дуалсенс','Sony DualSense');
check('DS5','Sony DualSense Edge');
for(const query of ['Xbox','иксбокс','хбокс','икс бокс'])check(query,'Кабель Xbox Series X');
check('Xbox Series S','Иксбокс Сериес Эс');
check('иксбокс сериес икс','Xbox Series X');
check('xbox one x','Иксбокс Ван Икс');
for(const [query,text] of [
  ['ПС4','Sony PlayStation 5'],['PS4','Sony PlayStation 5 · Кабель 4 м'],['ПС4','Sony PlayStation 40'],
  ['PS4 Pro','Sony PlayStation 4 Slim / Sony PlayStation 5 Pro'],['пс4 слим','PlayStation 4 Pro'],
  ['PS5','Sony PlayStation 4 · партия 5'],['DS4','DualShock 3 4 шт.'],['DS4','Sony PlayStation 4'],
  ['иксбокс сериес икс','Xbox Series S'],['Xbox One S','Xbox One X'],['ПС4','Sony DualShock 4'],
])check(query,text,false);
assert.ok(deviceSearchVariants('пс4').includes('playstation4'));
assert.ok(deviceSearchVariants('дс4').includes('dualshock4'));
assert.equal(searchText('пс4')('Sony PlayStation 4'),false,'Non-device search must not expand console names');
assert.equal(adaptiveScore('PS4','IPS4'),0);
assert.equal(adaptiveScore('iPhone 13','iPhone 13 Pro',{protectModel:true}),0);
assert.equal(adaptiveScore('Samsung A52 4G','Samsung A52 5G',{protectModel:true}),0);
assert.equal(normalizeSupplierQuery('пс4'),'ps 4');
assert.equal(canonicalDevice('DS4'),'ds 4');

const stock=['Sony PlayStation 4','Sony PlayStation 5','Sony DualShock 4','Xbox Series S'].map((model,i)=>({
  id:'row-'+i,name:'Кабель '+model,model,sku:'TEST-'+(i+10),unitCost:12000,saleKopeks:15000,
  quantity:2,minStock:0,location:'Ряд Б',supplier:'Тест',
}));
const state={orders:[],stock,movements:[],transactions:[],catalog:[],
  sales:stock.map(({id,name},number)=>({id,number,customer:'Тест',lines:[{kind:'stock',name,quantity:1}]})),
  purchases:stock.map(({id,name},number)=>({id,number,status:'draft',supplier:'Тест',lines:[{name,quantity:1,unitCost:12000}]})),
};
const untouched=structuredClone(state);
const access={permissions:['sales','stock']};
for(const [q,index] of [['пс4',0],['PS5',1],['DS4',2],['иксбокс',3]]){
  const expected=stock[index].id;
  const html=stockView(state,{q,stockTab:'stock'});
  for(const row of stock)assert.equal(html.includes(row.sku),row.id===expected,q+' / '+row.sku);
  assert.deepEqual(saleSuggestions(state,access,'stock',q).map(item=>item.id),[expected]);
  assert.deepEqual(saleSuggestions(state,{permissions:['sales']},'stock',q),[]);
  for(const markup of [purchasesView(state,{q,purchaseStatus:'all'}),salesView(state,{q,session:access})]){
    const ids=[...markup.matchAll(/<tr data-action="(?:sale|purchase)-detail" data-id="([^"]+)"/g)].map(hit=>hit[1]);
    assert.deepEqual(ids,[expected],q);
  }
}
const archived={...state,stock:[{...stock[0],model:'PS4'},{...stock[1],model:'PS5'}]};
const order={device:'Sony PlayStation 4',deviceType:'Игровая приставка'};
assert.deepEqual(matchingAvailableParts(archived,order.device,'',order.deviceType).map(item=>item.part.id),['row-0']);
assert.deepEqual(matchingParts(archived,order).stock.map(item=>item.id),['row-0']);
assert.deepEqual(saleSuggestions(state,access,'stock','TEST-12').map(item=>item.id),['row-2']);
assert.deepEqual(state,untouched);
console.log('Gaming search passed: orders, stock, sales, purchases, available parts, model and SKU boundaries.');
