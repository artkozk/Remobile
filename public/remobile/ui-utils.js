import {STATUS,WORKING} from './shared.js';
export const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
  orders:'m12 2.8 9.5 4.7v2L12 14.2 2.5 9.5v-2z M2.5 12.1l9.5 4.7 9.5-4.7v2L12 18.8l-9.5-4.7z M2.5 16.7l9.5 4.7 9.5-4.7v2L12 23.4l-9.5-4.7z',
  grid:'M11 3a9 9 0 1 0 10 10H11z M14 2v8h8a9 9 0 0 0-8-8z',
  search:'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zm4.8 11.3L20 20',
  plus:'M12 5v14M5 12h14',
  chevron:'m9 5 7 7-7 7',
  down:'m6 9 6 6 6-6',
  box:'M8 3.5h8v8H8zM3 12.5h9v8H3zM12 12.5h9v8h-9zM11 3.5v3h2v-3M6.5 12.5v3h2v-3M15.5 12.5v3h2v-3',
  truck:'M3 5h12v4h4l3 4v4h-3m-4 0H9m-4 0H3z M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  wallet:'m8.6 3.5 1.3 4H14l1.4-4h-6.8zM9.8 7.5h4.4c3 2.4 5.3 5.9 5.3 9.4 0 2.6-2.7 3.6-7.5 3.6s-7.5-1-7.5-3.6c0-3.5 2.3-7 5.3-9.4z M14.2 12h-2.8a1.5 1.5 0 0 0 0 3h1.2a1.5 1.5 0 0 1 0 3H9.8m2.2-7.5v9',
  users:'M10 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M3 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2z M16 6a3 3 0 0 1 0 6m2 2a4 4 0 0 1 4 4v2',
  settings:'M9 4.5 10 2h4l1 2.5 2 .9 2.5-.8 2 3.5-1.6 2v2.6l1.6 2-2 3.5-2.5-.8-2 .9-1 2.5h-4l-1-2.5-2-.9-2.5.8-2-3.5 1.6-2v-2.6l-1.6-2 2-3.5 2.5.8z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  bell:'M9 4a3 3 0 0 1 6 0c3 1 4 3 4 7v3l2 3H3l2-3v-3c0-4 1-6 4-7zm1 16a2 2 0 0 0 4 0',
  help:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-2.5 6a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1.2-1.5 2.5m0 3h.01',
  refresh:'M20 5v5h-5 M4 19v-5h5 M20 10a8 8 0 0 0-14-4m-2 8a8 8 0 0 0 14 4',
  export:'M5 5h4m6 0h4v14H5V5m7-2v11m-3-3 3 3 3-3',
  upload:'M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5',
  clock:'M12 7v5l3 2M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0',
  check:'m5 12 4 4 10-10',
  wrench:'M14 5a6 6 0 0 0-7 7l-5 5a3 3 0 0 0 5 5l5-5a6 6 0 0 0 7-7l-4 4-5-5 4-4Z',
  tag:'M4.5 10.5v9h15v-9M3 9.8l2-5.3h14l2 5.3v.7a2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0zM9 19.5v-5h6v5',
  table:'M4 3h11l5 5v13H4z M15 3v5h5 M8 12h8m-8 4h8',
  board:'M3 4h18v16H3V4Zm6 0v16m6-16v16',
  arrow:'M5 12h14m-6-6 6 6-6 6',
  back:'M19 12H5m6-6-6 6 6 6',
  close:'m6 6 12 12M18 6 6 18',
  print:'M6 9V2h12v7M6 17H3V9h18v8h-3M6 14h12v8H6zM17 12h.01',
  info:'M12 11v6m0-10h.01M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0',
  shield:'m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Zm-5 10 3 3 7-7',
  menu:'M4 6h16M4 12h16M4 18h16',
  dots:'M5 12h.01M12 12h.01M19 12h.01',
  link:'M10 13a5 5 0 0 0 7 .5l4-4a5 5 0 0 0-7-7l-2 2m2 6a5 5 0 0 0-7-.5l-4 4a5 5 0 0 0 7 7l2-2',
  transfer:'M3 7h18m-4-4 4 4-4 4M21 17H3m4-4-4 4 4 4',
  chart:'M3 4h18v16H3z M7 16v-3m5 3V8m5 8v-6',
  phone:'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 17h4',
  logout:'M9 3H3v18h6m5-14 5 5-5 5m-7-5h12',
  calendar:'M3 5h18v16H3zM7 2v6m10-6v6M3 10h18',
  filter:'M4 5h16v2l-6.3 6.3V18l-3.4 1.6v-6.3L4 7z',
  person:'M12 4a3.3 3.3 0 1 0 0 6.6A3.3 3.3 0 0 0 12 4zm-6 14v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z',
};
export const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.info}"/></svg>`;
export const btn=(action,label,attrs='',cls='')=>`<button type="button" class="btn ${cls}" data-action="${action}" ${attrs}>${label}</button>`;
export const badge=(label,tone='gray')=>`<span class="badge ${tone}">${e(label)}</span>`;
export const statusBadge=o=>badge(STATUS[o.status].label,'order-status '+STATUS[o.status].tone);
export const initials=v=>String(v||'?').split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
export const date=(v,withTime=false,withYear=false)=>v?new Date(v.length===10?v+'T12:00:00+03:00':v).toLocaleString('ru-RU',{day:'numeric',month:'short',...(withYear?{year:'numeric'}:{}),...(withTime?{hour:'2-digit',minute:'2-digit'}:{}),timeZone:'Europe/Moscow'}):'Не указан';
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const deadlineDate=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeZone:'Europe/Moscow'});
export function repairDeadline(o,day=today()){
  if(o.deletedAt||!WORKING.includes(o.status)||!o.dueAt)return null;
  const timestamp=Date.parse(o.dueAt);
  if(!Number.isFinite(timestamp))return null;
  const late=o.dueAt<day,now=o.dueAt===day;
  return {
    tone:late?'overdue':now?'today':'',
    label:late?'Срок ремонта истёк':now?'Срок сегодня':'Ремонт до',
    date:deadlineDate.format(timestamp),
  };
}
export function dueView(o){
  const due=repairDeadline(o);
  if(!due)return '';
  return `<span class="due ${due.tone}">${due.label}</span> <time datetime="${e(o.dueAt)}">${due.date}</time>`;
}
export const search=(q,placeholder='Поиск…',model=false)=>`<div class="search-field">${icon('search')}${model?deviceField('main-search',q,placeholder,{label:'Модель устройства'}):`<input id="main-search" aria-label="Поиск" placeholder="${e(placeholder)}" value="${e(q)}" autocomplete="off">`}<kbd>/</kbd></div>`;
export const empty=(title,description,action='')=>`<div class="empty"><h3>${e(title)}</h3>${description?`<p>${e(description)}</p>`:''}${action}</div>`;
export const field=(label,html,wide=false)=>`<label class="field ${wide?'wide':''}"><span>${e(label)}</span>${html}</label>`;
export const input=(name,value='',type='text',extra='')=>`<input name="${name}" type="${type}" value="${e(value)}" ${extra}>`;
export const filePicker=(id,label,accept,primary=false)=>`<div class="file-picker${primary?' action-file':''}"><input id="${e(id)}" type="file" class="sr-only" accept="${e(accept)}" aria-label="${e(label)}" data-file-picker>
  <label for="${e(id)}" class="btn">Выбрать файл</label><span class="file-name" aria-live="polite">Файл не выбран</span></div>`;
