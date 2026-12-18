import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createSmart48Session} from '../server/suppliers/smart48-session.mjs';
import {searchSupplier,resolvePublicOffer} from '../server/suppliers/catalog.mjs';

const origin='https://smart-48.ru',email='test@example.invalid',password=randomUUID();
const html=(text,cookie)=>new Response(text,{headers:{'content-type':'text/html',...(cookie?{'set-cookie':'OCSESSID='+cookie+'; Path=/; Secure'}:{})}});
let authorized=true,posts=0,price=1720,stock='В наличии';
const guest='<a href="/login">Вход</a><div class="logout-success">Выход</div>';
const card=()=>`<div id="prod123_wrap" class="product-layout"><h4 class="product-name">Дисплей iPhone 11 OLED</h4>
<div class="product_model">код: 234</div><div class="product_sku">Артикул: AA-12</div>
<p class="regular-price">${price}₽</p><p class="text-available">${stock}</p><div class="aval-product-quantity hidden">10</div></div>
Показано с 1 по 1 из 1 (всего 1 страниц)`;
async function transport(input,options){
  const url=new URL(input);
  assert.equal(url.origin,origin);
  assert.equal(options.redirect,'manual');
  if(url.pathname==='/login'){
    if(options.method==='POST'){
      posts++;
      assert.equal(options.body.get('email'),email);
      assert.equal(options.headers.Cookie,'OCSESSID=guest');
      return new Response(null,{status:302,headers:{Location:origin+'/my-account','Set-Cookie':'OCSESSID=member; Secure; HttpOnly'}});
    }
    return html('<form action="'+origin+'/login" method="post"></form>','guest');
  }
  assert.equal(options.method,'GET');
  assert.equal(options.headers.Cookie,'OCSESSID=member');
  if(url.pathname==='/index.php')return new Response(null,{status:301,headers:{Location:'/search?search=iPhone'}});
  return html((authorized?'<a href="'+origin+'/my-account">Кабинет</a>':guest)+card());
}
assert.equal(createSmart48Session({}),null);
const session=createSmart48Session({email,password,fetcher:transport});
const query='iphone 11',options={session,fresh:true};
const [result]=await Promise.all([query,'iphone 12'].map(q=>searchSupplier('smart48',q,options)));
assert.equal(posts,1);
const [offer]=result.offers;
assert.equal(offer.sku,'AA-12');
assert.equal(offer.productCode,'234');
assert.equal(offer.supplierProductId,'123');
assert.equal(offer.price,172000);
assert.equal(offer.priceScope,'Цена кабинета Smart48');
assert.equal(offer.availability,'in_stock');
assert.equal(offer.stock,null);
assert.equal(offer.orderSupported,false);
for(const value of [email,password,'OCSESSID'])assert.equal(JSON.stringify(result).includes(value),false);
const selection={query,supplierId:'smart48',offerId:offer.id,expectedPriceKopeks:offer.price};
assert.equal((await resolvePublicOffer(selection,options)).price,offer.price);
price++;
await assert.rejects(resolvePublicOffer(selection,options),{code:'price_changed'});
stock='В пути';
await assert.rejects(resolvePublicOffer(selection,options),{code:'offer_unavailable'});
authorized=false;
const expired=await searchSupplier('smart48',query,options);
assert.equal(expired.status,'error');
assert.equal(expired.errors[0].code,'smart48_auth');
assert.deepEqual(expired.offers,[]);
await assert.rejects(resolvePublicOffer(selection,options),error=>
  error.code==='offer_unavailable'&&!error.latestOffer&&!/smart48_auth|вход|кабинет/i.test(error.message));
await searchSupplier('smart48',query,options);
assert.equal(posts,1);
for(const address of ['http://smart-48.ru/search','https://smart48.ru/search',origin+'/checkout',origin+'/index.php?route=checkout/cart']){
  await assert.rejects(session.request(address,{method:'GET'}),{code:'smart48_auth'});
}
console.log('Smart48 · вход, цены кабинета, переоценка, наличие, потеря сессии и ограничения запросов проверены.');

// Synthetic outage and early expiration. Polling during the pause must not
// move the retry deadline forward or reuse a price from before logout.
for(const expiredResponse of ['redirect',401,403]){
  let time=Date.now(),attempts=0,mode='offline';
  const now=()=>time;
  const fake=async (input,params)=>{
    const url=new URL(input);
    if(url.pathname==='/login'&&params.method!=='POST'){
      attempts++;
      if(mode==='offline')throw new Error('test network error');
      if(mode==='busy')return new Response(null,{status:503});
    }
    if(mode==='expired'&&url.pathname==='/index.php'){
      return expiredResponse==='redirect'?new Response(null,{status:302,headers:{location:'/login'}}):new Response(null,{status:expiredResponse});
    }
    return transport(input,params);
  };
  authorized=true;
  stock='В наличии';
  const client=createSmart48Session({email,password,fetcher:fake,now});
  const check=(q=query)=>searchSupplier('smart48',q,{session:client,now});
  assert.equal((await check()).errors[0].code,'network_error');
  time+=29000;
  assert.equal((await check()).errors[0].code,'network_error');
  assert.equal(attempts,1);
  time+=1000;
  mode='busy';
  assert.equal((await check()).errors[0].code,'network_error');
  assert.equal(attempts,2);
  time+=30000;
  mode='online';
  const first=await check();
  assert.equal(first.status,'ok');
  assert.equal(attempts,3);
  assert.equal((await check()).fromCache,true);
  mode='expired';
  assert.equal((await check('iphone 12')).errors[0].code,'smart48_auth');
  assert.equal(client.cacheAllowed,false);
  assert.deepEqual((await check()).offers,[]);
  mode='online';
  time+=299000;
  assert.equal((await check()).errors[0].code,'smart48_auth');
  assert.equal(attempts,3);
  time+=1000;
  assert.equal((await check()).status,'ok');
  assert.equal(attempts,4);
  assert.equal(client.cacheAllowed,true);
}
console.log('Smart48 · сетевые сбои, 503, переход к форме входа, 401 и 403, пауза и повторный вход проверены.');
