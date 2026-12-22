import {frame} from './forms.js';
import {searchText} from './adaptive-search.js';
import {ledgerStatus,ledgerDate,sourceLink,accountLabel} from './finance-history.js';
import {periodOptions,periodFor,includesDay,reportDay} from './report-data.js';
import {workAmount,rub,STATUS,balance} from './shared.js';
import {e,field,input,options,notice,btn,pageHeading,date,accountSelect,search,countLabel} from './ui-utils.js';

export function payrollLines(order){const p=order?.payroll;if(!p)return [];if(p.version===2&&Array.isArray(p.lines))return p.lines;if(p.employee)return [{...p,id:p.id||'payline_single_'+order.id}];return [];}
export function payrollPaid(transactions,orderId,lineId){return (transactions||[]).filter(t=>t.kind==='salary'&&t.direction==='out'&&!t.legacy).flatMap(t=>t.payrollAllocations||[]).filter(a=>a.orderId===orderId&&a.lineId===lineId).reduce((n,a)=>n+(Number.isSafeInteger(a.amount)&&a.amount>0?a.amount:0),0);}


export function payrollProjection(state){
  const orders=state.orders||[],transactions=state.transactions||[],legacyExcluded=orders.filter(o=>o.legacy).length;
  const paidByLine=new Map();for(const t of transactions)if(t.kind==='salary'&&t.direction==='out'&&!t.legacy)for(const a of t.payrollAllocations||[])if(Number.isSafeInteger(a.amount)&&a.amount>0){const key=a.orderId+'\0'+a.lineId;paidByLine.set(key,(paidByLine.get(key)||0)+a.amount);}
  const operating=orders.filter(o=>!o.legacy&&!['cancelled','lost'].includes(o.status));
  const rows=operating.flatMap(o=>{
    const agreement=o.payroll,lines=payrollLines(o),currentBase=workAmount(o);
    const snapshotBase=agreement?.version===2?agreement.workTotalKopeks:agreement?.baseKopeks,snapshotWork=agreement?.sourceWorkName??(o.workName||'');
    const agreementStale=!!agreement&&(!Number.isSafeInteger(snapshotBase)||snapshotBase!==currentBase||snapshotWork!==(o.workName||'')||o.priceConfirmed===false||lines.reduce((n,l)=>n+(l.baseKopeks||0),0)>currentBase);
    return lines.map(p=>{
      const valid=typeof p.employee==='string'&&!!p.employee.trim()&&typeof p.workName==='string'&&!!p.workName.trim()&&['percent','manual'].includes(p.method)&&Number.isSafeInteger(p.baseKopeks)&&p.baseKopeks>=0&&Number.isSafeInteger(p.amountKopeks)&&p.amountKopeks>=0;
      const stale=agreementStale||!valid,completed=['ready','issued'].includes(o.status),eligible=o.status==='issued'&&!stale,paidKopeks=paidByLine.get(o.id+'\0'+p.id)||0,remainingKopeks=Math.max(0,p.amountKopeks-paidKopeks);
      return {orderId:o.id,lineId:p.id,number:o.number,device:o.device,employee:p.employee,workName:p.workName,method:p.method,rate:p.rate,baseKopeks:p.baseKopeks,amountKopeks:p.amountKopeks,currentBaseKopeks:currentBase,updatedAt:p.updatedAt||agreement.updatedAt,issuedAt:o.issuedAt,status:o.status,completed,stale,eligible,paidKopeks,remainingKopeks,payableKopeks:eligible?remainingKopeks:0};
    });
  });
  const sum=(test,field='amountKopeks')=>rows.filter(test).reduce((n,r)=>n+r[field],0);
  return {rows,earnedKopeks:sum(r=>r.completed&&!r.stale),eligibleKopeks:sum(r=>r.eligible),pendingKopeks:sum(r=>r.status==='ready'&&!r.stale),inProgressKopeks:sum(r=>!r.completed&&!r.stale),paidKopeks:sum(()=>true,'paidKopeks'),remainingKopeks:sum(r=>r.eligible,'remainingKopeks'),staleCount:rows.filter(r=>r.stale).length,unconfiguredCount:operating.filter(o=>!payrollLines(o).length).length,legacyExcluded};
}



