import {apiFetch} from './http-client.js';
import {partComponent} from './service-components.js';
import {sourceGroup} from './service-quote.js';
import {refundQuote,remainingUnits} from './sale-refund.js';
import {searchText} from './adaptive-search.js';
import {rub,balance,norm} from './shared.js';
import {frame} from './forms.js';
import {printSettings,receiptLogo} from './print.js';
import {printAmount,printDate} from './print-values.js';
import {e,btn,icon,pageHeading,field,input,options,date,notice,empty,search} from './ui-utils.js';
export function salesView(s,u){
  const query=String(u.q??'').trim().toLowerCase();
  const direct=query.match(/^п\s*[\p{Pd}−]\s*(\d+)$/u)?.[1].replace(/^0+(?=\d)/,'');
  const code=norm(query),contains=searchText(query,{devices:true});
  // Only sold stock with a visible article number is searchable by SKU.
  // Internal materials and costs of a service are not search fields.
  const visible=direct===undefined&&code&&(!u.session||u.session.permissions?.includes('stock'))
    ?new Set((s.stock||[]).map(item=>item.sku)):null;
  const sales=(s.sales||[]).filter(x=>{
    if(direct!==undefined)return String(x.number)===direct;
    return contains(x.customer+' '+x.number+' '+x.lines.map(l=>l.name).join(' '))
      ||visible&&x.lines.some(l=>l.kind==='stock'&&l.sku&&visible.has(l.sku)&&contains(l.sku));
  });
  return pageHeading('Продажи','',btn('stock-intake',icon('box')+'Добавить на склад','','ghost'))+
    `<section class="panel"><div class="table-toolbar">${btn('sale-new',icon('plus')+'Новая продажа','','primary')}${search(u.q,'Номер, товар или клиент')}<span class="small muted" role="status">Найдено: ${sales.length}</span></div>
    ${sales.length?`<div class="table-scroll trade-table sale-list"><table><thead><tr><th>Продажа</th><th>Товары и услуги</th><th>Клиент</th>
      <th class="money">Итог</th><th class="money">Возвраты</th></tr></thead><tbody>${sales.map(x=>`<tr data-action="sale-detail" data-id="${e(x.id)}" tabindex="0">
      <td><span class="cell-title">П-${e(x.number)}</span><span class="cell-sub">${date(x.at,true)}</span></td><td>${x.lines.map(l=>e(l.name)+' <span class="sale-quantity">× '+l.quantity+'</span>').join('<br>')}</td>
      <td>${e(x.customer||'Розничный покупатель')}</td><td class="money">${rub(x.totalKopeks)}</td><td class="money">${x.refundedKopeks?rub(x.refundedKopeks):'—'}</td></tr>`).join('')}</tbody></table></div>`:
      empty(u.q?'Продажи не найдены':'Продаж пока нет',u.q?'Проверьте поисковый запрос.':'Оформите продажу товара или услуги.')}</section>`;
}
const combobox='role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded="false" spellcheck="false"';

