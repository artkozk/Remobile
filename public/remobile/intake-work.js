import {serviceOptions} from './device-types.js';
import {SERVICE_TYPES} from './shared.js';
import {workNames} from './work-picker.js';

const prefix='named:';

// Part-backed services keep their existing IDs. Named jobs are descriptions of
// the main repair and never become a second line or a supplier search term.
export function updateIntakeWorks(form,previous){
  const select=form?.elements.namedItem('serviceId');
  if(!select)return;
  const type=form.elements.namedItem('deviceType')?.value;
  const regular=serviceOptions(type),other=regular.find(([id])=>id==='other');
  const existing=new Set(regular.map(([,name])=>name));
  const jobs=workNames(type).filter(name=>!existing.has(name));
  const choices=[...regular.filter(([id])=>id!=='other'),...jobs.map(name=>[prefix+name,name]),other];
  const {mainService,mainName}=select.dataset;
  const first=previous===undefined&&!select.hasAttribute('data-works-ready');
  let chosen=previous??select.value;
  if(first&&mainService){
    chosen=mainService==='other'&&mainName&&mainName!==SERVICE_TYPES.other?prefix+mainName:mainService;
  }
  // Old records may have a service outside the current type's short list.
  // Keep the original label on unrelated edits. A manual type change still
  // drops a service that is incompatible with the new type.
  if(first&&chosen&&!choices.some(([id])=>id===chosen)){
    const label=chosen.startsWith(prefix)?mainName:SERVICE_TYPES[chosen];
    if(label)choices.push([chosen,label]);
  }
  select.replaceChildren(new Option('Выбрать работу',''),...choices.map(([id,label])=>new Option(label,id)));
  if(choices.some(([id])=>id===chosen))select.value=chosen;
  select.dataset.worksReady='true';
}

export function normalizeIntakeWork(data){
  if(data.serviceId?.startsWith(prefix)){
    data.workName=data.serviceId.slice(prefix.length);
    data.serviceId='other';
  }else if(data.serviceId==='other'){
    data.workName=SERVICE_TYPES.other;
  }
  return data;
}