const rubInput=n=>n===null||n===undefined?'':String(n/100);
const kopeks=value=>value===''?undefined:Math.round(Number(String(value).replace(',','.'))*100);
export function readPayrollDraft(form){return [...form.querySelectorAll('[data-payroll-line]')].map(row=>({id:row.dataset.lineId||'',...Object.fromEntries([...row.querySelectorAll('[data-payroll-field]')].map(field=>[field.dataset.payrollField,field.value]))}));}
export function payrollPayload(form){return {workTotalKopeks:Number(form.elements.workTotalKopeks.value),lines:readPayrollDraft(form).map(l=>({...l,baseKopeks:kopeks(l.baseKopeks),amountKopeks:kopeks(l.amountKopeks)}))};}

function payrollRow(s,o,line,index,paidKopeks){
  const locked=paidKopeks>0,manual=line.method==='manual';
  const attr=key=>`data-payroll-field="${key}"`,num=(key,value,extra='')=>input(key+'-'+index,value,'number',attr(key)+' min="0" step="0.01" '+extra);
  return `<section data-payroll-line data-line-id="${e(line.id||'')}" data-paid="${paidKopeks}" class="detail-section" style="margin-top:16px;padding-top:16px"><div class="detail-section-head"><h3>Работа ${index+1}</h3>${!locked?btn('payroll-remove-line','Удалить',`data-index="${index}"`,'sm ghost'):`<span class="small muted">Выплачено ${rub(paidKopeks)} · строка защищена</span>`}</div>
    <fieldset ${locked?'disabled':''} style="border:0;padding:0;min-width:0"><div class="form-grid">
      ${field('Сотрудник *',input('employee-'+index,line.employee||'','text',`${attr('employee')} required maxlength="100" list="payroll-employees"`))}
      ${field('Работа *',input('workName-'+index,line.workName||'','text',`${attr('workName')} required maxlength="500"`))}
      ${field('Стоимость этой работы, ₽',num('baseKopeks',line.baseKopeks,'required'))}
      ${field('Начисление',`<select name="method-${index}" ${attr('method')}>${options([['percent','Процент от работы'],['manual','Ручная сумма']],line.method||'percent')}</select>`)}
      <div data-payroll-rate ${manual?'hidden':''}>${field('Ставка, %',num('rate',line.rate??'','max="100" '+(!manual?'required':'')))}</div>
      <div data-payroll-manual ${manual?'':'hidden'}>${field('Ручная сумма сотруднику, ₽',num('amountKopeks',line.amountKopeks??'',manual?'required':''))}</div>
    </div></fieldset><div class="summary-row"><span>Сотруднику за эту работу</span><strong data-payroll-preview>${line.method==='percent'&&line.rate!==''&&line.baseKopeks!==''?rub(Math.round(Number(line.baseKopeks)*Number(line.rate))):manual&&line.amountKopeks!==''?rub(kopeks(line.amountKopeks)):'Ставка не задана'}</strong></div></section>`;
}