function saleLine(line,i,removable){
  const kinds=[['stock','Товар со склада'],['glass','Поклейка стекла с материалом'],['service','Другая услуга']];
  const kind=field('Позиция',`<select name="kind-${i}" data-sale-kind>${options(kinds,line.kind)}</select>`,true);
  const glass=line.kind==='glass',customerGlass=glass&&line.customerMaterial;
  const item=line.kind==='service'
    ?field('Название услуги',input('name-'+i,line.name,'text',combobox+' data-sale-search="service" required maxlength="200" placeholder="Начните вводить название услуги"'),true)
    :`<div class="field wide">
      <div class="sale-item-head"><label for="sale-item-${i}">${glass?'Стекло со склада':'Товар'}</label>
        <button type="button" class="sale-vendor-toggle" aria-controls="sale-vendors-${i}" aria-expanded="false" disabled>У поставщиков</button>
      </div>
      ${input('stock-query-'+i,line.query,'search',`${combobox} id="sale-item-${i}" data-sale-stock data-sale-search="stock"
        placeholder="Название, модель или артикул" aria-describedby="sale-stock-info-${i}" ${customerGlass?'disabled':'required'}`)}
      ${input('stock-'+i,customerGlass?'':line.stockId,'hidden','data-stock-id')}
      <small id="sale-stock-info-${i}" data-stock-info aria-live="polite"></small>
      <div id="sale-vendors-${i}" class="sale-vendors" tabindex="0" role="region" aria-label="Предложения поставщиков" aria-live="polite" hidden></div>
      ${glass?`<label class="check-line"><input name="customer-material-${i}" type="checkbox" data-sale-material ${customerGlass?'checked':''}>Стекло клиента</label>`:''}
    </div>`;
  return `<section class="sale-editor-line" data-sale-line="${i}"><div class="form-grid">
    ${kind}${item}
    ${field('Количество',input('quantity-'+i,line.quantity??1,'number','required min="1" max="1000" step="1"'))}
    ${field('Цена за единицу, ₽',input('price-'+i,line.price,'number','required min="0" step="0.01"'))}
  </div>${removable?btn('sale-line-remove','Убрать',`data-index="${i}"`,'sm ghost'):''}</section>`;
}

export function saleForm(s,draft=null){
  const lines=draft?.lines||[{kind:'stock',quantity:'1',price:''}];
  return frame('Новая продажа','Товары и услуги без ремонта',`
    ${field('Клиент, необязательно',input('customer',draft?.customer,'text',combobox+' data-sale-search="customer" maxlength="120" placeholder="Имя или телефон"'))}
    <div id="sale-lines">${lines.map((l,i)=>saleLine(l,i,lines.length>1)).join('')}</div>
    <div class="row-actions spaced">
      ${btn('sale-line-add','Добавить товар','data-kind="stock"','sm')}
      ${btn('sale-line-add','Добавить услугу','data-kind="service"','sm')}
      ${btn('sale-line-add','Поклейка стекла','data-kind="glass"','sm')}
      ${btn('sale-line-add','Разбор и сбор · 1500 ₽','data-kind="assembly"','sm')}
    </div>
    <div class="form-grid spaced">
      ${field('Наличные, ₽',input('cash',draft?.cash??'','number','min="0" step="0.01"'))}
      ${field('Карта / счёт, ₽',input('bank',draft?.bank??0,'number','min="0" step="0.01"'))}
    </div>
    <div class="row-actions sale-payment-actions" role="group" aria-label="Заполнить оплату">
      <button type="button" class="btn sm" data-sale-payment="cash" disabled>Всё наличными</button>
      <button type="button" class="btn sm" data-sale-payment="bank" disabled>Всё картой</button>
    </div>
    <details class="intake-more" ${Number(draft?.discount)>0?'open':''}><summary>Скидка<span id="sale-discount"></span></summary>${field('Скидка на продажу, ₽',input('discount',draft?.discount||0,'number','min="0" step="0.01"'))}</details>
    <div class="cost-box spaced" role="status" aria-atomic="true">
      <div class="summary-row total"><span>К оплате</span><strong id="sale-total">—</strong></div>
      <div class="summary-row"><span id="sale-remainder-label">Осталось внести</span><strong id="sale-remainder">—</strong></div>
    </div>
    ${notice('Сохранение проводит оплату в кассу и списывает материал. Печатный документ — внутренний; онлайн-касса пока не подключена.')}`,
    {form:'sale-form',submit:'Оплатить и списать'});
}