export function deviceField(id,value,placeholder='',{name='device',label='Модель',kind='model'}={}){
  const action=kind==='brand'?'Выбрать марку':'Выбрать модель';
  const toggle=id==='main-search'?'':`<button type="button" tabindex="-1" data-device-open="${kind}" aria-label="${action}" title="${action}" aria-haspopup="listbox" aria-controls="${id}-options" aria-expanded="false"><span class="choice-chevron" aria-hidden="true"></span></button>`;
  return `<span class="device-combobox"><input id="${id}" name="${name}" aria-label="${e(label)}" value="${e(value)}" placeholder="${e(placeholder)}" maxlength="150" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-options" data-device-suggest="${kind}">${toggle}<span id="${id}-options" class="device-options" role="listbox" aria-label="${kind==='brand'?'Марки устройств':'Модели устройств'}" hidden></span></span>`;
}
export const options=(values,current)=>values.map(v=>{const [value,label]=Array.isArray(v)?v:[v,v];return `<option value="${e(value)}" ${value===current?'selected':''}>${e(label)}</option>`;}).join('');
export const accountSelect=(name='account')=>`<select name="${name}">${options([['cash','Наличные'],['bank','Расчётный счёт / карта']],'cash')}</select>`;
export const notice=(text,tone='')=>`<div class="notice ${tone}">${icon('info')}<span>${text}</span></div>`;
export const pageHeading=(title,subtitle,actions='')=>`<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="heading-actions">${actions}</div></div>`;
export const stat=(label,value,detail='')=>`<div class="stat-card"><dt class="stat-label">${label}</dt><dd class="stat-value money">${value}</dd>${detail?`<dd class="stat-sub">${detail}</dd>`:''}</div>`;
export function csvDownload(name,rows){const safe=v=>{const str=String(v??'');return '"'+(/^[=+@\-\t\r]/.test(str)?"'"+str:str).replace(/"/g,'""')+'"';};download(name,'\uFEFF'+rows.map(r=>r.map(safe).join(';')).join('\r\n'),'text/csv;charset=utf-8');}
export function download(name,content,type='application/json'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}

const plural=new Intl.PluralRules('ru');
export function countLabel(value,one,few,many){return value+' '+({one,few,many}[plural.select(value)]||many);}
