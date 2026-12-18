import {decodeHtml,parseRub,classifyName} from './smart48-html.mjs';
const plain=s=>decodeHtml(String(s||'').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decodeHtml(m[2]??m[3])]));
function inner(html,tag,className){for(const m of html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`,'gi'))){if(!(attrs(m[1]).class||'').split(/\s+/).includes(className))continue;const rest=html.slice(m.index+m[0].length),close=new RegExp(`<\\/${tag}\\s*>`,'i').exec(rest);if(close)return rest.slice(0,close.index);}return null;}
function labelledPrices(card){const starts=[];for(const m of card.matchAll(/<div\b([^>]*)>/gi))if((attrs(m[1]).class||'').split(/\s+/).includes('product-list-item__price'))starts.push(m.index);return starts.map((start,i)=>{const block=card.slice(start,starts[i+1]??card.length);const label=plain(inner(block,'div','product-list-item__price-name')),text=plain(inner(block,'div','product-list-item__price-value'));return {label,text,amount:parseRub(text)};});}
const isRetailLabel=label=>/^(?:розничная(?:\s+цена)?|розница|цена\s+розничная)(?:\s*[,·:]?\s*(?:₽|руб\.?))?$/iu.test(label);
const isWholesaleLabel=label=>/^(?:оптовая(?:\s+цена)?|опт|цена\s+оптовая)(?:\s*[,·:]?\s*(?:₽|руб\.?))?$/iu.test(label);
// The same separator divides properties and all the models in one property.
function compatibilityList(props){
  const label=/(?:^|[;\s])Совместимость\s*:\s*/iu.exec(props);
  if(!label)return '';
  const models=new Set();
  for(const entry of props.slice(label.index+label[0].length).split(';')){
    const value=entry.trim().replace(/^Совместимость\s*:\s*/iu,'');
    if(value.includes(':'))break;
    if(value)models.add(value);
  }
  return [...models].join('|');
}
const singlePrice=(prices,accepts)=>{
  const values=[...new Set(prices.filter(price=>accepts(price.label)&&price.amount!==null).map(price=>price.amount))];
  return values.length===1?values[0]:null;
};
export function parseLibertiHtml(input,{capturedAt=null}={}){
  if(typeof input!=='string'||input.length>10000000)throw new Error('Некорректная страница Либерти.');
  const html=input.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  const location=plain(inner(html,'div','store-manager-confirm-popup__text'));
  const region=/город\s*[-–—]\s*Липецк(?:[,\s]|$)/iu.test(location)?'Липецк':null;
  const starts=[];
  for(const m of html.matchAll(/<div\b([^>]*)>/gi)){const a=attrs(m[1]);if((a.class||'').split(/\s+/).includes('product-list-item')&&/^\d+$/.test(a['data-id']||''))starts.push({start:m.index,id:a['data-id']});}
  const errors=[],parts=[],seen=new Set();
  for(let i=0;i<starts.length;i++){
    const {start,id}=starts[i],card=html.slice(start,starts[i+1]?.start??html.length);
    const link=[...card.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)].find(m=>(attrs(m[1]).class||'').split(/\s+/).includes('product-list-item__name-link'));
    const name=plain(link?.[2]),sku=plain(inner(card,'div','product-list-item__article')).replace(/^Артикул:\s*/iu,'');
    const priceFields=labelledPrices(card),retail=singlePrice(priceFields,isRetailLabel);
    const wholesale=region?singlePrice(priceFields,isWholesaleLabel):null,purchaseRub=wholesale??retail;
    if(!name||!sku||purchaseRub===null){errors.push({productId:id,reason:!name?'missing_name':!sku?'missing_sku':'missing_public_retail_price',priceFields:priceFields.slice(0,4).map(({label,text})=>({label:label.slice(0,80),text:text.slice(0,60)}))});continue;}
    let productUrl;try{const u=new URL(attrs(link[1]).href,'https://liberti.ru');if(u.origin!=='https://liberti.ru')throw new Error();productUrl=u.href;}catch{errors.push({productId:id,reason:'invalid_product_url'});continue;}
    const availabilityText=plain(inner(card,'div','product-list-item__availability'));
    const quantity=/В наличии\s+(\d+)\s*шт\.?/iu.exec(availabilityText);
    const stockQuantity=quantity?Number(quantity[1]):null;
    const availability=stockQuantity===0||/нет в наличии|отсутствует/iu.test(availabilityText)?'out_of_stock'
      :stockQuantity>0||/^(?:В наличии|более\s+\d+\s+шт)/iu.test(availabilityText)?'in_stock'
      :/под заказ/iu.test(availabilityText)?'on_order':'unknown';
    const props=plain(inner(card,'div','product-list-item__props'));
    const compatibility=compatibilityList(props);
    const classified=classifyName(name);
    if(seen.has(id))continue;seen.add(id);
    parts.push({supplierId:'liberti',supplierProductId:id,sku,name,...classified,model:compatibility||classified.modelNames.join('|'),purchaseRub,retailRub:retail,availability,availabilityText,stockQuantity,productUrl,region,priceScope:wholesale===null?'public-retail':'public-wholesale',capturedAt});
  }
  const pageLinks=[];
  for(const m of html.matchAll(/<a\b([^>]*)>/gi)){const a=attrs(m[1]);if(!(a.class||'').split(/\s+/).some(c=>c==='lb-pagination__item'||c==='lb-pagination__arrow'))continue;try{const u=new URL(a.href||a['data-url'],'https://liberti.ru');if(u.origin==='https://liberti.ru'&&u.pathname==='/search/'&&u.searchParams.has('PAGEN_2'))pageLinks.push(u.href);}catch{}}
  const pages=pageLinks.map(u=>Number(new URL(u).searchParams.get('PAGEN_2'))).filter(n=>Number.isInteger(n)&&n>0&&n<10000);
  const explicitEmpty=/ничего не найдено|по вашему запросу[^<]{0,80}не найдено|к сожалению[^<]{0,80}не найден/iu.test(plain(html));
  if(!starts.length&&!explicitEmpty)throw new Error('Страница Либерти изменилась или требует проверки: карточки не найдены.');
  return {supplierId:'liberti',parts,errors,pagination:{pageCount:pages.length?Math.max(...pages):1,total:null},empty:explicitEmpty&&!starts.length};
}
