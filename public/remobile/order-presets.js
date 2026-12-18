import {STATUS,STAGE_OPTIONS} from './shared.js';
import {e,btn,options} from './ui-utils.js';

const stages=[...STAGE_OPTIONS,'issued'];
const groups=['all','ready','issued','repair','cancelled','waiting','due','deleted'];
const keyFor=u=>'remobile.orders.filters.v2.'+u.preferenceKey;
const tidy=name=>String(name||'').trim().normalize('NFC').replace(/\s+/gu,' ');
const values=u=>({
  status:u.status==='active'?'repair':u.status||'all',stage:u.stage||'',overdue:!!u.overdue,
  master:u.master||'',location:u.location||'',
});
const valid=item=>item&&typeof item.id==='string'&&item.id&&typeof item.name==='string'&&tidy(item.name)&&item.name.length<=48
  &&groups.includes(item.status)&&(item.stage===''||stages.includes(item.stage))&&typeof item.overdue==='boolean'
  &&typeof item.master==='string'&&typeof item.location==='string';
const current=u=>u.presets?.find(item=>item.id===u.presetId);
const same=(item,u)=>Object.entries(values(u)).every(([key,v])=>item[key]===v);
const defaultName=u=>[STATUS[u.stage]?.label,u.overdue?'Истёк срок ремонта':''].filter(Boolean).join(' · ')||'Мой фильтр';
const missing=(item,s)=>item.master&&item.master!=='Не назначен'&&!s.settings.employees.includes(item.master)
  ||item.location&&!s.orders.some(o=>o.location===item.location)
  ||item.status==='deleted'&&!s.deletedOrders?.length;

