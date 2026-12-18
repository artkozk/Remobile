import {randomUUID} from 'node:crypto';
import {passwordHash} from './auth.mjs';

export class StaffError extends Error {
  constructor(message,status=400,code='staff_validation'){
    super(message);
    this.name='StaffError';
    this.status=status;
    this.code=code;
  }
}
export function forbidden(){
  throw new StaffError('Недостаточно прав для этого действия.',403,'forbidden');
}
export const privileged=user=>['owner','admin'].includes(user.role);
export const nameKey=value=>typeof value==='string'?value.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase():'';
const roles=['admin','manager','technician'];

function credentials(body){
  if(typeof body.password!=='string'||body.password.trim().length<12||body.password.length>200){
    throw new StaffError('Укажите пароль длиной от 12 до 200 символов.');
  }
  return passwordHash(body.password);
}

export function createStaff(sqlite,ownerUsername){
  const loginKey=nameKey(ownerUsername);
  const fields='id,username,name,role,scope,enabled,revision,updated_at AS updatedAt';
  const fetchId=sqlite.prepare('SELECT '+fields+',password_hash AS hash FROM remobile_staff WHERE id=?');
  const fetchName=sqlite.prepare('SELECT '+fields+',password_hash AS hash FROM remobile_staff WHERE username=?');
  const byId=id=>fetchId.get(id);
  const byUsername=user=>nameKey(user)===loginKey?null:fetchName.get(nameKey(user));
  const ownerAmbiguous=()=>Boolean(fetchName.get(loginKey));
  const masters=()=>sqlite.prepare("SELECT name FROM remobile_staff WHERE enabled=1 AND role='technician' ORDER BY name_key").all().map(row=>row.name);

  function profile(body,id='',owner=false){
    const role=body.role;
    if(!roles.includes(role))throw new StaffError('Выберите роль сотрудника.');
    const name=typeof body.name==='string'?body.name.normalize('NFKC').trim().replace(/\s+/gu,' '):'';
    const key=nameKey(name);
    if(!key||key==='не назначен'||name.length>100||/[,\p{C}]/u.test(name))throw new StaffError('Укажите имя до 100 символов без запятой.');
    const pending=sqlite.prepare('SELECT 1 FROM remobile_staff_invitations WHERE name_key=? AND expires>?').get(key,Date.now());
    if(pending&&owner){
      throw new StaffError('Для этого имени уже есть приглашение. Используйте другое имя или отмените приглашение.');
    }
    if(pending||sqlite.prepare('SELECT id FROM remobile_staff WHERE name_key=? AND id<>?').get(key,id)){
      throw new StaffError('Имя уже занято. Добавьте фамилию, чтобы не перепутать заказы.');
    }
    const scope=role==='technician'?body.scope??'own':'all';
    if(!['own','all'].includes(scope))throw new StaffError('Выберите доступ к заказам.');
    return {name,key,role,scope};
  }

  function list(actor){
    if(!privileged(actor))forbidden();
    const counts=new Map(sqlite.prepare('SELECT account_id,count(*) AS n FROM remobile_sessions WHERE expires>? GROUP BY account_id').all(Date.now()).map(row=>[row.account_id,row.n]));
    const users=[{id:'owner',username:ownerUsername,name:'Владелец',role:'owner',enabled:true,scope:'all',revision:0},
      ...sqlite.prepare('SELECT '+fields+' FROM remobile_staff ORDER BY enabled DESC,name_key').all()];
    const history=sqlite.prepare("SELECT actor,username,action,role,scope,at FROM remobile_staff_log WHERE ?='owner' OR action NOT IN ('invite','cancelInvite') ORDER BY id DESC LIMIT 20").all(actor.role);
    return {users:users.map(user=>({...user,enabled:Boolean(user.enabled),sessions:counts.get(user.id)||0})),history};
  }

  function change(actor,body,{registration=false}={}){
    if(!privileged(actor))forbidden();
    if(!body||!['create','update','disable','enable','revoke'].includes(body.action)){
      throw new StaffError('Выберите действие с сотрудником.');
    }
    const {action}=body,create=action==='create',edit=create||action==='update';
    if(!create&&(typeof body.id!=='string'||body.id==='owner'||body.id===actor.id))forbidden();
    const id=create?randomUUID():body.id;
    const prev=create?null:byId(id);
    if(!create&&!prev)throw new StaffError('Сотрудник не найден.',404,'staff_missing');
    if(actor.role!=='owner'&&(prev?.role==='admin'||body.role==='admin'))forbidden();
    if(prev&&prev.revision!==body.revision)throw new StaffError('Карточка уже изменена. Обновите список сотрудников.',409,'staff_conflict');
    const username=create?nameKey(body.username):prev.username;
    if(!/^[a-zа-яё0-9][a-zа-яё0-9._@+-]{2,99}$/u.test(username)){
      throw new StaffError('Для логина укажите 3–100 букв или цифр. Можно использовать . _ @ + и -');
    }
    if(username===loginKey||create&&byUsername(username))throw new StaffError('Этот логин уже занят.');
    if(!create&&body.username!==undefined&&body.username!==prev.username)throw new StaffError('Логин нельзя изменить.');
    const enabled=action==='disable'?0:action==='enable'||create?1:prev.enabled;
    const reset=create||action==='update'&&body.password!==undefined&&body.password!=='';
    const hash=reset?credentials(body):prev.hash;
    const at=new Date().toISOString();
    // Synchronous savepoint keeps account, revoked sessions and audit trail together.
    sqlite.exec('SAVEPOINT staff_change');
    try{
      const {name,key,role,scope}=profile(edit?body:prev,id,actor.role==='owner');
      if(create){
        sqlite.prepare('INSERT INTO remobile_staff (id,username,name,name_key,role,scope,password_hash,updated_at) VALUES (?,?,?,?,?,?,?,?)')
          .run(id,username,name,key,role,scope,hash,at);
      }else{
        const result=sqlite.prepare('UPDATE remobile_staff SET name=?,name_key=?,role=?,scope=?,password_hash=?,enabled=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?')
          .run(name,key,role,scope,hash,enabled,at,id,prev.revision);
        if(!result.changes)throw new StaffError('Сотрудник изменён. Обновите список.',409,'staff_conflict');
        sqlite.prepare('DELETE FROM remobile_sessions WHERE account_id=?').run(id);
      }
      sqlite.prepare('INSERT INTO remobile_staff_log (actor,username,action,role,scope,at) VALUES (?,?,?,?,?,?)')
        .run(registration?username:actor.username,username,registration?'register':reset&&!create?'reset':action,role,scope,at);
      sqlite.exec('RELEASE staff_change');
    }catch(error){
      sqlite.exec('ROLLBACK TO staff_change; RELEASE staff_change');
      throw error;
    }
    return registration?{id}:{id,...list(actor)};
  }
  return {byId,byUsername,ownerAmbiguous,masters,list,profile,change};
}
