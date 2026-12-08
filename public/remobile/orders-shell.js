import {e} from './ui-utils.js';

const drawings={
  brand:'M12 2.8a9.2 9.2 0 1 1 0 18.4 9.2 9.2 0 0 1 0-18.4z M8.7 16V8h4.2a2.3 2.3 0 0 1 0 4.6H8.7m3.3 0 3.2 3.4',
  grid:'M11 3a9 9 0 1 0 10 10H11z M14 2v8h8a9 9 0 0 0-8-8z',
  orders:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5M2 16l10 5 10-5',
  tag:'M4 10v10h16V10 M3 9l2-5h14l2 5 M3 9c0 3 4 3 4 0 0 3 5 3 5 0 0 3 5 3 5 0 0 3 4 3 4 0 M9 20v-6h6v6',
  box:'M9 10V3h6v7M3 11h8v9H3z M13 11h8v9h-8z M6 11v4h2v-4m8 0v4h2v-4M11 3v3h2V3',
  truck:'M3 5h12v4h4l3 4v4h-3m-4 0H9m-4 0H3z M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  wallet:'M8 3h8l-1 4c3 2 5 5 5 9 0 4-4 5-8 5s-8-1-8-5c0-4 2-7 5-9z M9 7h6m-2 4h-2a1.5 1.5 0 1 0 0 3h2a1.5 1.5 0 1 1 0 3h-2m1-7v8',
  chart:'M3 4h18v16H3z M7 16v-3m5 3V8m5 8v-6',
  users:'M10 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M3 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2z M16 6a3 3 0 0 1 0 6m2 2a4 4 0 0 1 4 4v2',
  table:'M4 3h11l5 5v13H4z M15 3v5h5 M8 12h8m-8 4h8',
  settings:'M9 4.5 10 2h4l1 2.5 2 .9 2.5-.8 2 3.5-1.6 2v2.6l1.6 2-2 3.5-2.5-.8-2 .9-1 2.5h-4l-1-2.5-2-.9-2.5.8-2-3.5 1.6-2v-2.6l-1.6-2 2-3.5 2.5.8z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  bell:'M9 4a3 3 0 0 1 6 0c3 1 4 3 4 7v3l2 3H3l2-3v-3c0-4 1-6 4-7zm1 16a2 2 0 0 0 4 0',
  help:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-2.5 6a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1.2-1.5 2.5m0 3h.01',
  refresh:'M20 5v5h-5 M4 19v-5h5 M20 10a8 8 0 0 0-14-4m-2 8a8 8 0 0 0 14 4',
  menu:'M4 6h16M4 12h16M4 18h16',
  plus:'M12 5v14M5 12h14',
  magnifier:'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zm4.8 11.3L20 20',
  filter:'M4 5h16l-6.3 7.3v6.2l-3.4 1.8v-8z',
  export:'M5 5h4m6 0h4v14H5z M12 4v10m-3-3 3 3 3-3',
  down:'m6 9 6 6 6-6',
  check:'m5 12 4 4 10-10',
  arrow:'M5 12h14m-6-6 6 6-6 6',
  person:'M12 4a3.3 3.3 0 1 0 0 6.6A3.3 3.3 0 0 0 12 4zm-6 14v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z',
};

export const deskIcon=(name)=>`<svg class="desk-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${drawings[name]}"/></svg>`;

export function ordersLayout(u,mode,body,navigation,financeSections){
  const nav=navigation.map(([key,label,icon])=>{
    const active=key==='orders';
    return `<div><button type="button" class="desk-nav-item ${active?'is-current':''}" data-action="nav" data-page="${key}"${active?' aria-current="page"':''}>
      ${deskIcon(key==='parts'?'magnifier':icon)}<span>${e(label)}</span></button>
      ${key==='finance'?`<div class="desk-nav-children" aria-label="Финансы">${financeSections.map(([tab,text])=>
        `<button type="button" class="desk-nav-item" data-action="finance-section" data-tab="${tab}">${e(text)}</button>`).join('')}</div>`:''}</div>`;
  }).join('');
  return `<div class="order-desk">
    <div class="mobile-nav-backdrop ${u.mobile?'show':''}" data-action="mobile-close"></div>
    <aside class="sidebar desk-sidebar ${u.mobile?'open':''}">
      <a class="desk-brand" href="#" data-action="nav" data-page="orders">${deskIcon('brand')}<span>Remobile</span></a>
      <nav class="desk-navigation" aria-label="Разделы">${nav}</nav>
      <div class="desk-side-foot">
        <button type="button" class="desk-nav-item" data-action="activity">${deskIcon('bell')}История</button>
        <button type="button" class="desk-nav-item" data-action="help">${deskIcon('help')}Помощь</button>
        <div class="desk-session"><button type="button" class="desk-icon-button" data-action="refresh" aria-label="Обновить базу" title="Обновить базу">${deskIcon('refresh')}</button>
          <button type="button" class="desk-text-button" data-action="mode" data-mode="${mode==='demo'?'real':'demo'}" aria-label="${mode==='demo'?'Перейти в рабочую базу':'Открыть демо'}">${mode==='demo'?'Демо · выйти':'Рабочая база'}</button></div>
      </div>
    </aside>
    <main class="desk-main">
      <button type="button" class="desk-icon-button desk-mobile-menu" data-action="mobile" aria-label="Открыть меню">${deskIcon('menu')}</button>
      ${mode==='demo'?'<p class="desk-demo">Учебная база</p>':''}${body}
    </main></div>`;
}
