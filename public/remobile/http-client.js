// The HttpOnly cookie never enters JavaScript. A local login also returns
// a second value scoped by browser origin, which includes the forwarded port.
const storageKey='remobile.client';
function storedClient(){
  try{return localStorage.getItem(storageKey)||'';}catch{return '';}
}
let client=storedClient();
export function rememberClient(value){
  if(!value)return;
  try{
    localStorage.setItem(storageKey,value);
    if(storedClient()!==value)throw new Error();
    client=value;
  }catch{
    throw new Error('Для входа разрешите хранение данных сайта Remobile в браузере.');
  }
}
let leaving=false;
function returnToLogin(){
  if(!leaving&&location.pathname!=='/login'){
    leaving=true;
    window.dispatchEvent(new Event('remobile-session-ended'));
    location.replace(/^\/office\/?$/.test(location.pathname)?'/cabinet/#login':'/login');
  }
}
function forgetClient(){
  if(client&&storedClient()===client){
    try{localStorage.removeItem(storageKey);}catch{/* Browser storage disabled. */}
  }
  client='';
}

export async function apiFetch(url,options={}){
  const destination=new URL(url,location.origin);
  if(destination.origin!==location.origin||!destination.pathname.startsWith('/api/')){
    throw new Error('Запрос доступен только на сервере Remobile.');
  }
  const headers=new Headers(options.headers);
  if(client)headers.set('x-remobile-client',client);
  const response=await fetch(destination,{...options,headers,credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'no-store'});
  if(response.status===401||destination.pathname==='/api/logout'&&response.ok){
    forgetClient();
    returnToLogin();
  }
  return response;
}

// An old tab must not send commands using a new operator's session.
if(typeof window!=='undefined'){
  window.addEventListener('storage',event=>{
    if((event.key===storageKey||event.key===null)&&client!==storedClient())returnToLogin();
  });
  window.addEventListener('pageshow',event=>{
    if(event.persisted&&location.pathname!=='/login')location.reload();
  });
}