export function readSaleDraft(form){
  const f=new FormData(form);
  const lines=[...form.querySelectorAll('[data-sale-line]')].map(row=>{
    const i=row.dataset.saleLine,kind=f.get('kind-'+i),customerMaterial=kind==='glass'&&f.has('customer-material-'+i);
    const stockId=customerMaterial||kind==='service'?'':f.get('stock-'+i)||'';
    return {kind,stockId,customerMaterial,query:f.get('stock-query-'+i)||'',name:f.get('name-'+i)||'',
      quantity:f.get('quantity-'+i),price:f.get('price-'+i)};
  });
  return {lines,customer:f.get('customer'),discount:f.get('discount'),cash:f.get('cash'),bank:f.get('bank')};
}
const amount=v=>Math.round(Number(String(v||0).replace(',','.'))*100);
export function salePayload(form){
  const d=readSaleDraft(form);
  return {customer:d.customer,discountKopeks:amount(d.discount),cashKopeks:amount(d.cash),bankKopeks:amount(d.bank),
    lines:d.lines.map(({kind,stockId,customerMaterial,name,price,quantity})=>({
      kind,stockId,customerMaterial,name,unitPriceKopeks:amount(price),quantity:Number(quantity),
    }))};
}
function saleTotal(d){
  return d.lines.reduce((n,l)=>n+l.quantity*l.unitPriceKopeks,0)-d.discountKopeks;
}

// A supplier quote is a read-only reference, never a sale line. Only the
// stock field of the explicitly chosen row can initiate a catalogue request.
const vendorLookups=new WeakMap();
function closeVendorList(button){
  const job=vendorLookups.get(button);
  if(!job)return;
  vendorLookups.delete(button);
  job.controller.abort();
  clearTimeout(job.expiry);
  job.panel.hidden=true;
  job.info.hidden=false;
  job.panel.replaceChildren();
  button.setAttribute('aria-expanded','false');
  button.textContent='У поставщиков';
}
function syncVendorList(button){
  const field=button.closest('[data-sale-line]').querySelector('[data-sale-stock]');
  const query=field.value.trim();
  button.hidden=field.disabled;
  button.disabled=field.disabled||query.length<2||query.length>120;
  const job=vendorLookups.get(button);
  if(job&&(field.disabled||query!==job.query||field.closest('[data-sale-line]').querySelector('[data-stock-id]').value!==job.id))closeVendorList(button);
}
function vendorAvailability(item){
  if(item.availability==='in_transit')return 'В пути';
  if(item.availability==='on_order')return 'Под заказ';
  if(item.availability==='out_of_stock'||item.stock===0)return 'Нет в наличии';
  if(item.availability!=='in_stock')return 'Наличие уточняется';
  return item.stock>0?item.stock+' шт.':'В наличии';
}
async function toggleVendorList(button){
  if(button.disabled)return;
  if(vendorLookups.has(button))return closeVendorList(button);
  const line=button.closest('[data-sale-line]'),field=line.querySelector('[data-sale-stock]');
  const query=field.value.trim(),panel=line.querySelector('.sale-vendors'),controller=new AbortController();
  const id=line.querySelector('[data-stock-id]').value;
  const info=line.querySelector('[data-stock-info]');
  const job={query,panel,controller,id,info};
  // Keep the reservation warning for selected stock, but don't prompt the
  // user to choose a stock suggestion while reading a vendor-only match.
  info.hidden=!id;
  button.closest('dialog')?.addEventListener('close',()=>closeVendorList(button),{signal:controller.signal,once:true});
  const active=()=>button.isConnected&&vendorLookups.get(button)===job;
  vendorLookups.set(button,job);
  button.setAttribute('aria-expanded','true');
  button.textContent='Скрыть предложения';
  panel.hidden=false;
  panel.textContent='Проверяем цены и наличие…';
  // Use the typed product name or SKU. No client names, amounts, or other
  // sale fields are sent to the catalogue.
  const detected=partComponent({name:query});
  const component=line.querySelector('[data-sale-kind]').value==='glass'?'glass':detected==='other'?'':detected;
  const params=new URLSearchParams({q:query,component,supplier:'all',preview:'1'});
  try{
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]);
    const response=await apiFetch('/api/suppliers?'+params,{signal});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!active())return;
    const messages=[],failed=new Set();
    for(const shop of data.suppliers){
      const label=shop.supplierId==='smart48'?'Smart48':'Либерти';
      if(shop.status==='error'){
        failed.add(shop.supplierId);
        messages.push(label+' — не удалось проверить.');
      }else if(shop.status==='partial'||shop.completeSearch===false)messages.push(label+' — показана часть результатов.');
    }
    const items=data.offers.filter(item=>!failed.has(item.supplierId));
    const unavailable=item=>item.availability!=='in_stock'||item.stock===0;
    items.sort((a,b)=>Number(unavailable(a))-Number(unavailable(b))||sourceGroup(a)-sourceGroup(b));
    const paint=()=>{
      if(!active())return;
      const now=Date.now();
      let next=Infinity;
      const rows=items.map(item=>{
        const expiry=Date.parse(item.expiresAt||data.expiresAt);
        const expired=item.stale||expiry<=now||(!item.expiresAt&&data.stale);
        if(!expired&&expiry>now)next=Math.min(next,expiry);
        const time=item.checkedAt||data.checkedAt;
        const info=[item.supplier,item.sku,item.priceScope,time?date(time,true)+' мск':'',
          expired?'Цена устарела':vendorAvailability(item)].filter(Boolean);
        const price=!expired&&Number.isSafeInteger(item.price)&&item.price>0?rub(item.price):'—';
        return '<div class="sale-vendor-item"><span>'+e(item.name)+'</span><strong>'+price+'</strong><small>'+e(info.join(' · '))+'</small></div>';
      }).join('');
      const scroll=panel.scrollTop;
      const heading=items.length?'Цены поставщиков. Для продажи нужен товар на складе.':
        (failed.size&&failed.size===data.suppliers.length?'':'Товары не найдены.');
      panel.innerHTML=(heading?'<small>'+heading+'</small>':'')+
        messages.map(m=>'<small>'+e(m)+'</small>').join('')+rows;
      panel.scrollTop=scroll;
      if(next<Infinity)job.expiry=setTimeout(paint,Math.min(next-now+1,2147483647));
    };
    paint();
  }catch{
    if(active())panel.textContent='Не удалось получить предложения. Проверьте запрос и повторите поиск.';
  }
}

