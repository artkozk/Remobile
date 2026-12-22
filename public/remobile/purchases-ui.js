import {searchText} from './adaptive-search.js';
import {rub,purchaseTotal,purchasePaid} from './shared.js';
import {badge,btn,date,e,empty,icon,pageHeading,search} from './ui-utils.js';
import {frame} from './forms.js';

const labels={draft:['Черновик','gray'],ordered:['Ожидаем поставку','orange'],partial:['Частично получено','amber'],received:['Поступило','green'],cancelled:['Отменена','gray']};
const number=b=>'З-'+String(b.number).padStart(4,'0');
const attrs=b=>`data-id="${e(b.id)}"`;
const status=b=>badge(...(labels[b.status]||labels.draft));
const confirmed=b=>['ordered','partial','received'].includes(b.status);

function receiveAction(b,style){
  if(b.status==='draft')return btn('purchase-checkout','Проверить и заказать',attrs(b),style);
  if(['ordered','partial'].includes(b.status))return btn('purchase-receive','Принять поставку',attrs(b),style);
  return '';
}

export function purchasesView(s,u){
  const query=String(u.q??'').trim();
  // A copied document number must not match a supplier's reference or a SKU.
  const direct=query.match(/^З\s*[\p{Pd}−]\s*(\d+)$/iu)?.[1].replace(/^0+(?=\d)/,'');
  const contains=searchText(query,{devices:true});
  const rows=s.purchases.filter(b=>{
    const due=confirmed(b)&&purchaseTotal(b)>purchasePaid(s,b.id);
    const matches=u.purchaseStatus==='due'&&due||u.purchaseStatus==='all'||u.purchaseStatus===b.status||u.purchaseStatus==='active'&&['draft','ordered','partial'].includes(b.status);
    if(!matches)return false;
    if(direct!==undefined)return String(b.number)===direct;
    return contains([b.supplier,b.reference,b.number,...b.lines.map(line=>line.name)].join(' '))
      ||b.lines.some(line=>contains(line.sku));
  });
  const tabs=[['active','Открытые'],['draft','Черновики'],...(u.purchaseStatus==='due'?[['due','К оплате']]:[]),['received','Полученные'],['all','Все']];
  return pageHeading('Закупки','')+`
    <div class="table-toolbar">${btn('nav',icon('search')+'Найти запчасть','data-page="parts"','primary')}${search(u.q,'Поставщик, номер, деталь')}
      <div class="tabs" aria-label="Закупки по статусу">${tabs.map(([key,label])=>`<button class="tab ${u.purchaseStatus===key?'active':''}" data-action="purchase-filter" ${key==='active'?'title="Черновики и поставки до полной приёмки"':''} data-status="${key}" aria-pressed="${u.purchaseStatus===key}">${label}</button>`).join('')}</div></div>
    ${rows.length?`<div class="table-scroll trade-table purchase-list"><table><thead><tr><th>Закупка</th><th>Поставщик</th><th>Запчасти</th><th>Статус</th><th class="money">Сумма</th><th class="money">Оплачено</th><th><span class="sr-only">Действия</span></th></tr></thead>
      <tbody>${rows.map(b=>{
        const next=receiveAction(b,'sm action-link');
        const match=query&&direct===undefined&&b.lines.find(line=>contains(line.name)||contains(line.sku));
        // A grouped delivery can span several repairs. Prefer an outstanding
        // line unless the user specifically searched for a received item.
        const pending=b.status==='partial'&&b.lines.find(line=>(line.received||0)<line.quantity);
        const first=match||pending||b.lines[0];
        const quantity=b.lines.reduce((n,line)=>n+line.quantity,0);
        const received=b.lines.reduce((n,line)=>n+(line.received||0),0);
        const order=first?.orderId&&s.orders.find(o=>o.id===first.orderId);
        const extended=b.supplier?.length>16||b.reference?.length>18||number(b).length>7;
        const grouped=b.lines.length>1;
        const progress=received?`${grouped?'По закупке · ':''}Получено ${received} из ${quantity} шт.`:`${grouped?'Всего ':''}${quantity} шт.`;
        const detail=order?'Заказ №'+e(order.number):'';
        const lineProgress=grouped&&pending&&first?((first.received||0)>=first.quantity?'Получено':'Ожидаем'):'';
        const related=[detail,lineProgress].filter(Boolean).join(' · ');
        return `<tr data-action="purchase-detail" ${attrs(b)}${extended?' class="long-supplier"':''}><td>${btn('purchase-detail',e(number(b)),attrs(b),'sm ghost')}<span class="cell-sub">${date(b.createdAt)}</span></td>
          <td><span class="cell-title">${e(b.supplier)}</span>${b.reference?`<span class="cell-sub">${e(b.reference)}</span>`:''}</td>
          <td>${e(first?.name||'Без позиций')}${b.lines.length>1?` <span class="muted">и ещё ${b.lines.length-1}</span>`:''}
            <span class="cell-sub">${related?related+(grouped?'<br>':' · '):''}${progress}${b.status==='partial'&&quantity>received?' · Ожидаем '+(quantity-received)+' шт.':''}</span></td>
          <td>${status(b)}${b.eta&&['ordered','partial'].includes(b.status)?`<span class="cell-sub">План · ${date(b.eta)}</span>`:''}</td>
          <td class="money">${rub(purchaseTotal(b))}</td><td class="money">${rub(purchasePaid(s,b.id))}</td><td>${next}</td></tr>`;
      }).join('')}</tbody></table></div>`
      :u.q?empty('Закупки не найдены','Измените запрос или выберите «Все закупки».')
      :u.purchaseStatus==='due'?empty('Все поставки оплачены','Нет задолженности по оформленным закупкам.')
      :s.purchases.length?empty('В этом списке нет закупок','Проверьте другие статусы.',
        btn('purchase-filter','Все закупки','data-status="all"','sm'))
      :empty('Как оформить первую закупку','Нажмите «Найти запчасть», введите модель и выберите предложение поставщика. Укажите заказ и добавьте деталь в общую корзину. Здесь появится черновик.',
        '<p>Уже получили товар без закупки в Remobile? Оформите только поступление.</p>'+btn('stock-intake','Оформить поступление на склад','','sm'))}`;
}

