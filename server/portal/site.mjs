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
      <a class="narrow" href="/garantiya/">Гарантия</a><a class="narrow" href="/#repair-form">Оставить заявку</a>
      <a class="narrow" href="${e(contacts.tel)}">${icon('phone')}Позвонить ${e(contacts.phone)}</a>
    </nav>${number()}<a href="/cabinet/" class="login">${icon('user')}<span data-account>Войти</span></a>
    <button class="menu" type="button" aria-expanded="false" aria-label="Меню" aria-controls="nav">${icon('menu')}</button>
    </div></header>`;
}
function footer(){
  return `<footer><div class="wrap foot"><div>${logo()}<p>Сервисный центр в Липецке</p>${number()}</div>
    <div><strong>Ремонт</strong>${categories.map(p=>href(p.path,e(short(p)))).join('')}</div>
    <div><strong>Сервис</strong><a href="/cabinet/">Мои устройства</a><a href="/garantiya/">Гарантия</a><a href="/kontakty/">Контакты</a><a href="/#repair-form">Оставить заявку</a></div>
    <div><strong>Как нас найти</strong>${href('/kontakty/',e(contacts.address))}<span>${e(contacts.hours)}</span>
      <div class="channels">${external(contacts.telegram,'Telegram')}${external(contacts.vk,'ВКонтакте')}</div></div></div>
    <div class="wrap fine"><span>© ${new Date().getFullYear()} Remobile</span><a href="/politika-konfidencialnosti/">Политика конфиденциальности</a></div></footer>`;
}
function crumbs(page){
  const trail=[];
  for(let parent=pages.get(page.parent||'/');parent&&!trail.includes(parent);parent=parent===home?null:pages.get(parent.parent||'/'))trail.unshift(parent);
  return `<nav class="crumbs" aria-label="Хлебные крошки">${trail.map(p=>href(p.path,p===home?'Главная':e(short(p)))+icon('right')).join('')}<span>${e(short(page))}</span></nav>`;
}
function sections(page){
  return (page.sections||[]).map(s=>`<section>${s.title?'<h2>'+e(s.title)+'</h2>':''}${s.paragraphs.map(p=>'<p>'+e(p)+'</p>').join('')}</section>`).join('');
}
function search(){
  return `<form role="search" class="finder" action="/#catalog" method="get" autocomplete="off">
    <div class="searchbar">${icon('search')}<input type="search" id="query" placeholder="Например, iPhone 13" aria-label="Поиск по модели или бренду" maxlength="70" role="combobox" aria-expanded="false" aria-controls="matches" aria-autocomplete="list">
    <button class="btn" type="submit">Узнать цену</button></div><div class="matches" id="matches" role="listbox" aria-label="Устройства" hidden></div>
    <span role="status" class="sr" id="match-count"></span></form>`;
}
function hero(){
  return `<section class="hero"><div class="wrap hero-grid">
    ${img('/portal/media/hero-master.png','Мастер Remobile с телефоном','master',false)}
    <div class="hero-copy"><a href="/kontakty/" class="where">${icon('pin')}${e(contacts.address)}</a>
    <h1>Ремонт телефонов<br>и ноутбуков</h1>
    <p>А ещё планшетов и игровых консолей.<br>Бесплатная диагностика и гарантия на работы.</p>
    ${search()}
    <div class="prompt">Не знаете модель? <a href="#repair-form">Оставить заявку${icon('arrow')}</a></div>
    </div></div></section>`;
}
const entries=list=>list.map(path=>pages.get(path)).filter(Boolean);
const modelPages=catalog.pages.filter(p=>p.kind==='model');
const valuesFor=page=>page.services.map(s=>priceOf(page,s)).filter(p=>/₽/.test(p));
function moneyValue(value){
  const str=String(value||'').replace(/[\s\u00a0]/g,'');
  return /₽/.test(str)?Number(str.match(/\d+/)?.[0]||0):0;
}
function estimate(page){
  const prices=(page.kind==='model'?valuesFor(page):entries(page.children).map(estimate)).map(moneyValue).filter(n=>n>0);
  if(!prices.length)return '';
  return 'от '+Math.min(...prices).toLocaleString('ru-RU')+' ₽';
}
export const searchItems=[...modelPages,...catalog.pages.filter(p=>p.kind==='brand')].map(p=>({
  name:short(p),path:p.path,image:deviceImage(p),price:estimate(p),type:short(pages.get(p.parent)),brand:p.kind==='brand'
}));
const modelCount=new Intl.PluralRules('ru-RU');
function tiles(list,style='tiles'){
  return `<div class="${style}">${list.map(p=>`<a class="tile" href="${e(p.path)}"><div><h3>${e(short(p))}</h3>
      ${style.includes('brands')?'<small>'+p.children.length+' '+({one:'модель',few:'модели',many:'моделей'})[modelCount.select(p.children.length)]+'</small>':''}
      ${estimate(p)?'<span>'+cash(estimate(p))+'</span>':''}</div>
      ${img(deviceImage(p),'') }${icon('arrow')}</a>`).join('')}</div>`;
}
function homeBody(){
  return hero()+`<section class="wrap space" id="catalog"><div class="section-top"><h2>Что отремонтировать?</h2>
      <span class="caption">Выберите устройство, чтобы узнать цены</span></div>
    ${tiles(categories,'categories')}
    <section class="popular"><h2>Популярные модели</h2>${tiles(entries(home.popular),'models')}</section></section>
    <section class="band"><div class="wrap account-call"><div>${icon('shield')}<div><h2>Как продвигается ремонт?</h2>
    <p>При первом входе укажите ID клиента с квитанции и код от сотрудника, чтобы открыть свой ремонт.</p></div></div>
    <a class="btn light" href="/cabinet/">Мои устройства${icon('arrow')}</a></div></section>`+gallery()+steps()+reach()+feedback();
}
function steps(){
  return `<section class="wrap space steps"><h2>Как проходит ремонт</h2><ol>${[
    ['Диагностика','Бесплатно найдём причину неисправности.'],['Согласование','Назовём стоимость и срок до начала работ.'],
    ['Ремонт','Выполним согласованные работы.'],['Проверка','Протестируем устройство вместе с вами.'],['Гарантия','Вернём устройство и выдадим гарантийный талон.']
  ].map(([name,desc],i)=>`<li><span>0${i+1}</span><strong>${name}</strong><p>${desc}</p></li>`).join('')}</ol></section>`;
}
function gallery(){
  return `<section class="wrap space gallery"><div class="section-top"><h2>Наш сервис</h2>${external(contacts.reviews,'Отзывы на Яндексе')}</div>
    <div class="photos">${[['reception','Приёмная'],['entrance','Вход в сервис'],['waiting','Зона ожидания']].map(([file,label])=>`<figure>
    <a href="/portal/media/service-${file}.webp" aria-label="Увеличить фото — ${label}">${img('/portal/media/service-'+file+'.webp',label)}</a><figcaption>${label}</figcaption></figure>`).join('')}</div>
    <dialog aria-labelledby="gallery-title"><div class="section-top"><h3 id="gallery-title"></h3><button type="button" class="btn light">Закрыть</button></div><img src="/portal/media/service-reception.webp" loading="lazy" alt=""></dialog></section>`;
}
function reach(){
  return `<section class="wrap space reach"><div><h2>Как нас найти</h2><p>${e(contacts.address)}</p>${external(contacts.map,'Открыть на карте')}</div>
    <div><strong>${icon('clock')}Режим работы</strong><p>${e(contacts.hours)}</p>${href('/garantiya/','Условия гарантии'+icon('arrow'))}</div>
    <div>${number()}<div class="channels">${external(contacts.telegram,'Telegram')}${external(contacts.whatsapp,'WhatsApp')}${external(contacts.vk,'VK')}</div></div></section>`;
}
function feedback(page){
  return `<section class="contact-bg" id="repair-form"><div class="wrap contact">
    <div><h2>Оставить заявку</h2><p>Опишите, что случилось. Мастер свяжется с вами и подскажет, сколько может стоить ремонт.</p>
      ${number()}<p class="muted">${e(contacts.hours)}</p></div>
    <form id="feedback" action="/api/customer/feedback" method="post">
    <div class="two"><label>Ваше имя<input autocomplete="given-name" name="name" maxlength="80" minlength="2" required></label>
    <label>Телефон или почта<input autocomplete="off" name="contact" maxlength="160" required></label></div>
    <label>Устройство или услуга<select name="service">
      ${[page&&short(page),...(catalog.serviceOptions||['Ремонт телефона','Ремонт ноутбука','Ремонт планшета','Ремонт консоли','Другое'])].filter(Boolean).map(s=>`<option>${e(s)}</option>`).join('')}</select></label>
    <label>Что случилось?<textarea name="message" rows="3" placeholder="Например, перестал заряжаться" maxlength="1500" required></textarea></label>
    <input class="trap" aria-hidden="true" tabindex="-1" name="website" autocomplete="off">
    <label class="agree"><input type="checkbox" name="consent" required><span>Соглашаюсь на обработку <a href="/politika-konfidencialnosti/" target="_blank" rel="noopener">персональных данных</a></span></label>
    <p role="alert"></p><button class="btn" type="submit">Отправить заявку</button></form>
    <div tabindex="-1" id="thanks" hidden><h3>Заявка принята</h3><p>Сотрудник свяжется с вами в часы работы сервиса.</p>
      <button type="button" class="btn light" id="again">Отправить ещё одну</button></div></div></section>`;
}
// Compare only the same work on the same device. Never manufacture a maximum
// from an open-ended quote. The original source file stays intact for review.
function priceOf(page,work){
  const summary=pages.get(page.parent)?.previews?.find(p=>p.path===page.path);
  const related=summary?.services.find(s=>s.name===work.name);
  if(!related||related.price.replace(/\s/g,'')===work.price.replace(/\s/g,''))return work.price;
  const two=[work.price,related.price];
  if(two.some(v=>!/^(\d[\d\s]*)₽$/.test(v)))return 'по диагностике';
  const [low,high]=two.map(moneyValue).sort((a,b)=>a-b);
  return low.toLocaleString('ru-RU')+'–'+high.toLocaleString('ru-RU')+' ₽';
}
function priceGroups(page){
  const byGroup=Map.groupBy(page.services,work=>work.group||'Все услуги');
  return [...byGroup].map(([group,items])=>`<section class="service-group">
    <h2>${e(group)}</h2>
    <div class="table-head rate"><span>Работа</span><span>Время</span><span>Гарантия</span><span>Цена</span></div>
    ${items.map(work=>`<div class="rate service"><strong>${e(work.name)}</strong>
      <span>${e(work.duration||'—')}</span><span>${work.warranty&&work.warranty!=='—'?'<span class="narrow">Гарантия</span>'+e(work.warranty):'<span aria-label="Гарантия не указана">—</span>'}</span>
      <span class="amount">${cash(priceOf(page,work))}</span></div>`).join('')}</section>`).join('');
}
function previewPrices(page){
  if(!page.previews?.length)return '';
  return `<section class="wrap space comparisons"><h2>Стоимость популярных работ</h2>${page.previews.map(pre=>{
    const model=pages.get(pre.path);
    return `<details><summary>${e(pre.name)}${icon('right')}</summary>
      ${pre.services.map(s=>{
        const item=model.services.find(row=>row.name===s.name);
        return `<div class="price-line"><span>${e(s.name)}</span><strong>${cash(item?priceOf(model,item):'по диагностике')}</strong></div>`;
      }).join('')}${href(pre.path,'Все услуги для модели'+icon('arrow'))}</details>`;
  }).join('')}</section>`;
}
const estimateNote='Цены предварительные. Мастер уточнит стоимость после диагностики и согласует её с вами до ремонта.';
function catalogPage(page){
  const children=entries(page.children);
  return `<div class="wrap inner">${crumbs(page)}<h1>${e(page.h1)}</h1>
    <p class="lead">${e(estimateNote)}</p>
    <div class="section-top"><h2>${page.kind==='category'?'Выберите марку':'Выберите модель'}</h2>
    ${children.length>6?' <label class="inline-search">'+icon('search')+'<input type="search" aria-label="Поиск по списку" placeholder="Найти модель" id="filter-model"></label>':''}</div>
    ${tiles(children,page.kind==='category'?'tiles brands':'tiles')}
    <p hidden id="no-model" role="status">Такой модели в списке нет. <a href="#repair-form">Уточнить стоимость у мастера</a></p>
    </div>`+previewPrices(page)+feedback(page);
}
function detailsPage(page){
  const related=entries(pages.get(page.parent).children).filter(item=>item!==page).slice(0,4);
  return `<div class="wrap inner">${crumbs(page)}
    <div class="pricing"><div><h1>${e(page.h1)}</h1><p class="lead">${estimateNote}</p>
    <div class="price-list">${priceGroups(page)}</div></div>
    <aside class="device-card">${img(page.image,page.name,'',false)}<h2>${e(page.name)}</h2>
    <p>${icon('check')}Бесплатная диагностика</p><p>${icon('shield')}Гарантия на ремонт</p>
    <a class="btn" href="#repair-form">Записаться на ремонт</a>${number()}</aside></div>
    ${related.length?'<section class="popular"><h2>Другие модели</h2>'+tiles(related,'models')+'</section>':''}</div>`+feedback(page);
}
function information(page,origin){
  if(page.kind==='contacts')return `<div class="wrap inner compact">${crumbs(page)}<h1>Контакты</h1></div>`+reach()+gallery()+feedback();
  // Keep the source catalog intact. Use the same fixed public origin as the
  // canonical links, independent of any incoming Host or forwarded headers.
  const intro=page.kind==='privacy'&&page.intro
    ?page.intro.replace(new URL(catalog.origin).hostname,new URL(origin).hostname):page.intro;
  return `<div class="wrap inner">${crumbs(page)}<article><h1>${e(page.h1)}</h1>
      ${intro?'<p class="lead">'+e(intro)+'</p>':''}
      ${page.terms?.length?'<section><h2>Сроки гарантии</h2>'+page.terms.map(t=>'<div class="price-line"><span>'+e(t.name)+'</span><strong>'+e(t.warranty)+'</strong></div>').join('')+'</section>':''}
      ${sections(page)}
      ${page.kind==='privacy'?`<section><h2>Кабинет клиента и заявки</h2>
      <p>В заявке можно оставить телефон или адрес электронной почты для ответа. Сотрудники видят заявку в рабочей системе сервиса.</p>
      <p>В кабинете хранятся ID клиента или логин, защищённый хеш пароля и связи с ремонтами, которые вы подключили по коду. Для входа используется необходимый файл cookie. При выходе с этого устройства сеанс завершается.</p>
      <p>После привязки доступны модель, история обслуживания, сумма и статус ремонта. По вопросам доступа и удаления данных обратитесь в <a href="/kontakty/">сервисный центр</a>.</p></section>`:''}
      </article></div>`;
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
    <noscript>Для входа в кабинет включите JavaScript. Каталог и цены открыты без входа.</noscript></div>
    <template id="auth-view"><div class="sign-layout">
      <section><h1 id="auth-title">${staffLogin?'Вход в Remobile':'Кабинет клиента'}</h1>
      ${staffLogin?`<div class="tabs" role="group" aria-label="Кто входит">
        <button type="button" data-tab="customer" aria-pressed="true" aria-controls="auth-body">Клиент</button>
        <button type="button" data-tab="staff" aria-pressed="false" aria-controls="auth-body">Сотрудник</button></div>`:''}
      <div id="auth-body"></div></section>
      <aside>${img('/portal/media/service-reception.webp','Приёмная Remobile','',false)}
        <div id="customer-help"><h2>Где взять ID и код?</h2>
        <p>Ваш ID клиента указан в квитанции. Одноразовый код для подключения ремонта выдаёт сотрудник сервиса.</p>
        ${href('/kontakty/','Связаться с сервисом'+icon('arrow'))}</div>
        ${staffLogin?`<div id="staff-help" hidden><h2>Как получить доступ?</h2>
        <p>Для регистрации попросите у владельца приглашение. Если забыли пароль, он поможет восстановить доступ.</p>
        <p>На доверенном компьютере владелец может открыть <span class="recovery-file">Remobile-owner.cmd</span> из архива доступа.</p></div>`:''}
      </aside></div></template>
    <template id="login-fields">
      <p class="lead">Проверьте статус ремонта и историю обслуживания ваших устройств.</p>
      <form id="auth" method="post" action="/api/customer/login" data-kind="login">
        <label>ID клиента или прежний логин<input name="login" ${loginAttributes} minlength="3" maxlength="64" placeholder="8 цифр с квитанции"></label>
        <label>Пароль<input type="password" name="password" autocomplete="section-customer current-password" maxlength="128" required></label>
        <p role="alert"></p>
        <div class="sign-actions"><button class="btn" type="submit">Войти</button>
          <button type="button" class="btn light" data-tab="activate">Первый вход</button></div>
      </form>
      <p class="sign-extra">Нет ID клиента? <button type="button" class="auth-link" data-tab="register">Регистрация</button></p>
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
    ${staffLogin?`<template id="staff-fields">
      <p class="lead">Введите данные для входа в CRM Remobile.</p>
      <form id="auth" action="/api/login" method="post" data-kind="staff">
        <label>Логин сотрудника<input name="username" autocomplete="section-staff username" autocapitalize="off" spellcheck="false" required></label>
        <label>Пароль<input name="password" type="password" autocomplete="section-staff current-password" maxlength="200" required></label>
        <p role="alert"></p><button class="btn" type="submit">Войти в CRM</button>
      </form>
      <p class="sign-extra">${href('/login#register','Принять приглашение'+icon('arrow'),'auth-link')}</p>
    </template>`:''}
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
        ${staffLogin?'<a class="staff-switch" href="/cabinet/#staff">Вход для сотрудников</a>':''}
      </div></div></template></div>`;
}

