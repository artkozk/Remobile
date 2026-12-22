import {total,paid,balance,available,reserved,purchaseTotal,purchasePaid,rub} from './shared.js';
import {e,icon,btn,statusBadge,date,deviceField,field,input,filePicker,accountSelect,options,notice} from './ui-utils.js';
import {stockLookup} from './stock-picker.js';
import {clientGroups,clientDate,clientProgress} from './views.js';
import {documentLinks} from './report-links.js';
const attr=id=>`data-id="${e(id)}"`;
export function frame(title,subtitle,body,{form='',submit='',submitDisabled=false,submitPrimary=true,footer='',cancelText='Отмена',back='',wide=false}={}){
  return `<header class="drawer-header">${back?`<button class="link-button" data-action="order" data-id="${e(back)}" aria-label="Назад к ремонту">${icon('back')}</button>`:''}<div><h2>${title}</h2>${subtitle?`<p>${subtitle}</p>`:''}</div><button class="icon-button" data-action="close" aria-label="Закрыть карточку">${icon('close','sm')}</button></header><div class="drawer-content">${form?`<form id="${form}">${body}</form>`:body}</div><footer class="drawer-footer"><div class="form-error" role="alert"></div>${footer}${form?btn('close',cancelText)+`<button class="btn${submitPrimary?' primary':''}" type="submit" form="${form}"${submitDisabled?' disabled':''}>${icon('check')}${submit||'Сохранить'}</button>`:btn('close','Закрыть')}</footer>`;
}
export function paymentForm(s,o,kind){
  if(!o)return frame('Заказ не найден','','');
  const cancel=kind==='return',refund=kind==='refund'||cancel;
  const already=paid(s,o.id),price=total(o);
  const unpriced=o.priceConfirmed===false;
  const due=unpriced?0:Math.max(0,price-already-(o.refundedAfterIssue||0));
  const methodOptions=[['cash','Наличными'],['bank','Картой / на счёт'],['split','Наличными и картой']];
  const originalPayments=refund?s.transactions.filter(t=>t.orderId===o.id&&t.kind==='payment'):[];
  const paymentAccounts=[['cash','Наличными'],['bank','Картой / на счёт']];
  const lastAccount=originalPayments[0]?.account||'cash';
  const paymentHistory=originalPayments.length?`<div class="refund-history"><strong>Оплаты по заказу</strong>${originalPayments.map(t=>
    `<div>${date(t.at,true)} · ${t.account==='bank'?'Картой / на счёт':'Наличными'} · ${rub(t.amount)}</div>`).join('')}</div>`:'';
  const fields=refund
    ?paymentHistory+`<div class="form-grid">${field('Сумма возврата, ₽',input('amount',already/100,'number',`required min="${cancel?'0':'0.01'}" max="${already/100}" step="0.01"`))}${already>0?field('Касса возврата',`<select name="account">${options(paymentAccounts,lastAccount)}</select>`):''}</div>`
    :`<div class="payment-controls" data-payment-due="${due}" data-unpriced="${unpriced}">
      ${field('Способ оплаты',`<select name="paymentMethod">${options(methodOptions,'cash')}</select>`)}
      <div class="form-grid">
        <div data-payment-cash>${field('Наличными, ₽',input('cash',due||o.priceConfirmed===false?due/100:'','number','min="0" step="0.01"'))}</div>
        <div data-payment-bank hidden>${field('Картой / на счёт, ₽',input('bank','','number','min="0" step="0.01"'))}</div>
      </div>
    </div>`;
  const summary=`<section class="order-hero"><h2>${e(o.device)}</h2><div class="summary-row"><span>Стоимость ремонта</span><strong>${unpriced?'Не указана':rub(price)}</strong></div>
    <div class="summary-row"><span>Уже оплачено</span><strong>${rub(already)}</strong></div>
    <div class="summary-row total"><span>${refund?'Доступно к возврату':'Осталось оплатить'}</span><strong data-payment-remainder>${!refund&&unpriced?'После согласования':rub(refund?already:due)}</strong></div></section>`;
  return frame(cancel?'Возврат без ремонта':refund?'Вернуть оплату':unpriced?'Принять предоплату':'Принять оплату','Заказ #'+e(o.number)+' · '+e(o.customer),
    summary+fields,
    {form:'order-payment-form',submit:cancel?'Вернуть устройство':refund?'Учесть возврат':'Сохранить оплату',back:o.id});
}
export function stockIntake(s){
  return frame('Поступление на склад','Выберите деталь из предыдущих поступлений или введите новую',`<section class="form-section"><h3>${icon('box')}Деталь</h3>
  <div class="form-grid">
    ${stockLookup(s,'name','Название детали *')}
    ${stockLookup(s,'sku','Артикул *')}
    ${field('Совместимые модели',deviceField('stock-model','','Например, PS4',{name:'model',label:'Совместимые модели',kind:'stock'}))}
    ${stockLookup(s,'supplier','Поставщик')}
    ${stockLookup(s,'location','Расположение','Основной склад')}
  </div><div class="small muted" data-stock-source role="status"></div></section>
  <section class="form-section"><h3>${icon('tag')}Остатки и цены</h3><div class="form-grid stock-figures">${field('Количество, шт.',input('quantity','1','number','required min="1" max="10000" step="1"'))}${field('Минимальный остаток',input('minStock','1','number','required min="1" step="1"'))}${field('Закупка за штуку, ₽',input('unitCost','','number','required min="0" step="0.01"'))}${field('Цена для клиента, ₽',input('saleKopeks','','number','required min="0" step="0.01"'))}</div></section>
  <div class="form-grid stock-account"><label class="check-line"><input name="payNow" type="checkbox">Учесть оплату поставщику сейчас</label>${field('Касса для оплаты',accountSelect())}</div>${notice('Поступление увеличит остаток. При отмеченной оплате расход денег на закупку попадёт в журнал финансов.','')}`,{form:'stock-intake-form',submit:'Оприходовать'});}
