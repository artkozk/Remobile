import assert from 'node:assert/strict';
import {openDatabase} from '../server/self-host/database.mjs';
import {parseLibertiHtml} from '../server/suppliers/liberti-html.mjs';
import {refreshSupplierSnapshots,searchRememberedSuppliers} from '../server/suppliers/snapshots.mjs';

const item=(location,stock)=>`<div class="store-manager-confirm-popup__text">Подтвердите, что ваш город - ${location}, или выберите Интернет-магазин</div>
  <div class="product-list-item" data-id="5">
  <a class="product-list-item__name-link" href="/display.html">LCD дисплей Samsung Galaxy S20 Incell</a>
  <div class="product-list-item__article">Артикул: EXAMPLE-5</div>
  <div class="product-list-item__price"><div class="product-list-item__price-name">Оптовая цена</div><div class="product-list-item__price-value">5733 ₽</div></div>
  <div class="product-list-item__price"><div class="product-list-item__price-name">Розничная цена</div><div class="product-list-item__price-value">6670 ₽</div></div>
  <div class="product-list-item__availability">В наличии ${stock} шт.</div>
  <div class="product-list-item__props">Совместимость: Samsung Galaxy S20</div></div>`;
const [regional]=parseLibertiHtml(item('Липецк',0)).parts;
assert.equal(regional.purchaseRub,5733);
assert.equal(regional.retailRub,6670);
assert.equal(regional.priceScope,'public-wholesale');
assert.equal(regional.availability,'out_of_stock');
assert.equal(regional.region,'Липецк');
const [online]=parseLibertiHtml(item('Интернет-магазин',12)).parts;
assert.equal(online.purchaseRub,6670);
assert.equal(online.availability,'in_stock');
assert.equal(online.region,null);

const db=openDatabase(':memory:');
try{
  const calls=[];
  let time=Date.parse('2026-12-08T00:00:00Z'),price=573300,fail=false;
  const now=()=>time;
  const search=async (options,transport)=>{
    calls.push({options,transport});
    const checkedAt=new Date(time).toISOString(),supplier=options.supplier;
    return {checkedAt,offers:fail?[]:[{id:supplier,price,checkedAt,stock:2,availability:'in_stock'}],suppliers:[{supplierId:supplier,status:fail?'error':'ok',checkedAt}]};
  };
  const query={query:'Samsung Galaxy S20',component:'display',supplier:'liberti',preview:true};
  assert.equal((await searchRememberedSuppliers(db,query,{search,now})).offers[0].price,573300);
  assert.equal(calls.length,1);
  assert.equal((await searchRememberedSuppliers(db,query,{search,now})).offers[0].snapshot,true);
  assert.equal(calls.length,1);
  time+=86400000;
  price=560000;
  assert.deepEqual(await refreshSupplierSnapshots(db,{limit:2,search,now}),{queries:1,updated:2,failed:0});
  assert.equal((await searchRememberedSuppliers(db,query,{search,now})).offers[0].price,560000);
  assert.equal(calls.length,3);
  assert.deepEqual(calls[1].transport,{maxPages:3,timeoutMs:12000});
  fail=true;
  assert.equal((await searchRememberedSuppliers(db,{...query,fresh:true},{search,now})).offers.length,0);
  assert.equal((await searchRememberedSuppliers(db,query,{search,now})).offers[0].price,560000);
  time+=27*60*60*1000;
  assert.equal((await searchRememberedSuppliers(db,query,{search,now})).offers.length,0);
}finally{db.close();}
console.log('Regional prices, cache freshness and supplier refresh verified');
