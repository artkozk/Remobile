import {norm} from './shared.js';

const built=new WeakMap();
let opened=null,nextId=0;
function positionMenu(){
  if(!opened)return;
  const {menu,button}=opened,rect=button.getBoundingClientRect();
  const scrollArea=button.closest('.drawer-content')?.getBoundingClientRect();
  if(!button.isConnected||rect.bottom<=Math.max(0,scrollArea?.top||0)||rect.top>=Math.min(innerHeight,scrollArea?.bottom||innerHeight)){
    closeChoices();return;
  }
  const below=innerHeight-rect.bottom-12,above=rect.top-12;
  const flip=below<Math.min(210,menu.scrollHeight)&&above>below;
  const width=Math.min(Math.max(180,rect.width),innerWidth-16);
  menu.style.left=Math.max(8,Math.min(rect.left,innerWidth-width-8))+'px';
  menu.style.width=width+'px';
  menu.style.maxHeight=Math.max(0,Math.min(270,flip?above:below))+'px';
  menu.style.top=flip?'auto':rect.bottom+5+'px';
  menu.style.bottom=flip?innerHeight-rect.top+5+'px':'auto';
}

export function closeChoices(){
  if(!opened)return;
  opened.menu.remove();
  opened.button.setAttribute('aria-expanded','false');
  opened.button.removeAttribute('aria-controls');
  opened.button.removeAttribute('aria-activedescendant');
  opened=null;
}

export function refreshChoice(select){
  const control=built.get(select);
  if(!control)return;
  control.label.textContent=select.selectedOptions[0]?.textContent||'Выбрать';
  control.button.disabled=select.matches(':disabled');
}

function toggle(select,button){
  if(opened?.select===select){closeChoices();return;}
  closeChoices();
  const menu=document.createElement('div'),choices=[];
  menu.className='choice-menu';menu.id='choice-menu-'+String(++nextId);
  menu.setAttribute('role','listbox');menu.setAttribute('aria-label',button.getAttribute('aria-label'));
  for(const option of select.options){
    if(option.disabled||option.hidden||option.parentElement?.disabled)continue;
    const item=document.createElement('div');
    item.id=menu.id+'-'+String(choices.length);
    item.setAttribute('role','option');item.setAttribute('aria-selected',String(option.selected));
    if(option.dataset.tone){
      const label=document.createElement('span');
      label.className='stage-label stage-'+option.dataset.tone;
      label.textContent=option.textContent;
      item.append(label);
    }else item.textContent=option.textContent;
    item.addEventListener('pointerdown',event=>event.preventDefault());
    item.addEventListener('click',()=>choose(option));
    choices.push({item,option});menu.append(item);
  }
  if(!choices.length)return;
  const host=select.closest('dialog[open]')||document.body;
  host.append(menu);
  opened={select,button,menu,choices,active:Math.max(0,choices.findIndex(choice=>choice.option.selected))};
  if(select.dataset.workPrefix)enableWorkSearch(opened);
  button.setAttribute('aria-expanded','true');button.setAttribute('aria-controls',menu.id);
  positionMenu();
  if(opened){
    highlight(opened.active);
    if(!matchMedia('(pointer:coarse)').matches)opened.search?.focus({preventScroll:true});
  }
}

// Search is local to this menu. A typed label only becomes an order field
// after explicit selection, and is never added to the shared catalog.
function enableWorkSearch(control){
  const {menu,button,select,choices}=control;
  const popup=document.createElement('div'),search=document.createElement('input');
  popup.className='choice-menu work-search';
  menu.replaceWith(popup);
  menu.className='work-search-results';
  popup.append(search,menu);
  control.menu=popup;
  control.search=search;
  search.placeholder='Найти или ввести работу';
  search.maxLength=300;
  search.autocomplete='off';
  search.setAttribute('role','combobox');
  search.setAttribute('aria-label','Поиск работы');
  search.setAttribute('aria-expanded','true');
  search.setAttribute('aria-controls',menu.id);
  const item=document.createElement('div');
  item.setAttribute('role','option');
  item.id=menu.id+'-custom';
  item.hidden=true;
  item.addEventListener('pointerdown',event=>event.preventDefault());
  item.addEventListener('click',()=>choose(control.custom));
  menu.append(item);
  search.addEventListener('input',()=>{
    const name=search.value.trim();
    const words=name.split(/\s+/).map(norm).filter(Boolean);
    const matches=choices.filter(({option,item})=>{
      item.hidden=!!name&&(!option.value||!words.every(word=>option.dataset.match?.includes(word)));
      item.classList.remove('active');
      return !item.hidden;
    });
    const exact=matches.findIndex(({option})=>norm(option.text)===norm(name));
    const active=exact>=0?exact:name&&matches.length===1?0:-1;
    item.hidden=!name||exact>=0;
    item.classList.remove('active');
    if(!item.hidden){
      item.textContent='Своя работа «'+name+'»';
      control.custom=new Option(name,select.dataset.workPrefix+name);
      control.custom.dataset.custom='';
      control.custom.dataset.match=norm(name);
      matches.push({item,option:control.custom});
    }
    control.choices=matches;
    popup.scrollTop=0;
    highlight(active);
  });
  search.addEventListener('keydown',event=>{
    if(event.isComposing)return;
    const {key}=event,{active,choices}=control;
    if(key==='Tab'||key==='Escape'){
      if(key==='Escape'){event.preventDefault();event.stopPropagation();}
      if(key==='Tab'&&!event.shiftKey&&active>=0)choose(choices[active].option);
      else closeChoices();
      button.focus({preventScroll:true});
    }else if(key==='Enter'){
      event.preventDefault();
      if(active>=0)choose(choices[active].option);
      else if(choices.length===1)choose(choices[0].option);
    }else if(key==='ArrowDown'||key==='ArrowUp'){
      event.preventDefault();
      const last=choices.length-1;
      highlight(key==='ArrowDown'?(active===last?0:active+1):(active<=0?last:active-1));
    }
  });
}

