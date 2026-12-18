import {createHash,createHmac,randomBytes,randomUUID} from 'node:crypto';
import {attemptLimit} from './auth.mjs';
import {StaffError,forbidden} from './staff.mjs';

const lifetime=24*60*60*1000;
const unavailable=()=>new StaffError('Код неверный или уже недействителен. Проверьте код или попросите владельца о новом приглашении.',400,'invitation_invalid');

export function createInvitations({sqlite,staff,username,hash,secret}){
  const attempts=attemptLimit();
  const signingKey=createHmac('sha256',secret).update(JSON.stringify(['remobile-invitation-v1',username,hash])).digest();
  const issuerKey=createHash('sha256').update(signingKey).digest('hex');
  const digest=code=>createHmac('sha256',signingKey).update(code).digest('hex');
  const prune=sqlite.prepare('DELETE FROM remobile_staff_invitations WHERE expires<=? OR issuer_key<>?');
  // A new owner password hash or signing key invalidates pending invitations.
  // Remove their name reservations at startup, even before a new code is issued.
  prune.run(Date.now(),issuerKey);

  function transaction(work){
    sqlite.exec('SAVEPOINT invitation');
    try{
      const result=work();
      sqlite.exec('RELEASE invitation');
      return result;
    }catch(error){
      sqlite.exec('ROLLBACK TO invitation; RELEASE invitation');
      throw error;
    }
  }

  function list(actor){
    if(actor.role!=='owner')forbidden();
    const rows=sqlite.prepare('SELECT id,name,role,scope,expires FROM remobile_staff_invitations WHERE issuer_key=? AND expires>? ORDER BY created_at DESC')
      .all(issuerKey,Date.now());
    return {invitations:rows.map(({expires,...row})=>({...row,expiresAt:new Date(expires).toISOString()}))};
  }

  function change(actor,body){
    if(actor.role!=='owner')forbidden();
    if(!['create','cancel'].includes(body?.action))throw new StaffError('Выберите действие с приглашением.');
    return transaction(()=>{
      const now=Date.now();
      prune.run(now,issuerKey);
      const audit=sqlite.prepare('INSERT INTO remobile_staff_log (actor,username,action,role,scope,at) VALUES (?,?,?,?,?,?)');
      const at=new Date(now).toISOString();
      if(body.action==='cancel'){
        const removed=typeof body.id==='string'&&sqlite.prepare('DELETE FROM remobile_staff_invitations WHERE id=? AND issuer_key=? RETURNING name,role,scope').get(body.id,issuerKey);
        if(!removed)throw new StaffError('Приглашение уже не действует. Обновите список сотрудников.',409,'invitation_missing');
        audit.run(username,removed.name,'cancelInvite',removed.role,removed.scope,at);
        return list(actor);
      }
      const {name,key,role,scope}=staff.profile(body,'',true);
      const id=randomUUID(),code=randomBytes(24).toString('base64url'),expires=now+lifetime;
      sqlite.prepare('INSERT INTO remobile_staff_invitations (id,digest,issuer_key,name,name_key,role,scope,created_at,expires) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id,digest(code),issuerKey,name,key,role,scope,now,expires);
      audit.run(username,name,'invite',role,scope,at);
      return {...list(actor),invitation:{id,name,role,scope,expiresAt:new Date(expires).toISOString()},code};
    });
  }

  function register(body,ip){
    const now=Date.now();
    if(!attempts.allow(ip,now))throw new StaffError('Слишком много попыток. Повторите через минуту.',429,'registration_limited');
    const code=typeof body?.code==='string'?body.code.trim():'';
    if(!/^[a-zA-Z0-9_-]{32}$/.test(code)||Object.keys(body).some(key=>!['username','password','code'].includes(key)))throw unavailable();
    transaction(()=>{
      // DELETE ... RETURNING is the claim. A validation or write failure rolls
      // back both it and the nested account + audit savepoint. Never trust a
      // name, role, scope or owner identity from the registration form.
      const invitation=sqlite.prepare('DELETE FROM remobile_staff_invitations WHERE digest=? AND issuer_key=? AND expires>? RETURNING name,role,scope')
        .get(digest(code),issuerKey,now);
      if(!invitation)throw unavailable();
      staff.change({id:'owner',role:'owner',username},{
        action:'create',...invitation,username:body.username,password:body.password,
      },{registration:true});
    });
    attempts.clear(ip);
    return {ok:true};
  }
  return {list,change,register};
}
