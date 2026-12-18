import {smart48Scope,smart48Session} from './smart48-session.mjs';
import {recordSmart48,snapshotTtl,smart48Status} from './smart48-status.mjs';
import {ACTIVE,SERVICE_TYPES} from '../../public/remobile/shared.js';
import {canonicalDevice,composeSupplierQuery} from './query.mjs';
import {searchPublicCatalog,SupplierError,SUPPLIERS} from './catalog.mjs';
import {loadWorkspace} from '../workspace.mjs';

const rememberFor=30*24*60*60*1000;
const providers=Object.keys(SUPPLIERS);
const trackedModel=value=>/\d|\bdual(?:sense|shock)\b/iu.test(value);
const keyFor=({model,component})=>JSON.stringify([model,component]);

// Keep prices needed for quoting, but reserve account diagnostics for the owner.
// Always project a copy so a staff request cannot alter the shared cache.
export function supplierSearchView(result,user){
  if(user?.role==='owner')return result;
  const {credentialScope,warnings,...search}=result;
  const suppliers=result.suppliers.map(item=>{
    if(item.supplierId!=='smart48')return item;
    const {priceChannel,errors,...meta}=item;
    return {...meta,errors:errors?.length?[{
      code:'supplier_check_failed',
      message:item.status==='partial'?'Часть предложений не удалось проверить.':'Не удалось проверить предложения поставщика.',
    }]:[]};
  });
  return {...search,suppliers,warnings:[]};
}

async function noteSearch(db,model,component,supplier,at){
  await db.prepare(`INSERT INTO remobile_supplier_snapshots(model,component,supplier_id,last_requested_at) VALUES(?,?,?,?)
    ON CONFLICT(model,component,supplier_id) DO UPDATE SET last_requested_at=excluded.last_requested_at
    WHERE last_requested_at IS NULL OR last_requested_at<excluded.last_requested_at-1800000`)
    .bind(model,component,supplier,at).run();
}

async function readSnapshot(db,model,component,supplier,at){
  const row=await db.prepare('SELECT checked_at,data FROM remobile_supplier_snapshots WHERE model=? AND component=? AND supplier_id=?')
    .bind(model,component,supplier).first();
  if(!row?.data||at<row.checked_at||at-row.checked_at>=snapshotTtl)return null;
  if(supplier==='smart48'&&smart48Session&&(smart48Session.cacheAllowed===false||smart48Status(db).status==='auth_error'))return null;
  let data;
  try{data=JSON.parse(row.data);}catch{return null;}
  if(!Array.isArray(data?.offers)||!Array.isArray(data.suppliers))return null;
  if(supplier==='smart48'&&(data.credentialScope||'public')!==smart48Scope())return null;
  delete data.credentialScope;
  const ageMs=Math.max(0,at-row.checked_at),expiresAt=new Date(row.checked_at+snapshotTtl).toISOString();
  const metadata={ageMs,expiresAt,fromCache:true,stale:false,snapshot:true};
  return {...data,...metadata,offers:data.offers.map(offer=>({...offer,...metadata})),suppliers:data.suppliers.map(item=>({...item,...metadata}))};
}

async function saveSnapshot(db,model,component,supplier,data){
  const checked=Date.parse(data.checkedAt);
  const provider=data.suppliers.find(item=>item.supplierId===supplier);
  if(!Number.isFinite(checked)||!(provider?.status==='ok'||provider?.status==='partial'&&data.offers.length))return false;
  const scope=supplier==='smart48'?smart48Scope():'public';
  // An automatic preview must not evict a still usable full result. Compare
  // coverage inside the update so a concurrent refresh cannot lose its pages.
  // Never merge rows from different timestamps or refresh their expiry.
  const write=await db.prepare(`INSERT INTO remobile_supplier_snapshots(model,component,supplier_id,checked_at,data) VALUES(?,?,?,?,?)
    ON CONFLICT(model,component,supplier_id) DO UPDATE SET checked_at=excluded.checked_at,data=excluded.data
    WHERE (checked_at IS NULL OR checked_at<=excluded.checked_at)
      AND CASE
        WHEN ?=0 OR checked_at IS NULL OR checked_at<=excluded.checked_at-? OR NOT json_valid(data) THEN 1
        WHEN COALESCE(json_extract(data,'$.credentialScope'),'public')<>? THEN 1
        WHEN json_extract(data,'$.suppliers[0].matchedItems') IS NULL THEN 1
        WHEN json_extract(data,'$.suppliers[0].completeSearch') THEN 0
        ELSE COALESCE(json_extract(data,'$.suppliers[0].returnedItems'),0)<=?
      END`)
    .bind(model,component,supplier,checked,JSON.stringify(supplier==='smart48'?{...data,credentialScope:scope}:data),
      Number(provider.status==='partial'),snapshotTtl,scope,provider.returnedItems??data.offers.length).run();
  return write.meta.changes>0?'updated':'retained';
}

