export const STATUS = {
  new: { label: 'Новый', tone: 'blue' },
  diagnostics: { label: 'Новый', tone: 'blue' },
  approval: { label: 'На согласовании', tone: 'amber' },
  waiting: { label: 'Ждет запчасть', tone: 'yellow' },
  repair: { label: 'В ремонте', tone: 'violet' },
  ready: { label: 'Готов', tone: 'green' },
  issued: { label: 'Выдан', tone: 'gray' },
  cancelled: { label: 'Без ремонта', tone: 'red' },
  lost: { label: 'Слился', tone: 'pink' },
};
export const ACTIVE = ['new','diagnostics','approval','waiting','repair','ready'];
export const WORKING = ['new','diagnostics','approval','waiting','repair'];
export const STAGE_OPTIONS = ['new','repair','approval','waiting','ready','cancelled','lost'];
export const TRANSITIONS = Object.fromEntries(['new','diagnostics','repair','approval','waiting','ready'].map(key=>[key,[...STAGE_OPTIONS,'diagnostics'].filter(next=>next!==key)]));
export const SERVICE_TYPES={display:'Замена дисплейного модуля',battery:'Замена аккумулятора',charging:'Замена разъёма',housing:'Замена корпуса / крышки',camera:'Замена камеры',speaker:'Замена динамика',glass:'Установка защитного стекла',joystick:'Замена стика',other:'Ремонт с заменой детали'};
export function partService(part){
  if(SERVICE_TYPES[part.serviceId])return part.serviceId;
  const name=String(part.category||'')+' '+String(part.name||'');
  const displayAccessory=part.serviceId==='flex'||/^\s*(?:шлейф|flc|проклейк|скотч|рамка|дисплейная\s+рамка)/iu.test(part.name||'');
  for(const [key,pattern] of [['glass',/защитн.{0,15}стекл|гидрогел|пл[её]нк/iu],['charging',/разъ[её]м|коннектор|плат.{0,20}заряд/iu],['battery',/аккумулятор|акб|battery/iu],['housing',/задн.{0,15}(крышк|стекл)|корпус/iu],['camera',/камер/iu],['speaker',/динамик/iu],['joystick',/стик|потенциометр|3.?d.?аналог/iu],['display',/диспле|lcd|oled|экран/iu]])if((key!=='display'||!displayAccessory)&&pattern.test(name))return key;
  return 'other';
}
export const partsAmount=o=>(o.parts||[]).filter(p=>p.status!=='released').reduce((sum,p)=>sum+p.saleKopeks*p.quantity,0);
export const workAmount=o=>o.pricingMode==='included'?total(o)-partsAmount(o):(o.laborKopeks||0);
// Store the agreed unit price intact. A linked material is shown separately
// on the card and receipts, and must be deducted exactly once from labour.
export const workMaterial=(o,line)=>line?.materialId?(o.parts||[]).find(part=>part.id===line.materialId&&part.status!=='released'):undefined;
function netWork(o,line){
  const material=workMaterial(o,line);
  return material?{...line,price:line.price-material.saleKopeks}:line;
}
export const addedWorkAmount=o=>(o.workLines||[]).reduce((sum,line)=>sum+netWork(o,line).price*line.quantity,0);
export const hasMainWork=o=>Boolean(workAmount(o)>addedWorkAmount(o)||o.serviceId||(o.workName&&o.workName!=='Работы по ремонту'));
export const unpricedMainWork=o=>o.priceConfirmed===false&&hasMainWork(o);
export function orderWorkItems(o,shownParts=o.parts){
  // A pre-receipt printout omits pending parts. Keep the gross price on
  // the service until that material actually has a row in this document.
  const view=shownParts===o.parts?o:{parts:shownParts};
  const lines=(o.workLines||[]).map(line=>netWork(view,line)),price=workAmount(o)-addedWorkAmount(o),name=o.workName||'Работы по ремонту';
  return hasMainWork(o)?[{name,price,quantity:1,warranty:o.warranty,code:o.workCode},...lines]:lines;
}
const modelKey=value=>norm(value).replace(/^apple/,'').replace(/^samsunggalaxy/,'samsung');
export const fitsModel=(part,device)=>Boolean(device&&part.model&&String(part.model).split('|').some(model=>modelKey(model)===modelKey(device)));
const wholeRubles=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0});
const rublesWithKopecks=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2});
export const rub = n => (n % 100?rublesWithKopecks:wholeRubles).format((n || 0)/100);
export const total = o => o.agreedKopeks ?? ((o.laborKopeks||0)+partsAmount(o));
export const paid = (s,id) => {
  const order=s.orders.find(o=>o.id===id);
  if(order?.legacy&&order.paidKopeks!=null)return order.paidKopeks;
  return s.transactions.filter(t=>t.orderId===id).reduce((n,t)=>n+(t.kind==='payment'?t.amount:t.kind==='refund'?-t.amount:0),order?.importedPaidKopeks||0);
};
export const dueFor = (s,o) => total(o)-paid(s,o.id)-(o.refundedAfterIssue||0);
export const balance = (s,account) => s.transactions.filter(t=>t.account===account).reduce((n,t)=>n+(t.direction==='in'?t.amount:-t.amount),0);
export const reserved = (s,id) => s.orders.flatMap(o=>o.parts).filter(p=>p.stockId===id&&p.status==='reserved').reduce((n,p)=>n+p.quantity,0);
export const available = (s,p) => p.quantity-reserved(s,p.id);
export const norm = s => String(s??'').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]/gu,'');
export const purchaseTotal = p => p.lines.reduce((n,l)=>n+l.unitCost*l.quantity,0);
export const purchasePaid = (s,id) => s.transactions.filter(t=>t.purchaseId===id&&t.kind==='purchase').reduce((n,t)=>n+t.amount,0);
export const isClosed = o => ['issued','cancelled','lost'].includes(o.status);
// The archive flag survives materialisation into an editable LiveSklad order.
// Always use the stored flag, never infer a refund decision from a zero price.
export const hasUnallocatedArchivePayment = o => o.archivedUnallocatedPayment===true;
export const unallocatedPaymentNotice = 'В архиве есть оплата при нулевой стоимости заказа. Возврат недоступен до сверки документов.';
export const canEditOrder=o=>!isClosed(o)||Boolean(o.legacy||o.importSource==='LiveSklad');
export const canEditOrderPrice=o=>!isClosed(o)||(o.status==='issued'&&canEditOrder(o));
export function parseCSV(text) {
  const rows=[]; let row=[],cell='',quoted=false;
  const first=text.replace(/^\uFEFF/,''); const delimiter=(first.split(/\r?\n/)[0].match(/;/g)||[]).length>(first.split(/\r?\n/)[0].match(/,/g)||[]).length?';':',';
  for(let i=0;i<first.length;i++) { const ch=first[i]; if(ch==='"') { if(quoted&&first[i+1]==='"'){cell+='"';i++;}else if(!quoted&&cell){throw new Error('Кавычки в CSV должны обрамлять всё поле.');}else quoted=!quoted; }
    else if(ch===delimiter&&!quoted){row.push(cell);cell='';}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&first[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell='';}else cell+=ch;
  }
  if(quoted)throw new Error('В CSV не закрыты кавычки.');row.push(cell);if(row.some(v=>v.trim()))rows.push(row);
  if(!rows.length)throw new Error('Файл CSV пуст.'); const headers=rows.shift().map(v=>v.trim());if(new Set(headers).size!==headers.length)throw new Error('Заголовки CSV повторяются.');
  return rows.map((r,i)=>{if(r.length!==headers.length)throw new Error(`Строка ${i+2}: число колонок не совпадает с заголовком.`);return Object.fromEntries(headers.map((h,j)=>[h,r[j].trim()]));});
}
