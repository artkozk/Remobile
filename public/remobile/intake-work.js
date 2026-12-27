import {serviceOptions} from './device-types.js';
import {deviceInputValues} from './device-suggestions.js';
import {SERVICE_TYPES} from './shared.js';
import {workNames,workSearchKey} from './work-picker.js';

const prefix='named:';
const menus=new WeakMap();

// Part-backed services keep their existing IDs. Named jobs are descriptions of
// the main repair and never become a second line or a supplier search term.
export function updateIntakeWorks(form,previous){
  const select=form?.elements.namedItem('serviceId');
  if(!select)return;
  const type=form.elements.namedItem('deviceType')?.value;
  const {device}=deviceInputValues(form.elements.namedItem('brand')?.value,form.elements.namedItem('device')?.value,type);
  const regular=serviceOptions(type),other=regular.find(([id])=>id==='other');
  const existing=new Set(regular.map(([,name])=>name));
  const jobs=workNames(type,device).filter(name=>!existing.has(name));
  const key=JSON.stringify([type,jobs]);
  if(menus.get(select)===key)return;
  const choices=[...regular.filter(([id])=>id!=='other'),...jobs.map(name=>[prefix+name,name]),other];
  const {mainService,mainName}=select.dataset;
  const first=previous===undefined&&!menus.has(select);
  let chosen=previous??select.value;
  if(first&&mainService){
    chosen=mainService==='other'&&mainName&&mainName!==SERVICE_TYPES.other?prefix+mainName:mainService;
  }
  // Old records may have a service outside the current type's short list.
  // Keep the original label on unrelated edits. A manual type change still
  // drops a service that is incompatible with the new type.
  const custom=select.selectedOptions[0]?.hasAttribute('data-custom');
  if((first||custom)&&chosen&&!choices.some(([id])=>id===chosen)){
    const label=chosen.startsWith(prefix)?chosen.slice(prefix.length):SERVICE_TYPES[chosen];
    if(label)choices.push([chosen,label]);
  }
  select.dataset.workPrefix=prefix;
  select.replaceChildren(new Option('Выбрать работу',''),...choices.map(([id,label])=>{
    const option=new Option(label,id);
    option.dataset.match=workSearchKey(label);
    if(id.startsWith(prefix)&&!jobs.includes(label))option.dataset.custom='';
    return option;
  }));
  if(choices.some(([id])=>id===chosen))select.value=chosen;
  menus.set(select,key);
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
