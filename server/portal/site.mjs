import {readFileSync} from 'node:fs';

const catalog=JSON.parse(readFileSync(new URL('./catalog.json',import.meta.url),'utf8'));
const pages=new Map(catalog.pages.map(p=>[p.path,p]));
export const paths=[...pages.keys()];
const home=pages.get('/'),contacts=catalog.contacts;
const categories=home.children.map(path=>pages.get(path));
const shortNames=['Телефоны','Ноутбуки','Планшеты','Консоли'];
const short=page=>shortNames[categories.indexOf(page)]||page.name||page.h1;
const e=value=>String(value??'').replace(/[<>"'&]/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
const cash=price=>e(price).replace(/ (\d{3}|₽)/gu,'&nbsp;$1');
const deviceImage=page=>page.image||page.children?.map(path=>pages.get(path)?.image).find(Boolean);
const img=(src,alt='',cls='',lazy=true)=>src?`<img src="${e(src)}" alt="${e(alt)}" class="${cls}" ${lazy?'loading="lazy"':'fetchpriority="high"'} decoding="async">`:'';
const names={
  user:'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  phone:'M22 16.9v3a2 2 0 0 1-2.2 2 20 20 0 0 1-17.7-17.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7L10 7a2 2 0 0 1-.5 2l-1.3 1.4a16 16 0 0 0 5.4 5.4l1.4-1.3a2 2 0 0 1 2-.5l3.3.9a2 2 0 0 1 1.7 2Z',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
  arrow:'M4 12h16m-6-6 6 6-6 6',right:'M9 5l7 7-7 7',menu:'M3 5h18M3 12h18M3 19h18',
  search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0Zm-2.2 5.3L21 21',
  check:'M4 12l5 5L20 6',shield:'M12 2 3.5 5v6c0 5.7 5.3 9.5 8.5 11 3.2-1.5 8.5-5.3 8.5-11V5L12 2ZM8 12l3 3 5-6'
};
const icon=name=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${names[name]}"/></svg>`;
const href=(url,text,cls='')=>`<a href="${e(url)}" class="${cls}">${text}</a>`;
const external=(url,label)=>url&&/^https:\/\//.test(url)?`<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)}${icon('arrow')}</a>`:'';
const number=()=>href(contacts.tel,icon('phone')+e(contacts.phone),'phone');
const logo=()=>href('/','Remobile','logo');

function header(current){
  const nav=[...categories,pages.get('/kontakty/')];
  return `<a class="skip" href="#content">Перейти к содержимому</a>
    <header class="mast"><div class="wrap head">${logo()}
    <nav id="nav" aria-label="Разделы сайта">${nav.map(p=>href(p.path,e(short(p)),current?.path.startsWith(p.path)?'current':'')).join('')}
      <a class="narrow" href="/garantiya/">Гарантия</a><a class="narrow" href="/#contact-form">Оставить заявку</a>
      <a class="narrow" href="${e(contacts.tel)}">${icon('phone')}Позвонить ${e(contacts.phone)}</a>
    </nav>${number()}<a href="/cabinet/" class="login">${icon('user')}<span data-account>Войти</span></a>
    <button class="menu" type="button" aria-expanded="false" aria-label="Меню" aria-controls="nav">${icon('menu')}</button>
    </div></header>`;
}
function footer(){
  return `<footer><div class="wrap foot"><div>${logo()}<p>Сервисный центр в Липецке</p>${number()}</div>
    <div><strong>Ремонт</strong>${categories.map(p=>href(p.path,e(short(p)))).join('')}</div>
    <div><strong>Сервис</strong><a href="/cabinet/">Мои устройства</a><a href="/garantiya/">Гарантия</a><a href="/kontakty/">Контакты</a><a href="/#contact-form">Оставить заявку</a></div>
    <div><strong>Как нас найти</strong>${href('/kontakty/',e(contacts.address))}<span>${e(contacts.hours)}</span>
      <div class="channels">${external(contacts.telegram,'Telegram')}${external(contacts.vk,'ВКонтакте')}</div></div></div>
    <div class="wrap fine"><span>© ${new Date().getFullYear()} Remobile</span><a href="/politika-konfidencialnosti/">Политика конфиденциальности</a></div></footer>`;
}
function search(){
  return `<form role="search" class="finder" action="/#catalog" method="get" autocomplete="off">
    <div class="searchbar">${icon('search')}<input type="search" id="query" placeholder="Например, iPhone 13" aria-label="Поиск по модели или бренду" maxlength="70" role="combobox" aria-expanded="false" aria-controls="matches" aria-autocomplete="list">
    <button class="btn" type="submit">Узнать цену</button></div><div class="matches" id="matches" role="listbox" aria-label="Устройства" hidden></div>
    <span role="status" class="sr" id="match-count"></span></form>`;
}
const privacyNote=`<section class="max-w-3xl mx-auto px-4 py-8 space-y-4"><h2 class="text-h2">Кабинет клиента и заявки</h2>
      <p>В заявке можно оставить телефон для ответа. Сотрудники видят заявку в рабочей системе сервиса.</p>
      <p>В кабинете хранятся ID клиента или логин, защищённый хеш пароля и связи с ремонтами, которые вы подключили по коду. Для входа используется необходимый файл cookie. При выходе с этого устройства сеанс завершается.</p>
      <p>После привязки доступны модель, история обслуживания, сумма и статус ремонта. По вопросам доступа и удаления данных обратитесь в <a href="/kontakty/">сервисный центр</a>.</p></section>`;
// The list, the service table and the sidebar are distinct prices on the
// original site. Never replace one with a minimum calculated from another.
export const searchItems=catalog.pages.filter(p=>['model','brand'].includes(p.kind)).map(p=>({
  name:short(p),path:p.path,image:deviceImage(p),price:p.listPrice||p.price||'',type:short(pages.get(p.parent)),brand:p.kind==='brand'
}));
const workshop=JSON.parse(readFileSync(new URL('./workshop.json',import.meta.url),'utf8'));
const actions=`<div class="portal-actions">
  <button type="button" id="open-search" aria-label="Поиск по модели или бренду" aria-haspopup="dialog">${icon('search')}</button>
  <a class="login text-primary" href="/cabinet/">${icon('user')}<span data-account>Войти</span></a>
</div>`;
const finder=`<dialog id="search-panel" aria-label="Поиск по модели или бренду">
  <button type="button" aria-label="Закрыть" id="close-search">×</button>${search()}</dialog>`;
const viewer=`<dialog id="photo-panel" aria-labelledby="gallery-title"><button type="button" aria-label="Закрыть">×</button>
    <p id="gallery-title"></p><img alt=""></dialog>`;
function options(selected){
  const values=[...catalog.serviceOptions];
  if(selected&&!values.includes(selected))values.splice(-1,0,selected);
  return values.map(value=>`<option value="${e(value)}"${value===selected?' selected':''}>${e(value)}</option>`).join('');
}
function rows(items,style){
  const mobile=style==='mobile';
  return items.map((item,i)=>{
    const duration=e(mobile?item.duration:item.desktopDuration??item.duration);
    const warranty=e(mobile?item.warranty:item.desktopWarranty??item.warranty);
    const name=e(item.name);
    const info=mobile
      ?`<div><p class="text-sm font-medium">${name}</p><p class="text-xs text-gray-400">${duration}${warranty?' · гарантия '+warranty:''}</p></div>`
      :`<div class="flex-1"><p class="font-medium text-sm">${name}</p><div class="flex gap-3 mt-1">
        <span class="text-xs text-gray-400">⏱ ${duration}</span>${warranty?'<span class="text-xs text-gray-400">🛡 '+warranty+'</span>':''}</div></div>`;
    return `<div data-service="${mobile?'mobile':'desktop'}" class="flex items-center justify-between ${style==='flat'?'p-4':'py-3'}${mobile||i?' border-t border-gray-50':''}">
      ${info}<p class="font-bold text-accent whitespace-nowrap ml-4 amount">${cash(item.price)}</p></div>`;
  }).join('');
}
function workshopBody(page,origin){
  const {sections,pages}=workshop;
  const record=pages[page.path];
  const grouped=[...Map.groupBy(page.services??[],service=>service.group).values()];
  const values={
    actions,domain:e(new URL(origin).hostname),privacy:privacyNote,
    trap:'<input type="text" name="website" hidden autocomplete="off" tabindex="-1">',
    options:options(record.selected),crumb:e(record.crumb),title:e(page.h1),mobileTitle:'Ремонт '+e(page.name),
    name:e(page.name),price:cash(page.price),image:e(page.image),
    related:(record.related??[]).map(i=>sections.link[i]).join(''),
    reviews:'<button type="button" data-widget="reviews" class="text-primary font-medium">Показать отзывы на Яндекс Картах</button>',
    map:'<button type="button" data-widget="map" class="text-primary font-medium">Показать на Яндекс Картах</button>'
  };
  function fill([name,index]){
    return sections[name][index].replace(/\{\{(\w+)(?::(\d+))?\}\}/g,(_,key,i)=>{
      if(key==='count')return grouped[i].length;
      if(['desktop','mobile','flat'].includes(key))return rows(grouped[i],key);
      if(!Object.hasOwn(values,key))throw Error('Unknown workshop field '+key);
      return values[key];
    });
  }
  return `<body class="bg-white text-text-primary font-sans min-h-screen flex flex-col pb-0">
    <a class="skip-to-content" href="#main-content">Перейти к содержимому</a>
    ${fill(['header',0])}<main class="flex-1" id="main-content">${record.parts.map(fill).join('')}</main>
    ${fill(['footer',0])}${finder}${page===home?viewer:''}</body>`;
}

function account(staffLogin){
  const loginAttributes='autocomplete="section-customer username" autocapitalize="off" spellcheck="false" required';
  const createPassword=`<label>Придумайте пароль<input type="password" name="password" autocomplete="section-customer new-password" minlength="10" maxlength="128" required>
    <small>От 10 до 128 символов.</small></label>
    <label>Повторите пароль<input type="password" name="confirm" autocomplete="section-customer new-password" minlength="10" maxlength="128" required></label>
    <label class="agree"><input type="checkbox" name="accept" required><span>Соглашаюсь на обработку <a href="/politika-konfidencialnosti/" target="_blank" rel="noopener">персональных данных</a></span></label>`;
  const returnToLogin='<button type="button" class="auth-link" data-tab="login">У меня уже есть пароль</button>';
  return `<div class="wrap account-page"><div id="account" aria-busy="true">
    <h1>${staffLogin?'Вход в Remobile':'Кабинет клиента'}</h1><p role="status">Проверяем вход…</p>
    <form class="boot-retry" method="get">
      <p>Проверка затянулась. Проверьте подключение к интернету и попробуйте ещё раз.</p>
      <button class="btn" type="submit">Повторить</button>
    </form>
    <noscript>Для входа в кабинет включите JavaScript. Каталог и цены открыты без входа.</noscript></div>
    <template id="auth-view"><div class="sign-layout">
      <section><h1 id="auth-title">${staffLogin?'Вход в Remobile':'Кабинет клиента'}</h1>
      <div id="auth-body"></div></section>
      <aside>${img('/portal/media/service-reception.webp','Приёмная Remobile','',false)}
        <div><h2>Где взять ID и код?</h2>
        <p>Ваш ID клиента указан в квитанции. Одноразовый код для подключения ремонта выдаёт сотрудник сервиса.</p>
        ${href('/kontakty/','Связаться с сервисом'+icon('arrow'))}</div>
        ${staffLogin?`<details><summary>Забыли пароль?</summary>
        <p>Если вы клиент, свяжитесь с сервисом. Сотруднику поможет владелец.</p>
        <p>Владелец может открыть <span class="recovery-file">Remobile-owner.cmd</span> из архива доступа на доверенном компьютере.</p></details>`:''}
      </aside></div></template>
    <template id="login-fields">
      <p class="lead">${staffLogin?'Введите логин Remobile или ID с квитанции и свой пароль.':'Проверьте статус ремонта и историю обслуживания ваших устройств.'}</p>
      <form id="auth" method="post" action="${staffLogin?'/api/sign-in':'/api/customer/login'}" data-kind="login">
        <label>Логин или ID клиента<input name="login" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" required ${staffLogin?'':'minlength="3" maxlength="64" '}placeholder="Логин или 8 цифр с квитанции"></label>
        <label>Пароль<input type="password" name="password" autocomplete="current-password" maxlength="${staffLogin?200:128}" required></label>
        <p role="alert"></p>
        <div class="sign-actions"><button class="btn" type="submit">Войти</button>
          <button type="button" class="btn light" data-tab="activate">Первый вход</button></div>
      </form>
      <div class="sign-extra"><button type="button" class="auth-link" data-tab="register">Регистрация клиента</button>
        ${staffLogin?href('/login#register','Принять приглашение'+icon('arrow'),'auth-link'):''}</div>
    </template>
    <template id="activate-fields">
      <p class="lead">Введите ID с квитанции и код от сотрудника, чтобы открыть свой ремонт.</p>
      <form id="auth" action="/api/customer/activate" method="post" data-kind="activate">
        <label>ID клиента<input name="customerId" ${loginAttributes} inputmode="numeric" pattern="[1-9][0-9]{7}" placeholder="8 цифр" title="Введите все 8 цифр ID с квитанции"></label>
        <label>Одноразовый код<input name="code" type="password" maxlength="120" autocomplete="one-time-code" spellcheck="false" autocapitalize="off" required></label>
        ${createPassword}
        <p role="alert"></p><button class="btn" type="submit">Открыть ремонт</button>
      </form>${returnToLogin}
    </template>
    <template id="register-fields">
      <p class="lead">Создайте кабинет без квитанции. Позже вы сможете добавить ремонт по коду из сервиса.</p>
      <form id="auth" method="post" action="/api/customer/register" data-kind="register">
        <label>Придумайте логин<input name="login" ${loginAttributes} minlength="3" maxlength="64"><small>От 3 до 64 символов без пробелов. ID из 8 цифр выдаёт сервис.</small></label>
        ${createPassword}
        <p role="alert"></p><button class="btn" type="submit">Зарегистрироваться</button>
      </form>${returnToLogin}
    </template>
    <template id="profile-view"><div class="profile-top"><h1>Мои устройства</h1>
      <div><button type="button" data-action="refresh">Обновить</button><button type="button" data-action="logout">Выйти</button></div></div>
      <p id="identity" class="muted"></p><p id="update" role="status"></p>
      <div class="profile-grid"><section id="devices"></section><div class="manage">
      <details id="claim-box"><summary>Добавить ремонт${icon('right')}</summary>
        <form id="claim" action="/api/customer/claim" method="post">
          <label>Код из сервисного центра<input name="code" maxlength="120" spellcheck="false" autocapitalize="off" autocomplete="one-time-code" required></label>
          <p role="alert"></p><button class="btn" type="submit">Подключить ремонт</button></form></details>
      <details><summary>Сменить пароль${icon('right')}</summary>
        <form id="change" action="/api/customer/password" method="post">
          <label>Текущий пароль<input name="oldPassword" type="password" autocomplete="current-password" required></label>
          <label>Новый пароль<input name="password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required></label>
          <label>Повторите пароль<input name="confirm" type="password" autocomplete="new-password" required></label>
          <p role="alert"></p><button class="btn" type="submit">Сохранить пароль</button></form></details>
        <p class="footnote">Вопрос по ремонту? ${href('/kontakty/','Написать мастеру')}</p>
        ${staffLogin?'<a class="auth-link" href="/cabinet/#login">Войти в другой аккаунт</a>':''}
      </div></div></template></div>`;
}

const cabinet={name:'Мои устройства',path:'/cabinet/',title:'Мои устройства | Remobile',kind:'account',description:'Состояние и история ваших ремонтов в Remobile.'};
export const oldMedia=new Map(catalog.media.map(({source,path})=>[source,path]));
export function render(path,origin,{staffLogin=false}={}){
  const page=path===cabinet.path?cabinet:pages.get(path);
  const body=!page?'<div class="wrap inner"><h1>Страница не найдена</h1><a href="/">Вернуться на главную</a></div>'
    :page===cabinet?account(staffLogin===true):workshopBody(page,origin);
  const original=page&&page!==cabinet;
  return `<!doctype html><html lang="ru"${original?' class="overflow-x-hidden scroll-smooth"':''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${e(page?.title||'Страница не найдена | Remobile')}</title>
    <meta name="description" content="${e(page?.description)}">
    ${page&&page!==cabinet?'<link rel="canonical" href="'+e(origin+path)+'">':'<meta name="robots" content="noindex">'}
    <meta property="og:type" content="website"><meta property="og:locale" content="ru_RU">
    <meta property="og:title" content="${e(page?.title)}"><meta property="og:description" content="${e(page?.description)}">
    <meta property="og:image" content="${e(origin+'/portal/media/og-image.jpg')}"><meta property="og:url" content="${e(origin+(path||'/'))}">
    <link rel="icon" href="/portal/media/favicon.png"><link rel="preload" href="/fonts/inter-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
    ${original?'<link rel="stylesheet" href="/portal/original.css"><link rel="stylesheet" href="/portal/workshop.css">':'<link rel="stylesheet" href="/portal/site.css">'}
    <script type="module" src="/portal/site.js"></script>${page===cabinet?'<script type="module" src="/portal/account.js"></script>':''}
    </head>${original?body:`<body>${header(page)}<main id="content">${body}</main>${footer()}</body>`}</html>`;
}
