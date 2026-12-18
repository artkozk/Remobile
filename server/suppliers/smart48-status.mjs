import {smart48Session,smart48Scope} from './smart48-session.mjs';
import {searchPublicCatalog} from './catalog.mjs';

export const snapshotTtl=26*60*60*1000;
const probeDelay=30_000;
const checks=new WeakMap();
const asDate=at=>Number.isSafeInteger(at)?new Date(at).toISOString():null;

export function smart48Status(db,{session=smart48Session,now=Date.now}={}){
  const channel=session?'account':'public';
  const record=db.sqlite.prepare('SELECT checked_at,success_at,outcome FROM remobile_smart48_status WHERE scope=?')
    .get(smart48Scope(session));
  const checkedAt=asDate(record?.checked_at),lastSuccessAt=asDate(record?.success_at);
  let status=record?.outcome||'pending';
  if(session?.configured===false)status='incomplete';
  if(status==='verified'&&(!lastSuccessAt||now()-record.success_at>=snapshotTtl||record.success_at>now()))status='stale';
  return {status,channel,checkedAt,lastSuccessAt};
}

// No HTML, credentials, query strings, user names, supplier messages or prices
// are retained here. The private snapshot scope must never enter the response.
export function recordSmart48(db,data,{session=smart48Session,now=Date.now,probe=false}={}){
  const provider=data?.suppliers?.find(item=>item.supplierId==='smart48');
  if(!provider||provider.fromCache||data.fromCache||data.snapshot||provider.snapshot)return;
  const channel=session?'account':'public';
  const authError=provider.errors?.some(error=>error.code==='smart48_auth');
  const success=provider.priceChannel===channel&&['ok','partial'].includes(provider.status)&&
    data.offers?.some(offer=>offer.supplierId==='smart48'&&offer.id?.startsWith(channel+'_smart48_')&&
      Number.isSafeInteger(offer.price)&&offer.price>0&&!offer.stale&&!offer.fromCache);
  // A normal search with no matching model says nothing about connectivity.
  if(!probe&&!authError&&!success&&provider.status!=='error')return;
  const outcome=authError?'auth_error':provider.status==='error'?'unavailable':success?'verified':'no_prices';
  // A local retry pause isn't another request to the supplier.
  if(provider.errors?.some(row=>row.retrySeconds)&&smart48Status(db,{session,now}).status===outcome)return;
  const checked=Date.parse(provider.checkedAt);
  const at=Number.isFinite(checked)?Math.min(checked,now()):now();
  db.sqlite.prepare(`INSERT INTO remobile_smart48_status(scope,checked_at,success_at,outcome) VALUES(?,?,?,?)
    ON CONFLICT(scope) DO UPDATE SET
      outcome=CASE WHEN excluded.checked_at>=checked_at THEN excluded.outcome ELSE outcome END,
      checked_at=MAX(checked_at,excluded.checked_at),
      success_at=CASE WHEN success_at IS NULL OR excluded.success_at>success_at THEN excluded.success_at ELSE success_at END`)
    .run(smart48Scope(session),at,outcome==='verified'?at:null,outcome);
}

export async function checkSmart48(db,{session=smart48Session,now=Date.now,search=searchPublicCatalog}={}){
  const options={session,now},prior=checks.get(db);
  if(session?.configured===false)return smart48Status(db,options);
  if(prior?.scope===smart48Scope(session)){
    if(prior.pending)return prior.pending;
    if(now()<prior.until)return {...smart48Status(db,options),retrySeconds:Math.ceil((prior.until-now())/1000)};
  }
  const check={scope:smart48Scope(session)};
  checks.set(db,check);
  check.pending=(async()=>{
    let data;
    try{
      data=await search({query:'iPhone 11',supplier:'smart48',preview:true,fresh:true},
        {session,maxPages:1,timeoutMs:12000,now});
    }catch{
      data={suppliers:[{supplierId:'smart48',status:'error'}]};
    }
    recordSmart48(db,data,{...options,probe:true});
    const retrySeconds=data.suppliers?.find(item=>item.supplierId==='smart48')?.errors?.find(row=>row.retrySeconds)?.retrySeconds;
    return {...smart48Status(db,options),...(retrySeconds?{retrySeconds}:{})};
  })().finally(()=>{check.pending=null;check.until=now()+probeDelay;});
  return check.pending;
}
