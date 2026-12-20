// Production-package smoke and restore test. No CRM data or environment inherited.
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {once} from 'node:events';
import {mkdtempSync,rmSync,readFileSync,symlinkSync,unlinkSync,rmdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {startPortal} from '../server/portal/index.mjs';
import {snapshot,restore} from './portal-backup.mjs';

const dir=mkdtempSync(join(tmpdir(),'portal-release-'));
const dbPath=join(dir,'db.sqlite'),portalDbPath=join(dir,'portal.sqlite');
const catalog=JSON.parse(readFileSync(new URL('../server/portal/catalog.json',import.meta.url)));
const host='127.0.0.4:12162',origin='http://'+host;
const db=openDatabase(dbPath);
let server;
function get(path,body,headers={}){
  return new Promise((resolve,reject)=>{
    const req=request({hostname:'127.0.0.1',port:server.address().port,path,method:body?'POST':'GET',
      headers:{host,...(body?{'content-type':'application/json',origin}:{}),...headers}},res=>{
      const chunks=[];
      res.on('data',chunk=>chunks.push(chunk));
      res.on('end',()=>resolve({code:res.statusCode,headers:res.headers,bytes:Buffer.concat(chunks)}));
    });
    req.on('error',reject);req.end(body?JSON.stringify(body):undefined);
  });
}
try{
  const {revision}=await loadWorkspace(db,'real',false);
  assert.throws(()=>startPortal({origin,port:0,dbPath,portalDbPath:dbPath}));
  assert.throws(()=>startPortal({origin:'http://example.invalid',port:0,dbPath,portalDbPath}));
  server=startPortal({origin,port:0,dbPath,portalDbPath,staffLogin:false});
  await once(server,'listening');
  assert.equal((await get('/health')).code,200);
  assert.equal((await get('/',null,{host:'127.0.0.3:12161'})).code,403);
  const links=new Set();
  for(const page of [...catalog.pages,{path:'/cabinet/'}]){
    const res=await get(page.path);
    assert.equal(res.code,200,page.path);
    const html=res.bytes.toString();
    assert.equal(res.headers['cache-control'],'no-store');
    assert.match(res.headers['content-security-policy'],/frame-ancestors 'none'/);
    assert.equal(res.headers['content-security-policy'].includes('frame-src https://yandex.ru'),
      page.path==='/'||page.path==='/kontakty/',page.path);
    assert.equal(res.headers['x-robots-tag'],'noindex, nofollow');
    assert(html.includes('href="/cabinet/"'));
    if(page.path==='/cabinet/'){
      assert.ok(html.includes('action="/api/customer/login"'));
      assert.ok(!html.includes('/api/sign-in')&&!html.includes('/login#register'));
    }
    if(page.kind==='model')for(const layout of ['desktop','mobile'])
      assert.equal(html.split('data-service="'+layout+'"').length-1,page.services.length,page.path+' '+layout);
    for(const [,value] of html.matchAll(/(?:src|href)="([^"]*)"/g)){
      const url=new URL(value,origin);
      if(url.origin===origin)links.add(url.pathname);
      else assert(['https:','tel:'].includes(url.protocol));
    }
  }
  assert.equal(catalog.pages.length,134);
  const known=new Set(catalog.pages.map(p=>p.path));
  for(const url of links)if(!known.has(url))assert.equal((await get(url)).code,200,url);
  for(const asset of catalog.media){
    for(const path of [asset.path,asset.source]){
      const res=await get(path);
      assert.equal(res.code,200,path);
      assert.equal(createHash('sha256').update(res.bytes).digest('hex'),asset.sha256,path);
    }
  }
  const sitemap=(await get('/sitemap.xml')).bytes.toString();
  for(const url of known)assert(sitemap.includes(origin+url+'</loc>'));
  assert(!sitemap.includes('/cabinet'));
  for(const path of ['/api/workspace','/api/portal/feedback','/login','/remobile/app.js','/portal/customer.mjs','/portal/catalog.json','/portal/workshop.json'])
    assert.equal((await get(path)).code,404);
  assert.equal((await get('/api/customer/register',{},{origin:'http://127.0.0.3:12161'})).code,403);
  assert.equal((await get('/api/customer/register',{value:'x'.repeat(25000)})).code,413);
  const password=randomUUID();
  const account=await get('/api/customer/register',{login:'fixture',password,consent:true});
  assert.equal(account.code,200);
  const cookie=account.headers['set-cookie'][0];
  assert.ok(cookie.startsWith('remobile_customer_12162=')&&cookie.includes('HttpOnly')&&cookie.includes('SameSite=Strict'));
  assert.equal((await get('/api/customer/feedback',{name:'Учебный клиент',contact:'demo@example.invalid',message:'Не включается телефон',consent:true})).code,200);
  const fixtures=new DatabaseSync(portalDbPath);
  try{
    fixtures.prepare(`INSERT INTO customer_links(order_id,identity_digest,account_id,linked_at,issued_by,archive_works,archive_parts)
      SELECT 'reviewed','digest',id,1,'test','Пайка','Разъём' FROM customer_accounts`).run();
    fixtures.prepare(`INSERT INTO customer_invites(order_id,identity_digest,digest,expires,issued_by,archive_works)
      VALUES ('pending','digest','unused',?,'test','Не передано')`).run(Date.now()+60000);
  }finally{fixtures.close();}
  const file=await snapshot(portalDbPath,dir);
  const copy=join(dir,'restored.sqlite');
  assert.deepEqual(await restore(file,copy),[1,1,1]);
  await assert.rejects(restore(file,copy));
  await assert.rejects(restore(file,dbPath));
  const saved=new DatabaseSync(copy,{readOnly:true});
  assert.equal(saved.prepare('SELECT count(*) n FROM customer_sessions').get().n,0);
  assert.equal(saved.prepare('SELECT count(*) n FROM customer_invites').get().n,0);
  assert.equal(saved.prepare('SELECT archive_works,archive_parts FROM customer_links').get().archive_works,'Пайка');
  assert.equal(saved.prepare('SELECT archive_parts FROM customer_links').get().archive_parts,'Разъём');
  saved.close();
  // Node canonicalises the module path. The deployment invokes the command via current.
  const link=join(dir,'current'),cliCopy=join(dir,'from-link.sqlite');
  symlinkSync(import.meta.dirname,link,process.platform==='win32'?'junction':'dir');
  try{
    const args=[join(link,'portal-backup.mjs'),'--restore',file,cliCopy];
    execFileSync(process.execPath,args,{stdio:'pipe'});
    const cliDb=new DatabaseSync(cliCopy,{readOnly:true});
    try{
      assert.equal(cliDb.prepare('SELECT count(*) n FROM customer_accounts').get().n,1);
      assert.equal(cliDb.prepare('SELECT count(*) n FROM customer_feedback').get().n,1);
      assert.equal(cliDb.prepare('SELECT count(*) n FROM customer_sessions').get().n,0);
    }finally{cliDb.close();}
    assert.throws(()=>execFileSync(process.execPath,args,{stdio:'pipe'}));
  }finally{if(process.platform==='win32')rmdirSync(link);else unlinkSync(link);}
  assert.equal(JSON.parse((await get('/api/customer/signed-in',null,{cookie:cookie.split(';')[0]})).bytes).signedIn,true);
  assert.equal((await loadWorkspace(db,'real',false)).revision,revision);
  assert(!db.sqlite.prepare("SELECT 1 FROM sqlite_schema WHERE name GLOB 'customer_*'").get());
  console.log('Portal release passed.',catalog.pages.length,'pages,',catalog.media.length,'media pairs, catalog links, isolated session, feedback, backup and restore.');
}finally{
  if(server?.listening)await new Promise(done=>server.close(done));
  db.close();rmSync(dir,{recursive:true,force:true});
}
