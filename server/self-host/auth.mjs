import {randomBytes,scryptSync,timingSafeEqual,createHmac} from 'node:crypto';
const sessionAgeSeconds=30*24*60*60;
export function passwordHash(password,salt=randomBytes(16).toString('hex')){return salt+':'+scryptSync(password,salt,64).toString('hex');}
export function passwordMatches(password,stored){try{const [salt,expected]=stored.split(':');const actual=scryptSync(password,salt,64),value=Buffer.from(expected,'hex');return actual.length===value.length&&timingSafeEqual(actual,value);}catch{return false;}}
export function createAuth({username,hash,secret,secure=true,now=Date.now}){
  if(!username||!hash||!secret||secret.length<32)throw new Error('Configure shared account and session secret before starting.');
  const attempts=new Map();
  const sessionCookie=(value,maxAge)=>`remobile_session=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure?'; Secure':''}`;
  function sign(value){return createHmac('sha256',secret).update(value).digest('base64url');}
  function authenticated(request){const token=String(request.headers.get('cookie')||'').match(/(?:^|;\s*)remobile_session=([^;]+)/)?.[1];if(!token)return false;const [value,mac]=token.split('.');if(!value||!mac)return false;const expected=Buffer.from(sign(value)),actual=Buffer.from(mac);if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return false;try{const data=JSON.parse(Buffer.from(value,'base64url').toString());return data.user===username&&data.expires>now();}catch{return false;}}
  function login(user,password,ip){
    const at=now(),old=attempts.get(ip);
    if(old&&at-old.at<60000&&old.count>=5)return {status:429,error:'Слишком много попыток. Повторите через минуту.'};
    if(!old||at-old.at>=60000){if(attempts.size>1000)attempts.clear();attempts.set(ip,{at,count:0});}
    attempts.get(ip).count++;
    if(typeof password!=='string'||password.length>200||user!==username||!passwordMatches(password,hash))return {status:401,error:'Проверьте имя пользователя и пароль.'};
    attempts.delete(ip);
    const expires=at+sessionAgeSeconds*1000;
    const value=Buffer.from(JSON.stringify({user:username,expires})).toString('base64url');
    return {status:200,cookie:sessionCookie(`${value}.${sign(value)}`,sessionAgeSeconds)};
  }
  return {authenticated,login,logoutCookie:sessionCookie('',0)};
}
