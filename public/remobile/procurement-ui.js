import {e,btn,date,notice,badge} from './ui-utils.js';
import {rub} from './shared.js';

export function procurementPane(state,purchase,prepared=null,{loading=false,error=''}={}){
  if(!purchase)return notice('Закупка не найдена. Обновите базу.','warning');
  const refresh=btn('procurement-refresh','Перепроверить корзину',`data-id="${e(purchase.id)}" ${loading?'disabled':''}`,'primary sm')+(purchase.supplier==='Либерти'?btn('procurement-operator-copy','Список оператору',`data-id="${e(purchase.id)}"`,'sm'):'');
  if(loading)return notice('Перепроверяем товары, закупочные цены и подтверждённое количество у поставщика…')+refresh;
  if(error)return notice(e(error),'warning')+refresh;
  if(!prepared)return `<p class="detail-value">Потребности нескольких ремонтов будут собраны по товарам. Перед оформлением проверим актуальные закупочные цены и количество. Цена ремонта для клиента сохранится.</p><div class="spaced">${refresh}</div>${notice('Автоматическое оформление Smart-48 и Либерти пока не подключено. Проверка корзины ничего не заказывает.')}`;
  const labels={ready:['Корзина проверена','green'],changes:['Закупочные цены изменились','orange'],unavailable:['Есть неподтверждённые позиции','orange'],needs_connection:['Нужно подключение поставщика','gray']};
  const capabilities=prepared.capabilities||{},canOrder=prepared.dispatchAllowed&&capabilities.authenticated&&capabilities.createOrder&&!prepared.hasPriceChanges;
  const reasons=[...(prepared.issues||[]),...(prepared.lines||[]).flatMap(l=>l.issues||[])];
  const unique=[...new Map(reasons.map(r=>[r.code,r.message])).values()];
  return `<div class="detail-section-head"><h3>${e(prepared.supplier||purchase.supplier)}</h3>${badge(...(labels[prepared.status]||['Нужна проверка','gray']))}</div>
    <p class="small muted">Проверено ${date(prepared.createdAt,true)} · результаты действуют до ${date(prepared.expiresAt,true)}.</p>
    ${(prepared.lines||[]).map(line=>`<section class="receipt-line"><h4>${e(line.name)}</h4><p class="small muted">${e(line.sku||'Артикул не указан')} · ${line.quantity} шт.${line.productUrl?` · <a href="${e(line.productUrl)}" target="_blank" rel="noopener">Карточка поставщика</a>`:''}</p>
      <div class="summary-row"><span>Сохранённая закупка за все детали</span><strong>${rub(line.previousTotalKopeks)}</strong></div>
      <div class="summary-row"><span>Текущая цена за штуку</span><strong>${line.currentUnitCostKopeks===null?'Не подтверждена':rub(line.currentUnitCostKopeks)}</strong></div>
      <div class="summary-row"><span>Текущая закупка за ${line.quantity} шт.</span><strong>${line.currentTotalKopeks===null?'Не подтверждена':rub(line.currentTotalKopeks)}</strong></div>
      ${line.priceChanged?`<div class="summary-row"><span>Изменение</span><strong class="${line.priceDeltaKopeks>0?'negative':'positive'}">${line.priceDeltaKopeks>0?'+':''}${rub(line.priceDeltaKopeks)}</strong></div>`:''}
      <p class="small muted">${line.stock===null?'Точное доступное количество неизвестно':`Подтверждённое количество: ${line.stock} шт.`}${line.priceScope?' · '+e(line.priceScope):''}</p>
      <p class="small muted">Ремонты: ${(line.allocations||[]).map(a=>`#${e(a.orderNumber??state.orders?.find(o=>o.id===a.orderId)?.number??'—')} × ${a.quantity}`).join(', ')}</p>
      ${line.issues?.length?`<p class="small negative">${line.issues.map(i=>e(i.message)).join('<br>')}</p>`:''}</section>`).join('')}
    <div class="cost-box"><div class="summary-row"><span>Детали по текущим ценам</span><strong>${prepared.currentPartsTotalKopeks===null?'Не подтверждено':rub(prepared.currentPartsTotalKopeks)}</strong></div><div class="summary-row"><span>Доставка</span><strong>${prepared.deliveryKopeks===null?'Не подтверждена':rub(prepared.deliveryKopeks)}</strong></div><div class="summary-row total"><span>Всего поставщику</span><strong>${prepared.currentTotalKopeks===null?'Пока неизвестно':rub(prepared.currentTotalKopeks)}</strong></div></div>
    ${prepared.hasPriceChanges?notice('Закупочные цены изменились. Для отправки потребуется отдельное согласование именно этой проверки. Общая согласованная цена ремонтов не меняется.','warning'):''}
    ${unique.length?`<section class="detail-section"><h3>Что мешает оформлению</h3><p class="detail-value spaced">${unique.map(e).join('<br>')}</p></section>`:''}
    ${!capabilities.createOrder||!capabilities.authenticated?notice('Проверка подготовлена, заказ поставщику не отправлен. Для автоматического оформления нужны авторизованный кабинет, персональные цены, склад, доставка и способ оплаты.'):''}
    <div class="row-actions spaced">${refresh}${btn('procurement-submit','Заказать у поставщика',`data-id="${e(purchase.id)}" data-prepared="${e(prepared.id)}" data-fingerprint="${e(prepared.fingerprint)}" ${canOrder?'':'disabled'}`,'primary sm')}</div>
    <p class="analytics-note">Неизвестный остаток не считается подтверждённым наличием. Заказ получит статус «Заказан» только после реального подтверждения поставщика с внешним номером.</p>`;
}