// Set a draft only on an explicit click. Never recalculate existing tenders
// in the background when a price, line, quantity or discount changes.
export function installSalePayment(drawer){
  drawer.addEventListener('click',event=>{
    const vendor=event.target.closest('.sale-vendor-toggle');
    if(vendor)return void toggleVendorList(vendor);
    const button=event.target.closest('button[data-sale-payment]');
    if(!button||button.disabled||button.form?.id!=='sale-form')return;
    const form=button.form,amounts=salePayload(form),total=saleTotal(amounts);
    const account=button.dataset.salePayment;
    const rest=total-amounts.cashKopeks-amounts.bankKopeks;
    if(rest>0&&rest<total){
      form.elements[account].value=(amounts[account+'Kopeks']+rest)/100;
    }else{
      form.elements.cash.value=account==='cash'?total/100:0;
      form.elements.bank.value=account==='bank'?total/100:0;
    }
    form.elements[account].dispatchEvent(new Event('input',{bubbles:true}));
  });
}
export function refreshSaleTotals(form){
  if(!form)return;
  for(const button of form.querySelectorAll('.sale-vendor-toggle'))syncVendorList(button);
  const d=salePayload(form);
  const total=saleTotal(d);
  const remaining=total-d.cashKopeks-d.bankKopeks;
  const badDiscount=d.discountKopeks>0&&total<=0;
  form.elements.discount.setCustomValidity(badDiscount?'Скидка должна быть меньше суммы продажи.':'');
  const partial=remaining>0&&remaining<total;
  const canFill=Number.isSafeInteger(total)&&total>0&&
    !form.querySelector('#sale-lines :invalid,[name=discount]:invalid')&&
    ['cash','bank'].every(key=>{
      const valid=form.elements[key].validity;
      return !valid.badInput&&!valid.rangeUnderflow&&!valid.stepMismatch;
    });
  for(const button of form.querySelectorAll('button[data-sale-payment]')){
    button.disabled=!canFill;
    const text=(partial?'Остаток ':'Всё ')+(button.dataset.salePayment==='cash'?'наличными':'картой');
    if(button.textContent!==text)button.textContent=text;
  }
  const label=badDiscount?'Уменьшите скидку':remaining<0?'Уменьшите оплату на':'Осталось внести';
  const difference=badDiscount?'—':rub(Math.abs(remaining));
  form.querySelector('#sale-discount').textContent=d.discountKopeks>0?' · '+rub(d.discountKopeks):'';
  form.querySelector('#sale-total').textContent=badDiscount?'—':rub(total);
  form.querySelector('#sale-remainder-label').textContent=label;
  form.querySelector('#sale-remainder').textContent=difference;
  form.querySelector('.cost-box').classList.toggle('negative',badDiscount||remaining<0);
  // Keep the correction next to an editable field. The server independently
  // checks the discount and the exact sum of both tenders in kopeks.
  const target=d.bankKopeks>0?'bank':'cash';
  for(const name of ['bank','cash']){
    const invalid=!badDiscount&&remaining!==0&&target===name;
    form.elements[name].setCustomValidity(invalid?label+' '+difference:'');
  }
  const submit=form.ownerDocument.querySelector('button[form="sale-form"][type="submit"]');
  if(submit){
    submit.disabled=!canFill||remaining!==0||submit.getAttribute('aria-busy')==='true';
    submit.setAttribute('aria-describedby','sale-total sale-remainder-label sale-remainder');
  }
}
export function saleDetail(s,sale){if(!sale)return frame('Продажа не найдена','','');return frame('Продажа П-'+sale.number,date(sale.at,true),`<p>${e(sale.customer||'Розничный покупатель')}</p>${sale.lines.map(l=>`<div class="summary-row"><span>${e(l.name)} × ${l.quantity}${l.returned?' · возвращено '+l.returned:''}</span><strong>${rub(l.netKopeks)}</strong></div>`).join('')}<div class="cost-box spaced"><div class="summary-row"><span>Скидка</span><strong>${rub(sale.discountKopeks)}</strong></div><div class="summary-row total"><span>Итого</span><strong>${rub(sale.totalKopeks)}</strong></div><div class="summary-row"><span>Возвращено покупателю</span><strong>${rub(sale.refundedKopeks)}</strong></div></div><div class="row-actions spaced">${btn('sale-print','Печатный документ',`data-id="${e(sale.id)}"`,'primary')}${sale.refundedKopeks<sale.totalKopeks?btn('sale-refund','Оформить возврат',`data-id="${e(sale.id)}"`):''}</div>${sale.refunds.map(r=>`<p class="small muted spaced">Возврат ${date(r.at,true)} · ${rub(r.amountKopeks)} · ${e(r.reason)}</p>`).join('')}`);}
export function saleRefundForm(s,sale){
  if(!sale)return frame('Продажа не найдена','','');
  const remaining=sale.totalKopeks-(sale.refundedKopeks||0);
  const items=sale.lines.filter(line=>remainingUnits(line)>0);
  if(remaining<=0||!items.length)return frame('Возврат П-'+sale.number,'','<p>Продажа полностью возвращена.</p>');
  const rows=items.map(line=>{
    const limit=remainingUnits(line);
    const restock=line.materials?.length?'<label class="check-line"><input type="checkbox" name="restock-'+e(line.id)+'" '+
      (line.kind==='stock'?'checked':'')+'>Материал пригоден и возвращается на склад</label>':'';
    return '<section class="sale-editor-line"><h4>'+e(line.name)+'</h4>'+
      '<p class="small muted">Продано '+line.quantity+' шт. · Возвращено '+(line.returned||0)+' шт. · Доступно '+limit+' шт.</p>'+
      field('Количество возврата',input('qty-'+e(line.id),0,'number','min="0" max="'+limit+'" step="1"'))+
      restock+'</section>';
  }).join('');
  const summary='<section class="cost-box spaced" aria-live="polite">'+
    '<div class="summary-row"><span>Выбранные позиции</span><strong id="sale-refund-gross">'+rub(0)+'</strong></div>'+
    '<div class="summary-row"><span>Их доля скидки</span><strong id="sale-refund-discount">'+rub(0)+'</strong></div>'+
    '<div class="summary-row total"><span>К возврату</span><strong id="sale-refund-amount">'+rub(0)+'</strong></div></section>';
  const lastAccount=s.transactions.find(row=>row.saleId===sale.id&&row.kind==='sale')?.account;
  const accounts=options([['cash','Наличные'],['bank','Карта / счёт']],lastAccount||'cash');
  return frame('Возврат П-'+sale.number,'Уже возвращено '+rub(sale.refundedKopeks)+' · Осталось '+rub(remaining),
    rows+'<div class="form-grid spaced">'+field('Касса возврата','<select name="account">'+accounts+'</select>')+
    field('Причина возврата',input('reason','','text','required maxlength="300"'))+'</div>'+summary+
    (items.some(line=>line.materials?.length)?notice('Снимите отметку о возврате на склад, если материал испорчен или уже использован.'):''),
    {form:'sale-refund-form',submit:'Вернуть деньги',submitDisabled:true,
      footer:'<p id="sale-refund-hint" class="small muted" role="status">Укажите количество хотя бы у одной позиции.</p>'});
}

