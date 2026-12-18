import {createHash,randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

export const digest=value=>createHash('sha256').update(value).digest('hex');
export const timestamp=ms=>new Date(ms).toISOString();
export class CustomerError extends Error {
  constructor(status,message){super(message);this.status=status;}
}
export function fail(status,message){throw new CustomerError(status,message);}

export function migrate(sqlite){
  sqlite.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS customer_accounts (
      id TEXT PRIMARY KEY NOT NULL, login TEXT NOT NULL, login_key TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL, created_at INTEGER NOT NULL, consent_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS customer_identifiers (
      customer_id TEXT PRIMARY KEY NOT NULL CHECK(length(customer_id)=8 AND customer_id NOT GLOB '*[^0-9]*' AND substr(customer_id,1,1)<>'0'),
      identity_key TEXT UNIQUE NOT NULL, created_at INTEGER NOT NULL,
      account_id TEXT REFERENCES customer_accounts(id), bound_at INTEGER,
      is_primary INTEGER NOT NULL DEFAULT 0 CHECK(is_primary IN (0,1))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS customer_primary_number ON customer_identifiers(account_id) WHERE is_primary=1;
    CREATE TRIGGER IF NOT EXISTS customer_reserved_alias BEFORE INSERT ON customer_accounts
      WHEN EXISTS (SELECT 1 FROM customer_identifiers WHERE customer_id=NEW.login_key AND account_id IS NOT NEW.id)
      BEGIN SELECT RAISE(IGNORE); END;
    CREATE TABLE IF NOT EXISTS customer_sessions (
      digest TEXT PRIMARY KEY NOT NULL, account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS customer_sessions_expiry ON customer_sessions(expires);
    CREATE INDEX IF NOT EXISTS customer_sessions_user ON customer_sessions(account_id);
    CREATE TABLE IF NOT EXISTS customer_attempts (
      bucket TEXT PRIMARY KEY NOT NULL, attempts INTEGER NOT NULL, expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS customer_attempts_expiry ON customer_attempts(expires);
    CREATE TABLE IF NOT EXISTS customer_invites (
      order_id TEXT PRIMARY KEY NOT NULL, digest TEXT UNIQUE NOT NULL,
      identity_digest TEXT NOT NULL, expires INTEGER NOT NULL, issued_by TEXT NOT NULL,
      archive_works TEXT, archive_parts TEXT
    );
    CREATE INDEX IF NOT EXISTS customer_invites_expiry ON customer_invites(expires);
    CREATE TABLE IF NOT EXISTS customer_links (
      order_id TEXT PRIMARY KEY NOT NULL, identity_digest TEXT NOT NULL,
      account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
      linked_at INTEGER NOT NULL, issued_by TEXT NOT NULL, archive_works TEXT, archive_parts TEXT
    );
    CREATE INDEX IF NOT EXISTS customer_links_user ON customer_links(account_id);
    CREATE TABLE IF NOT EXISTS customer_feedback (
      id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, contact TEXT NOT NULL, message TEXT NOT NULL,
      created_at TEXT NOT NULL, consent_at TEXT NOT NULL, processed_at TEXT, processed_by TEXT
    );
    CREATE INDEX IF NOT EXISTS customer_feedback_queue ON customer_feedback((processed_at IS NOT NULL),created_at DESC,id);
  `);
  // An early local preview did not record consent. Never invent a date for old rows.
  transaction(sqlite,()=>{
    if(!sqlite.prepare('PRAGMA table_info(customer_accounts)').all().some(column=>column.name==='consent_at')){
      sqlite.exec('ALTER TABLE customer_accounts ADD COLUMN consent_at TEXT');
    }
    // Both services may start together. Keep the schema check and ALTER under
    // the same write lock. Existing codes and links remain unpublished (NULL).
    for(const table of ['customer_invites','customer_links']){
      const columns=sqlite.prepare('PRAGMA table_info('+table+')').all();
      for(const field of ['archive_works','archive_parts']){
        if(!columns.some(column=>column.name===field))sqlite.exec('ALTER TABLE '+table+' ADD COLUMN '+field+' TEXT');
      }
    }
    sqlite.prepare('DELETE FROM customer_invites WHERE expires<=?').run(Date.now());
  });
}

// No async work or requests to CRM inside a write transaction.
export function transaction(sqlite,change){
  sqlite.exec('BEGIN IMMEDIATE');
  try{
    const result=change();
    sqlite.exec('COMMIT');
    return result;
  }catch(error){
    sqlite.exec('ROLLBACK');
    throw error;
  }
}

export function limitAttempts(sqlite){
  const increment=sqlite.prepare(`INSERT INTO customer_attempts (bucket,attempts,expires) VALUES (?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<? RETURNING attempts`);
  const prune=sqlite.prepare('DELETE FROM customer_attempts WHERE expires<=?');
  return (key,maximum,seconds=60)=>{
    const at=Date.now();
    // Two processes can share the counter. Never store an IP, login or contact here.
    prune.run(at);
    if(!increment.get(digest(key),at+seconds*1000,maximum)){
      fail(429,'Слишком много попыток. Попробуйте позже.');
    }
  };
}

const derive=promisify(scrypt);
const factor={N:32768,r:8,p:3,maxmem:48*1024*1024};
let running=0;
async function deriveKey(password,salt){
  if(running>=2)fail(429,'Сервис входа занят. Повторите через несколько секунд.');
  running++;
  try{return await derive(password,salt,32,factor);}
  finally{running--;}
}
function validatePassword(password){
  if(typeof password!=='string'||password.length>128||password.trim().length<10||!password.isWellFormed()){
    fail(400,'Введите пароль от 10 до 128 символов.');
  }
}
async function hash(password){
  const salt=randomBytes(16);
  const bytes=await deriveKey(password,salt);
  return ['scrypt-v1',salt.toString('hex'),bytes.toString('hex')].join(':');
}
async function matches(password,stored){
  // Unknown accounts still incur the full derivation cost.
  const [version,salt,expected]=(stored||'').split(':');
  const bytes=await deriveKey(password,salt?Buffer.from(salt,'hex'):randomBytes(16));
  return version==='scrypt-v1'&&expected?.length===64&&timingSafeEqual(bytes,Buffer.from(expected,'hex'));
}

const seconds=7*24*3600;
export function customerCookieName(origin){
  const url=new URL(origin);
  return url.protocol==='https:'?'__Host-remobile_customer':'remobile_customer_'+(url.port||'default');
}

export function accountsFor(sqlite,origin,limit){
  const name=customerCookieName(origin);
  const secure=origin.startsWith('https:');
  const scope=secure?'Path=/; Secure':'Path=/api/customer/';
  const sessionDigest=token=>digest(JSON.stringify([origin,token]));
  const cookie=(token,age)=>name+'='+token+'; '+scope+'; HttpOnly; SameSite=Strict; Max-Age='+age;
  const sessionByKey=sqlite.prepare(`SELECT a.id,a.login FROM customer_accounts a
    JOIN customer_sessions s ON a.id=s.account_id WHERE s.digest=? AND s.expires>?`);
  const byLogin=sqlite.prepare(`SELECT id,login,password_hash FROM customer_accounts WHERE login_key=? OR
    id=(SELECT account_id FROM customer_identifiers WHERE customer_id=?) LIMIT 2`);
  const storedPassword=sqlite.prepare('SELECT password_hash FROM customer_accounts WHERE id=?');
  const dropSession=sqlite.prepare('DELETE FROM customer_sessions WHERE digest=?');
  function session(request){
    const cookies=(request.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));
    const token=cookies[0]?.slice(name.length+1);
    if(cookies.length!==1||!/^[a-zA-Z0-9_-]{43}$/.test(token||''))return null;
    const key=sessionDigest(token);
    const user=sessionByKey.get(key,Date.now());
    return user?{...user,key}:null;
  }
  function logout(previous){
    if(previous)dropSession.run(previous.key);
    return cookie('',0);
  }
  function issue(id,previous){
    if(previous)dropSession.run(previous.key);
    const at=Date.now(),token=randomBytes(32).toString('base64url');
    sqlite.prepare('DELETE FROM customer_sessions WHERE expires<=?').run(at);
    sqlite.prepare('INSERT INTO customer_sessions (digest,account_id,expires) VALUES (?,?,?)')
      .run(sessionDigest(token),id,at+seconds*1000);
    return cookie(token,seconds);
  }
  async function signIn(register,body,ip,previous){
    limit((register?'register:':'login:')+ip,register?5:15,register?600:60);
    const login=typeof body.login==='string'?body.login.normalize('NFKC').trim():'';
    if(!/^[a-zA-Zа-яА-ЯёЁ0-9_.@+\-]{3,64}$/.test(login)||!/[а-яёa-z0-9]/i.test(login)){
      fail(400,'Логин от 3 до 64 символов. Используйте буквы, цифры и знаки . _ @ + -');
    }
    const key=login.toLowerCase(),password=body.password;
    if(register){
      if(body.consent!==true)fail(400,'Для регистрации подтвердите согласие на обработку данных.');
      if(/^\d{8}$/.test(login))fail(400,'Восьмизначный номер выдаёт сервис. Для регистрации выберите другой логин.');
      validatePassword(password);
      const passwordHash=await hash(password);
      const id=randomUUID();
      return transaction(sqlite,()=>{
        const now=Date.now();
        const created=sqlite.prepare(`INSERT INTO customer_accounts (id,login,login_key,password_hash,created_at,consent_at)
          VALUES (?,?,?,?,?,?) ON CONFLICT(login_key) DO NOTHING`).run(id,login,key,passwordHash,now,timestamp(now));
        if(!created.changes)fail(409,'Этот логин недоступен. Выберите другой или войдите.');
        return {id,login,cookie:issue(id,previous)};
      });
    }
    const matchesLogin=byLogin.all(key,key);
    const user=matchesLogin.length===1?matchesLogin[0]:null;
    limit('account-login:'+(user?.id||key),8,60);
    const deny=()=>fail(401,'Проверьте логин и пароль.');
    if(typeof password!=='string'||password.length>128||!password.isWellFormed()||
        !await matches(password,user?.password_hash)||!user)deny();
    return transaction(sqlite,()=>{
      // A concurrent password change must invalidate a login still finishing scrypt.
      if(storedPassword.get(user.id)?.password_hash!==user.password_hash)deny();
      return {id:user.id,login:user.login,cookie:issue(user.id,previous)};
    });
  }
  async function activate(body,ip,previous,orders){
    limit('activate-ip:'+ip,8,600);
    const {password,customerId,code}=body;
    if(body.consent!==true)fail(400,'Для активации подтвердите согласие на обработку данных.');
    if(typeof customerId!=='string'||!/^[1-9]\d{7}$/.test(customerId))fail(400,'Введите 8 цифр ID клиента.');
    limit('activate-id:'+customerId,6,60);
    if(typeof code==='string')limit('activate-code:'+code.trim(),6,60);
    validatePassword(password);
    const passwordHash=await hash(password);
    // Re-read the code and CRM recipient after scrypt. Neither an obsolete code
    // nor a failed session write may strand a new account or consume the invite.
    const connect=orders.prepareClaim(code);
    return transaction(sqlite,()=>{
      const id=randomUUID(),now=Date.now();
      // Reserve the login only after the grant has bound this ID. This private
      // temporary key cannot be entered through a login form or survive rollback.
      sqlite.prepare(`INSERT INTO customer_accounts (id,login,login_key,password_hash,created_at,consent_at)
        VALUES (?,?,?,?,?,?)`).run(id,customerId,'~'+id,passwordHash,now,timestamp(now));
      connect(id,customerId);
      sqlite.prepare('UPDATE customer_accounts SET login_key=? WHERE id=?').run(customerId,id);
      return {id,login:customerId,cookie:issue(id,previous)};
    });
  }
  async function changePassword(user,body,ip){
    limit('password-ip:'+ip,12);
    limit('password:'+user.id,5);
    const {oldPassword,password}=body;
    validatePassword(password);
    const previous=storedPassword.get(user.id)?.password_hash;
    if(typeof oldPassword!=='string'||oldPassword.length>128||!oldPassword.isWellFormed()||
        !await matches(oldPassword,previous))fail(400,'Проверьте текущий пароль.');
    if(password===oldPassword)fail(400,'Новый пароль должен отличаться от текущего.');
    const next=await hash(password);
    return transaction(sqlite,()=>{
      if(!sessionByKey.get(user.key,Date.now())||
         !sqlite.prepare('UPDATE customer_accounts SET password_hash=? WHERE id=? AND password_hash=?')
           .run(next,user.id,previous).changes)fail(401,'Войдите заново.');
      sqlite.prepare('DELETE FROM customer_sessions WHERE account_id=?').run(user.id);
      return issue(user.id);
    });
  }
  return {session,signIn,activate,changePassword,logout};
}