export async function searchRememberedSuppliers(db,options,{search=searchPublicCatalog,now=Date.now}={}){
  const {normalizedQuery:model,component}=composeSupplierQuery(options);
  const ids=options.supplier==='all'||!options.supplier?providers:[options.supplier];
  if(ids.some(supplier=>!Object.hasOwn(SUPPLIERS,supplier)))throw new SupplierError('unknown_supplier','Выберите Smart-48 или Либерти.');
  if(!trackedModel(model)){
    const result=await search(options);
    recordSmart48(db,result,{now});
    return result;
  }
  const at=now();
  const results=await Promise.all(ids.map(async supplier=>{
    await noteSearch(db,model,component,supplier,at);
    if(options.preview&&!options.fresh&&!options.detail){
      const saved=await readSnapshot(db,model,component,supplier,at);
      if(saved)return saved;
    }
    const result=await search({...options,supplier});
    if(supplier==='smart48')recordSmart48(db,result,{now});
    if(!options.detail)await saveSnapshot(db,model,component,supplier,result);
    return result;
  }));
  if(results.length===1)return results[0];
  return {...results[0],offers:results.flatMap(result=>result.offers),suppliers:results.flatMap(result=>result.suppliers),
    snapshot:results.every(result=>result.snapshot),stale:results.some(result=>result.stale)};
}

export async function refreshSupplierSnapshots(db,{limit=24,search=searchPublicCatalog,now=Date.now,pause=()=>new Promise(resolve=>setTimeout(resolve,500))}={}){
  const {state}=await loadWorkspace(db,'real','active'),at=now(),models=new Map();
  for(const order of state.orders){
    if(!ACTIVE.includes(order.status)||!order.device)continue;
    let model;
    try{model=canonicalDevice(order.device);}catch{continue;}
    if(!trackedModel(model))continue;
    const component=Object.hasOwn(SERVICE_TYPES,order.serviceId)?order.serviceId:'';
    const lookup={model,component};
    models.set(keyFor(lookup),lookup);
  }
  const {results}=await db.prepare(`SELECT model,component,MIN(COALESCE(checked_at,0)) AS refreshed,MAX(last_requested_at) AS requested
    FROM remobile_supplier_snapshots GROUP BY model,component ORDER BY refreshed,requested DESC`).all();
  const lastRefresh=new Map(results.map(row=>[keyFor(row),row.refreshed]));
  const active=[...models.values()].sort((a,b)=>(lastRefresh.get(keyFor(a))||0)-(lastRefresh.get(keyFor(b))||0));
  const recent=results.filter(row=>row.requested>=at-rememberFor&&!models.has(keyFor(row)));
  const lookups=[...active,...recent].slice(0,limit),summary={queries:lookups.length,updated:0,failed:0};
  for(const [i,{model,component}] of lookups.entries()){
    if(i)await pause();
    await Promise.all(providers.map(async supplier=>{
      try{
        const data=await search({query:model,component,supplier,preview:true,fresh:true},{maxPages:3,timeoutMs:12000});
        if(supplier==='smart48')recordSmart48(db,data,{now});
        const outcome=await saveSnapshot(db,model,component,supplier,data);
        if(outcome==='retained')summary.retained=(summary.retained||0)+1;
        else if(outcome==='updated')summary.updated++;
        else summary.failed++;
      }catch{summary.failed++;}
    }));
  }
  return summary;
}
