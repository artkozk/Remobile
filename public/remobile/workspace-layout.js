import {e,icon} from './ui-utils.js';
import {ordersLayout} from './orders-shell.js';

const navigation=[
  ['overview','Главная','grid'],['orders','Заказы','orders'],['sales','Продажи','tag'],
  ['stock','Склад','box'],['parts','Прайсы','search'],['purchases','Закупки','truck'],
  ['finance','Финансы','wallet'],['reports','Аналитика','chart'],['clients','Клиенты','users'],
  ['archive','Архив импорта','table'],['settings','Настройки','settings'],
];
const financeSections=[['cash','Кассы'],['payroll','Зарплата'],['transactions','Транзакции']];

export function layout(s,u,mode,body){
  if(u.page==='orders')return ordersLayout(u,mode,body,navigation,financeSections);
  const activePage=navigation.find(([key])=>u.page===key)?.[1]||(u.page==='payroll'?'Зарплата':'Remobile');
  const nav=navigation.map(([key,name,glyph])=>{
    const active=u.page===key||key==='finance'&&u.page==='payroll';
    const children=key==='finance'?`<div class="workspace-subnav" aria-label="Финансы">${financeSections.map(([tab,label])=>{
      const selected=tab==='payroll'?u.page==='payroll':u.page==='finance'&&(u.financeTab||'cash')===tab;
      return `<button type="button" class="nav-item ${selected?'active':''}" data-action="finance-section" data-tab="${tab}"${selected?' aria-current="page"':''}>${label}</button>`;
    }).join('')}</div>`:'';
    return `<div><button type="button" class="nav-item ${active?'active':''}" data-action="nav" data-page="${key}"${active?' aria-current="page"':''}>${icon(glyph)}<span>${name}</span></button>${children}</div>`;
  }).join('');
  return `<div class="app-shell"><div class="mobile-nav-backdrop ${u.mobile?'show':''}" data-action="mobile-close"></div>
    <aside class="sidebar ${u.mobile?'open':''}">
      <a class="brand" href="#" data-action="nav" data-page="orders"><span class="brand-symbol" aria-hidden="true">r</span>Remobile</a>
      <nav class="workspace-nav" aria-label="Разделы">${nav}</nav>
      <div class="sidebar-bottom">
        <button type="button" class="nav-item" data-action="activity">${icon('bell')}История</button>
        <button type="button" class="nav-item" data-action="help">${icon('help')}Помощь</button>
        <div class="workspace-session">
          <button type="button" class="icon-button" data-action="refresh" aria-label="Обновить базу">${icon('refresh','sm')}</button>
          <button type="button" class="mode-caption" data-action="mode" data-mode="${mode==='demo'?'real':'demo'}" aria-label="${mode==='demo'?'Перейти в рабочую базу':'Открыть демо'}">${mode==='demo'?'Демо · выйти':'Рабочая база'}</button>
        </div>
      </div>
    </aside>
    <main class="main ${u.page==='orders'?'orders-main':''}">
      <header class="topbar"><button type="button" class="icon-button mobile-menu" data-action="mobile" aria-label="Открыть меню">${icon('menu')}</button><strong>${e(activePage)}</strong></header>
      <div class="content">${mode==='demo'?'<div class="demo-banner">Учебная база</div>':''}${body}</div>
    </main></div>`;
}
