import {refundQuote,remainingUnits} from './sale-refund.js';
import {searchText} from './adaptive-search.js';
import {rub,balance,norm} from './shared.js';
import {frame} from './forms.js';
import {receiptLogo} from './print.js';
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
      <label for="sale-item-${i}">${glass?'Стекло со склада':'Товар'}</label>
      ${input('stock-query-'+i,line.query,'search',`${combobox} id="sale-item-${i}" data-sale-stock data-sale-search="stock"
        placeholder="Название, модель или артикул" aria-describedby="sale-stock-info-${i}" ${customerGlass?'disabled':'required'}`)}
      ${input('stock-'+i,customerGlass?'':line.stockId,'hidden','data-stock-id')}
      <small id="sale-stock-info-${i}" data-stock-info aria-live="polite"></small>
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
    <details class="intake-more"><summary>Скидка</summary>${field('Скидка на продажу, ₽',input('discount',draft?.discount||0,'number','min="0" step="0.01"'))}</details>
    <div class="cost-box spaced">
      <div class="summary-row total"><span>К оплате</span><strong id="sale-total">—</strong></div>
      <div class="summary-row"><span>Осталось внести</span><strong id="sale-remainder">—</strong></div>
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
export function refreshSaleTotals(form){if(!form)return;const d=salePayload(form),total=d.lines.reduce((n,l)=>n+l.quantity*l.unitPriceKopeks,0)-d.discountKopeks;form.querySelector('#sale-total').textContent=rub(total);form.querySelector('#sale-remainder').textContent=rub(total-d.cashKopeks-d.bankKopeks);}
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
export function saleReceipt(s,sale,mode){return `<article class="receipt"><header class="receipt-head"><div>${e(s.settings.name)}<br>${e(s.settings.address||'')}<br>${e(s.settings.phone||'')}</div>${receiptLogo}</header><h2>Товарный документ П-${sale.number} от ${date(sale.at)}</h2><p>${e(sale.customer||'Розничный покупатель')}</p><table class="receipt-table"><thead><tr><th>Наименование</th><th>Кол-во</th><th>Сумма</th></tr></thead><tbody>${sale.lines.map(l=>`<tr><td>${e(l.name)}</td><td>${l.quantity}</td><td>${rub(l.netKopeks)}</td></tr>`).join('')}</tbody></table><p>Скидка ${rub(sale.discountKopeks)}. Итого ${rub(sale.totalKopeks)}.</p><p class="print-muted">${mode==='demo'?'УЧЕБНЫЙ ДОКУМЕНТ. ':''}Не является фискальным чеком.</p></article>`;}
