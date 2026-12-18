import assert from 'node:assert/strict';
import {openDatabase} from '../server/self-host/database.mjs';
import {searchPublicCatalog,resolveFreshPublicOffer} from '../server/suppliers/catalog.mjs';
import {parseLibertiHtml} from '../server/suppliers/liberti-html.mjs';
import {iphoneModelNames,matchesQueryModel} from '../server/suppliers/query.mjs';
import {refreshSupplierSnapshots,searchRememberedSuppliers} from '../server/suppliers/snapshots.mjs';
import {snapshotTtl} from '../server/suppliers/smart48-status.mjs';

// No real network, customer records, files or accounts.
const html=text=>new Response(text,{headers:{'content-type':'text/html'}});
const smart=(id,name,price='850',status='В наличии')=>`
  <div id="prod${id}_wrap" class="product-layout"><h4 class="product-name">${name}</h4>
  <div class="product_model">Код: EXAMPLE-${id}</div><p class="regular-price">${price}</p>
  <p class="text-available">${status}</p><div class="aval-product-quantity">9</div></div>`;
const liberti=(id,models,name='Винты крепления')=>`
  <div class="product-list-item" data-id="${id}">
    <a class="product-list-item__name-link" href="/product/${id}/">${name}</a>
    <div class="product-list-item__props">Тип: Крепление; Совместимость: ${models}; Цвет: Чёрный</div>
    <div class="product-list-item__article">Артикул: EXAMPLE-${id}</div>
    <div class="product-list-item__price"><div class="product-list-item__price-name">Розничная цена</div>
    <div class="product-list-item__price-value">1&nbsp;234,56 ₽</div></div>
    <div class="product-list-item__availability">Уточнить</div>
  </div>`;
const search={supplier:'smart48',query:'iphone 13'};
const info=(result)=>result.suppliers[0];
const numbers=result=>result.offers.map(p=>p.supplierProductId);
const pageLink=page=>'<a class="lb-pagination__item" href="/search/?PAGEN_2='+page+'"></a>';

assert.deepEqual(iphoneModelNames('Модуль iPhone 13 mini/13/13 Pro/13 Pro Max (A123/16)'),[
  'Apple iPhone 13 Mini','Apple iPhone 13','Apple iPhone 13 Pro','Apple iPhone 13 Pro Max',
]);
assert.deepEqual(iphoneModelNames('Крышка iPhone 13/64 GB (A123/10)'),['Apple iPhone 13']);
assert.deepEqual(iphoneModelNames('Адаптер iPhone X/XS/XS Max/11/11 Pro'),[
  'Apple iPhone X','Apple iPhone XS','Apple iPhone XS Max','Apple iPhone 11','Apple iPhone 11 Pro',
]);
assert.equal(matchesQueryModel('iphone 13',{name:'Кнопка iPhone 13 Pro/13 Pro Max'}),false);
assert.equal(matchesQueryModel('iphone 13',{name:'Крепление iPhone 6 - 14'}),false);
assert.equal(matchesQueryModel('iphone 16',{name:'Шлейф iPhone 16e'}),false);

const compatible='Samsung Galaxy A32; Samsung Galaxy A12 5G; Samsung Galaxy A52 4G; Samsung Galaxy A52 4G';
const [samsung]=parseLibertiHtml(liberti(1,compatible,'Разъем для Samsung A325/A125/A525')).parts;
assert.equal(samsung.model,'Samsung Galaxy A32|Samsung Galaxy A12 5G|Samsung Galaxy A52 4G');
assert.equal(matchesQueryModel('samsung a52 4g',samsung),true);
assert.equal(matchesQueryModel('samsung a52 5g',samsung),false);
assert.equal(matchesQueryModel('samsung a52s',samsung),false);
assert.equal(matchesQueryModel('samsung a12 5g',samsung),true);

const pages=[];
const liberty=await searchPublicCatalog({...search,supplier:'liberti'},{fetcher:async(input,init)=>{
  const url=new URL(input),n=Number(url.searchParams.get('PAGEN_2')||1);
  assert.equal(init.method,'GET');
  pages.push(n);
  return html(liberti(n,'Apple iPhone 11; Apple iPhone 13; Apple iPhone 14')+
    (n===1?liberti(9,'Apple iPhone 13 Pro'):'')+pageLink(n<4?n+1:2));
}});
assert.deepEqual(pages,[1,2,3,4]);
assert.deepEqual(numbers(liberty),['1','2','3','4']);
assert.equal(info(liberty).returnedItems,5);
assert.equal(info(liberty).matchedItems,4);
assert.equal(info(liberty).skippedItems,0);
assert.equal(info(liberty).completeSearch,true);
assert.equal(info(liberty).completeCatalog,false);
assert.equal(liberty.offers[0].stock,null);
assert.equal(liberty.offers[0].availability,'unknown');
assert.equal(liberty.offers[0].price,123456);

