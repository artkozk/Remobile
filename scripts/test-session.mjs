import assert from 'node:assert/strict';
import {createAuth,passwordHash} from '../server/self-host/auth.mjs';
import {openDatabase} from '../server/self-host/database.mjs';

const start=Date.UTC(2026,0,1);
const expiresAt=start+30*24*60*60*1000;
let time=start;
const username='owner@example.test',password='synthetic-test-password';
const options={username,hash:passwordHash(password),secret:'test-signing-secret-at-least-32-bytes',now:()=>time};
const auth=createAuth(options);

assert.equal(auth.login(username,'wrong-password','test').status,401);
const {status,cookie}=auth.login(username,password,'test');
assert.equal(status,200);
assert.match(cookie,/Max-Age=2592000/);
assert.match(cookie,/; HttpOnly; SameSite=Lax/);
assert.match(cookie,/; Secure$/);
const sent=cookie.split(';',1)[0];
const request=()=>new Request('https://example.test/',{headers:{Cookie:sent}});
const payload=sent.slice('remobile_session='.length).split('.')[0];
assert.deepEqual(JSON.parse(Buffer.from(payload,'base64url')),{user:username,expires:expiresAt});
time=expiresAt-1;
assert.equal(auth.authenticated(request()),true);
time=expiresAt;
assert.equal(auth.authenticated(request()),false);
assert.match(auth.logoutCookie,/^remobile_session=; Path=\/;.*Max-Age=0; Secure$/);

// Keep the same registry across independent instances. A new, empty registry
// would reject a valid cookie even without any signature verification.
time=start;
const db=openDatabase(':memory:');
try{
  const config={...options,sqlite:db.sqlite};
  const first=createAuth(config);
  const issued=first.login(username,password,'test');
  assert.equal(issued.status,200);
  const replay=()=>new Request('https://example.test/',{headers:{cookie:issued.cookie.split(';',1)[0]}});
  const restarted=createAuth(config);
  assert.equal(restarted.authenticated(replay()),true);
  const rotated=createAuth({...config,secret:'another-test-signing-secret-used-for-rotation'});
  assert.equal(rotated.authenticated(replay()),false);
  assert.equal(restarted.authenticated(replay()),true);
  assert.equal(restarted.logout(replay()),true);
  assert.equal(first.authenticated(replay()),false);
  assert.equal(createAuth(config).authenticated(replay()),false);
}finally{db.close();}
console.log('Проверены срок 30 дней, повторное открытие сеанса, смена ключа и отзыв при выходе.');
