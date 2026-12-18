const get=id=>document.getElementById(id);
const menu=document.querySelector('.menu'),nav=get('nav');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.addEventListener('click',()=>toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click',event=>{if(!menu.contains(event.target))toggleMenu(false);});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&nav.classList.contains('open')){toggleMenu(false);menu.focus();}
});
document.addEventListener('focusin',event=>{
  if(!menu.contains(event.target)&&!nav.contains(event.target))toggleMenu(false);
});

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
// Staff credentials are sent only by the explicit staff form. Customer login never falls back to this endpoint.
export async function staffSignIn(username,password){
  const res=await fetch('/api/login',{
    method:'POST',credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})
  });
  const result=await res.json();
  if(!res.ok||result.ok!==true){
    if(res.status===429)return 'Слишком много попыток. Попробуйте войти позже.';
    if(res.status===401||res.status===403)return 'Проверьте логин и пароль сотрудника Remobile.';
    return 'Не удалось открыть рабочее место. Повторите попытку позже.';
  }
  if(result.client){
    const {rememberClient}=await import('/remobile/http-client.js');
    try{rememberClient(result.client);}
    catch{return 'Разрешите хранение данных сайта в браузере и войдите ещё раз.';}
  }
  location.replace('/office/');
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
const filter=get('filter-model');
if(filter){
  const tiles=[...document.querySelectorAll('.tiles .tile')];
  filter.addEventListener('input',()=>{
    for(const t of tiles)t.hidden=!normalized(t.querySelector('h3').textContent).includes(normalized(filter.value));
    get('no-model').hidden=tiles.some(t=>!t.hidden);
  });
}
const input=get('query');
if(input){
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
    if(!items.length)items=[{name:groups?'Модель не найдена. Спросить мастера':'Не удалось загрузить список. К каталогу',path:groups?'#repair-form':'#catalog'}];
    for(const item of items){
      const a=document.createElement('a');
      a.href=item.path;a.id='option-'+list.children.length;a.setAttribute('role','option');a.tabIndex=-1;
      if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='';a.append(img);}
      const name=document.createElement('span');name.textContent=item.name;a.append(name);
      const price=document.createElement('small');price.textContent=item.price||'';a.append(price);
      list.append(a);
    }
    input.setAttribute('aria-expanded','true');list.hidden=false;
    status.textContent=items[0].path.startsWith('#')?items[0].name:'Вариантов в подсказке — '+items.length;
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
    if(option){close();location.assign(option.href);}
  }
  input.addEventListener('input',search);
  input.addEventListener('focus',()=>{if(input.value)search();});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!normalized(input.value)){close();location.hash='catalog';return;}
    if(list.hidden){input.focus();await search();}
    if(!list.hidden)jump();
  });
  input.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();close();return;}
    if(!['ArrowDown','ArrowUp'].includes(event.key))return;
    event.preventDefault();
    if(list.hidden){search();return;}
    const count=list.children.length;
    choose(event.key==='ArrowDown'?(selected+1)%count:selected<=0?count-1:selected-1);
  });
  list.addEventListener('click',()=>close());
  document.addEventListener('pointerdown',event=>{if(!form.contains(event.target))close();});
  document.addEventListener('focusin',event=>{if(!form.contains(event.target))close();});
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
      if(!message.trim()){err.textContent='Опишите проблему.';return;}
      await customer('feedback',{name,contact,message:service+'\n'+message.trim(),consent:Boolean(consent),website});
      feedback.reset();feedback.hidden=true;get('thanks').hidden=false;get('thanks').focus();
    }catch(error){err.textContent=problem(error);}
    finally{submit.disabled=false;}
  });
  get('again').addEventListener('click',()=>{
    get('thanks').hidden=true;feedback.hidden=false;feedback.elements.name.focus();
  });
}

const gallery=document.querySelector('.gallery dialog');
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
