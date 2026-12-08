const PROVIDERS={smart48:{name:'Smart-48',origin:'https://smart-48.ru'},liberti:{name:'Либерти',origin:'https://liberti.ru'}};
export const PROCUREMENT_CAPABILITIES=Object.freeze(Object.fromEntries(Object.entries(PROVIDERS).map(([id,p])=>[id,Object.freeze({supplierId:id,name:p.name,publicCatalog:true,authenticated:false,personalPrices:false,stockByLocation:false,createOrder:false,orderStatus:false,deliveryOptions:false})])));
export const PREPARED_MAX_AGE_MS=120000;
export class ProcurementError extends Error{constructor(code,message){super(message);this.name='ProcurementError';this.code=code;}}
const fail=(code,message)=>{throw new ProcurementError(code,message);};
const validMoney=n=>Number.isSafeInteger(n)&&n>=0;
const validId=id=>typeof id==='string'&&id.trim().length>0&&id.length<=150;
const timestamp=now=>typeof now==='number'?now:Date.parse(now||new Date().toISOString());
const clone=value=>structuredClone(value);
const hash=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))].map(x=>x.toString(16).padStart(2,'0')).join('');
function officialURL(value,supplierId){try{const u=new URL(value);return u.origin===PROVIDERS[supplierId]?.origin&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function providerForName(name){return Object.keys(PROVIDERS).find(id=>PROVIDERS[id].name===name)||null;}
export function procurementCapabilities(supplierId,connector=null){
  const base=PROCUREMENT_CAPABILITIES[supplierId];if(!base)return null;
  if(!connector||connector.supplierId!==supplierId||!validId(connector.connectionId))return {...base};
  const caps=connector.capabilities||{};
  return {...base,...Object.fromEntries(['authenticated','personalPrices','stockByLocation','createOrder','orderStatus','deliveryOptions'].map(key=>[key,caps[key]===true])),createOrder:caps.createOrder===true&&typeof connector.createOrder==='function'};
}

export function collectPurchaseDraft(state,purchaseId){
  const purchase=(state.purchases||[]).find(p=>p.id===purchaseId);if(!purchase)fail('purchase_missing','Закупка не найдена.');
  if(purchase.status!=='draft')fail('purchase_not_draft','Подготовить можно только черновик закупки.');
  const groups=new Map(),issues=[],supplierIds=new Set();
  if(!purchase.lines?.length)issues.push({code:'empty_cart',message:'В закупке нет деталей.'});
  for(const line of purchase.lines||[]){
    const order=(state.orders||[]).find(o=>o.id===line.orderId),part=order?.parts?.find(p=>p.id===line.lineId),offer=(state.catalog||[]).find(o=>o.id===part?.offerId);
    const supplierId=offer?.supplierId||purchase.supplierId||providerForName(purchase.supplier),productId=offer?.supplierProductId,sku=String(offer?.sku||line.sku||'').trim();
    if(PROVIDERS[supplierId])supplierIds.add(supplierId);
    const key=(supplierId||'unknown')+':'+(validId(productId)?'product:'+productId:sku?'sku:'+sku:'line:'+line.id);
    if(!groups.has(key))groups.set(key,{key,supplierId,supplierProductId:validId(productId)?productId:null,sku,name:offer?.name||line.name||'',offerId:offer?.id||null,query:offer?.query||null,productUrl:officialURL(offer?.productUrl,supplierId),quantity:0,previousTotalKopeks:0,allocations:[],issues:[]});
    const group=groups.get(key),add=(code,message)=>group.issues.push({code,message,purchaseLineId:line.id});
    if(!order||order.legacy||['issued','cancelled','lost'].includes(order.status)||!part||part.purchaseId!==purchase.id||part.status!=='pending'||part.quantity!==line.quantity)add('repair_binding_invalid','Потребность больше не связана с ожидающей деталью действующего ремонта или количество изменилось.');
    if(!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>10000||line.received) add('invalid_quantity','Проверьте количество и отсутствие поступления по черновику.');
    if(!validMoney(line.unitCost))add('invalid_previous_price','Исходная цена закупки не подтверждена.');
    if(!offer||!['public-live','supplier-api','supplier-feed'].includes(offer.source)||!PROVIDERS[supplierId]||!validId(productId)||!group.productUrl||typeof offer.query!=='string'||!offer.query.trim())add('unverified_product','Нет проверенного ID товара, официальной ссылки и поискового запроса поставщика. Импортированный артикул не заменяет ID товара.');
    if(group.sku&&sku&&group.sku!==sku)add('product_identity_conflict','Один ID товара связан с разными артикулами. Нужна проверка.');
    group.quantity+=Number.isInteger(line.quantity)&&line.quantity>0?line.quantity:0;
    group.previousTotalKopeks+=validMoney(line.unitCost)?line.unitCost*line.quantity:0;
    group.allocations.push({purchaseLineId:line.id,orderId:line.orderId,orderNumber:order?.number??null,repairLineId:line.lineId,quantity:line.quantity,previousUnitCostKopeks:line.unitCost});
  }
  const supplierId=supplierIds.size===1?[...supplierIds][0]:purchase.supplierId||providerForName(purchase.supplier);
  const declaredSupplier=purchase.supplierId||providerForName(purchase.supplier);if(declaredSupplier&&supplierId!==declaredSupplier)issues.push({code:'supplier_mismatch',message:'Поставщик закупки не совпадает с подтверждённым товаром.'});
  if(supplierIds.size>1)issues.push({code:'mixed_suppliers',message:'В черновике смешаны товары разных поставщиков.'});
  if(!PROVIDERS[supplierId])issues.push({code:'unknown_supplier',message:'Поддерживаются только Smart-48 и Либерти.'});
  const lines=[...groups.values()].sort((a,b)=>a.key.localeCompare(b.key));
  const cartSignature=lines.map(g=>({key:g.key,offerId:g.offerId,sku:g.sku,query:g.query,productUrl:g.productUrl,quantity:g.quantity,allocations:g.allocations.map(a=>({...a})).sort((a,b)=>String(a.purchaseLineId).localeCompare(String(b.purchaseLineId)))}));
  return {purchaseId:purchase.id,number:purchase.number,supplierId,supplier:purchase.supplier,lines,issues,cartSignature};
}

function checkoutIssues(checkout,caps){
  const issues=[];
  for(const flag of ['authenticated','personalPrices','stockByLocation','createOrder','deliveryOptions'])if(!caps?.[flag])issues.push({code:'connection_'+flag,message:({authenticated:'Нет авторизованного подключения поставщика.',personalPrices:'Персональная цена не подтверждена.',stockByLocation:'Остаток в выбранном складе поставщика не подтверждён.',createOrder:'Отправка заказов поставщику не подключена.',deliveryOptions:'Способы доставки не получены от поставщика.'})[flag]});
  for(const [key,label] of Object.entries({cityId:'город',storeId:'склад поставщика',deliveryMethodId:'способ доставки',paymentMethodId:'способ оплаты',priceGroupId:'персональная ценовая группа'}))if(!validId(checkout?.[key]))issues.push({code:'checkout_'+key,message:'Не подтверждено оформление: '+label+'.'});
  if(!['pickup','courier'].includes(checkout?.deliveryType))issues.push({code:'checkout_delivery',message:'Не выбран подтверждённый способ получения.'});
  if(checkout?.deliveryType==='courier'&&!validId(checkout.deliveryAddressId)&&!(typeof checkout.address==='string'&&checkout.address.trim().length>=5))issues.push({code:'checkout_address',message:'Не подтверждён адрес доставки.'});
  if(!validMoney(checkout?.deliveryKopeks))issues.push({code:'checkout_delivery_price',message:'Стоимость доставки неизвестна.'});
  if(checkout?.currency!=='RUB')issues.push({code:'checkout_currency',message:'Валюта заказа не подтверждена.'});
  return issues;
}

export async function preparePurchase(state,purchaseId,{freshResolver,connector=null,checkout=null,store=null,now=Date.now(),maxProducts=40}={}){
  const at=timestamp(now);if(!Number.isFinite(at))fail('invalid_time','Не удалось определить время проверки.');
  const cart=collectPurchaseDraft(state,purchaseId),caps=procurementCapabilities(cart.supplierId,connector),issues=[...cart.issues,...checkoutIssues(checkout,caps)];
  if(typeof freshResolver!=='function')issues.push({code:'resolver_missing',message:'Живая перепроверка каталога не подключена.'});
  if(cart.lines.length>maxProducts)issues.push({code:'cart_too_large',message:`За одну проверку поддерживается до ${maxProducts} различных товаров. Вся корзина не проверена.`});
  const lines=[];
  for(const line of cart.lines){
    const result={...clone(line),previousUnitCostKopeks:[...new Set(line.allocations.map(a=>a.previousUnitCostKopeks))],currentUnitCostKopeks:null,currentTotalKopeks:null,priceDeltaKopeks:null,stock:null,availability:'unknown',checkedAt:null,priceChanged:false,status:'needs_connection'};
    if(!line.issues.length&&typeof freshResolver==='function'&&cart.lines.length<=maxProducts){
      try{
        const fresh=await freshResolver({query:line.query,supplierId:line.supplierId,offerId:line.offerId,forceFresh:true});
        if(fresh?.supplierId!==line.supplierId||fresh.supplierProductId!==line.supplierProductId||!officialURL(fresh.productUrl,line.supplierId)||!['public-live','supplier-api','supplier-feed'].includes(fresh.source))fail('identity_changed','Перепроверка вернула другой товар или непроверенный источник.');
        const freshTime=Date.parse(fresh.updatedAt);if(!Number.isFinite(freshTime)||at-freshTime>60000||freshTime-at>60000)fail('stale_offer','Получена устаревшая цена. Нужна новая живая проверка.');
        if(!validMoney(fresh.price))fail('price_unconfirmed','Актуальная цена не подтверждена.');
        result.currentUnitCostKopeks=fresh.price;result.currentTotalKopeks=fresh.price*line.quantity;result.priceDeltaKopeks=result.currentTotalKopeks-line.previousTotalKopeks;result.priceChanged=line.allocations.some(a=>a.previousUnitCostKopeks!==fresh.price);result.stock=Number.isInteger(fresh.stock)&&fresh.stock>=0?fresh.stock:null;result.availability=fresh.availability||'unknown';result.checkedAt=fresh.updatedAt;result.productUrl=officialURL(fresh.productUrl,line.supplierId);result.priceScope=fresh.priceScope||null;
        if(fresh.availability!=='in_stock')result.issues.push({code:'not_available',message:'Товар не подтверждён как доступный.'});
        else if(result.stock===null)result.issues.push({code:'quantity_unknown',message:'На сайте отмечено наличие, но точное доступное количество неизвестно.'});
        else if(result.stock<line.quantity)result.issues.push({code:'insufficient_stock',message:`Нужно ${line.quantity}, подтверждено ${result.stock}.`});
        if(!fresh.personalPrice||fresh.priceGroupId!==checkout?.priceGroupId)result.issues.push({code:'personal_price_unconfirmed',message:'Цена вашей учётной записи не подтверждена.'});
        if(!validId(fresh.stockLocationId)||fresh.stockLocationId!==checkout?.storeId)result.issues.push({code:'location_unconfirmed',message:'Наличие в выбранном складе и городе не подтверждено.'});
        result.status=result.issues.some(x=>['not_available','quantity_unknown','insufficient_stock'].includes(x.code))?'unavailable':result.issues.length?'needs_connection':result.priceChanged?'changes':'ready';
      }catch(error){result.issues.push({code:error instanceof ProcurementError?error.code:'fresh_lookup_failed',message:error instanceof ProcurementError?error.message:'Не удалось заново проверить товар у поставщика.'});result.status='unavailable';}
    }
    lines.push(result);
  }
  const allPrices=lines.length>0&&lines.every(l=>l.currentTotalKopeks!==null),previousPartsTotalKopeks=lines.reduce((n,l)=>n+l.previousTotalKopeks,0),currentPartsTotalKopeks=allPrices?lines.reduce((n,l)=>n+l.currentTotalKopeks,0):null,deliveryKopeks=validMoney(checkout?.deliveryKopeks)?checkout.deliveryKopeks:null;
  const hasPriceChanges=lines.some(l=>l.priceChanged),status=lines.some(l=>l.status==='unavailable')?'unavailable':issues.length||lines.some(l=>l.status==='needs_connection')?'needs_connection':hasPriceChanges?'changes':'ready';
  const prepared={id:'prepared_'+crypto.randomUUID(),purchaseId:cart.purchaseId,number:cart.number,supplierId:cart.supplierId,supplier:cart.supplier,createdAt:new Date(at).toISOString(),expiresAt:new Date(at+PREPARED_MAX_AGE_MS).toISOString(),status,capabilities:caps,checkout:checkout?clone(checkout):null,lines,issues,previousPartsTotalKopeks,currentPartsTotalKopeks,deliveryKopeks,previousTotalKopeks:deliveryKopeks===null?null:previousPartsTotalKopeks+deliveryKopeks,currentTotalKopeks:deliveryKopeks===null||currentPartsTotalKopeks===null?null:currentPartsTotalKopeks+deliveryKopeks,priceDeltaKopeks:currentPartsTotalKopeks===null?null:currentPartsTotalKopeks-previousPartsTotalKopeks,hasPriceChanges,dispatchAllowed:status==='ready'||status==='changes',cartFingerprint:await hash(cart.cartSignature)};
  prepared.fingerprint=await hash(prepared);if(store?.savePrepared)await store.savePrepared(clone(prepared));return prepared;
}

export async function submitPrepared(prepared,{connector,store,currentState,idempotencyKey,acceptedFingerprint,acceptPriceChanges=false,now=Date.now(),timeoutMs=15000}={}){
  if(!store?.getPrepared||!store?.claimAttempt||!store?.finishAttempt)fail('store_required','Отправка требует серверного хранилища проверенных корзин и блокировки повторов.');
  if(typeof idempotencyKey!=='string'||!/^[-\w]{16,128}$/.test(idempotencyKey))fail('invalid_idempotency_key','Не распознан ключ отправки заказа.');
  const saved=await store.getPrepared(prepared?.id);if(!saved||saved.fingerprint!==prepared?.fingerprint||acceptedFingerprint!==saved.fingerprint)fail('prepared_untrusted','Проверенная корзина изменилась или не была явно согласована.');
  const prior=await store.getAttempt?.(idempotencyKey);if(prior){if(prior.purchaseId!==saved.purchaseId||prior.fingerprint!==saved.fingerprint)fail('idempotency_conflict','Ключ уже связан с другой корзиной.');return {...clone(prior),replayed:true};}
  const at=timestamp(now);if(!Number.isFinite(at)||at<Date.parse(saved.createdAt)-1000||at>Date.parse(saved.expiresAt)||at-Date.parse(saved.createdAt)>PREPARED_MAX_AGE_MS)fail('prepared_expired','Проверка корзины устарела. Перепроверьте перед отправкой.');
  const caps=procurementCapabilities(saved.supplierId,connector);if(checkoutIssues(saved.checkout,caps).length||!saved.dispatchAllowed||!['ready','changes'].includes(saved.status))fail('needs_connection','Оформление пока не подключено или данные заказа не подтверждены.');
  if(saved.hasPriceChanges&&!acceptPriceChanges)fail('price_change_not_accepted','Сначала явно согласуйте изменившиеся закупочные цены.');
  if(!currentState||await hash(collectPurchaseDraft(currentState,saved.purchaseId).cartSignature)!==saved.cartFingerprint)fail('cart_changed','Состав закупки изменился после проверки. Перепроверьте корзину.');
  const initial={idempotencyKey,purchaseId:saved.purchaseId,preparedId:saved.id,fingerprint:saved.fingerprint,status:'submitting',ordered:false,createdAt:new Date(at).toISOString()};
  const claimed=await store.claimAttempt(idempotencyKey,clone(initial));if(!claimed.acquired){const record=claimed.record;if(record?.idempotencyKey===idempotencyKey&&record.fingerprint===saved.fingerprint)return {...clone(record),replayed:true};fail('purchase_submission_locked','По этой закупке уже есть отправка. Сначала сверьте её результат у поставщика.');}
  let timer;const controller=new AbortController();
  try{
    const response=await Promise.race([connector.createOrder({supplierId:saved.supplierId,preparedId:saved.id,idempotencyKey,fingerprint:saved.fingerprint,checkout:clone(saved.checkout),expectedTotalKopeks:saved.currentTotalKopeks,currency:'RUB',lines:saved.lines.map(l=>({supplierProductId:l.supplierProductId,sku:l.sku,quantity:l.quantity,unitCostKopeks:l.currentUnitCostKopeks,allocations:clone(l.allocations)})),signal:controller.signal}),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('timeout'));},timeoutMs);})]);
    const confirmed=response?.confirmed===true&&validId(response.externalOrderId)&&(!response.currency||response.currency==='RUB')&&(response.totalKopeks===undefined||response.totalKopeks===saved.currentTotalKopeks);
    const result={...initial,status:confirmed?'confirmed':'unknown',ordered:confirmed,externalOrderId:validId(response?.externalOrderId)?response.externalOrderId:null,completedAt:new Date(timestamp(now)).toISOString(),reason:confirmed?null:'supplier_confirmation_missing',requiresReconciliation:!confirmed};
    await store.finishAttempt(idempotencyKey,clone(result));return result;
  }catch{
    const result={...initial,status:'unknown',ordered:false,externalOrderId:null,completedAt:new Date(timestamp(now)).toISOString(),reason:'response_unknown',requiresReconciliation:true};
    await store.finishAttempt(idempotencyKey,clone(result));return result;
  }finally{clearTimeout(timer);}
}

