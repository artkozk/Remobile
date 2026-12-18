import {norm,parseCSV} from './shared.js';
import {e} from './ui-utils.js';

const limit=500000;
const rubles=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2});
export function inspectFile(csv,catalog){
  if(new TextEncoder().encode(csv).length>limit)throw Error('Размер прайса превышает 500 КБ. Разделите его на несколько файлов.');
  const rows=parseCSV(csv);
  if(!rows.length||rows.length>500)throw Error('Найдено строк данных — '+rows.length+'. За один раз можно загрузить от 1 до 500.');
  const missing=['supplier','sku','name','price','stock'].filter(key=>!Object.hasOwn(rows[0],key));
  if(missing.length)throw Error('Нет обязательных столбцов — '+missing.join(', ')+'. Сверьте файл с шаблоном.');
  const saved=new Set(catalog.map(p=>p.id)),seen=new Map();
  let updates=0,unavailable=0,noModel=0;
  rows.forEach(({supplier,sku,name,price,stock,model},i)=>{
    const line='Строка '+(i+2);
    if(!supplier||!sku||!name)throw Error(line+' — укажите поставщика, артикул и название.');
    const id='offer_'+norm(supplier)+':'+sku;
    if(seen.has(id))throw Error(line+' — поставщик и артикул совпадают со строкой '+seen.get(id)+'. Уберите повтор.');
    seen.set(id,i+2);
    const value=Number(price.replace(',','.'));
    if(!price||!Number.isFinite(value)||value<0)throw Error(line+' — проверьте цену в рублях.');
    if(!stock||!Number.isInteger(Number(stock))||Number(stock)<0)throw Error(line+' — нужен целый неотрицательный остаток.');
    if(saved.has(id))updates++;
    if(!Number(stock))unavailable++;
    if(!model)noModel++;
  });
  return {rows,updates,unavailable,noModel};
}

export function previewFile(input,catalog,warning=''){
  const box=input.form.querySelector('#file-review');
  const submit=document.querySelector('button[form="catalog-import-form"][type=submit]');
  const picker=input.form.querySelector('.file-picker');
  submit.disabled=true;
  picker?.classList.add('action-file');
  box.classList.remove('file-invalid');
  box.replaceChildren();
  if(!input.value.trim()&&!warning)return false;
  try{
    if(warning)throw Error(warning);
    const {rows,updates,unavailable,noModel}=inspectFile(input.value,catalog);
    const first=rows.slice(0,3).map(p=>`<tr><td>${e(p.name)}<small class="cell-sub">${e(p.supplier)} · ${e(p.sku)}</small></td>
      <td class="numeric">${rubles.format(Number(p.price.replace(',','.')))}</td><td class="numeric">${e(p.stock)} шт.</td></tr>`).join('');
    box.innerHTML=`<strong>Всего ${rows.length} · Новых ${rows.length-updates} · Обновятся ${updates}</strong>
      <p>Без остатка — ${unavailable}. Без модели — ${noModel}. Все строки останутся в прайсе.</p>
      <table><thead><tr><th>${rows.length>3?'Первые три позиции':'Запчасть'}</th><th class="numeric">Цена</th><th class="numeric">Остаток</th></tr></thead><tbody>${first}</tbody></table>`;
    picker?.classList.remove('action-file');
    submit.disabled=false;
    return true;
  }catch(error){
    box.classList.add('file-invalid');
    box.textContent=error.message;
    return false;
  }
}

export async function readPriceFile(target,catalog){
  const input=target.form.querySelector('#catalog-csv'),file=target.files?.[0];
  input.value='';
  input.readOnly=!!file;
  previewFile(input,catalog);
  if(!file)return;
  try{
    if(file.size>limit)return previewFile(input,catalog,'Максимальный размер файла — 500 КБ. Выберите меньший файл.');
    const csv=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if(!input.isConnected||target.files?.[0]!==file)return;
    input.value=csv;
    previewFile(input,catalog,csv.trim()?'':'Файл пуст.');
  }catch{
    if(input.isConnected&&target.files?.[0]===file)previewFile(input,catalog,'Не удалось прочитать файл. Сохраните его как CSV в кодировке UTF-8.');
  }finally{
    if(input.isConnected&&target.files?.[0]===file)input.readOnly=false;
  }
}
