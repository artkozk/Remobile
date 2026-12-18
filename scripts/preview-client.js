// Served only by scripts/preview.mjs under the path of the normal HTTP client.
// No workshop cookie, storage key, password or X-Remobile-Client is used.
let ticket='';
async function send(path,options){
  const destination=new URL(path,location.origin);
  if(destination.origin!==location.origin)throw Error('Внешняя сеть отключена.');
  const headers=new Headers(options.headers);
  if(ticket)headers.set('x-preview-session',ticket);
  return fetch(destination,{...options,headers,credentials:'omit',mode:'same-origin',redirect:'error',cache:'no-store'});
}
const post=(path,body)=>send(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
export async function connectPreview(role){
  const response=await post('/preview/connect',{role});
  if(!response.ok)throw Error('Смена недоступна.');
  ticket=(await response.json()).ticket;
}
export async function resetPreview(){
  return post('/preview/reset',{confirm:true});
}
export async function apiFetch(url,options={}){
  if(!url.startsWith('/api/'))throw Error('Недоступная операция.');
  const response=await send(url,options);
  if(response.status===401)location.reload();
  return response;
}