export function stockDetail(s,p){return frame(e(p.name),`Артикул ${e(p.sku)}`,`<div class="detail-grid"><div><div class="detail-label">Совместимые модели</div><div class="detail-value">${e(p.model||'Не указаны')}</div></div><div><div class="detail-label">Расположение</div><div class="detail-value">${e(p.location)}</div></div><div><div class="detail-label">Свободно / в резерве</div><div class="detail-value"><strong>${available(s,p)} / ${reserved(s,p.id)} шт.</strong></div></div><div><div class="detail-label">Закупочная стоимость</div><div class="detail-value"><strong>${rub(p.unitCost)}</strong></div></div></div><div class="row-actions spaced">${btn('part-select','В ремонт',`data-id="${e(p.id)}" data-source="stock"`,'primary')}${btn('stock-writeoff','Списать',attr(p.id),'danger')}</div><section class="detail-section"><h3>История движения</h3><div class="timeline spaced">${s.movements.filter(m=>m.stockId===p.id).map(m=>`<div class="timeline-item"><p>${e(m.reason)} · ${m.delta>0?'+':''}${m.delta} шт.</p><time>${date(m.at,true)}</time></div>`).join('')}</div></section>`);}
export function writeoffForm(s,p){return frame('Списать деталь',e(p.name),notice('Можно списать только свободный остаток. Зарезервированные детали сначала нужно освободить из ремонта.','warning')+`<div class="form-grid">${field('Количество, шт.',input('quantity','1','number',`required min="1" max="${available(s,p)}" step="1"`))}<div><div class="detail-label">Доступно</div><div class="detail-value">${available(s,p)} шт.</div></div>${field('Причина списания *','<textarea name="reason" required maxlength="300" placeholder="Брак, повреждение, использование вне ремонта…"></textarea>',true)}</div>`,{form:'writeoff-form',submit:'Списать со склада'});}
export function purchaseForm(s,b,kind){const remaining=purchaseTotal(b)-purchasePaid(s,b.id);if(kind==='confirm')return frame('Подтвердить закупку вручную',`З-${b.number} · ${e(b.supplier)}`,notice('Сначала самостоятельно оформите заказ у поставщика. Здесь фиксируются его подтверждение и ожидаемая дата. Remobile не отправляет этот заказ автоматически.','warning')+`<div class="form-grid">${field('Номер заказа или подтверждение поставщика *',input('reference','','text','required maxlength="120" placeholder="Например, номер из личного кабинета"'),true)}${field('Ожидаемая дата поставки',input('eta','','date'))}</div>`,{form:'purchase-confirm-form',submit:'Сохранить подтверждение'});
  if(kind==='pay')return frame('Учесть оплату поставщику',`З-${b.number} · ${e(b.supplier)}`,notice('Это запись фактически выполненной оплаты. Сайт не переводит деньги поставщику.')+`<div class="summary-row total" style="margin-bottom:23px"><span>Осталось оплатить</span><strong>${rub(remaining)}</strong></div><div class="form-grid">${field('Сумма, ₽',input('amount',remaining/100,'number',`required min="0.01" max="${remaining/100}" step="0.01"`))}${field('Касса',accountSelect())}</div><p class="analytics-note">Наличные ${rub(balance(s,'cash'))} · счёт ${rub(balance(s,'bank'))}.</p>`,{form:'purchase-pay-form',submit:'Сохранить оплату'});
  return frame('Принять поставку',`З-${b.number} · ${e(b.supplier)}`,notice('Укажите только фактически полученное количество и закупочную цену. Детали поступят на склад и зарезервируются под связанные ремонты.')+b.lines.filter(l=>l.received<l.quantity).map(l=>`<div class="receipt-line"><h4>${e(l.name)}</h4><div class="receipt-fields">${field('Получено, шт.',input('qty-'+l.id,l.quantity-l.received,'number',`required min="0" max="${l.quantity-l.received}" step="1"`))}${field('Закупка за штуку, ₽',input('cost-'+l.id,l.unitCost/100,'number','required min="0" step="0.01"'))}</div></div>`).join(''),{form:'purchase-receive-form',submit:'Принять на склад'});
}
export function financeForm(s,kind){if(kind==='transfer')return frame('Перевести между кассами','Внутренний перевод без изменения финансового результата',`<div class="form-grid">${field('Из кассы',`<select name="from">${options([['cash','Наличные'],['bank','Счёт / карта']],'cash')}</select>`)}${field('В кассу',`<select name="to">${options([['cash','Наличные'],['bank','Счёт / карта']],'bank')}</select>`)}${field('Сумма, ₽',input('amount','','number','required min="0.01" step="0.01"'))}</div><p class="analytics-note">Наличные ${rub(balance(s,'cash'))} · счёт ${rub(balance(s,'bank'))}.</p>`,{form:'finance-transfer-form',submit:'Учесть перевод'});
  const expense=kind==='expense';return frame(expense?'Учесть расход':'Внести средства в кассу',expense?'Аренда, курьер, расходники, зарплата и другие затраты':'Пополнение кассы новыми деньгами',`<div class="form-grid">${field('Сумма, ₽',input('amount','','number','required min="0.01" step="0.01"'))}${field('Касса',accountSelect())}${field('Статья',expense?`<select name="category">${options(['Аренда','Курьер','Расходные материалы','Зарплата','Реклама','Налоги','Прочие расходы'],'Расходные материалы')}</select>`:input('category','Внесение владельца','text','required'),true)}${field('Назначение *','<textarea name="description" required maxlength="300" placeholder="'+(expense?'За что и кому переданы деньги':'От кого поступили деньги и на каком основании')+'"></textarea>',true)}</div><p class="analytics-note">${expense?'Оплата закупок регистрируется в самой закупке, чтобы не учесть её дважды.':'Внесение увеличит остаток кассы без изменения выручки. Для сверки денег, которые уже в кассе, откройте «Настройки → Кассы и резервная копия».'}</p>`,{form:expense?'finance-expense-form':'finance-contribution-form',submit:expense?'Сохранить расход':'Учесть внесение'});}