const refundPreviews=new WeakMap();
export function refreshSaleRefund(form,state,saleId,checkBalance=false){
  if(!form)return null;
  const sale=state.sales?.find(item=>item.id===saleId);
  const values=new FormData(form),account=values.get('account'),lines=[];
  for(const line of sale?.lines||[]){
    const input=form.elements.namedItem('qty-'+line.id);
    if(!input)continue;
    const quantity=input.validity.badInput?NaN:Number(input.value);
    if(quantity!==0)lines.push({lineId:line.id,quantity,restock:values.has('restock-'+line.id)});
  }
  const payload={saleId,lines,account,reason:values.get('reason')};
  // A manager sees only part of the cash journal. The server always checks
  // the complete balance at commit, regardless of the role or UI estimate.
  const availableKopeks=checkBalance?balance(state,account):undefined;
  const quote=refundQuote(sale,payload,{availableKopeks});
  const previous=refundPreviews.get(form);
  if(previous&&previous.sale!==sale){
    quote.error='Продажа обновлена. Было '+rub(previous.amountKopeks)+', теперь '+rub(quote.amountKopeks)+'. Откройте продажу заново.';
  }else refundPreviews.set(form,{sale,amountKopeks:quote.amountKopeks});
  form.querySelector('#sale-refund-gross').textContent=rub(quote.grossKopeks);
  form.querySelector('#sale-refund-discount').textContent=rub(quote.discountKopeks);
  form.querySelector('#sale-refund-amount').textContent=rub(quote.amountKopeks);
  const doc=form.ownerDocument,submit=doc.querySelector('button[form="sale-refund-form"][type="submit"]');
  doc.getElementById('sale-refund-hint').textContent=quote.error;
  const busy=submit.getAttribute('aria-busy')==='true';
  submit.disabled=Boolean(quote.error)||busy;
  submit.setAttribute('aria-describedby','sale-refund-hint sale-refund-amount');
  return submit.disabled?null:{...payload,expectedAmountKopeks:quote.amountKopeks};
}

