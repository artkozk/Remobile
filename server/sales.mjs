import {refundQuote,cumulativeShare} from '../public/remobile/sale-refund.js';
import {available,balance} from '../public/remobile/shared.js';
export class SalesError extends Error{constructor(message,code='sale_validation'){super(message);this.code=code;}}
const fail=m=>{throw new SalesError(m);};
const integer=(n,label,min=0)=>{if(!Number.isSafeInteger(n)||n<min||n>1000000000)fail('Проверьте '+label+'.');return n;};
const uid=prefix=>prefix+'_'+crypto.randomUUID();
const label=value=>String(value||'').trim().slice(0,300);
const move=(s,stock,delta,kind,reason,at)=>s.movements.unshift({id:uid('mv'),stockId:stock.id,name:stock.name,sku:stock.sku,delta,kind,reason,cost:stock.unitCost,at,orderId:null});
function payment(s,saleId,kind,value,account,at){if(!['cash','bank'].includes(account))fail('Выберите кассу.');if(!value)return;if(kind==='sale_refund'&&balance(s,account)<value)fail('В кассе недостаточно средств для возврата.');s.transactions.unshift({id:uid('tx'),saleId,kind,direction:kind==='sale'?'in':'out',amount:value,account,at,category:kind==='sale'?'Продажа товаров и услуг':'Возврат продажи',description:(kind==='sale'?'Продажа ':'Возврат продажи ')+saleId});}
export function applySale(s,type,p,{actor,now}={}){
  s.sales??=[];s.nextSale??=1;
  if(type==='sale.create'){
    if(!Array.isArray(p.lines)||!p.lines.length||p.lines.length>30)fail('Добавьте от 1 до 30 товаров и услуг.');
    const needs=new Map(),lines=[];
    for(const input of p.lines){
      const quantity=integer(input.quantity,'количество',1);if(quantity>1000)fail('Слишком большое количество.');
      const unitPrice=integer(input.unitPriceKopeks,'цену');
      const line={id:uid('sl'),kind:input.kind,quantity,unitPriceKopeks:unitPrice,amountKopeks:unitPrice*quantity,returned:0,materials:[]};
      const addStock=(stockId,multiplier=1)=>{const stock=s.stock.find(x=>x.id===stockId);if(!stock)fail('Товар на складе не найден.');needs.set(stock.id,(needs.get(stock.id)||0)+quantity*multiplier);line.materials.push({stockId:stock.id,name:stock.name,sku:stock.sku,quantityPerUnit:multiplier,unitCost:stock.unitCost});return stock;};
      if(input.kind==='stock'){const stock=addStock(input.stockId);line.name=stock.name;line.sku=stock.sku;}
      else if(['service','glass'].includes(input.kind)){line.name=input.kind==='glass'?'Поклейка защитного стекла':label(input.name);if(!line.name)fail('Укажите название услуги.');if(input.kind==='glass'){if(input.stockId)addStock(input.stockId);else if(!input.customerMaterial)fail('Выберите стекло со склада или отметьте материал клиента.');}line.customerMaterial=Boolean(input.customerMaterial);}
      else fail('Неизвестный вид позиции.');
      lines.push(line);
    }
    for(const [stockId,count] of needs){const stock=s.stock.find(x=>x.id===stockId);if(available(s,stock)<count)fail('Недостаточно свободного остатка: '+stock.name+'. Зарезервированное под ремонт не продаётся.');}
    const subtotal=lines.reduce((n,l)=>n+l.amountKopeks,0),discount=integer(p.discountKopeks??0,'скидку');if(discount>=subtotal)fail('Скидка должна быть меньше суммы продажи.');
    const total=subtotal-discount,cash=integer(p.cashKopeks??0,'наличные'),bank=integer(p.bankKopeks??0,'безналичную оплату');if(cash+bank!==total)fail('Оплата должна совпадать с итогом продажи.');
    let distributed=0,cumulative=0;for(const line of lines){cumulative+=line.amountKopeks;const share=cumulativeShare(discount,cumulative,subtotal)-distributed;line.discountKopeks=share;line.netKopeks=line.amountKopeks-share;distributed+=share;}
    // The seller and contact details belong to the day of sale, including on reprint.
    const receiptSettings=Object.fromEntries(['name','city','address','phone'].map(key=>[key,s.settings?.[key]||'']));
    const sale={id:uid('sale'),receiptSettings,number:s.nextSale++,customer:label(p.customer),at:now,actor,lines,subtotalKopeks:subtotal,discountKopeks:discount,totalKopeks:total,refundedKopeks:0,costKopeks:lines.reduce((n,l)=>n+l.materials.reduce((m,p)=>m+p.unitCost*p.quantityPerUnit*l.quantity,0),0),costRestoredKopeks:0,refunds:[]};
    for(const [stockId,count] of needs){const stock=s.stock.find(x=>x.id===stockId);stock.quantity-=count;move(s,stock,-count,'sale','Продажа №'+sale.number,now);}
    payment(s,sale.id,'sale',cash,'cash',now);payment(s,sale.id,'sale',bank,'bank',now);s.sales.unshift(sale);return sale.id;
  }
  const sale=s.sales.find(x=>x.id===p.saleId);if(!sale)fail('Продажа не найдена.');
  if(type!=='sale.refund')fail('Неизвестное действие с продажей.');
  const quote=refundQuote(sale,p,{availableKopeks:balance(s,p.account)});
  if(quote.error)fail(quote.error);
  if(quote.amountKopeks!==p.expectedAmountKopeks){
    throw new SalesError('Сумма возврата изменилась. Откройте продажу заново и проверьте итог.','refund_amount_changed');
  }
  // Resolve every stock reference before changing either the cashbox or stock.
  const movements=[];
  let costRestored=0;
  for(const item of quote.lines){
    const line=sale.lines.find(row=>row.id===item.lineId);
    if(!item.restock)continue;
    for(const material of line.materials){
      const stock=s.stock.find(row=>row.id===material.stockId);
      if(!stock)fail('Исходная складская позиция удалена.');
      const count=item.quantity*material.quantityPerUnit;
      movements.push({stock,count});
      costRestored+=count*material.unitCost;
    }
  }
  payment(s,sale.id,'sale_refund',quote.amountKopeks,p.account,now);
  for(const item of quote.lines){
    const line=sale.lines.find(row=>row.id===item.lineId);
    line.returned=(line.returned??0)+item.quantity;
  }
  for(const {stock,count} of movements){
    stock.quantity+=count;
    move(s,stock,count,'sale_return','Возврат продажи №'+sale.number,now);
  }
  const refund={id:uid('refund'),at:now,actor,reason:p.reason.trim(),account:p.account,amountKopeks:quote.amountKopeks,
    lines:quote.lines,costRestoredKopeks:costRestored};
  (sale.refunds??=[]).push(refund);
  sale.refundedKopeks=(sale.refundedKopeks??0)+quote.amountKopeks;
  sale.costRestoredKopeks=(sale.costRestoredKopeks??0)+costRestored;
  return sale.id;
}
