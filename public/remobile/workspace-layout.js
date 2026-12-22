import {e,icon,btn} from './ui-utils.js';
import {receiptLogo} from './print.js';

const navigation=[
  ['overview','Главная','grid'],['orders','Заказы','orders'],['sales','Продажи','tag'],
  ['stock','Склад','box'],['parts','Прайсы','search'],['purchases','Закупки','truck'],
  ['finance','Финансы','wallet'],['reports','Аналитика','chart'],['clients','Клиенты','users'],
  ['archive','Архив импорта','table'],['settings','Настройки','settings'],
];
const financeSections=[['cash','Кассы'],['payroll','Зарплата'],['transactions','Транзакции']];


export function layout(){
  const financeLinks=financeSections.map(([tab,label])=>
    btn('finance-section',e(label),`data-tab="${tab}"`,'desk-nav-item')).join('');
  const nav=navigation.map(([key,label,glyph])=>`<div class="desk-nav-group">
    ${btn('nav',icon(glyph,'desk-icon')+`<span>${e(label)}</span>`,`data-page="${key}" title="${e(label)}"`,'desk-nav-item')}
    ${key==='finance'?`<div class="desk-nav-children" aria-label="Разделы финансов">${financeLinks}</div>
    <details class="desk-compact-finance"><summary title="Разделы финансов">${icon('down','desk-icon')}<span class="sr-only">Разделы финансов</span></summary>
    <div class="desk-finance-menu">${financeLinks}</div></details>`:''}</div>`).join('');
  return `<div class="app-shell">
    <a class="skip-workspace" href="#workspace-view">К содержимому</a>
    <div class="mobile-nav-backdrop" data-action="mobile-close"></div>
    <aside id="workspace-navigation" class="sidebar desk-sidebar">
      <a class="desk-brand" href="#" data-action="nav" data-page="orders" title="Remobile" aria-label="Remobile · Заказы"><img class="brand-mark" src="/remobile/logo.svg" alt="" width="24" height="24">${receiptLogo.replace('class="receipt-logo"','class="desk-wordmark"')}</a>
      <nav class="desk-navigation" aria-label="Разделы">${nav}</nav>
      <div class="desk-side-foot">
        ${btn('activity',icon('bell','desk-icon')+'<span>История</span>','title="История"','desk-nav-item')}
        ${btn('help',icon('help','desk-icon')+'<span>Помощь</span>','title="Помощь"','desk-nav-item')}
        <div class="desk-session">
          <button type="button" class="icon-button ghost desk-icon-button" data-action="refresh" aria-label="Обновить базу" title="Обновить базу">${icon('refresh','desk-icon')}</button>
          ${btn('mode',icon('table','desk-icon')+'<span></span>','','ghost desk-text-button')}
        </div>
      </div>
    </aside>
    <main class="main desk-main">
      <div class="workspace-mobile-bar"><button type="button" class="icon-button desk-mobile-menu" data-action="mobile" aria-label="Открыть меню" aria-controls="workspace-navigation" aria-expanded="false">${icon('menu','desk-icon')}</button></div>
      <p class="desk-demo" hidden>Учебная база</p>
      <div id="workspace-view" tabindex="-1" class="content"></div>
    </main></div>`;
}

export function syncLayout(shell,u,mode){
  shell.dataset.section=u.page;
  shell.classList.toggle('order-desk',u.page==='orders');
  shell.querySelector('.desk-sidebar').classList.toggle('open',Boolean(u.mobile));
  shell.querySelector('.mobile-nav-backdrop').classList.toggle('show',Boolean(u.mobile));
  shell.querySelector('.desk-mobile-menu').setAttribute('aria-expanded',String(Boolean(u.mobile)));
  shell.querySelector('.desk-main').inert=Boolean(u.mobile);
  shell.querySelector('.desk-demo').hidden=mode!=='demo';
  const switchMode=shell.querySelector('[data-action="mode"]');
  const label=mode==='demo'?'Перейти в рабочую базу':'Открыть демо';
  switchMode.dataset.mode=mode==='demo'?'real':'demo';
  switchMode.title=label;
  switchMode.setAttribute('aria-label',label);
  switchMode.querySelector('span').textContent=mode==='demo'?'Демо · выйти':'Рабочая база';

  for(const item of shell.querySelectorAll('nav .desk-nav-item')){
    const {page,tab}=item.dataset;
    const active=page===u.page||page==='finance'&&u.page==='payroll'
      ||(tab==='payroll'?u.page==='payroll':!!tab&&u.page==='finance'&&(u.financeTab||'cash')===tab);
    item.classList.toggle('is-current',active);
    if(page==='finance'){
      const current=u.page==='payroll'?'payroll':u.financeTab||'cash';
      const label=financeSections.find(([key])=>key===current)?.[1];
      item.title=active&&label?'Финансы · '+label:'Финансы';
    }
    if(active)item.setAttribute('aria-current',tab||page!=='finance'?'page':'true');
    else item.removeAttribute('aria-current');
  }
  if(!u.mobile)shell.querySelector('.desk-compact-finance').open=false;
}
