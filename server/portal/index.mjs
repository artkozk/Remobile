import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {isIP} from 'node:net';
import {readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {setTimeout as delay} from 'node:timers/promises';
import {portalOrigins,portalRequestOrigin} from '../http.mjs';
import {openPortal} from './storage.mjs';
import {customerCookieName} from './customer.mjs';
import {render,paths,searchItems,oldMedia} from './site.mjs';

const types={css:'text/css',js:'text/javascript',woff2:'font/woff2',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',avif:'image/avif',ico:'image/x-icon'};
const publicFile=/^\/(?:portal\/(?:(?:site|original|workshop)\.css|site\.js|account\.js|media\/[a-zA-Z0-9._-]+\.(?:png|webp|jpe?g|avif|ico))|fonts\/inter-(?:cyrillic|latin|latin-ext)\.woff2)$/;
const security={
  'content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'referrer-policy':'no-referrer','x-content-type-options':'nosniff','x-frame-options':'DENY',
  'cross-origin-resource-policy':'same-origin','permissions-policy':'camera=(), microphone=(), geolocation=()',
  'cache-control':'no-store'
};
const response=(body,type='text/html',status=200,headers={})=>new Response(body,{status,headers:{'Content-Type':type+'; charset=utf-8',...headers}});
const error=(status,message='Запрос отклонён.')=>Response.json({error:message},{status});
const maxSize=24576;
async function payload(req){
  if(Number(req.headers['content-length']||0)>maxSize)return null;
  let length=0;
  const chunks=[];
  for await(const chunk of req.iterator({destroyOnReturn:false})){
    length+=chunk.length;
    if(length>maxSize)return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function startPortal({origin=process.env.REMOBILE_PORTAL_ORIGIN,alias=process.env.REMOBILE_PORTAL_ALIAS||'',port=Number(process.env.PORTAL_PORT||2165),
  dbPath=process.env.REMOBILE_DB,portalDbPath=process.env.REMOBILE_PORTAL_DB,trustProxy=process.env.PORTAL_TRUST_PROXY==='1',
  staffLogin=process.env.REMOBILE_UNIFIED_LOGIN==='1'}={}){
  const bases=portalOrigins(origin,alias),base=bases[0];
  const local=base.protocol==='http:'&&/^127\.\d+\.\d+\.\d+$/.test(base.hostname);
  if(origin!==base.origin||(!local&&base.protocol!=='https:')||base.username||base.password||!dbPath||!portalDbPath)
    throw Error('A fixed portal origin and separate stores are required');
  const db={sqlite:new DatabaseSync(dbPath,{readOnly:true})};
  let api;
  try{
    db.sqlite.exec('PRAGMA busy_timeout=5000; PRAGMA query_only=ON');
    db.sqlite.prepare('SELECT revision FROM remobile_workspaces LIMIT 1').get();
    api=openPortal({db,dbPath,portalDbPath,origin,alias});
  }catch(error){db.sqlite.close();throw error;}
  const cookiePrefix=customerCookieName(origin)+'=';
  const sitemap='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
    paths.map(path=>'<url><loc>'+origin+encodeURI(path)+'</loc></url>').join('')+'</urlset>';
  async function handle(req){
    const requestOrigin=portalRequestOrigin(req,bases);
    if(!requestOrigin||!/^\/(?!\/)/.test(req.url)||req.url.includes('\\')||req.url.length>2048)return error(403);
    const url=new URL(req.url,requestOrigin);
    const path=url.pathname;
    if(url.origin!==requestOrigin)return error(403);
    if(path.startsWith('/api/customer/')){
      if(!['GET','POST'].includes(req.method)||url.search)return error(400);
      if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return error(403);
      const headers=new Headers();
      for(const key of ['origin','content-type','sec-fetch-site']){
        if(typeof req.headers[key]==='string')headers.set(key,req.headers[key]);
      }
      const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookiePrefix));
      if(cookies.length===1)headers.set('cookie',cookies[0]);
      let body;
      if(req.method==='POST'){
        if(!/^application\/json(?:\s*;|$)/i.test(headers.get('content-type')||''))return error(415);
        body=await payload(req);
        if(!body)return error(413,'Слишком большой запрос.');
      }
      const ip=req.headers['x-real-ip'];
      const peer=trustProxy&&typeof ip==='string'&&isIP(ip)?ip:req.socket.remoteAddress;
      return api.handle(new Request(url,{method:req.method,headers,body}),peer);
    }
    if(!['GET','HEAD'].includes(req.method))return error(405);
    if(path==='/health')return Response.json({ok:true,app:'Remobile Portal'});
    if(path==='/robots.txt')return response(local?'User-agent: *\nDisallow: /':'User-agent: *\nDisallow: /api/\nDisallow: /cabinet/\nSitemap: '+origin+'/sitemap.xml','text/plain');
    if(path==='/sitemap-index.xml')return response('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>'+origin+'/sitemap-0.xml</loc></sitemap></sitemapindex>','application/xml');
    if(path==='/sitemap.xml'||path==='/sitemap-0.xml')return response(sitemap,'application/xml');
    if(path==='/portal/search.json')return Response.json(searchItems,{headers:{'Cache-Control':'no-cache'}});
    const asset=oldMedia.get(path)||path;
    if(publicFile.test(asset)){
      const file=await readFile(new URL('../../public'+asset,import.meta.url));
      return new Response(file,{headers:{'Content-Type':types[asset.split('.').pop()],'Cache-Control':path.includes('/media/')||path.includes('/fonts/')?'public, max-age=3600':'no-cache'}});
    }
    if(!path.endsWith('/')&&(paths.includes(path+'/')||path==='/cabinet'))return Response.redirect(requestOrigin+path+'/',308);
    const found=paths.includes(path)||path==='/cabinet/';
    const widgetPage=path==='/'||path==='/kontakty/';
    const headers=widgetPage?{'content-security-policy':security['content-security-policy']+'; frame-src https://yandex.ru'}:{};
    return response(render(found?path:null,origin,{staffLogin}),'text/html',found?200:404,headers);
  }
  const server=createServer({requestTimeout:15000,headersTimeout:10000,maxHeaderSize:12288},async(req,res)=>{
    try{
      const answer=await handle(req);
      const headers={...security,...Object.fromEntries(answer.headers)};
      if(local||req.url.startsWith('/cabinet'))headers['X-Robots-Tag']='noindex, nofollow';
      let data=Buffer.from(await answer.arrayBuffer());
      if(data.length>1024&&/^(text\/|application\/(json|xml))/.test(headers['content-type']||'')&&!req.url.startsWith('/api/')){
        headers.Vary='Accept-Encoding';
        if(/(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding']||'')){
          headers['Content-Encoding']='gzip';data=gzipSync(data,{level:4});
        }
      }
      headers['Content-Length']=data.length;
      if(!req.complete){headers.Connection='close';req.resume();}
      res.writeHead(answer.status,headers);res.end(req.method==='HEAD'?undefined:data);
    }catch(e){
      const status=e?.code==='ENOENT'?404:500;
      if(!res.headersSent)res.writeHead(status,{...security,'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify({error:status===404?'Страница не найдена.':'Сервис временно недоступен. Повторите позже.'}));
    }
  });
  server.listen(port,'127.0.0.1');
  server.once('close',()=>{api.close();db.sqlite.close();});
  return server;
}
// A read-only process can start just before the CRM has created the WAL
// sidecars. Retry only an unavailable SQLite file, with a bounded delay.
// Never create a substitute workspace or relax filesystem permissions.
export async function startWhenReady(start=startPortal,sleep=delay){
  const waits=[100,200,400,800,1000];
  for(let n=0;;n++){
    try{return start();}
    catch(error){
      if(error.code!=='ERR_SQLITE_ERROR'||error.errcode!==14||n>=waits.length)throw error;
      await sleep(waits[n]);
    }
  }
}
if(import.meta.main){
  process.umask(0o077);
  const server=await startWhenReady();
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close());
}