export function resetSelection(u){
  Object.assign(u,{q:'',lookup:null,master:'',location:'',stage:'',overdue:false,status:'all',orderOffset:0,
    presetId:'',presetName:'',presetError:'',presetEditor:false});
}
function select(u,s,item){
  if(missing(item,s)){
    u.presetError='Мастер, локация или список больше недоступны. Выберите другой фильтр или сбросьте отбор.';
    // A missing value must never broaden the saved query.
  }
  Object.assign(u,values(item),{presetId:item.id,presetName:item.name,orderOffset:0,showFilters:true});
}
export function loadSelection(u,s){
  resetSelection(u);
  Object.assign(u,{presets:[],presetToken:null,showFilters:false,status:'repair'});
  try{
    u.presetToken=localStorage.getItem(keyFor(u));
    if(u.presetToken!==null){
      const data=JSON.parse(u.presetToken);
      u.presets=data.items.filter(valid);
      const item=u.presets.find(row=>row.id===data.active);
      if(item)select(u,s,item);
      return;
    }
    const previous=JSON.parse(localStorage.getItem('remobile.orders.filter.v1.'+u.preferenceKey));
    if(!previous||(!stages.includes(previous.stage)&&previous.overdue!==true))return;
    const value=values({stage:stages.includes(previous.stage)?previous.stage:'',overdue:previous.overdue===true});
    const item={id:'previous',name:defaultName(value),...value};
    u.presets=[item];select(u,s,item);
  }catch{u.presetError='Нельзя прочитать фильтры в этом браузере. Временный отбор доступен.';}
}
function persist(u,items,active){
  try{
    if(localStorage.getItem(keyFor(u))!==u.presetToken){
      return 'Фильтры изменены в другой вкладке. Обновите страницу перед сохранением.';
    }
    const token=JSON.stringify({items,active});
    localStorage.setItem(keyFor(u),token);
    Object.assign(u,{presets:items,presetToken:token});
    return '';
  }catch{return 'Браузер не разрешил сохранить фильтры. Проверьте доступ к локальному хранилищу.';}
}
export function editSelection(u,s,action,id){
  const selected=current(u),rows=u.presets;
  u.presetError='';
  if(action==='reset-order-filter'||(action==='apply-order-filter'&&!id)){
    const error=persist(u,rows,'');
    resetSelection(u);return {error};
  }
  if(action==='apply-order-filter'){
    const item=rows.find(row=>row.id===id);
    if(!item)return {error:'Фильтр не найден.'};
    const error=persist(u,rows,id);
    const expanded=u.showFilters;
    select(u,s,item);
    if(!u.presetError&&!error)u.showFilters=expanded;
    return {error};
  }
  if(action==='move-preset-left'||action==='move-preset-right'){
    const from=rows.indexOf(selected),to=from+(action==='move-preset-left'?-1:1);
    if(from<0||!rows[to])return {cancelled:true};
    const next=rows.slice();
    [next[from],next[to]]=[next[to],next[from]];
    return {error:persist(u,next,u.presetId),message:'Порядок фильтров сохранён'};
  }
  if(action==='delete-order-filter'){
    if(!selected||!window.confirm('Удалить фильтр «'+selected.name+'» из этого браузера? Заказы сохранятся.'))return {cancelled:true};
    const error=persist(u,rows.filter(row=>row!==selected),'');
    if(!error)Object.assign(u,{presetId:'',presetName:''});
    return {error,message:'Фильтр удалён. Текущий отбор сохранён до сброса.'};
  }
  const update=action==='update-order-filter';
  if(update&&!selected)return {error:'Выберите фильтр для изменения.'};
  const name=tidy(u.presetName)||(!update?defaultName(u):'');
  if(!name||name.length>48)return {error:'Введите название до 48 знаков.'};
  if(rows.some(row=>(!update||row!==selected)&&tidy(row.name).toLowerCase()===name.toLowerCase()))
    return {error:'Такой фильтр уже есть. Измените название или обновите выбранный фильтр.'};
  const item={...values(u),id:update?selected.id:crypto.getRandomValues(new Uint32Array(4)).join('-'),name};
  if(!valid(item)||missing(item,s))return {error:'Проверьте выбранный статус, мастера и локацию.'};
  const error=persist(u,update?rows.map(row=>row===selected?item:row):[...rows,item],item.id);
  if(!error)select(u,s,item);
  return {error,message:update?'Изменения фильтра сохранены':'Фильтр сохранён в этом браузере'};
}
export function markModified(root,u){
  const item=current(u),label=root.querySelector('.preset-caption');
  if(label)label.textContent=item&&!same(item,u)?'Мои фильтры *':'Мои фильтры';
  for(const button of root.querySelectorAll('[data-preset-id]')){
    button.setAttribute('aria-pressed',String(item?.id===button.dataset.presetId&&same(item,u)));
  }
}
export function quickPresets(u){
  if(!u.presets?.length)return '';
  return `<div class="order-quick" role="group" aria-label="Быстрые фильтры">
    <div>${u.presets.map(row=>`<button type="button" class="btn ghost" data-action="quick-order-filter" data-preset-id="${e(row.id)}" aria-pressed="${row.id===u.presetId&&same(row,u)}" title="${e(row.name)}">${e(row.name)}</button>`).join('')}</div>
    ${btn('reset-order-filter','Сбросить','','ghost')}
  </div>`;
}
export function presetsView(u){
  const item=current(u);
  return `<label class="preset-field"><span class="preset-caption">Мои фильтры${item&&!same(item,u)?' *':''}</span>
      <select id="order-preset" aria-label="Мои фильтры">${options([['','Без фильтра'],...(u.presets||[]).map(row=>[row.id,row.name])],u.presetId)}</select></label>
    <div class="preset-actions">
      ${btn('edit-order-filter',u.presetEditor?'Закрыть':item?'Изменить':'Сохранить','aria-controls="order-preset-editor" aria-expanded="'+!!u.presetEditor+'"','ghost')}
      ${btn('reset-order-filter','Сбросить','','ghost')}
    </div>
    <div id="order-preset-editor" class="order-presets" ${u.presetEditor?'':'hidden'}>
    <label><span>Название</span><input id="order-preset-name" type="text" autocomplete="off" maxlength="48" aria-describedby="order-preset-note" placeholder="${e(defaultName(u))}" value="${e(u.presetName)}"></label>
    ${btn('save-order-filter',item?'Сохранить как новый':'Сохранить фильтр','',item?'ghost':'primary')}
    ${btn('update-order-filter','Обновить',item?'title="Сохранить название и условия выбранного фильтра"':'disabled',item?'primary':'ghost')}
    ${btn('delete-order-filter','Удалить',item?'':'disabled',item?'ghost danger-text':'ghost')}
    ${item&&u.presets.length>1?`<div class="preset-arrows" role="group" aria-label="Порядок фильтров">
      ${btn('move-preset-left','←','aria-label="Переместить фильтр левее" '+(item===u.presets[0]?'disabled':''),'ghost')}
      ${btn('move-preset-right','→','aria-label="Переместить фильтр правее" '+(item===u.presets.at(-1)?'disabled':''),'ghost')}
    </div>`:''}
    <span id="order-preset-note" class="filter-hint">Название и условия сохраняются в этом браузере без строки поиска. Не указывайте данные клиента.</span>
  </div>
  ${u.presetError?'<span class="filter-hint preset-error" role="alert">'+e(u.presetError)+'</span>':''}`;
}
