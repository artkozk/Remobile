// History contains only a depth marker. Keep record keys and unsaved notes in this
// document, never in URLs, localStorage or history.state.
export function orderReturn({root,dialog,show,close,canLeave}){
  let trail=[],origin,rewind=0,viaBrowser=false,position,prior;
  function restore(){
    if(!position)return;
    const table=root.querySelector('.orders-scroll');
    window.scrollTo(...position.window);
    if(table)table.scrollTo(...position.table);
  }
  const depth=()=>history.state?.remobileDrawer||0;
  if(depth())history.replaceState(null,'');
  function mark(n){history.pushState({remobileDrawer:n},'');}
  function back(n){
    if(n<1||rewind)return;
    rewind=n;history.go(-n);
  }
  function enter(next,current){
    if(viaBrowser)return;
    if(!dialog.open){
      origin=document.activeElement;
      if(next.type!=='order'||!root.querySelector('.orders-table'))return;
      if(!position)prior=history.scrollRestoration;
      history.scrollRestoration='manual';
      const table=root.querySelector('.orders-scroll');
      position={window:[scrollX,scrollY],table:[table?.scrollLeft||0,table?.scrollTop||0]};
      trail=[next];
      if(rewind)return;
      mark(1);
    }else if(trail.length){
      if(next.type==='order'){
        trail=[next];back(depth()-1);
      }else if(current?.type==='order'||next.type==='attach'&&current?.type==='picker'){
        trail.push(next);if(!rewind)mark(trail.length);
      }else trail[trail.length-1]=next;
    }
  }
  function leave(){
    const row=trail[0]?.id;
    trail=[];
    if(!viaBrowser)back(depth());
    let focus=origin;
    if(row!=null&&(!focus?.isConnected||!focus.closest('.orders-table'))){
      focus=[...root.querySelectorAll('.order-link')].find(el=>el.dataset.id===String(row));
    }
    const target=focus?.isConnected?focus:root.querySelector('[data-action="intake"],#main-search');
    target?.focus({preventScroll:true});
    origin=null;
    restore();
    if(position){
      const previous=position;
      requestAnimationFrame(()=>{
        if(previous===position&&!dialog.open){
          restore();position=null;history.scrollRestoration=prior;
        }
      });
    }
  }
  window.addEventListener('popstate',()=>{
    if(rewind){
      rewind=0;
      // A new order can be opened before an asynchronous history.go resolves.
      if(trail.length>depth())for(let d=depth()+1;d<=trail.length;d++)mark(d);
      else if(trail.length<depth())back(depth()-trail.length);
      return;
    }
    if(!trail.length){if(depth())history.replaceState(null,'');return;}
    if(depth()>=trail.length){history.replaceState({remobileDrawer:trail.length},'');return;}
    if(!canLeave()){mark(trail.length);return;}
    viaBrowser=true;
    try{
      if(!depth())close();
      else{
        trail=trail.slice(0,depth());
        show(trail.at(-1));
      }
    }finally{viaBrowser=false;}
  });
  return {enter,leave};
}

export function noteDrafts(drawer){
  const notes=new Map();
  function showState(form){
    form.classList.toggle('has-note',!!notes.get(form.dataset.id)?.trim());
    const status=form.querySelector('[data-draft-status]');
    if(status)status.textContent=notes.has(form.dataset.id)?'Черновик в этой вкладке. Нажмите «Сохранить комментарий» до перезагрузки.':'';
  }
  drawer.addEventListener('input',event=>{
    const form=event.target.form;
    if(form?.id!=='note-form'||event.target.name!=='text')return;
    if(event.target.value)notes.set(form.dataset.id,event.target.value);
    else notes.delete(form.dataset.id);
    showState(form);
  });
  return {
    restore(){
      const form=drawer.querySelector('#note-form');
      if(!form)return;
      form.elements.namedItem('text').value=notes.get(form.dataset.id)||'';
      showState(form);
    },
    saved(id,text){if(notes.get(id)===text)notes.delete(id);},
    clear(){notes.clear();}
  };
}
