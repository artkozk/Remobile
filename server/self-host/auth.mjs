import {randomBytes,scryptSync,timingSafeEqual,createHmac,createHash} from 'node:crypto';

const sessionAgeSeconds=30*24*60*60;
const digest=value=>createHash('sha256').update(value).digest('hex');
const fromCookie=(request,name)=>request.headers.get('cookie')?.split(';').map(pair=>pair.trim())
  .find(pair=>pair.startsWith(name+'='))?.slice(name.length+1);

export function passwordHash(password,salt=randomBytes(16).toString('hex')){
  return salt+':'+scryptSync(password,salt,64).toString('hex');
}
export function passwordMatches(password,stored){
  try{
    const [salt,expected]=stored.split(':');
    const actual=scryptSync(password,salt,64),value=Buffer.from(expected,'hex');
    return actual.length===value.length&&timingSafeEqual(actual,value);
  }catch{return false;}
}

// Each login is individually revocable. Only the digest of the cookie is persisted.
// The memory registry is used by standalone createAuth tests without SQLite.
function sessionRegistry(sqlite){
  if(!sqlite){
    const records=new Map();
    return {
      get:key=>records.get(key)?.id,
      save(key,id,expires,at){
        for(const [k,v] of records)if(v.expires<=at)records.delete(k);
        records.set(key,{id,expires});
      },
      remove:key=>records.delete(key),
    };
  }
  const lookup=sqlite.prepare('SELECT account_id FROM remobile_sessions WHERE digest=?');
  const insert=sqlite.prepare('INSERT INTO remobile_sessions (digest,account_id,expires) VALUES (?,?,?)');
  const prune=sqlite.prepare('DELETE FROM remobile_sessions WHERE expires<=?');
  const remove=sqlite.prepare('DELETE FROM remobile_sessions WHERE digest=?');
  return {
    get:key=>lookup.get(key)?.account_id,
    save(key,id,expires,at){prune.run(at);insert.run(key,id,expires);},
    remove:key=>remove.run(key),
  };
}

// Login and invitation redemption get separate buckets so that a mistyped
// invitation cannot lock the owner out of the service on a shared connection.
export function attemptLimit(){
  const attempts=new Map();
  return {
    allow(ip,at){return Boolean(this.reserve(ip,at));},
    reserve(ip,at){
      let entry=attempts.get(ip);
      if(!entry||at-entry.at>=60000){
        if(attempts.size>=1000)attempts.delete(attempts.keys().next().value);
        entry={at,count:0};
        attempts.set(ip,entry);
      }
      if(entry.count>=5)return false;
      entry.count++;
      // Only refund this reservation, never a later window or another
      // request after a concurrent successful login has reset the bucket.
      let held=true;
      return ()=>{if(held&&attempts.get(ip)===entry)entry.count--;held=false;};
    },
    clear:ip=>attempts.delete(ip),
  };
}

export function createAuth({username,hash,secret,secure=true,now=Date.now,staff,sqlite,clientOrigin='',attempts=attemptLimit()}){
  if(!username||!hash||!secret||secret.length<32)throw new Error('Configure owner and session secret before starting.');
  const owner={id:'owner',username,name:username,role:'owner',scope:'all',enabled:true,hash};
  const sessions=sessionRegistry(sqlite);
  const ownerLogin=username.trim().toLowerCase();
  // A cookie is shared by all ports on the same host. For local SSH access
  // a second, origin-scoped value must accompany every protected API request.
  const cookieName=clientOrigin?(secure?'__Host-remobile_office':'remobile_session_'+(new URL(clientOrigin).port||'default')):'remobile_session';
  const clientFor=token=>createHmac('sha256',secret).update(JSON.stringify(['remobile-client-v1',clientOrigin,token])).digest('base64url');
  function clientMatches(request,token){
    if(!clientOrigin)return true;
    const supplied=request.headers.get('x-remobile-client');
    return /^[a-zA-Z0-9_-]{43}$/.test(supplied||'')&&timingSafeEqual(Buffer.from(clientFor(token)),Buffer.from(supplied));
  }
  const sessionCookie=(value,maxAge)=>cookieName+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(secure?'; Secure':'');
  function sign(value,nonce,account){
    return createHmac('sha256',secret).update(JSON.stringify([value,nonce,account.id,account.hash])).digest('base64url');
  }
  function identify(request,{staticAsset=false}={}){
    const token=fromCookie(request,cookieName);
    if(!token||!staticAsset&&!clientMatches(request,token))return null;
    const [value,nonce,mac,extra]=token.split('.');
    if(!value||!nonce||!mac||extra!==undefined)return null;
    const id=sessions.get(digest(token));
    if(!id)return null;
    const account=id==='owner'?owner:staff?.byId(id);
    if(!account?.enabled)return null;
    const expected=Buffer.from(sign(value,nonce,account)),actual=Buffer.from(mac);
    if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return null;
    const data=JSON.parse(Buffer.from(value,'base64url').toString());
    if((!clientOrigin&&data.user!==account.username)||data.expires<=now())return null;
    const {username,name,role,scope}=account;
    return {id,username,name,role,scope};
  }
  function login(user,password,ip,{shared=false}={}){
    const at=now();
    const release=attempts.reserve(ip,at);
    if(!release)return {status:429,error:'Слишком много попыток. Повторите через минуту.'};
    // Keep the exact environment login authoritative after a configuration
    // change. Only permit an alias when it cannot denote a staff account.
    const isOwner=user===username||Boolean(ownerLogin&&typeof user==='string'&&
      user.trim().toLowerCase()===ownerLogin&&!staff?.ownerAmbiguous());
    const account=isOwner?owner:typeof user==='string'&&user.trim().length<=100?staff?.byUsername(user):null;
    // Use the same scrypt work factor for unknown and disabled accounts.
    if(typeof password!=='string'||password.length>200||!passwordMatches(password,account?.hash||hash)||!account?.enabled){
      // A customer with the same name must not get unlimited guesses at
      // an employee's password by signing in to their own account.
      return {status:401,error:'Проверьте имя пользователя и пароль.',...(shared&&!account?{release}:{})};
    }
    attempts.clear(ip);
    const expires=at+sessionAgeSeconds*1000;
    const value=Buffer.from(JSON.stringify(clientOrigin?{expires}:{user:account.username,expires})).toString('base64url');
    const nonce=randomBytes(32).toString('base64url');
    const token=[value,nonce,sign(value,nonce,account)].join('.');
    sessions.save(digest(token),account.id,expires,at);
    return {status:200,cookie:sessionCookie(token,sessionAgeSeconds),...(clientOrigin?{client:clientFor(token)}:{})};
  }
  function logout(request){
    const token=fromCookie(request,cookieName);
    if(!token||!clientMatches(request,token))return false;
    sessions.remove(digest(token));
    return true;
  }
  return {identify,authenticated:request=>Boolean(identify(request)),login,logout,logoutCookie:sessionCookie('',0)};
}