export function purchaseDetail(s,b){
  if(!b)return frame('Закупка не найдена','','');
  const paid=purchasePaid(s,b.id),sum=purchaseTotal(b);
  const body=`<div class="purchase-meta"><span>${status(b)}</span><span>Создана ${date(b.createdAt,true)}</span>
    ${b.reference?`<span>Заказ поставщика ${e(b.reference)}</span>`:''}${b.eta?`<span>${['ordered','partial'].includes(b.status)?'Ожидается':'Плановая дата'} ${date(b.eta,false,true)}</span>`:''}</div>
    <div class="table-scroll purchase-lines"><table><thead><tr><th>Запчасть</th><th>Заказ</th><th class="numeric">Кол-во</th><th class="numeric">Получено</th><th class="money">Цена</th></tr></thead>
    <tbody>${b.lines.map(line=>{
      const order=s.orders.find(item=>item.id===line.orderId);
      return `<tr><td>${e(line.name)}<span class="cell-sub">${e(line.sku)}</span></td><td>${order?btn('order',e(order.number),`data-id="${e(order.id)}"`,'sm action-link'):'—'}</td>
        <td class="numeric">${line.quantity}</td><td class="numeric">${line.received||0}</td><td class="money">${rub(line.unitCost)}</td></tr>`;
    }).join('')}</tbody></table></div>
    <div class="order-amounts"><div><span>Сумма</span><strong>${rub(sum)}</strong></div><div><span>Оплачено</span><strong>${rub(paid)}</strong></div>
      ${confirmed(b)?`<div class="order-amount-due"><span>${paid>sum?'Переплата':'Осталось оплатить'}</span><strong>${rub(Math.abs(sum-paid))}</strong></div>`:''}</div>`;
  const next=receiveAction(b,'sm primary');
  const actions=next+btn('purchase-copy','Список закупки',attrs(b),next?'sm':'sm primary')
    +(b.status==='draft'?btn('purchase-confirm','Уже оформлено вручную',attrs(b),'sm'):'')
    +(confirmed(b)&&sum>paid?btn('purchase-pay','Учесть оплату',attrs(b),'sm'):'');
  return frame(number(b),e(b.supplier),body,{footer:`<div class="row-actions">${actions}</div>`});
}