export function payrollForm(s,o,draft=null){
  if(!o||o.legacy)return frame('Начисление недоступно','',notice('В исторической выгрузке нет подтверждённых начислений и правил зарплаты. История не создаёт долг сотрудникам.'));
  const base=workAmount(o),old=payrollLines(o),projection=payrollProjection(s),employee=o.master==='Не назначен'?'':o.master||'';
  const lines=draft||old.map(p=>({...p,baseKopeks:rubInput(p.baseKopeks),amountKopeks:p.method==='manual'?rubInput(p.amountKopeks):'',rate:p.rate??''}));
  if(!draft&&!lines.length)lines.push({id:'',employee,workName:o.workName||'',method:'percent',rate:'',baseKopeks:rubInput(base),amountKopeks:''});
  const employees=[...new Set([...(s.settings.employees||[]),employee,...old.map(p=>p.employee)].filter(Boolean))];
  return frame('Работы и начисления',`#${e(o.number)} · ${e(o.device)}`,`
    <p class="detail-value">Общая стоимость работ: <strong>${rub(base)}</strong>. Она уже рассчитана за вычетом запчастей. Разделите её между строками.</p>
    ${projection.rows.some(r=>r.orderId===o.id&&r.stale)?notice('После изменения цены или состава ремонта нужно проверить и пересогласовать начисления. До этого новые выплаты по заказу недоступны.','warning'):''}
    <input type="hidden" name="workTotalKopeks" value="${base}"><datalist id="payroll-employees">${employees.map(name=>`<option value="${e(name)}"></option>`).join('')}</datalist>
    ${lines.map((line,i)=>payrollRow(s,o,line,i,projection.rows.find(r=>r.orderId===o.id&&r.lineId===line.id)?.paidKopeks||0)).join('')}
    ${btn('payroll-add-line','+ Добавить работу','','sm spaced')}
    <div class="cost-box"><div class="summary-row"><span>Основания по работам</span><strong data-payroll-basis>—</strong></div><div class="summary-row"><span>Не распределено из стоимости работ</span><strong data-payroll-unallocated>—</strong></div><div class="summary-row total"><span>Всего начислено сотрудникам</span><strong data-payroll-total>—</strong></div></div>
    <p class="analytics-note">Каждой работе можно назначить своего сотрудника и процент либо ручную сумму. Ставки не подставляются автоматически. Готовые устройства не включаются в остаток к выплате до выдачи. Оплаченные строки нельзя удалить или изменить.</p>
  `,{form:'payroll-form',submit:lines.length?'Согласовать начисления':'Сохранить без начислений',back:o.id});
}

export function refreshPayrollEditor(form){
  if(!form)return;let basis=0,total=0;
  for(const row of form.querySelectorAll('[data-payroll-line]')){
    const find=key=>row.querySelector('[data-payroll-field="'+key+'"]'),manual=find('method').value==='manual',locked=Number(row.dataset.paid)>0;
    row.querySelector('[data-payroll-rate]').hidden=manual;row.querySelector('[data-payroll-manual]').hidden=!manual;
    find('rate').required=!manual&&!locked;find('amountKopeks').required=manual&&!locked;
    const b=kopeks(find('baseKopeks').value),rate=Number(find('rate').value),explicitRate=find('rate').value.trim()!=='';
    const amount=manual?kopeks(find('amountKopeks').value):explicitRate&&b!==undefined?Math.round(b*rate/100):undefined;
    if(Number.isFinite(b))basis+=b;if(Number.isFinite(amount))total+=amount;
    row.querySelector('[data-payroll-preview]').textContent=amount===undefined||!Number.isFinite(amount)?'Сумма не задана':rub(amount);
  }
  const base=Number(form.elements.workTotalKopeks.value);
  form.querySelector('[data-payroll-basis]').textContent=rub(basis);form.querySelector('[data-payroll-unallocated]').textContent=rub(base-basis);form.querySelector('[data-payroll-total]').textContent=rub(total);form.querySelector('.cost-box').classList.toggle('negative',basis>base);
}