export function importForm(){
  return frame('Загрузить прайс поставщика','CSV в UTF-8 · до 500 позиций и 500 КБ',`<div class="file-box">
    ${filePicker('catalog-file','Файл прайса','.csv,text/csv',true)}
    <p class="analytics-note">Укажите поставщика (supplier), артикул (sku), название (name), цену в рублях (price) и остаток (stock). Для подбора из заказа заполните модель (model).</p>
    ${btn('catalog-template',icon('export')+'Скачать шаблон','','sm')}</div>
    <details class="file-source"><summary>Вставить или исправить строки CSV</summary>
    ${field('Содержимое CSV','<textarea name="csv" id="catalog-csv" required maxlength="500000" rows="4" placeholder="supplier;sku;name;model;quality;price;stock;updated_at;price_scope"></textarea>',true)}</details>
    <div id="file-review" role="status" aria-live="polite"></div>
    <p class="analytics-note">Совпадение поставщика и артикула обновит строку. Отсутствующие позиции сохранятся. При нулевом остатке деталь нельзя добавить в заказ. Проверить все строки можно в разделе «Прайсы из файла».</p>`,
    {form:'catalog-import-form',submit:'Проверить и загрузить',submitDisabled:true});
}
export function clientDetail(s,key,u={}){
  const c=clientGroups(s).find(c=>c.key===key);
  if(!c)return frame('Клиент не найден','','');
  const visits=c.orders.map(o=>({o,amount:paid(s,o.id)}));
  return frame(e(c.name),e(c.phone||'Телефон не указан'),`${clientProgress(u)}
    <div class="summary-row"><span>Всего ремонтов</span><strong>${visits.length}</strong></div>
    <div class="summary-row"><span>Всего оплачено</span><strong>${rub(visits.reduce((n,v)=>n+v.amount,0))}</strong></div>
    <section class="detail-section customer-visits"><h3>История обращений</h3>${visits.map(({o,amount})=>{
      const work=[...new Set([o.workName,...(o.workLines||[]).map(l=>l.name)].filter(w=>w&&w!=='Стоимость по архиву'))];
      const archive=o.legacy&&o.paidKopeks!=null;
      const entries=archive?[]:s.transactions.filter(t=>t.orderId===o.id&&['payment','refund'].includes(t.kind));
      const payments=entries.length?`<details class="visit-payments" data-id="${e(o.id)}"><summary>Оплачено ${rub(amount)}</summary>
        ${o.importedPaidKopeks?`<p>До переноса · ${rub(o.importedPaidKopeks)}</p>`:''}
        ${entries.map(t=>`<p>${clientDate(t.at)} · ${t.kind==='refund'?'Возврат':'Оплата'} ${rub(t.amount)}</p>`).join('')}</details>`
        :`<span>Оплачено${archive||o.importedPaidKopeks?' по архиву':''} ${rub(amount)}</span>`;
      return `<article class="picker-row"><div><h4>№${e(o.number)} · ${e(o.device)}</h4><p>${clientDate(o.createdAt)}${o.fault?' · '+e(o.fault):''}</p>
        ${work.length?`<p>${e(work.join(', '))}</p>`:''}<div class="visit-outcome">${statusBadge(o)}${payments}</div></div>
        ${btn('order','Открыть',attr(o.id),'sm action-link')}</article>`;
    }).join('')||'<p class="muted">Обращений пока нет</p>'}</section>`);
}
export function activityDetail(s,session){
  const links=documentLinks(s,session);
  return frame('История действий','Заказы, закупки, склад и финансы',`<div class="timeline">${s.activity.slice(0,100).map(a=>`<div class="timeline-item"><p>${links.activity(a)}</p><time>${date(a.at,true,true)} · ${e(a.actor)}</time></div>`).join('')||'<p class="small muted">Действий пока нет.</p>'}</div>`);}
