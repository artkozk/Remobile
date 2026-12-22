import {randomUUID} from 'node:crypto';
import {STATUS,total,norm} from '../public/remobile/shared.js';
import {transfers,groupedClients,phoneKey,maxRows} from '../public/remobile/transfer-data.js';

export class TransferError extends Error {
  constructor(message,status=400){super(message);this.status=status;}
}
const fail=message=>{throw new TransferError(message);};
const id=prefix=>prefix+'_'+randomUUID();
const clean=value=>String(value??'').trim();
const fold=value=>clean(value).normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
// Distinguish an explicit free repair from an intake awaiting a quote.
const pendingQuote='Не согласована';
const price=value=>(Number(value||0)/100).toFixed(2).replace('.',',');
const formula=/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u;
// Quoting alone does not stop automatic number/date recognition. Keep
// numerical-looking identifiers as text without changing monetary columns.
const identifiers=new Set(['externalId','phone','number','serial','sku','model','deviceModel']);
const implicitNumber=/^(?:0\d|\d{11,}$|\d+[.,]\d+|\d+(?:[.,]\d+)?[eE][+-]?\d+$|\d{1,4}[-/]\d{1,2}|true$|false$)/iu;
const protectedText=(text,key)=>formula.test(text)||(identifiers.has(key)&&implicitNumber.test(text));
function csvCell(value,key){
  const text=String(value??'');
  // Double leading apostrophes as well, so escaping is reversible for literal text.
  return '"'+((protectedText(text,key)||text.startsWith("'"))?"'":'')+text.replace(/"/g,'""')+'"';
}
const unescapeCell=(v,key)=>v.startsWith("'")&&(v[1]==="'"||protectedText(v.slice(1),key))?v.slice(1):v;

function orderedFields(kind,record){
  return Object.fromEntries(Object.keys(transfers[kind].fields).map(key=>[key,clean(record[key])]));
}
function records(kind,state){
  const values=kind==='clients'?groupedClients(state):kind==='catalog'
    ?state.catalog.filter(item=>item.source==='manual'):state[kind];
  const payments=new Map();
  if(kind==='orders')for(const t of state.transactions){
    if(t.orderId&&['payment','refund'].includes(t.kind))payments.set(t.orderId,(payments.get(t.orderId)||0)+(t.kind==='payment'?1:-1)*t.amount);
  }
  return values.map(item=>{
    const row={...item,externalId:item.externalId||item.key||item.id};
    if(kind==='stock')Object.assign(row,{unitCost:price(item.unitCost),saleKopeks:price(item.saleKopeks),retailKopeks:item.retailKopeks==null?'':price(item.retailKopeks)});
    if(kind==='orders'){
      const amount=item.legacy&&item.paidKopeks!=null?item.paidKopeks:(item.importedPaidKopeks||0)+(payments.get(item.id)||0);
      Object.assign(row,{total:item.priceConfirmed===false?pendingQuote:price(total(item)),paid:price(amount),refundedAfterIssue:price(item.refundedAfterIssue),cancelledAt:item.cancelledAt||item.closedAt||(['cancelled','lost'].includes(item.status)?item.updatedAt||item.createdAt:''),urgent:item.urgent?'Да':'Нет'});
    }
    if(kind==='catalog')Object.assign(row,{price:price(item.price),updated_at:item.updatedAt,price_scope:item.priceScope});
    return orderedFields(kind,row);
  });
}

export function exportCSV(kind,state){
  const rows=state?records(kind,state):[];
  const keys=Object.keys(transfers[kind].fields);
  const result=[Object.values(transfers[kind].fields),...rows.map(row=>Object.values(row))];
  return {count:rows.length,csv:'\uFEFF'+result.map(row=>row.map((cell,i)=>csvCell(cell,keys[i])).join(';')).join('\r\n')+'\r\n'};
}

// Strict quoting, real line numbers (also after multiline cells), bounded field and row sizes.
function* readRows(csv){
  csv=csv.replace(/^\uFEFF/,'');
  const first=csv.split(/\r?\n/,1)[0];
  const delimiter=first.includes(';')?';':first.includes('\t')?'\t':',';
  let row=[],value='',quoted=false,closed=false,line=1,start=1;
  for(let i=0;i<=csv.length;i++){
    const c=csv[i]??'\n';
    if(value.length>16000||row.length>60)fail('Строка '+start+' слишком длинная или содержит слишком много полей.');
    if(quoted){
      if(c==='"'){
        if(csv[i+1]==='"'){value+='"';i++;}
        else{quoted=false;closed=true;}
      }else{
        value+=c;
        if(c==='\n'||(c==='\r'&&csv[i+1]!=='\n'))line++;
      }
    }else if(c===delimiter||c==='\r'||c==='\n'){
      row.push(value.trim());value='';closed=false;
      if(c===delimiter)continue;
      if(row.some(Boolean))yield {line:start,row};
      row=[];
      if(c==='\r'&&csv[i+1]==='\n')i++;
      start=++line;
    }else if(closed)fail('Строка '+start+' содержит текст после закрывающей кавычки.');
    else if(c==='"'){
      if(value)fail('Строка '+start+' содержит кавычки внутри поля. Заключите всё поле в кавычки.');
      quoted=true;
    }else value+=c;
  }
  if(quoted)fail('Начиная со строки '+start+' не закрыты кавычки.');
}
function headers(kind,row){
  const {fields,required}=transfers[kind];
  const aliases=new Map(Object.entries(fields).flatMap(([key,title])=>[[fold(title),key],[fold(key),key]]));
  const keys=row.map((cell,index)=>{
    const key=aliases.get(fold(cell));
    if(!key)fail('Неизвестный заголовок в столбце '+(index+1)+'. Сверьте файл с шаблоном.');
    return key;
  });
  if(new Set(keys).size!==keys.length)fail('Заголовки столбцов повторяются.');
  const missing=required.filter(key=>!keys.includes(key));
  if(missing.length)fail('Добавьте столбцы «'+missing.map(key=>fields[key]).join('», «')+'».');
  return keys;
}
function money(raw,label){
  if(!/^\d{1,9}([,.]\d{1,2})?$/.test(raw))fail('Проверьте поле «'+label+'». Укажите рубли и до двух знаков после запятой.');
  const [whole,fraction='']=raw.split(/[,.]/);
  const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  if(n>10000000000)fail('Слишком большая сумма в поле «'+label+'».');
  return n;
}
function count(raw,label,max=10000){
  if(!/^\d+$/.test(raw)||Number(raw)>max)fail('В поле «'+label+'» нужно целое число от 0 до '+max+'.');
  return Number(raw);
}
function date(value,label,dayOnly=false){
  if(!value)return '';
  const raw=value.replace(/^(\d\d)\.(\d\d)\.(\d{4})$/,'$3-$2-$1');
  const day=raw.slice(0,10);
  const bad=()=>fail('Проверьте поле «'+label+'». Укажите ДД.ММ.ГГГГ или ГГГГ-ММ-ДД.');
  if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)bad();
  if(dayOnly){if(raw!==day)bad();return day;}
  if(raw!==day&&!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?(Z|[+-]\d\d:\d\d)$/.test(raw))bad();
  const time=Date.parse(raw===day?day+'T00:00:00+03:00':raw);
  if(!Number.isFinite(time))bad();
  return new Date(time).toISOString();
}
function statusKey(value){
  const label=fold(value||'new');
  // Previously exported Russian rows used the same wording as the aggregate filter.
  if(label==='в работе')return 'repair';
  return Object.keys(STATUS).find(key=>key===label||fold(STATUS[key].label)===label);
}
function parseOrder(r,now){
  const status=statusKey(r.status);
  if(!status)fail('Проверьте статус заказа.');
  if(!/^[\p{L}\d№#][\p{L}\d№# ./_-]{0,59}$/u.test(r.number))fail('Проверьте номер заказа.');
  if(/^\d+$/.test(r.number)&&Number(r.number)>999999999)fail('Слишком большой номер заказа.');
  if(!['','да','нет','1','0','true','false'].includes(fold(r.urgent)))fail('Укажите «Да» или «Нет» в поле «Срочный».');
  const createdAt=date(r.createdAt,'Дата приёма'),issuedAt=date(r.issuedAt,'Дата выдачи');
  if(issuedAt&&status!=='issued')fail('Дату выдачи можно указывать только для выданных заказов.');
  if(issuedAt&&issuedAt<createdAt)fail('Дата выдачи раньше приёма.');
  const priceConfirmed=fold(r.total)!==fold(pendingQuote);
  if(!priceConfirmed&&status==='issued')fail('Для выданного ремонта нужна согласованная сумма.');
  if(status==='issued'&&!r.paid)fail('Для выданного заказа укажите «Оплачено, ₽» или явный 0, если оплаты не было.');
  const agreedKopeks=priceConfirmed?money(r.total,'Сумма'):null,importedPaidKopeks=money(r.paid||'0','Оплачено');
  const refundedAfterIssue=money(r.refundedAfterIssue||'0','Возвращено после выдачи');
  if(refundedAfterIssue&&status!=='issued')fail('Возврат после выдачи доступен только для выданных заказов.');
  if(priceConfirmed&&importedPaidKopeks+refundedAfterIssue>agreedKopeks)fail('Оплата и возврат после выдачи превышают сумму заказа.');
  const cancelledAt=date(r.cancelledAt,'Дата отмены');
  if(cancelledAt&&!['cancelled','lost'].includes(status))fail('Проверьте статус и дату отмены.');
  if(cancelledAt&&cancelledAt<createdAt)fail('Дата отмены раньше приёма.');
  const fields={...r};delete fields.total;delete fields.paid;
  return {...fields,id:id('order'),status,urgent:['да','1','true'].includes(fold(r.urgent)),createdAt,issuedAt:issuedAt||null,refundedAfterIssue,cancelledAt:cancelledAt||null,
    dueAt:date(r.dueAt,'Срок',true),master:r.master||'Не назначен',updatedAt:now,importSource:'CSV',importedPaidKopeks,
    agreedKopeks,laborKopeks:agreedKopeks??0,pricingMode:'included',priceConfirmed,paymentDeferred:status==='issued'&&importedPaidKopeks+refundedAfterIssue<agreedKopeks,
    parts:[],notes:[],workLines:[],serviceId:'',workName:''};
}
function parseRecord(kind,r,now){
  const {fields}=transfers[kind];
  const lengths={name:kind==='catalog'?300:kind==='clients'?120:200,externalId:200,phone:80,customer:120,device:150,
    model:200,serial:1000,condition:1000,fault:1000,comment:1000,kit:300,appearance:400,deviceType:60,orderType:40,
    deviceModel:150,color:60,advertisingSource:80};
  for(const [key,value] of Object.entries(r)){
    const max=lengths[key]||100;
    if(value.length>max)fail('В поле «'+fields[key]+'» допустимо до '+max+' символов.');
    if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffd]/.test(value))fail('В поле «'+fields[key]+'» недопустимые символы.');
  }
  if(r.phone&&(!/^\+?[\d ()-]+$/.test(r.phone)||!phoneKey(r.phone)||phoneKey(r.phone).length>15))fail('Проверьте телефон. Нужны от 7 до 15 цифр.');
  if(kind==='clients'){
    if(!r.phone&&!r.externalId)fail('Укажите телефон или внешний ID клиента.');
    return {...r,id:id('client')};
  }
  if(kind==='orders')return parseOrder(r,now);
  if(kind==='stock'){
    const quantity=count(r.quantity,'Количество'),unitCost=money(r.unitCost,'Закупка'),saleKopeks=money(r.saleKopeks,'Продажа');
    const retailKopeks=r.retailKopeks?money(r.retailKopeks,'Розница'):null;
    return {...r,id:id('stock'),quantity,unitCost,saleKopeks,retailKopeks,minStock:count(r.minStock||'1','Минимум'),location:r.location||'Основной склад',
      category:r.category||'Запчасть',supplier:r.supplier||'Ручное поступление'};
  }
  const updatedAt=date(r.updated_at,'Дата прайса');
  if(updatedAt&&Date.parse(updatedAt)>Date.parse(now)+60000)fail('Дата прайса в будущем.');
  if(!norm(r.supplier)||/[<>"'&]/.test(r.sku))fail('Проверьте название поставщика и артикул.');
  return {id:'offer_'+norm(r.supplier)+':'+r.sku,supplier:r.supplier,sku:r.sku,name:r.name,model:r.model,
    quality:r.quality||'Не указано',price:money(r.price,'Цена'),stock:count(r.stock,'Остаток',10000000),
    importedAt:now,updatedAt:updatedAt||null,source:'manual',priceScope:r.price_scope||'Не подтверждена'};
}

function naturalKey(kind,row){
  if(kind==='clients')return phoneKey(row.phone);
  if(kind==='orders')return JSON.stringify([fold(row.location),fold(row.number)]);
  if(kind==='stock')return JSON.stringify([fold(row.sku),fold(row.location||'Основной склад'),fold(row.supplier||'Ручное поступление')]);
  return JSON.stringify([norm(row.supplier),fold(row.sku)]);
}
function sameValue(key,a,b){
  if(a===b)return true;
  if(['createdAt','issuedAt','cancelledAt','updated_at','dueAt'].includes(key))return date(a,'Дата')===date(b,'Дата');
  if(key==='urgent')return ['да','1','true'].includes(fold(a))===['да','1','true'].includes(fold(b));
  if(key==='status')return statusKey(a)===statusKey(b);
  if(key==='phone'&&phoneKey(a))return phoneKey(a)===phoneKey(b);
  if(['total','paid','price','unitCost','saleKopeks','retailKopeks','refundedAfterIssue'].includes(key)&&/^\d+([,.]\d{1,2})?$/.test(a)){
    return Number(a.replace(',','.'))===Number(b.replace(',','.'));
  }
  return fold(a)===fold(b);
}
function example(kind,row){
  if(kind==='clients')return row.name+' · '+(row.phone||row.externalId);
  if(kind==='orders')return '№ '+row.number+' · '+row.customer+' · '+row.device+' · '+(fold(row.total)===fold(pendingQuote)?'цена не согласована':row.total+' ₽');
  if(kind==='stock')return row.sku+' · '+row.name+' · '+row.quantity+' шт.';
  return row.supplier+' · '+row.sku+' · '+row.name+' · '+row.price+' ₽';
}
function identities(kind,state){
  const byId=new Map(),byKey=new Map(),deleted=new Set();
  function remember(row,line){
    const ref={line,row};
    if(row.externalId)byId.set(fold(row.externalId),ref);
    const key=naturalKey(kind,row);
    if(key)byKey.set(key,ref);
  }
  for(const entry of records(kind,state))remember(entry,0);
  if(kind==='orders')for(const removed of state.deletedOrders||[]){
    deleted.add(naturalKey(kind,removed));
    deleted.add(fold(removed.externalId||removed.id));
  }
  return function duplicate(row,line){
    const key=naturalKey(kind,row),external=fold(row.externalId);
    if(deleted.has(key)||deleted.has(external))fail('Заказ есть в удалённых. Проверьте возможность восстановления.');
    const matchId=external&&byId.get(external);
    const match=matchId||byKey.get(key);
    if(matchId&&Object.keys(row).every(k=>row[k]===matchId.row[k]))return matchId.line?'Дубль строки '+matchId.line+'. Пропустим.':'Запись уже в базе. Пропустим.';
    for(const field of transfers[kind].required){
      if(!row[field])fail('Заполните поле «'+transfers[kind].fields[field]+'».');
    }
    if(!match){remember(row,line);return null;}
    const source=match.line?'со строкой '+match.line:'с записью в базе';
    if(matchId&&key!==naturalKey(kind,match.row))fail('Внешний ID совпал '+source+', но ключевые поля отличаются.');
    const differences=Object.keys(row).filter(k=>k!=='externalId'&&row[k]&&!sameValue(k,row[k],match.row[k]));
    if(!matchId&&kind==='stock'&&row.externalId&&match.row.externalId&&row.externalId!==match.row.externalId){
      // Several independently received batches may share the same SKU. Only a
      // source-exported stock UUID can distinguish native batches unambiguously.
      if(/^stock_[a-f0-9-]{36}$/.test(row.externalId)&&/^stock_[a-f0-9-]{36}$/.test(match.row.externalId)){
        remember(row,line);return null;
      }
    }
    if(differences.length)fail('Совпадение '+source+'. Различается поле «'+transfers[kind].fields[differences[0]]+'». Сверьте данные.');
    return 'Дубль · совпадение '+source+'. Пропустим.';
  };
}

export function prepareRows(kind,state,csv,now){
  const duplicate=identities(kind,state);
  const added=[],examples=[],issues=[],warnings=[];
  let count=0,duplicates=0,errors=0,keys;
  for(const {line,row} of readRows(csv)){
    if(!keys){keys=headers(kind,row);continue;}
    if(++count>maxRows)fail('Разделите файл на части по 30 000 строк.');
    try{
      if(row.length!==keys.length)fail('Число полей не совпадает с заголовком.');
      const entry=orderedFields(kind,Object.fromEntries(keys.map((key,i)=>[key,unescapeCell(row[i],key)])));
      const message=duplicate(entry,line);
      if(message){duplicates++;if(warnings.length<100)warnings.push({line,message});continue;}
      added.push(parseRecord(kind,entry,now));
      if(examples.length<5)examples.push({line,label:example(kind,entry)});
    }catch(error){
      if(!(error instanceof TransferError))throw error;
      errors++;
      if(issues.length<100)issues.push({line,error:true,message:error.message});
    }
  }
  if(!keys)fail('Файл пуст.');
  if(!count)fail('Под заголовком нет записей. Заполните шаблон и выберите файл ещё раз.');
  return {added,summary:{count,inserted:added.length,duplicates,errors,examples,issues:[...issues,...warnings].slice(0,100)}};
}

export function addRows(kind,state,added,actor,now){
  const target=state[kind]??=[];
  if(kind==='orders'&&target.length+added.length>5000)fail('После импорта в рабочей базе было бы больше 5 000 заказов. Для архива используйте перенос LiveSklad.');
  if(kind==='catalog'&&target.length+added.length>10000)fail('Лимит прайсов — 10 000 позиций.');
  if(kind==='orders'){
    for(const order of added){
      if(/^\d+$/.test(order.number))state.nextOrder=Math.max(state.nextOrder,Number(order.number)+1);
    }
    state.orders=[...added.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)),...target];
  }else state[kind]=[...added,...target];
  if(kind==='stock'){
    const movements=added.filter(p=>p.quantity).map(p=>({id:id('mv'),stockId:p.id,name:p.name,sku:p.sku,delta:p.quantity,
      kind:'receipt',reason:'Импорт CSV',cost:p.unitCost,at:now,orderId:null}));
    state.movements=[...movements,...state.movements];
  }
  state.activity.unshift({id:id('ev'),entityId:kind,message:'Импорт CSV · '+transfers[kind].label+' · добавлено '+added.length,actor,at:now});
}
