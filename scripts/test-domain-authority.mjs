import assert from 'node:assert/strict';
import {matchesHost} from '../server/http.mjs';
import {startWhenReady} from '../server/portal/index.mjs';

const base=new URL('https://service.invalid');
for(const name of ['service.invalid','SERVICE.invalid:443','service.invalid:443'])
  assert(matchesHost(name,base));
for(const name of [undefined,{},'service.invalid:443:443','service.invalid:80','service.invalid:0443',
  'service.invalid.','service.invalid@host','service.invalid/path','service.invalid,service.invalid',
  'service.invalid\n','service.invalid#','service.invalid:','%73ervice.invalid',' service.invalid'])
  assert(!matchesHost(name,base));
for(const url of ['http://service.invalid','https://service.invalid:8443','http://[::1]:8080']){
  const parsed=new URL(url);
  assert(matchesHost(parsed.host,parsed));
  assert(!matchesHost('service.invalid:443',parsed));
}
const fail=()=>{throw Object.assign(new Error('wait'),{code:'ERR_SQLITE_ERROR',errcode:14});};
const waits=[];
const tick=async n=>waits.push(n);
assert.equal(await startWhenReady(()=>waits.length===2?'ready':fail(),tick),'ready');
assert.deepEqual(waits,[100,200]);
waits.length=0;
await assert.rejects(startWhenReady(fail,tick),/wait/);
assert.deepEqual(waits,[100,200,400,800,1000]);
waits.length=0;
for(const error of [new Error('config'),Object.assign(new Error('corrupt'),{code:'ERR_SQLITE_ERROR',errcode:11})])
  await assert.rejects(startWhenReady(()=>{throw error;},tick),e=>e===error);
assert.equal(waits.length,0);
console.log('Authority and bounded read-only portal startup checks passed.');
