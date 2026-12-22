// Match only the configured authority. A client can include the default
// HTTPS port in Host/:authority even when URL.host omits it. Never derive
// the trusted origin from a request, forwarded header or parsed host string.
export function matchesHost(host,base){
  if(typeof host!=='string'||!host||/[^a-zA-Z0-9.:[\]-]/.test(host))return false;
  const name=host.toLowerCase();
  return name===base.host||base.protocol==='https:'&&!base.port&&name===base.hostname+':443';
}
// Only configured origins can become a Request URL. An HTTPS alias has to be
// a distinct host, because a browser does not scope cookies to port numbers.
export function portalOrigins(origin,alias=''){
  const main=new URL(origin);
  if(!alias)return [main];
  const second=new URL(alias);
  for(const [url,value] of [[main,origin],[second,alias]]){
    if(url.protocol!=='https:'||url.origin!==value||!matchesHost(url.host,url)||url.hostname.endsWith('.'))
      throw Error('Portal aliases require two exact HTTPS origins');
  }
  if(main.hostname===second.hostname)throw Error('Portal alias requires a separate host');
  return [main,second];
}

// Nginx preserves Host and drops Forwarded. Forwarding metadata cannot
// authorise a host, repair a missing Origin, or change which session is used.
export function portalRequestOrigin(req,bases){
  const headers=req.headers;
  if(req.headersDistinct.host?.length!==1)return null;
  const base=bases.find(item=>matchesHost(headers.host,item));
  if(!base)return null;
  if((req.method==='POST'||headers.origin!==undefined)&&headers.origin!==base.origin)return null;
  if(headers.forwarded!==undefined||
    headers['x-forwarded-host']!==undefined&&!matchesHost(headers['x-forwarded-host'],base)||
    headers['x-forwarded-proto']!==undefined&&headers['x-forwarded-proto']!==base.protocol.slice(0,-1)||
    headers['x-forwarded-port']!==undefined&&headers['x-forwarded-port']!==(base.port||(base.protocol==='https:'?'443':'80')))return null;
  return base.origin;
}
export const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function identity(request){const user=request.headers.get('oai-authenticated-user-id');return user||(['localhost','127.0.0.1','[::1]'].includes(new URL(request.url).hostname)?'local':null);}
export function sameOrigin(request){return request.headers.get('origin')===new URL(request.url).origin;}
export async function readJSON(request,limit=750000){const reader=request.body?.getReader();if(!reader)throw new Error('Пустой запрос.');let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw new Error('Слишком большой пакет.');}chunks.push(value);}const all=new Uint8Array(size);let at=0;for(const value of chunks){all.set(value,at);at+=value.length;}return JSON.parse(new TextDecoder().decode(all));}