function choose(option){
  const select=opened?.select;
  if(opened?.search)opened.button.focus({preventScroll:true});
  if(select&&option===opened.custom)select.add(option);
  closeChoices();
  if(!select||select.selectedIndex===option.index)return;
  select.selectedIndex=option.index;
  refreshChoice(select);
  select.dispatchEvent(new Event('change',{bubbles:true}));
}

function highlight(index){
  opened.active=index;
  opened.choices.forEach(({item},i)=>item.classList.toggle('active',i===index));
  const focus=opened.search||opened.button;
  if(index<0){focus.removeAttribute('aria-activedescendant');return;}
  const chosen=opened.choices[index].item;
  focus.setAttribute('aria-activedescendant',chosen.id);
  const inset=opened.search?.offsetHeight||0;
  if(chosen.offsetTop<opened.menu.scrollTop+inset||chosen.offsetTop+chosen.offsetHeight>opened.menu.scrollTop+opened.menu.clientHeight){
    opened.menu.scrollTop=Math.max(0,chosen.offsetTop-chosen.offsetHeight);
  }
}

export function enhanceChoices(root){
  for(const select of root.querySelectorAll('select:not([multiple]):not([size])')){
    if(built.has(select)){refreshChoice(select);continue;}
    const button=document.createElement('button'),label=document.createElement('span'),chevron=document.createElement('span');
    button.type='button';button.className='choice-trigger';
    button.setAttribute('role','combobox');button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-label',select.getAttribute('aria-label')||select.closest('label')?.querySelector('span')?.textContent||'Выбор');
    chevron.className='choice-chevron';chevron.setAttribute('aria-hidden','true');
    button.append(label,chevron);
    built.set(select,{button,label});
    select.classList.add('choice-source');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
    select.after(button);refreshChoice(select);
    button.addEventListener('click',event=>{event.preventDefault();toggle(select,button);});
    button.addEventListener('keydown',event=>{
      const key=event.key;
      if(key==='Tab'){closeChoices();return;}
      if(key==='Escape'&&opened?.select===select){event.preventDefault();event.stopPropagation();closeChoices();return;}
      if(!opened&&['ArrowDown','ArrowUp'].includes(key)){event.preventDefault();toggle(select,button);return;}
      if(opened?.select!==select)return;
      const length=opened.choices.length;
      if(key==='Enter'||key===' '){event.preventDefault();choose(opened.choices[opened.active].option);return;}
      if(['ArrowDown','ArrowUp','Home','End'].includes(key)){
        event.preventDefault();
        highlight(key==='Home'?0:key==='End'?length-1:(opened.active+(key==='ArrowDown'?1:length-1))%length);
      }else if(key.length===1&&!event.ctrlKey&&!event.metaKey){
        const index=opened.choices.findIndex(({option})=>option.textContent.trim().toLowerCase().startsWith(key.toLowerCase()));
        if(index>=0){event.preventDefault();highlight(index);}
      }
    });
    select.addEventListener('invalid',event=>{event.preventDefault();button.focus();if(opened?.select!==select)toggle(select,button);});
    select.addEventListener('change',()=>refreshChoice(select));
  }
}

document.addEventListener('pointerdown',event=>{
  if(opened&&!opened.menu.contains(event.target)&&!opened.button.contains(event.target))closeChoices();
});
document.addEventListener('scroll',event=>{
  if(opened&&!opened.menu.contains(event.target))positionMenu();
},true);
window.addEventListener('resize',positionMenu);