export function helpDetail(session){
  const tech=session?.role==='technician';
  const manages=!session||['owner','admin'].includes(session.role);
  return frame('Как провести смену','Приёмка, ремонт и выдача',`
    ${!tech?`<h3>Принять устройство</h3>
    <p class="detail-value spaced">Нажмите «Заказы» → «Создать». Введите клиента, устройство и неисправность. При необходимости укажите срок и предоплату. Если цена пока неизвестна, оставьте её пустой. Ноль означает бесплатный ремонт.</p>
    <p class="detail-value spaced">На вкладке «Работы и материалы» выберите мастера. Для дополнительного аванса используйте «Оплата».</p>`:''}
    <section class="detail-section"><h3>Выполнить ремонт</h3>
    <p class="detail-value spaced">${tech?'Найдите назначенный заказ в «Заказах». Если его нет, обновите список и уточните назначение у приёмщика. ':''}Нажмите «В работу». В «Работах и материалах» добавьте работу и подберите деталь. Свой остаток резервируется. Позиция поставщика попадёт в закупку. Сверьте источник цены и время проверки в «Прайсах».</p>
    <p class="detail-value spaced">Если поставщик недоступен, повторите проверку позже. «В наличии» без числа не гарантирует нужное количество. ${tech?'После доставки попросите приёмщика отметить поступление.':'Только после фактического получения отметьте «Деталь получена» в заказе или примите поставку в «Закупках».'} Завершив работу, нажмите «Отметить готовым». Резерв спишется при выдаче.</p></section>
    ${!tech?`<section class="detail-section"><h3>Выдать и рассчитать</h3>
    <p class="detail-value spaced">Сверьте итоговую стоимость. Нажмите «Выдать», проверьте остаток и выберите наличные, безналичную оплату или оба способа. При досрочной выдаче подтвердите этап. После полной предоплаты доплаты нет. Нажмите «Подтвердить выдачу» и распечатайте гарантию.</p>
    <p class="detail-value spaced">Для возврата продажи откройте «Продажи» → продажа → «Оформить возврат». Укажите количество и причину. Сверьте сумму после скидки и решите, пригодна ли деталь для возврата на склад.</p></section>`:''}
    ${manages?`<section class="detail-section"><h3>Сверить смену</h3>
    <p class="detail-value spaced">Сверьте наличные и счёт в «Финансах» → «Кассы», операции в «Транзакциях», остатки и движения на складе. «В работе» на главной уже включает ожидание запчастей.</p>
    <p class="detail-value spaced">В «Настройках» → «Сервис и документы» проверьте реквизиты на образцах квитанции, гарантии и акта. На телефоне нажмите «Образцы». После проверки нажмите «Сохранить настройки».</p>
    <p class="detail-value spaced">В «Настройках» откройте «Сотрудники» для назначения ролей и завершения сеансов. На вкладке «Импорт и экспорт» выберите раздел, скачайте шаблон через «Импорт» и проверьте дубли до добавления. «Экспорт» сохраняет CSV.</p>
    ${session?.role==='owner'?'<p class="detail-value spaced">В «Подключениях» проверьте Smart48. Для кабинета важны подпись «Цены кабинета» и время успешного обновления.</p>':''}</section>`:''}
    ${!manages?'<p class="detail-value spaced">Настройки сервиса доступны владельцу и администратору. Если нужно изменить реквизиты или доступ, обратитесь к ним.</p>':''}
    <p class="detail-value spaced">Закончив смену, нажмите «Выйти». Для следующего сотрудника нужен отдельный вход.</p>
    ${notice('Отправка заказов поставщикам, проведение банковских платежей, рассылка сообщений и фискализация чеков выполняются отдельно.')}
  `);
}
// Справка предыдущего выпуска до подтверждения выдачи. Оставлена для истории.
/*
export function helpDetail(){
  return frame('Работа в Remobile','Приёмка, ремонт и выдача',`
    <h3>Открыть ремонт</h3>
    <p class="detail-value spaced">В «Заказах» нажмите «Создать». Укажите клиента, устройство и неисправность. При необходимости добавьте срок, мастера и предоплату. Для поиска по телефону можно вводить цифры без пробелов.</p>
    <section class="detail-section"><h3>Подобрать деталь</h3>
    <p class="detail-value spaced">Откройте «Работы и материалы». Своя деталь попадёт в резерв. Предложение поставщика создаёт потребность в закупке. Фактическое поступление нужно подтвердить отдельно.</p>
    <p class="detail-value spaced">В «Прайсах» указаны источник цены и время проверки. Если Smart48 не подтвердил вход, обновите цены позже. Надпись «В наличии» без числа не гарантирует нужное количество.</p></section>
    <section class="detail-section"><h3>Принять оплату</h3>
    <p class="detail-value spaced">При оплате картой или двумя способами сначала нажмите «Оплата». При выдаче оставшаяся сумма поступит в кассу наличных. При полном расчёте повторной оплаты не будет.</p></section>
    <section class="detail-section"><h3>Настроить работу</h3>
    <p class="detail-value spaced">Доступные разделы зависят от роли. Владелец и администратор управляют сотрудниками в «Настройках». Там же можно скачать шаблон CSV, проверить файл перед загрузкой и выгрузить данные. История LiveSklad переносится из файлов.</p></section>
    ${notice('Отправка заказов поставщикам, проведение банковских платежей, рассылка сообщений и фискализация чеков выполняются отдельно.')}
  `);
}
*/
// Текст первой справки сохранён для сверки с исходным описанием выпуска.
// export function helpDetail(){return frame('О первой версии Remobile','Заказы → запчасти → закупки → склад → оплата',`<h3>Что уже связано</h3><p class="detail-value" style="margin:15px 0 22px">Приёмка создаёт карточку ремонта и клиента. Своя деталь резервируется, выбранная из прайса попадает в закупку. После поступления она резервируется под ремонт, после завершения — списывается со склада. Оплата заказа и расходы отражаются в кассах.</p>${notice('Реальные интеграции поставщиков и LiveSklad ещё не настроены. Заказы поставщикам, банковские платежи, сообщения клиентам и фискальные чеки автоматически не отправляются.','warning')}<h3 style="margin:24px 0 15px">Подключения</h3><div class="detail-value"><b>Smart-48 и Либерти.</b> Доступен импорт CSV. Для живых цен, корзины и доставки требуется проверить API и доступы.<br><br><b>LiveSklad.</b> Официальный API существует. В этой версии нет синхронизации с вашим аккаунтом.<br><br><b>Команда.</b> Все данные общие для текущего приватного сайта. Раздельные роли сотрудников и зарплатные начисления ещё не реализованы.<br><br><b>Учёт.</b> Расходы и выплаты можно внести вручную. Возвраты выданных ремонтов, инвентаризация и возвраты поставщикам — следующие этапы.</div><section class="detail-section"><h3>Основа интерфейса</h3><p class="detail-value" style="margin-top:12px">Знакомые таблицы, цветные статусы и карточки справа адаптированы после просмотра официальных экранов LiveSklad.</p><p class="small" style="margin-top:12px"><a target="_blank" rel="noopener" href="https://help.livesklad.com/ru/articles/203">Работа с заказом</a> · <a target="_blank" rel="noopener" href="https://help.livesklad.com/ru/articles/255">Поступления</a> · <a target="_blank" rel="noopener" href="https://help.livesklad.com/ru/articles/276">Расходы</a></p></section>`);}
