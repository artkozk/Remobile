// Match only the configured authority. A client can include the default
// HTTPS port in Host/:authority even when URL.host omits it. Never derive
// the trusted origin from a request, forwarded header or parsed host string.
export function matchesHost(host,base){
  if(typeof host!=='string'||!host||/[^a-zA-Z0-9.:[\]-]/.test(host))return false;
  const name=host.toLowerCase();
  return name===base.host||base.protocol==='https:'&&!base.port&&name===base.hostname+':443';
}
export const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function identity(request){const user=request.headers.get('oai-authenticated-user-id');return user||(['localhost','127.0.0.1','[::1]'].includes(new URL(request.url).hostname)?'local':null);}
export function sameOrigin(request){return request.headers.get('origin')===new URL(request.url).origin;}
export async function readJSON(request,limit=750000){const reader=request.body?.getReader();if(!reader)throw new Error('Пустой запрос.');let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw new Error('Слишком большой пакет.');}chunks.push(value);}const all=new Uint8Array(size);let at=0;for(const value of chunks){all.set(value,at);at+=value.length;}return JSON.parse(new TextDecoder().decode(all));}
