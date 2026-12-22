import {smart48Session} from './smart48-session.mjs';
import {parseSmart48Html,decodeHtml} from './smart48-html.mjs';
import {parseLibertiHtml} from './liberti-html.mjs';
import {normalizeSupplierQuery,composeSupplierQuery,matchesQueryModel} from './query.mjs';
import {partService} from '../../public/remobile/shared.js';
import {componentMatches} from '../../public/remobile/service-components.js';

export {normalizeSupplierQuery,composeSupplierQuery};
export const SUPPLIERS={smart48:{name:'Smart-48',origin:'https://smart-48.ru'},liberti:{name:'Либерти',origin:'https://liberti.ru'}};
export const PUBLIC_SEARCH_TTL_MS=30000;
const MAX_PAGES=20,contexts=new WeakMap();
export class SupplierError extends Error{constructor(code,message,details={}){super(message);this.name='SupplierError';this.code=code;Object.assign(this,details);}}
function sourceURL(supplierId,query,page=1){
  const smart=supplierId==='smart48';
  const url=new URL(smart?'/index.php':'/search/',SUPPLIERS[supplierId].origin);
  if(smart){
    url.searchParams.set('route','product/search');
    url.searchParams.set('search',query);
    // Smart48's public search offers 30, 60 and 90. Keep the same page size
    // for the preview, all following pages and fresh checks before selection.
    url.searchParams.set('limit','90');
  }else url.searchParams.set('q',query);
  if(page>1)url.searchParams.set(smart?'page':'PAGEN_2',String(page));
  return url;
}
export async function fetchPublicHTML(url,{fetcher=fetch,timeoutMs=12000,lipetsk=false}={}){
  const allowed=new Set(Object.values(SUPPLIERS).map(s=>s.origin));
  let current=new URL(url);
  for(let redirect=0;redirect<3;redirect++){
    if(!allowed.has(current.origin))throw new SupplierError('invalid_origin','Поставщик вернул неподдерживаемый адрес.');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
    try{
      const publicLocation=lipetsk&&current.origin===SUPPLIERS.liberti.origin?{Cookie:'cityId=275384; storeId=275385'}:{};
      const response=await fetcher(current.href,{method:'GET',redirect:'manual',credentials:'omit',cache:'no-store',headers:{Accept:'text/html,application/xhtml+xml','Accept-Language':'ru-RU,ru;q=0.9','Cache-Control':'no-cache',Pragma:'no-cache',...publicLocation},signal:controller.signal});
      if(response.status>=300&&response.status<400){const location=response.headers.get('location');if(!location)throw new SupplierError('redirect','Не удалось прочитать перенаправление поставщика.');const target=new URL(location,current);if(target.origin!==current.origin)throw new SupplierError('invalid_origin','Перенаправление за пределы сайта поставщика отклонено.');current=target;continue;}
      if(!response.ok)throw new SupplierError('http_'+response.status,`Поставщик временно недоступен (HTTP ${response.status}).`);
      if(!response.headers.get('content-type')?.includes('text/html'))throw new SupplierError('unexpected_content','Поставщик вернул страницу в неподдерживаемом формате.');
      const reader=response.body?.getReader();if(!reader)throw new SupplierError('empty_response','Пустой ответ поставщика.');let size=0;const chunks=[];
      while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>3000000){await reader.cancel();throw new SupplierError('response_too_large','Ответ поставщика превышает допустимый размер.');}chunks.push(value);}
      const all=new Uint8Array(size);let offset=0;for(const c of chunks){all.set(c,offset);offset+=c.length;}
      return new TextDecoder('utf-8').decode(all);
    }catch(error){if(controller.signal.aborted)throw new SupplierError('timeout','Поставщик не ответил вовремя. Повторите поиск.');throw error;}
    finally{clearTimeout(timer);}
  }
  throw new SupplierError('redirect_limit','Поставщик вернул слишком много перенаправлений.');
}
function parsePage(supplierId,html,at){
  try{
    if(supplierId==='liberti')return parseLibertiHtml(html,{capturedAt:at});
    if(!/id=["']prod\d+_wrap["']/i.test(html)&&/Нет товаров, которые соответствуют критериям поиска|По вашему запросу ничего не найдено/iu.test(decodeHtml(html.replace(/<[^>]*>/g,' '))))return {parts:[],errors:[],pagination:{pageCount:1,total:0},empty:true};
    return parseSmart48Html(html,{capturedAt:at,priceScope:'public'});
  }catch(error){throw new SupplierError('markup_changed',error.message||'Структура каталога изменилась.');}
}
function offerFromPart(part,at,session){return {
  id:`${session?'account':'public'}_${part.supplierId}_${part.supplierProductId}`,supplierId:part.supplierId,supplier:SUPPLIERS[part.supplierId].name,supplierProductId:part.supplierProductId,sku:part.sku,...(part.productCode?{productCode:part.productCode}:{}),name:part.name,
  model:part.model||part.modelNames?.join('|')||'',serviceId:partService({name:part.name,serviceId:part.serviceId==='other'?undefined:part.serviceId}),
  price:Math.round(part.purchaseRub*100),stock:part.stockQuantity,availability:part.availability,availabilityText:part.availabilityText,
  grade:part.grade,frame:part.supplierFrame,color:part.color,excludedByWorkshop:part.excludedByWorkshop,rareGrade:part.rareGrade,source:'public-live',updatedAt:at,
  priceScope:session?'Цена кабинета Smart48':part.priceScope==='public-wholesale'?'Публичная оптовая цена':'Публичная розничная цена',productUrl:part.productUrl,region:part.region||null,
  ...(Number.isFinite(part.retailRub)?{retailPrice:Math.round(part.retailRub*100)}:{}),
  stockScope:session?'Кабинет Smart48':part.region?'Публичный остаток · '+part.region:'Публичная витрина',orderSupported:false,
};}
async function searchOneUncached(supplierId,query,{fetcher=fetch,maxPages=MAX_PAGES,timeoutMs=12000,now=Date.now,session=null}={}){
  const initialAt=new Date(now()).toISOString(),parts=new Map(),errors=[],checked=[];let fetchedPages=0,totalPages=null,totalItems=null;
  async function page(number){try{const html=await fetchPublicHTML(sourceURL(supplierId,query,number),{fetcher,timeoutMs,lipetsk:supplierId==='liberti'}),at=new Date(now()).toISOString();session?.verify(html);return {number,at,parsed:parsePage(supplierId,html,at)};}catch(error){return {number,error:{code:error.code||'network_error',message:error instanceof SupplierError||error.code==='smart48_auth'?error.message:'Не удалось загрузить каталог поставщика.',...(Number.isSafeInteger(error.retrySeconds)?{retrySeconds:error.retrySeconds}:{})}};}}
  let skippedItems=0;
  function collect(result){
    if(result.error){errors.push(result.error);return false;}
    const {number,parsed,at}=result;
    if(number===1){
      totalItems=parsed.pagination?.total??null;
    }
    // Some lists expose a moving window of page links. Never reduce coverage
    // because a later page has fewer links, or invent an unadvertised page.
    const announced=parsed.pagination?.pageCount;
    if(Number.isSafeInteger(announced)&&announced>0)totalPages=Math.max(totalPages||0,announced);
    if(parsed.errors.length){
      skippedItems+=parsed.errors.length;
      const reasonCounts={};
      for(const item of parsed.errors)reasonCounts[item.reason]=(reasonCounts[item.reason]||0)+1;
      const samples=parsed.errors.slice(0,3).map(item=>({
        productId:item.productId,reason:item.reason,...(item.priceFields?{priceFields:item.priceFields}:{})
      }));
      errors.push({code:'rows_skipped',message:'Не удалось проверить '+parsed.errors.length+' позиций на странице '+number+'.',reasonCounts,samples});
    }
    if(number>1&&!parsed.parts.some(p=>!parts.has(p.supplierProductId))&&!parsed.errors.length){
      errors.push({code:'pagination_not_advancing',message:'Следующая страница повторяет уже полученные товары.'});
      return false;
    }
    checked.push(at);
    for(const part of parsed.parts)parts.set(part.supplierProductId,{...offerFromPart(part,at,session),sourcePage:number});
    fetchedPages++;
    return true;
  }
  collect(await page(1));
  const limit=Math.min(MAX_PAGES,Math.max(1,Math.floor(maxPages)));
  // Batches remain bounded even if the vendor sends a broken "next" link.
  for(let start=2;start<=Math.min(limit,totalPages||1);){
    const count=Math.min(3,limit-start+1,totalPages-start+1);
    const results=await Promise.all(Array.from({length:count},(_,index)=>page(start+index)));
    let advanced=false;
    for(const result of results)advanced=collect(result)||advanced;
    if(!advanced||errors.some(error=>error.code==='smart48_auth'))break;
    start+=count;
  }
  if(session&&errors.some(error=>error.code==='smart48_auth'))parts.clear();
  const completeSearch=totalPages!==null&&fetchedPages>=totalPages&&!errors.length&&(totalItems===null||parts.size===totalItems);
  if(!parts.size&&errors.some(e=>e.reasonCounts?.missing_public_retail_price||e.reasonCounts?.ambiguous_public_retail_price))errors.unshift({code:'public_retail_price_unavailable',message:'Поставщик вернул товары, но опубликованную цену не удалось прочитать.'});
  return {
    priceChannel:session?'account':'public',supplierId,supplier:SUPPLIERS[supplierId].name,
    status:!fetchedPages||!parts.size&&errors.length?'error':completeSearch?'ok':'partial',
    checkedAt:checked.sort()[0]||initialAt,fetchedPages,totalPages,totalItems,
    returnedItems:parts.size,skippedItems,completeSearch,completeCatalog:false,errors,offers:[...parts.values()]
  };
}
export async function searchSupplier(supplierId,query,options={}){
  if(!Object.hasOwn(SUPPLIERS,supplierId))throw new SupplierError('unknown_supplier','Выберите Smart-48 или Либерти.');
  const session=supplierId==='smart48'?(options.session===undefined?smart48Session:options.session):null;
  const normalized=normalizeSupplierQuery(query),key=supplierId+':'+normalized+':'+(options.maxPages||MAX_PAGES),fetcher=session?.request||options.fetcher||fetch,now=options.now||Date.now;
  const cacheOwner=session||fetcher;
  let context=contexts.get(cacheOwner);if(!context){context={cache:new Map(),pending:new Map()};contexts.set(cacheOwner,context);}const {cache,pending}=context;
  // A fresh in-flight request wins over an older cached result. Forced checks
  // can share live transport, but never reuse a completed cached quote.
  if(pending.has(key))return withFreshness(await pending.get(key),false,now());
  const old=cache.get(key);if(session?.cacheAllowed!==false&&!options.fresh&&old&&now()-Date.parse(old.checkedAt)<PUBLIC_SEARCH_TTL_MS)return withFreshness(old,true,now());
  const task=searchOneUncached(supplierId,normalized,{...options,session,fetcher,now}).then(value=>{if(value.status!=='error'){if(cache.size>=40&&!cache.has(key))cache.delete(cache.keys().next().value);cache.set(key,value);}else cache.delete(key);return value;}).finally(()=>pending.delete(key));pending.set(key,task);return withFreshness(await task,false,now());
}
function withFreshness(value,fromCache,now){const checked=Date.parse(value.checkedAt),ageMs=Math.max(0,now-checked),expiresAt=new Date(checked+PUBLIC_SEARCH_TTL_MS).toISOString(),stale=ageMs>=PUBLIC_SEARCH_TTL_MS||value.status==='error';return {...value,fromCache,ageMs,expiresAt,stale,offers:value.offers.map(offer=>({...offer,checkedAt:offer.updatedAt||value.checkedAt,fromCache,ageMs,expiresAt,stale}))};}
export async function searchPublicCatalog({query,supplier='all',component='',detail='',fresh=false,preview=false},options={}){
  const search=composeSupplierQuery({query,component,detail});if(supplier!=='all'&&!Object.hasOwn(SUPPLIERS,supplier))throw new SupplierError('unknown_supplier','Выберите Smart-48 или Либерти.');
  const limits=preview?{maxPages:options.maxPages??1,timeoutMs:options.timeoutMs??4500}:{};
  const results=await Promise.all((supplier==='all'?Object.keys(SUPPLIERS):[supplier]).map(id=>searchSupplier(id,search.searchQuery,{...options,...limits,fresh:!!fresh||!!options.fresh})));
  const suppliers=[],offers=[];
  for(const {offers:all,...meta} of results){
    const matches=all.filter(p=>(component==='other'||componentMatches(p,component))&&matchesQueryModel(search.normalizedQuery,p));
    suppliers.push({...meta,matchedItems:matches.length});
    for(const offer of matches)offers.push({...offer,query:search.searchQuery});
  }
  return {query,...search,preview,checkedAt:results.map(r=>r.checkedAt).sort()[0],ageMs:Math.max(...results.map(r=>r.ageMs)),fromCache:results.every(r=>r.fromCache),expiresAt:results.map(r=>r.expiresAt).sort()[0],stale:results.some(r=>r.stale),forcedFresh:!!fresh||!!options.fresh,offers,suppliers,warnings:[results.some(r=>r.priceChannel==='account')?'Smart48 проверяется через кабинет. Данные Либерти взяты из открытого каталога.':'Цены и наличие взяты из открытых каталогов поставщиков.']};
}
export async function resolveFreshPublicOffer({query,supplierId,offerId},options={}){
  if(typeof offerId!=='string'||offerId.length>100)throw new SupplierError('invalid_offer','Некорректное предложение поставщика.');
  const result=await searchSupplier(supplierId,query,{...options,fresh:true}),offer=result.offers.find(p=>p.id===offerId);
  if(result.status==='error'||!offer||offer.stale||offer.availability!=='in_stock'||offer.stock===0||!matchesQueryModel(normalizeSupplierQuery(query),offer))throw new SupplierError('offer_unavailable',result.status==='error'?'Не удалось заново проверить цену и наличие поставщика. Деталь не добавлена.':'Наличие детали сейчас не подтверждено. Обновите предложения поставщика.',offer?{latestOffer:{...offer,query:normalizeSupplierQuery(query)},latestPriceKopeks:offer.price}:{});
  return {...offer,query:normalizeSupplierQuery(query),verifiedAt:new Date((options.now||Date.now)()).toISOString()};
}
export async function resolvePublicOffer({query,supplierId,offerId,expectedPriceKopeks},options={}){
  if(typeof expectedPriceKopeks!=='number'||!Number.isSafeInteger(expectedPriceKopeks)||expectedPriceKopeks<0||expectedPriceKopeks>10000000000)throw new SupplierError('price_confirmation_required','Обновите предложение и подтвердите показанную цену поставщика.');
  const offer=await resolveFreshPublicOffer({query,supplierId,offerId},options);
  if(offer.price!==expectedPriceKopeks)throw new SupplierError('price_changed','Цена поставщика изменилась. Проверьте новую цену и подтвердите выбор ещё раз.',{latestPriceKopeks:offer.price,expectedPriceKopeks,latestOffer:offer});
  return offer;
}