const cabinet={name:'Мои устройства',path:'/cabinet/',title:'Мои устройства | Remobile',kind:'account',description:'Состояние и история ваших ремонтов в Remobile.'};
export const oldMedia=new Map(catalog.media.map(({source,path})=>[source,path]));
export function render(path,origin,{staffLogin=false}={}){
  const page=path===cabinet.path?cabinet:pages.get(path);
  const body=!page?'<div class="wrap inner"><h1>Страница не найдена</h1><a href="/">Вернуться на главную</a></div>'
    :page===cabinet?account(staffLogin===true):page===home?homeBody():page.kind==='model'?detailsPage(page)
    :['category','brand'].includes(page.kind)?catalogPage(page):information(page,origin);
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${e(page?.title||'Страница не найдена | Remobile')}</title>
    <meta name="description" content="${e(page?.description)}">
    ${page&&page!==cabinet?'<link rel="canonical" href="'+e(origin+path)+'">':'<meta name="robots" content="noindex">'}
    <meta property="og:type" content="website"><meta property="og:locale" content="ru_RU">
    <meta property="og:title" content="${e(page?.title)}"><meta property="og:description" content="${e(page?.description)}">
    <meta property="og:image" content="${e(origin+'/portal/media/og-image.jpg')}"><meta property="og:url" content="${e(origin+(path||'/'))}">
    <link rel="icon" href="/portal/media/favicon.png"><link rel="preload" href="/fonts/inter-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/portal/site.css">
    <script type="module" src="/portal/site.js"></script>${page===cabinet?'<script type="module" src="/portal/account.js"></script>':''}
    </head><body>${header(page)}<main id="content">${body}</main>${footer()}</body></html>`;
}