const receiptValue=kopeks=>Number.isSafeInteger(kopeks)?printAmount(kopeks/100):'—';
const receiptAccount=key=>key==='cash'?'Наличные':key==='bank'?'Счёт / карта':'—';

function salePayments(s,sale){
  // Refunds are separate events. Including them here as well would deduct them twice.
  const entries=(s.transactions||[]).filter(row=>sale.id&&row.saleId===sale.id&&row.kind==='sale');
  if(!entries.length)return '<p>Способ оплаты не указан.</p>';
  return entries.map(row=>`<p>Оплата · ${receiptAccount(row.account)} ${receiptValue(row.amount)} ₽</p>`).join('');
}

function saleReturns(sale){
  const refunds=sale.refunds||[];
  const refunded=sale.refundedKopeks??refunds.reduce((sum,row)=>sum+row.amountKopeks,0);
  if(!refunded)return '';
  // Each partial return has its own kopek allocation. Multiplying the quantity
  // by a rounded unit price would change the last return on discounted lines.
  const names=new Map(sale.lines.filter(line=>line.id).map(line=>[line.id,line.name]));
  const rows=refunds.map(refund=>{
    const lines=refund.lines?.length?refund.lines:[{amountKopeks:refund.amountKopeks}];
    return lines.map(line=>`<tr><td>${printDate(refund.at)||'—'}</td><td>${receiptAccount(refund.account)}</td>
      <td>${e(names.get(line.lineId)||'—')}</td><td>${e(line.quantity??'—')}</td><td>${receiptValue(line.amountKopeks)}</td></tr>`).join('');
  }).join('');
  return `${rows?`<table class="receipt-table sale-returns"><thead><tr><th scope="col">Дата возврата</th><th scope="col">Касса</th>
    <th scope="col">Наименование</th><th scope="col">Кол-во</th><th scope="col">Возврат, ₽</th></tr></thead><tbody>${rows}</tbody></table>`:''}
    <section class="receipt-settlement"><p>Возвращено покупателю ${receiptValue(refunded)} ₽</p>
    <p><b>Итого с учётом возвратов ${receiptValue(sale.totalKopeks-refunded)} ₽</b></p></section>`;
}

