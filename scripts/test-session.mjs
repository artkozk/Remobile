import assert from 'node:assert/strict';
import {createAuth,passwordHash} from '../server/self-host/auth.mjs';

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
assert.equal(createAuth({...options,secret:'another-test-signing-secret-used-for-rotation'}).authenticated(request()),false);
time=expiresAt;
assert.equal(auth.authenticated(request()),false);
assert.match(auth.logoutCookie,/^remobile_session=; Path=\/;.*Max-Age=0; Secure$/);
console.log('Сессия сохраняется 30 дней, истекает в срок и сбрасывается при смене ключа.');
