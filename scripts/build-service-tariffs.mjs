// Project the public model cards, never preview tables, contact data or order history.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {pages}=JSON.parse(await readFile(new URL('../server/portal/catalog.json',import.meta.url),'utf8'));
const output=new URL('../public/remobile/service-tariffs-data.js',import.meta.url);
const codes=JSON.parse(await readFile(new URL('../public/remobile/model-codes.android.json',import.meta.url),'utf8'));
const samsung=new Map();
for(const [code,brand,model] of codes){
  if(brand!=='Samsung'||!/^SM-[ASMF]\d{3}[A-Z0-9]*$/u.test(code)||!/^Galaxy [ASMF]\d{2}/u.test(model))continue;
  if(samsung.has(code)&&samsung.get(code)!==model)samsung.set(code,null);
  else samsung.set(code,model);
}
const groups=new Map();
for(const [code,model] of samsung){
  if(!model)continue;
  if(!groups.has(model))groups.set(model,[]);
  groups.get(model).push(code);
}
const codeOutput=new URL('../public/remobile/service-samsung-codes.js',import.meta.url);
const codeFile=['// Generated from model-codes.android.json using scripts/build-service-tariffs.mjs.',
  'export const samsungCodes=[',...[...groups].map(row=>'  '+JSON.stringify(row)+','),'];',''].join('\n');
const labels=[],models=[];
for(const {path,kind,name,services,intro} of pages){
  if(kind!=='model')continue;
  assert.match(intro,/Запчасти включены в стоимость\./u,'Перепроверьте состав цены '+path);
  const prices={};
  for(const service of services){
    if(!labels.includes(service.name))labels.push(service.name);
    const key=labels.indexOf(service.name);
    assert(!Object.hasOwn(prices,key),'Повтор услуги '+service.name+' '+path);
    prices[key]=service.price;
  }
  models.push([name,path,prices]);
}
const file=['// Generated from server/portal/catalog.json using scripts/build-service-tariffs.mjs.',
  'export const labels='+JSON.stringify(labels)+';',
  'export const models=[',...models.map(row=>'  '+JSON.stringify(row)+','),'];',''].join('\n');
for(const [target,body] of [[output,file],[codeOutput,codeFile]]){
  if(process.argv.includes('--check'))assert.equal((await readFile(target,'utf8')).replaceAll('\r\n','\n'),body,'Обновите справочник '+target.pathname);
  else await writeFile(target,body);
}
console.log(models.length+' карточек, '+models.reduce((n,[,,prices])=>n+Object.keys(prices).length,0)+' услуг.');
