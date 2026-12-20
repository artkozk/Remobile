const get=id=>document.getElementById(id);
const menu=document.querySelector('.menu'),drawer=get('mobile-menu'),nav=drawer||get('nav');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
  if(drawer){
    drawer.classList.toggle('hidden',!open);
    if(open)get('mobile-menu-close').focus();
  }
}
function dismissMenu(){
  toggleMenu(false);
  menu.focus();
}
menu.addEventListener('click',()=>toggleMenu(!nav.classList.contains('open')));
get('mobile-menu-close')?.addEventListener('click',dismissMenu);
document.addEventListener('click',event=>{
  if(nav.classList.contains('open')&&!menu.contains(event.target)&&(!nav.contains(event.target)||event.target.closest('a')))toggleMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&nav.classList.contains('open'))dismissMenu();
});
document.addEventListener('focusin',event=>{
  if(!menu.contains(event.target)&&!nav.contains(event.target))toggleMenu(false);
});
if(drawer)matchMedia('(min-width:1024px)').addEventListener('change',()=>toggleMenu(false));

// Only load the specific map or review panel after the visitor asks for it.
const widgets={
  reviews:'https://yandex.ru/maps-reviews-widget/125606884933?comments',
  map:'https://yandex.ru/map-widget/v1/org/remobile/125606884933/?ll=39.551896%2C52.588516&z=17'
};
for(const button of document.querySelectorAll('button[data-widget]')){
  button.addEventListener('click',()=>{
    const kind=button.dataset.widget;
    const frame=document.createElement('iframe');
    frame.title=button.textContent;
    frame.className='widget-frame '+kind;
    frame.referrerPolicy='no-referrer';
    frame.sandbox='allow-scripts allow-same-origin allow-popups';
    frame.src=widgets[kind];
    button.replaceWith(frame);
    frame.focus();
  });
}

export async function customer(action,body){
  const res=await fetch('/api/customer/'+action,{
    method:body?'POST':'GET',credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'no-store',
    ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  });
  const reply=await res.json();
  if(!res.ok){
    const err=new Error(reply.error||'Повторите попытку.');
    err.status=res.status;
    throw err;
  }
  return reply;
}
export function problem(err){
  return err?.status?err.message:'Связь с сервисом прервалась. Проверьте подключение и повторите попытку.';
}
// The server selects the destination. Never retry a password at another endpoint.
export async function signIn({login,password}){
  const res=await fetch('/api/sign-in',{
    method:'POST',credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({login,password})
  });
  const result=await res.json();
  if(res.ok&&result?.ok===true){
    if(result.scope==='staff'&&typeof result.client==='string'&&result.client.trim())return result;
    if(result.scope==='customer'&&result.user&&Array.isArray(result.devices))return result;
  }
  const message=res.status===429?'Слишком много попыток. Попробуйте войти позже.':
    res.status===401||res.status===403?'Проверьте логин или ID клиента и пароль.':
    'Не удалось войти. Повторите попытку позже.';
  throw Object.assign(new Error(message),{status:res.status});
}
export function identity(signedIn){
  document.querySelector('[data-account]').textContent=signedIn?'Мои устройства':'Войти';
}
if(!get('account'))window.addEventListener('pageshow',()=>{
  customer('signed-in').then(result=>identity(result.signedIn)).catch(()=>identity(false));
});
const normalized=value=>value.trim().toLowerCase().replace(/айфон/g,'iphone').replace(/айпад/g,'ipad')
  .replace(/самсунг/g,'samsung').replace(/сяоми|ксиаоми/g,'xiaomi').replace(/макбук/g,'macbook')
  .replace(/плейстейшен|плейстейшн|^пс|^ps(?=\s*[345])/g,'playstation').replace(/про/g,'pro').replace(/макс/g,'max')
  .replace(/[\s.()_+/-]+/g,'');