export function payrollPaymentForm(s,selected='',period=payPeriod('all'),query=''){
  const eligible=payrollForPeriod(s,period,query).eligible,employees=[...new Set(eligible.map(r=>r.employee))];
  const employee=selected||employees[0]||'',allRows=eligible.filter(r=>r.employee===employee),rows=allRows.slice(0,80),total=rows.reduce((n,r)=>n+r.remainingKopeks,0);
  if(!rows.length)return frame('Учесть выплату','',notice('Нет согласованных невыплаченных начислений по выданным заказам. Проверьте ставки и статусы устройств.'));
  return frame('Учесть выплату зарплаты','За '+periodText(period),`
    ${notice('Деньги через сайт не переводятся. Сохранение уменьшит остаток выбранной кассы в учёте и привяжет выплату к конкретным работам. Укажите сумму, которую действительно передали сотруднику.')}
    <div class="form-grid">${field('Сотрудник',`<select name="employee" id="payroll-payment-employee">${options(employees,employee)}</select>`)}${field('Касса',accountSelect())}</div>
    <p class="analytics-note">В учёте: наличные ${rub(balance(s,'cash'))}, счёт ${rub(balance(s,'bank'))}.</p>
    ${rows.map(r=>`<div class="receipt-line"><h4>#${e(r.number)} · ${e(r.device)}</h4><p class="small muted">${e(r.workName)} · начислено ${rub(r.amountKopeks)}, выплачено ${rub(r.paidKopeks)}</p>${field('Выплатить сейчас, ₽',input('pay-'+r.lineId,r.remainingKopeks/100,'number',`data-payroll-payment-line data-order="${e(r.orderId)}" data-line="${e(r.lineId)}" min="0" max="${r.remainingKopeks/100}" step="0.01" required`))}</div>`).join('')}
    <div class="summary-row total spaced"><span>Итого к передаче</span><strong data-payroll-payment-total>${rub(total)}</strong></div>
    <p class="analytics-note">Для частичной выплаты измените суммы. Ноль пропускает строку. ${allRows.length>80?'Показаны первые 80 работ; остальные можно оплатить следующим действием.':''}</p>
  `,{form:'payroll-payment-form',submit:'Учесть переданные деньги',submitPrimary:false});
}
export function payrollPaymentPayload(form){const allocations=[...form.querySelectorAll('[data-payroll-payment-line]')].map(input=>({orderId:input.dataset.order,lineId:input.dataset.line,amount:kopeks(input.value)})).filter(a=>a.amount>0);return {employee:form.elements.employee.value,account:form.elements.account.value,allocations,amount:allocations.reduce((n,a)=>n+a.amount,0)};}
export function refreshPayrollPayment(form){if(form?.querySelector('[data-payroll-payment-total]'))form.querySelector('[data-payroll-payment-total]').textContent=rub(payrollPaymentPayload(form).amount);}


const salaryTabs=[['accruals','Начисления'],['statistics','Статистика'],['settings','Настройка периодов']];
const periodKey=u=>'remobile.payroll.period.v1.'+u.preferenceKey;
function payPeriod(preset,from,to){
  if(!periodOptions.some(([key])=>key===preset))return null;
  const period=periodFor(preset,from,to);
  return period.valid?{...period,preset}:null;
}
function payrollState(u){
  const key=periodKey(u);
  if(u.payrollUi?.key===key)return u.payrollUi;
  let active;
  if(u.preferenceKey&&u.session?.id){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      active=payPeriod(data?.preset,data?.from,data?.to);
    }catch{}
  }
  return u.payrollUi={key,tab:'accruals',preset:active?.preset||'today',from:active?.from,to:active?.to};
}
export function payrollRange(u){
  const view=payrollState(u);
  // Re-evaluate relative periods each render, including after a change of Moscow date.
  return payPeriod(view.preset,view.from,view.to);
}
function saveRange(u,period){
  const view=payrollState(u),{preset,from,to}=period;
  Object.assign(view,{preset,from,to,draft:null,error:'',localOnly:false});
  if(u.preferenceKey&&u.session?.id){
    try{
      localStorage.setItem(view.key,JSON.stringify(preset==='custom'?{preset,from,to}:{preset}));
    }catch{view.localOnly=true;}
  }
}
function selectTab(u,tab){
  const view=payrollState(u);
  if(tab==='settings'){
    view.back=view.tab==='statistics'?'statistics':'accruals';
    view.draft=payrollRange(u);
  }
  view.tab=tab;
  view.error='';
}
export function payrollAction(el,u){
  const action=el.dataset.action;
  if(!['payroll-tab','payroll-all','payroll-apply'].includes(action))return false;
  const view=payrollState(u);
  if(action==='payroll-tab')selectTab(u,el.dataset.tab);
  if(action==='payroll-all')saveRange(u,payPeriod('all'));
  if(action==='payroll-apply'){
    const box=el.closest('.payroll-period-editor');
    const period=payPeriod(box.querySelector('#payroll-preset').value,box.querySelector('#payroll-from')?.value,box.querySelector('#payroll-to')?.value);
    if(!period){view.error='Укажите обе даты. Дата начала должна быть не позже даты окончания.';return true;}
    saveRange(u,period);
    selectTab(u,view.back||'accruals');
  }
  return true;
}
export function payrollChange(target,u){
  if(!['payroll-range','payroll-preset','payroll-from','payroll-to'].includes(target.id))return false;
  const view=payrollState(u);
  if(['payroll-from','payroll-to'].includes(target.id)){
    view.draft[target.id==='payroll-from'?'from':'to']=target.value;
    const editor=target.closest('.payroll-period-editor');
    const custom=payPeriod('custom',view.draft.from,view.draft.to);
    editor.querySelector('[data-range-preview]').textContent=custom?periodText(custom)+'. Обе даты включены.':'';
    if(custom){view.error='';editor.querySelector('[role=alert]')?.remove();}
    return false;
  }
  if(target.id==='payroll-range'&&target.value!=='custom'){
    saveRange(u,payPeriod(target.value));
  }else{
    if(target.id==='payroll-range')selectTab(u,'settings');
    const draft=view.draft?.from?view.draft:payPeriod('today');
    view.draft=target.value==='custom'?{...draft,preset:'custom'}:payPeriod(target.value);
    view.error='';
  }
  return true;
}
function periodText(period,short=false){
  if(!period.from)return 'всё время';
  const years=period.from.slice(0,4)!==period.to.slice(0,4)||period.from.slice(0,4)!==reportDay(new Date().toISOString()).slice(0,4);
  const label=day=>short?date(day,false,years):day.split('-').reverse().join('.');
  return label(period.from)+' – '+label(period.to);
}

const inPeriod=(period,day)=>period.preset==='all'||includesDay(period,day);
const amountSum=(items,key)=>items.reduce((sum,item)=>sum+item[key],0);
// A confirmed work item earns on completion. Its remaining balance becomes
// payable on issue. A late agreement moves either event forward, never back.
export function payrollForPeriod(s,period,query=''){
  const orders=new Map(s.orders.map(order=>[order.id,order]));
  const matches=searchText(query);
  const employees=new Map();
  function person(name){
    if(!employees.has(name))employees.set(name,{name,earned:0,due:0,waiting:0,issued:0,paid:0});
    return employees.get(name);
  }
  for(const name of s.settings?.employees||[])if(name&&matches(name))person(name);
  const rows=[],eligible=[],toCheck=[];
  let otherDue=0,undated=0;
  for(const row of payrollProjection(s).rows){
    if(!matches(row.employee))continue;
    const employee=person(row.employee),order=orders.get(row.orderId);
    if(row.stale||!row.completed){toCheck.push(row);continue;}
    const agreed=reportDay(row.updatedAt);
    const later=day=>day&&day<agreed?agreed:day;
    const earnedOn=later(reportDay(order.readyAt)||reportDay(row.issuedAt));
    const payableOn=row.eligible?later(reportDay(row.issuedAt)):'';
    const earned=inPeriod(period,earnedOn),issued=row.eligible&&inPeriod(period,payableOn);
    if(!earnedOn||row.eligible&&!payableOn)undated++;
    if(earned){
      employee.earned+=row.amountKopeks;
      if(row.status==='ready')employee.waiting+=row.amountKopeks;
    }
    if(issued){
      employee.issued+=row.amountKopeks;
      employee.due+=row.payableKopeks;
      if(row.payableKopeks>0)eligible.push(row);
    }else otherDue+=row.payableKopeks;
    if(earned||issued)rows.push({...row,earned,issued,earnedOn,payableOn});
  }
  const payments=(s.transactions||[]).filter(t=>t.kind==='salary'&&t.direction==='out'&&!t.legacy&&inPeriod(period,reportDay(t.at))&&matches(t.employee));
  for(const payment of payments)person(payment.employee).paid+=payment.amount;
  const people=[...employees.values()];
  const totals=Object.fromEntries(['earned','due','waiting','issued','paid'].map(key=>[key,amountSum(people,key)]));
  const pending=s.orders.filter(order=>!order.legacy&&!['cancelled','lost'].includes(order.status)&&!payrollLines(order).length&&matches(order.master));
  return {people,totals,rows,eligible,payments,orders,pending,toCheck,otherDue,undated};
}

function periodEditor(view){
  const draft=view.draft,custom=draft.preset==='custom';
  return `<section class="payroll-period-editor">
    <h2>Период начислений и выплат</h2>
    <div class="payroll-dates">
      ${field('Показывать',`<select id="payroll-preset" aria-label="Период">${options(periodOptions,draft.preset)}</select>`)}
      ${custom?`<label class="field"><span>С</span><input id="payroll-from" type="date" required value="${e(draft.from)}"></label>
         <label class="field"><span>По</span><input id="payroll-to" type="date" required value="${e(draft.to)}"></label>`:''}
      ${btn('payroll-apply','Применить','','primary')}
    </div>
    ${view.error?`<p role="alert" class="negative">${view.error}</p>`:''}
    <p class="payroll-note"><span data-range-preview>${custom?payPeriod('custom',draft.from,draft.to)?periodText(draft)+'. Обе даты включены.':'':draft.from?periodText(draft)+'.':''}</span> Даты по Москве. Выбор сохраняется для вашего профиля в этом браузере.</p>
    <dl>
      <dt>Начислено</dt><dd>Работа входит в расчёт, когда устройство готово и сумма согласована. Берём более позднюю дату.</dd>
      <dt>К выплате</dt><dd>Остаток по работам после выдачи устройства и согласования суммы. Вычитаем все учтённые выплаты по этим работам, в том числе за другие дни.</dd>
      <dt>Выплачено</dt><dd>В статистике выплаты попадают в период по дате кассовой операции.</dd>
    </dl>
  </section>`;
}
const moneyCell=amount=>`<td class="money${amount===0?' payroll-zero':''}">${rub(amount)}</td>`;
function employeeList(data,period){
  const {people,totals}=data;
  return `<div class="table-scroll payroll-employees"><div><table>
    <thead><tr><th scope="col">Сотрудник</th><th scope="col" class="money">Начислено</th><th scope="col" class="money">К выплате</th></tr></thead>
    <tbody>${people.length?people.map(p=>`<tr><td>${e(p.name)}</td>${moneyCell(p.earned)}
      <td class="money${p.due?'':' payroll-zero'}">${p.due?`<button type="button" class="report-link" data-action="payroll-pay" data-employee="${e(p.name)}" aria-label="Учесть выплату для ${e(p.name)}, ${rub(p.due)}">${rub(p.due)}</button>`:rub(0)}</td></tr>`).join(''):'<tr><td colspan="3">Сотрудники не найдены</td></tr>'}</tbody>
    <tfoot><tr><td>Итого к выплате за ${periodText(period,true)}</td>${moneyCell(totals.earned)}${moneyCell(totals.due)}</tr></tfoot>
  </table></div></div>`;
}
function workTable(rows){
  return `<div class="panel payroll-lines"><div class="table-scroll"><table>
    <thead><tr><th>Заказ / устройство</th><th>Сотрудник / работа</th><th>Основание</th><th class="money">Начислено</th><th class="money">Выплачено</th><th class="money">К выплате</th><th>Статус</th><th><span class="sr-only">Действие</span></th></tr></thead>
    <tbody>${rows.map(r=>`<tr>
      <td><strong>№${e(r.number)}</strong><div class="cell-sub">${e(r.device)}</div></td>
      <td>${e(r.employee)}<div class="cell-sub" title="${e(r.workName)}">${e(r.workName)}</div></td>
      <td>${r.method==='percent'?`${rub(r.baseKopeks)} × ${e(r.rate)}%`:`Ручная сумма<div class="cell-sub">Стоимость работы ${rub(r.baseKopeks)}</div>`}</td>
      <td class="money">${r.earned?rub(r.amountKopeks):'—'}${r.earned?`<div class="cell-sub">${r.earnedOn?date(r.earnedOn):'Без даты'}</div>`:''}</td>
      <td class="money">${rub(r.paidKopeks)}</td><td class="money payable">${r.issued?rub(r.payableKopeks):'—'}</td>
      <td>${r.stale?'<strong class="negative">Проверить после изменений</strong>':r.eligible?`Выдан<div class="cell-sub">${date(r.issuedAt,true)}</div>`:r.status==='ready'?'Ожидает выдачи':e(STATUS[r.status]?.label||r.status)}</td>
      <td>${btn('order-payroll','Работы',`data-id="${e(r.orderId)}" aria-label="Работы по заказу №${e(r.number)}"`,'sm action-link')}</td>
    </tr>`).join('')}</tbody></table></div></div>`;
}
function accruals(data,period,u){
  const {pending,rows,toCheck,otherDue,undated}=data;
  return employeeList(data,period)+`
    ${otherDue||undated&&period.preset!=='all'?`<div class="payroll-note">${otherDue?'За другие даты осталось выплатить '+rub(otherDue)+'. ':''}${undated?'Работы без даты видны за всё время. ':''}${btn('payroll-all','Показать за всё время','','sm action-link')}</div>`:''}
    ${rows.length?`<details class="payroll-detail"><summary>Работы за период · ${rows.length}</summary>
        <p class="payroll-note">Начисления по готовым работам, к выплате по выданным. В графе «Выплачено» учтены все выплаты по работе.</p>
        ${workTable(rows)}</details>`:''}
    ${!rows.length&&!toCheck.length&&!pending.length&&!otherDue&&!u.q?`<div class="payroll-note">За период нет начислений Remobile. Согласуйте работы в заказе. ${btn('nav','К заказам','data-page="orders"','sm action-link')}</div>`:''}
    ${toCheck.length?`<section class="payroll-review"><h2>${toCheck.some(r=>r.stale)?'Проверить начисления':'Работы в процессе'} · ${toCheck.length}</h2>${workTable(toCheck)}</section>`:''}
    ${pending.length?`<section class="panel spaced payroll-pending"><div class="panel-heading"><h2>На согласовании</h2><span class="small muted">${countLabel(pending.length,'заказ','заказа','заказов')} · за всё время</span></div>
      <div class="table-scroll"><table><thead><tr><th>Заказ</th><th>Устройство</th><th>Работа</th><th class="money">Стоимость работ</th><th><span class="sr-only">Действие</span></th></tr></thead>
      <tbody>${pending.map(o=>`<tr><td>№${e(o.number)}</td><td>${e(o.device)}</td><td>${e(o.workName||'Работа не заполнена')}</td><td class="money">${rub(workAmount(o))}</td><td>${btn('order-payroll','Согласовать',`data-id="${e(o.id)}"`,'sm action-link')}</td></tr>`).join('')}</tbody></table></div></section>`:''}`;
}

function statistics(data,period,u){
  const {payments,orders,people,totals}=data;
  const statsCells=p=>moneyCell(p.earned)+moneyCell(p.waiting)+moneyCell(p.issued)+moneyCell(p.paid);
  const matches=searchText(u.q);
  const archive=(u.ledger||[]).filter(t=>t.wage&&t.direction==='out'&&inPeriod(period,t.day)&&matches(t.recipient));
  return `<section class="payroll-statistics">
    <div class="table-scroll"><table><thead><tr><th>Сотрудник</th><th class="money">Начислено</th><th class="money">Ожидает выдачи</th><th class="money">По выданным</th><th class="money">Выплачено</th></tr></thead>
      <tbody>${[...people,{name:'Итого',...totals}].map(p=>`<tr><td>${e(p.name)}</td>${statsCells(p)}</tr>`).join('')}</tbody></table></div>
    <p class="payroll-note">Выплаты за период показаны по дате операции, даже если работа выполнена раньше.</p>
    <h2>Журнал выплат</h2>
    ${payments.length?`<div class="table-scroll"><table><thead><tr><th>Дата</th><th>Сотрудник</th><th>Работы / заказы</th><th>Касса</th><th class="money">Выплачено</th></tr></thead>
      <tbody>${payments.map(t=>`<tr><td>${date(t.at,true,true)}</td><td>${e(t.employee)}</td><td>${(t.payrollAllocations||[]).map(a=>{
        const order=orders.get(a.orderId),line=payrollLines(order).find(l=>l.id===a.lineId);
        return `№${e(order?.number||'—')} · ${e(line?.workName||'Работа')} — ${rub(a.amount)}`;
      }).join('<br>')}</td><td>${t.account==='cash'?'Наличные':'Счёт / карта'}</td>${moneyCell(t.amount)}</tr>`).join('')}</tbody></table></div>`:'<p class="payroll-note">За период выплат в Remobile нет.</p>'}
    ${archive.length?`<section class="panel spaced salary-archive"><div class="panel-heading"><h2>Выплаты из Лайвсклада · ${rub(amountSum(archive,'amount'))}</h2>
      ${btn('ledger-wages','Все выплаты за всё время','','sm action-link')}</div>
      <p class="ledger-note">По кассовым операциям. Эти выплаты уже проведены и не меняют начисления Remobile.</p>
      <div class="table-scroll"><table><thead><tr><th>Дата</th><th>Получатель или документ</th><th>Касса</th><th class="money">Выплачено</th></tr></thead>
      <tbody>${archive.map(t=>`<tr><td>${ledgerDate(t)}</td><td>${sourceLink(t,t.recipient||t.description)}</td><td>${e(accountLabel(t))}</td>${moneyCell(t.amount)}</tr>`).join('')}</tbody></table></div></section>`:ledgerStatus(u)||(u.ledger?.some(t=>t.wage&&t.direction==='out')?`<p class="payroll-note">В архиве за период нет подходящих выплат. ${btn('ledger-wages','Весь архив выплат','','sm action-link')}</p>`:'')}
  </section>`;
}
export function payrollView(s,u={}){
  const view=payrollState(u),period=payrollRange(u);
  const header=pageHeading('Зарплата','')+`<div class="payroll-tabs" role="group" aria-label="Раздел зарплаты">
    ${salaryTabs.map(([key,name])=>`<button type="button" id="payroll-tab-${key}" data-action="payroll-tab" data-tab="${key}" aria-pressed="${key===view.tab}">${name}</button>`).join('')}
  </div>`;
  if(view.tab==='settings')return `<div class="payroll-layout">${header}${periodEditor(view)}</div>`;
  const data=payrollForPeriod(s,period,u.q);
  const ranges=periodOptions.map(([key,label])=>[key,key===period.preset&&period.from?periodText(period):label]);
  return `<div class="payroll-layout">${header}
    <div class="table-toolbar payroll-filters">
      ${search(u.q||'','Поиск сотрудника')}
      <div class="payroll-range"><select id="payroll-range" aria-label="Период начислений и выплат">${options(ranges,period.preset)}</select></div>
      ${view.tab==='accruals'&&data.totals.due>0?btn('payroll-pay','Учесть выплату','','primary'):''}
    </div>
    ${view.localOnly?'<p role="status" class="payroll-note">Браузер запретил сохранение. Период действует только в этой вкладке.</p>':''}
    ${view.tab==='statistics'?statistics(data,period,u):accruals(data,period,u)}
  </div>`;
}
