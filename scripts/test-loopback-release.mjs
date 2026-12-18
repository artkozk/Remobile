// Run from the unpacked server release. All users and SQLite objects exist
// only in this process. No working credentials or vendor network are needed.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {request} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';

process.env={REMOBILE_LOCAL_ONLY:'1'};
globalThis.fetch=async()=>{throw Error('Network disabled for release test');};
const {passwordHash}=await import('../server/self-host/auth.mjs');
const {startServer}=await import('../server/self-host/index.mjs');
const host='127.0.0.3:12161',origin='http://'+host;
const random=()=>randomBytes(32).toString('hex');
const username='fixture-'+random().slice(0,8),password=random();
const server=startServer({dbPath:':memory:',port:0,origin,username,hash:passwordHash(password),secret:random()});
await once(server,'listening');
const get=(path,headers={},body)=>new Promise((resolve,reject)=>{
  const req=request({
    hostname:'127.0.0.1',port:server.address().port,path,
    method:body?'POST':'GET',headers:{host,...(body?{origin,'content-type':'application/json'}:{}),...headers},
    timeout:6000
  },async res=>{
    const chunks=[];
    for await(const part of res)chunks.push(part);
    const bytes=Buffer.concat(chunks);
    resolve({code:res.statusCode,headers:res.headers,bytes,json:()=>JSON.parse(bytes.toString())});
  });
  req.on('error',reject);req.on('timeout',()=>req.destroy(new Error('Timeout')));
  req.end(body&&JSON.stringify(body));
});
try{
  assert.equal(server.address().address,'127.0.0.1');
  assert.equal((await get('/health',{host:'127.0.0.1:12160'})).code,403);
  assert.deepEqual((await get('/health')).json(),{ok:true,app:'Remobile'});
  const redirect=await get('/');
  assert.equal(redirect.code,302);
  assert.equal(redirect.headers.location,origin+'/login');
  assert.equal((await get('/api/workspace')).code,401);
  assert.equal((await get('/api/login',{origin:'http://127.0.0.1:12160'},{username,password})).code,403);
  const auth=await get('/api/login',{}, {username,password});
  assert.equal(auth.code,200);
  const raw=auth.headers['set-cookie'][0];
  assert(raw.startsWith('remobile_session_12161=')&&raw.includes('HttpOnly')&&raw.includes('SameSite=Lax'));
  const cookie=raw.split(';')[0],client=auth.json().client;
  assert(client&&typeof client==='string');
  const headers={cookie,'x-remobile-client':client};
  assert.equal((await get('/api/workspace',{cookie})).code,401);
  assert.equal((await get('/api/session',headers)).json().session.role,'owner');
  const workspace=(await get('/api/workspace?mode=real',headers)).json();
  assert.equal(workspace.revision,0);
  for(const key of ['orders','stock','transactions','purchases','catalog','movements'])assert.equal(workspace.state[key].length,0,key);
  const index=await get('/',headers);
  assert.equal(index.code,200);
  assert(!index.bytes.toString().includes('preview-controls'));
  const paths=new Set([...index.bytes.toString().matchAll(/(?:src|href)="(\/(?:remobile|fonts)\/[^"]+)"/g)].map(m=>m[1]));
  for(const asset of ['/remobile/repair-flow.js','/remobile/catalog-file.js','/remobile/views.js','/remobile/orders-list.js','/fonts/pt-root-bold.woff'])paths.add(asset);
  for(const path of paths){
    const res=await get(path,headers);
    assert.equal(res.code,200,path);
    assert(res.bytes.equals(await readFile(new URL('../public'+path,import.meta.url))),path);
  }
  assert.equal((await get('/api/logout',headers,{})).code,200);
  assert.equal((await get('/api/session',headers)).code,401);
  console.log('Release OK: isolated listener, origin, login, owner, client binding, empty workspace, '+paths.size+' assets, logout.');
}finally{
  await new Promise(resolve=>server.remobileShutdown(resolve));
}