const input=get('query');
if(input){
  const panel=get('search-panel');
  get('open-search').addEventListener('click',()=>{panel.showModal();input.focus();});
  get('close-search').addEventListener('click',()=>panel.close());
  panel.addEventListener('click',event=>{if(event.target===panel)panel.close();});
  const form=input.form, list=get('matches'),status=get('match-count');
  let selected=-1,groups=null,loading=null;
  const close=()=>{
    list.hidden=true;input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');selected=-1;
  };
  function choose(index){
    selected=index;
    for(const [i,item] of [...list.children].entries())item.setAttribute('aria-selected',String(index===i));
    const option=list.children[index];
    if(option){
      input.setAttribute('aria-activedescendant',option.id);
      option.scrollIntoView({block:'nearest'});
    }else input.removeAttribute('aria-activedescendant');
  }
  function show(items){
    selected=-1;list.replaceChildren();input.removeAttribute('aria-activedescendant');
    if(!items.length)items=[{name:groups?'Модель не найдена. Спросить мастера':'Не удалось загрузить список. К каталогу',path:groups?'/#contact-form':'/#catalog'}];
    for(const item of items){
      const a=document.createElement('a');
      a.href=item.path;a.id='option-'+list.children.length;a.setAttribute('role','option');a.tabIndex=-1;
      if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='';a.append(img);}
      const name=document.createElement('span');name.textContent=item.name;a.append(name);
      const price=document.createElement('small');price.textContent=item.price||'';a.append(price);
      list.append(a);
    }
    input.setAttribute('aria-expanded','true');list.hidden=false;
    status.textContent=items[0].path.startsWith('/#')?items[0].name:'Вариантов в подсказке — '+items.length;
  }
  async function search(){
    if(!groups){
      try{
        loading??=fetch('/portal/search.json',{mode:'same-origin'}).then(res=>{
          if(!res.ok)throw Error();
          return res.json();
        });
        groups=await loading;
      }catch{loading=null;if(form.contains(document.activeElement))show([]);return;}
    }
    if(!form.contains(document.activeElement))return;
    const q=normalized(input.value);
    if(!q){close();return;}
    const ranked=groups.map(s=>{
      const n=normalized(s.name),path=normalized(s.path.split('/').filter(Boolean).slice(-2).join(''));
      return [s,n===q?0:n.startsWith(q)?1:n.includes(q)?2:path.includes(q)?3:4];
    }).filter(row=>row[1]<4).sort((a,b)=>a[1]-b[1]||a[0].name.length-b[0].name.length);
    show(ranked.slice(0,7).map(([item])=>item));
  }
  function jump(){
    const option=list.children[Math.max(0,selected)];
    if(option){close();panel.close();location.assign(option.href);}
  }
  input.addEventListener('input',search);
  input.addEventListener('focus',()=>{if(input.value)search();});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!normalized(input.value)){close();panel.close();location.assign('/#catalog');return;}
    if(list.hidden){input.focus();await search();}
    if(!list.hidden)jump();
  });
  input.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      event.preventDefault();
      if(list.hidden)panel.close();else close();
      return;
    }
    if(!['ArrowDown','ArrowUp'].includes(event.key))return;
    event.preventDefault();
    if(list.hidden){search();return;}
    const count=list.children.length;
    choose(event.key==='ArrowDown'?(selected+1)%count:selected<=0?count-1:selected-1);
  });
  list.addEventListener('click',()=>{close();panel.close();});
  document.addEventListener('pointerdown',event=>{if(!form.contains(event.target))close();});
  document.addEventListener('focusin',event=>{if(!form.contains(event.target))close();});
}
if(location.hash==='#repair-form'){
  location.replace(get('contact-form')?'#contact-form':'/#contact-form');
}
const feedback=get('feedback');
if(feedback){
  const submit=feedback.querySelector('[type=submit]'),err=feedback.querySelector('[role=alert]');
  feedback.addEventListener('submit',async event=>{
    event.preventDefault();if(submit.disabled)return;
    const fields=Object.fromEntries(new FormData(feedback));
    submit.disabled=true;err.textContent='';
    try{
      const {name,contact,service,message,consent,website}=fields;
      await customer('feedback',{name,contact,message:[service,message.trim()].filter(Boolean).join('\n'),consent:Boolean(consent),website});
      feedback.reset();feedback.hidden=true;get('thanks').hidden=false;get('thanks').focus();
    }catch(error){err.textContent=problem(error);}
    finally{submit.disabled=false;}
  });
  get('again').addEventListener('click',()=>{
    get('thanks').hidden=true;feedback.hidden=false;feedback.elements.name.focus();
  });
}

const gallery=get('photo-panel');
if(gallery){
  for(const anchor of document.querySelectorAll('.photos a'))anchor.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    const label=anchor.querySelector('img').alt;
    const photo=gallery.querySelector('img');
    photo.alt=label;photo.src=anchor.href;
    get('gallery-title').textContent=label;
    gallery.showModal();
  });
  gallery.querySelector('button').addEventListener('click',()=>gallery.close());
  gallery.addEventListener('click',event=>{if(event.target===gallery)gallery.close();});
}