let time=Date.parse('2026-12-18T07:00:00Z'),calls=0;
const now=()=>time;
const fetcher=async(input,init)=>{
  const url=new URL(input),page=Number(url.searchParams.get('page')||1);
  assert.equal(url.origin,'https://smart-48.ru');
  assert.equal(url.searchParams.get('limit'),'90');
  assert.equal(init.method,'GET');
  assert.equal(init.headers.Cookie,undefined);
  calls++;
  if(page===1)return html(smart(1,'Дисплей iPhone 13')+smart(2,'Дисплей iPhone 13 Pro')+
    'Показано с 1 по 2 из 4 (всего 2 страницы)');
  assert.equal(page,2);
  return html(smart(3,'Винты iPhone 12/13/14')+smart(4,'Кнопка iPhone 13','1 111,45 ₽','Уточнить')+
    'Показано с 3 по 4 из 4 (всего 2 страницы)');
};
const transport={session:null,fetcher,now};
const full=await searchPublicCatalog(search,transport);
assert.deepEqual(numbers(full),['1','3','4']);
assert.equal(full.offers[2].stock,null);
assert.equal(full.offers[2].price,111145);
assert.equal(info(full).completeSearch,true);
const display=await searchPublicCatalog({...search,component:'display'},transport);
assert.deepEqual(numbers(display),['1']);
assert.equal(info(display).returnedItems,4);
assert.equal(info(display).matchedItems,1);
const choose=offer=>resolveFreshPublicOffer({query:offer.query,offerId:offer.id,supplierId:offer.supplierId},transport);
assert.equal((await choose(full.offers[1])).sourcePage,2);
await assert.rejects(choose(full.offers[2]),{code:'offer_unavailable'});

const skipped=await searchPublicCatalog(search,{session:null,fetcher:async input=>{
  const n=Number(new URL(input).searchParams.get('page')||1);
  return html(smart(n,'Дисплей iPhone 13',n===2?'по запросу':'850')+
    'Показано с '+n+' по '+n+' из 3 (всего 3 страницы)');
}});
assert.deepEqual(numbers(skipped),['1','3']);
assert.equal(info(skipped).status,'partial');
assert.equal(info(skipped).skippedItems,1);
assert.equal(info(skipped).errors[0].reasonCounts.missing_or_invalid_price,1);
assert.equal(info(skipped).completeSearch,false);
const repeat=await searchPublicCatalog(search,{session:null,fetcher:async()=>
  html(smart(1,'Дисплей iPhone 13')+'Показано с 1 по 1 из 2 (всего 2 страницы)')});
assert.deepEqual(numbers(repeat),['1']);
assert.equal(info(repeat).errors[0].code,'pagination_not_advancing');
assert.equal(info(repeat).completeSearch,false);
const capped=await searchPublicCatalog(search,{session:null,maxPages:200,fetcher:async input=>{
  const n=Number(new URL(input).searchParams.get('page')||1);
  return html(smart(n,'Дисплей iPhone 13')+'Показано с '+n+' по '+n+' из 21 (всего 21 страница)');
}});
assert.equal(info(capped).fetchedPages,20);
assert.equal(info(capped).totalPages,21);
assert.equal(info(capped).completeSearch,false);

// A synthetic account can share a mock transport, never its cache or tariff.
const session={request:fetcher,verify(){}};
const account=await searchPublicCatalog(search,{session,now});
assert.equal(account.fromCache,false);
assert.equal(account.offers[0].id,'account_smart48_1');
assert.equal(full.offers[0].id,'public_smart48_1');
const rejected=await searchPublicCatalog(search,{session:{request:fetcher,verify(content){
  if(content.includes('prod3_wrap'))throw Object.assign(new Error('Тест'),{code:'smart48_auth'});
}},now});
assert.equal(info(rejected).status,'error');
assert.equal(rejected.offers.length,0);

const db=openDatabase(':memory:');
try{
  const lookup=(options={})=>searchRememberedSuppliers(db,{...search,...options},{now,search:q=>searchPublicCatalog(q,transport)});
  const first=await lookup({fresh:true});
  assert.equal(info(first).completeSearch,true);
  time+=60000;
  assert.equal(info(await lookup({fresh:true,preview:true})).completeSearch,false);
  const stats=await refreshSupplierSnapshots(db,{now,search:q=>searchPublicCatalog(q,{
    ...transport,fetcher:q.supplier==='liberti'?async()=>html(liberti(1,'Apple iPhone 13')):fetcher,
  })});
  assert.deepEqual(stats,{queries:1,updated:1,retained:1,failed:0});
  const previous=calls,cached=await lookup({preview:true});
  assert.equal(calls,previous);
  assert.deepEqual(numbers(cached),['1','3','4']);
  assert.equal(cached.checkedAt,first.checkedAt);
  assert.equal(cached.snapshot,true);
  time+=snapshotTtl;
  const expired=await lookup({preview:true});
  assert.equal(expired.snapshot,undefined);
  assert.deepEqual(numbers(expired),['1']);
  assert.equal((await lookup({preview:true})).snapshot,true);
}finally{db.close();}
console.log('Catalog coverage verified: multi-model compatibility, pagination, missing rows, tariff isolation and snapshots.');