export async function reconcilePurchase(state,prepared,result){
  if(result?.purchaseId!==prepared?.purchaseId||result.preparedId!==prepared.id||result.fingerprint!==prepared.fingerprint)fail('confirmation_mismatch','Ответ отправки относится к другой проверке закупки.');
  const cart=collectPurchaseDraft(state,prepared.purchaseId);if(await hash(cart.cartSignature)!==prepared.cartFingerprint)fail('cart_changed','Состав закупки изменился. Ответ поставщика требует ручной сверки.');
  const next=clone(state),purchase=next.purchases.find(p=>p.id===prepared.purchaseId);purchase.submission={...clone(result)};
  if(result.status==='confirmed'&&result.ordered===true&&validId(result.externalOrderId)){
    purchase.status='ordered';purchase.reference=result.externalOrderId;purchase.externalOrderId=result.externalOrderId;purchase.confirmedAt=result.completedAt;
    for(const group of prepared.lines)for(const allocation of group.allocations){const line=purchase.lines.find(l=>l.id===allocation.purchaseLineId);line.unitCost=group.currentUnitCostKopeks;}
  }
  return next;
}

// Test/local adapter only. Production must implement the same methods durably and atomically.
export function createMemoryProcurementStore(){
  const prepared=new Map(),attempts=new Map(),locks=new Map();
  return {async savePrepared(p){prepared.set(p.id,clone(p));},async getPrepared(id){return prepared.has(id)?clone(prepared.get(id)):null;},async getAttempt(key){return attempts.has(key)?clone(attempts.get(key)):null;},async claimAttempt(key,record){const existing=attempts.get(key)||attempts.get(locks.get(record.purchaseId));if(existing)return {acquired:false,record:clone(existing)};attempts.set(key,clone(record));locks.set(record.purchaseId,key);return {acquired:true,record:clone(record)};},async finishAttempt(key,record){if(!attempts.has(key))fail('attempt_missing','Попытка отправки не найдена.');attempts.set(key,clone(record));}};
}
