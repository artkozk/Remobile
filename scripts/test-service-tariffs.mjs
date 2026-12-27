import assert from 'node:assert/strict';
import {models,labels} from '../public/remobile/service-tariffs-data.js';
import {serviceTariff,screenTariffs,fixedServiceNames} from '../public/remobile/service-tariffs.js';
import {deviceInputValues} from '../public/remobile/device-suggestions.js';
import {workNames} from '../public/remobile/work-picker.js';
import {inferPartDeviceType} from '../public/remobile/device-types.js';

// Both spellings of Magic7 Pro resolve to the same device but have different rates.
let fixed=0,grades=0,variable=0,ambiguous=0;
const failures=[];
for(const [model,path,prices] of models){
  const {device}=deviceInputValues('',model);
  const kind=path.startsWith('/remont-telefonov/')?'Смартфон':inferPartDeviceType({model:device});
  const jobs=workNames(kind,device);
  const offered=jobs.map(name=>serviceTariff(device,name)?.workName);
  assert.equal(new Set(jobs).size,jobs.length,device);
  for(const [index,price] of Object.entries(prices)){
    const name=labels[index];
    if(['Honor Magic 7 Pro','Honor Magic7 Pro'].includes(model)){
      if(serviceTariff(model,name)||serviceTariff(device,name))failures.push(model+' · conflicting card');
      ambiguous++;
      continue;
    }
    if(!/^[\d ]+ ₽$/.test(price)){
      assert.equal(serviceTariff(device,name),null,model+' '+name);
      variable++;
      continue;
    }
    const grade={'Замена экрана (оригинал)':'original','Замена экрана (аналог)':'copy'}[name];
    const rate=grade?screenTariffs(device)[grade]:serviceTariff(device,name);
    if(rate?.priceKopeks!==Number(price.replace(/\D/g,''))*100||rate.path!==path||
       offered.filter(label=>label===name).length!==(grade?0:1))failures.push(model+' → '+device+' · '+name);
    if(grade)grades++;
    else fixed++;
  }
}
assert.deepEqual(failures,[]);
for(const model of ['iPhone 13 неизвестный','Xbox Elite Wireless Controller Series 2','TECNO 30 Pro','Honor Magic 7pro']){
  assert.deepEqual(fixedServiceNames(model),[],model);
}
console.log({models:models.length,fixed,grades,variable,ambiguous});