export function saleReceipt(s,sale,mode){
  const settings=printSettings(sale.receiptSettings||s.settings,mode);
  const contacts=[settings.name,[settings.city,settings.address].filter(Boolean).join(', '),settings.phone];
  const day=printDate(sale.at);
  const subtotal=sale.subtotalKopeks??(sale.totalKopeks+sale.discountKopeks);
  const rows=sale.lines.map(line=>`<tr><td>${e(line.name)}</td><td>${e(line.quantity)}</td>
    <td>${receiptValue(line.unitPriceKopeks)}</td><td>${receiptValue(line.amountKopeks)}</td>
    <td>${receiptValue(line.discountKopeks)}</td><td>${receiptValue(line.netKopeks)}</td></tr>`).join('');
  return `<article class="receipt sale-print">
    <header class="receipt-head"><div>${contacts.filter(Boolean).map(e).join('<br>')}</div>${receiptLogo}</header>
    <h2>Товарный документ П-${e(sale.number)}${day?' от '+day:''}</h2>
    <p>${sale.customer?'<b>Покупатель</b> · '+e(sale.customer):'Розничный покупатель'}</p>
    <table class="receipt-table sale-lines"><thead><tr><th scope="col">Наименование</th><th scope="col">Кол-во</th>
      <th scope="col">Цена, ₽</th><th scope="col">До скидки, ₽</th><th scope="col">Скидка, ₽</th><th scope="col">Итого, ₽</th>
    </tr></thead><tbody>${rows}</tbody></table>
    <section class="receipt-settlement">
      <p>До скидки ${receiptValue(subtotal)} ₽ · Скидка ${receiptValue(sale.discountKopeks)} ₽</p>
      <p><b>Итого при продаже ${receiptValue(sale.totalKopeks)} ₽</b></p>
      ${salePayments(s,sale)}
    </section>
    ${saleReturns(sale)}
    <p class="print-muted">${mode==='demo'?'УЧЕБНЫЙ ДОКУМЕНТ. ':''}${sale.receiptSettings?'':'Реквизиты сервиса на дату печати. '}Не является фискальным чеком.</p>
  </article>`;
}
