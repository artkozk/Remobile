import {workAmount} from '../public/remobile/shared.js';
export class PayrollError extends Error {constructor(message){super(message);this.name='PayrollError';this.code='validation';}}
const fail=message=>{throw new PayrollError(message);};
const money=(value,label)=>{const n=Number(value);if(value===null||value===undefined||typeof value==='string'&&!value.trim()||!Number.isSafeInteger(n)||n<0||n>10000000000)fail(`Проверьте сумму «${label}».`);return n;};
const text=(value,label,max)=>{if(typeof value!=='string'||!value.trim()||value.length>max)fail(`Проверьте поле «${label}».`);return value.trim();};

// Single-allocation records from the first release retain a deterministic line ID.
export function payrollLines(order){const p=order?.payroll;if(!p)return [];if(p.version===2&&Array.isArray(p.lines))return p.lines;if(p.employee)return [{...p,id:p.id||'payline_single_'+order.id}];return [];}
export function payrollPaid(transactions,orderId,lineId){return (transactions||[]).filter(t=>t.kind==='salary'&&t.direction==='out'&&!t.legacy).flatMap(t=>t.payrollAllocations||[]).filter(a=>a.orderId===orderId&&a.lineId===lineId).reduce((n,a)=>n+(Number.isSafeInteger(a.amount)&&a.amount>0?a.amount:0),0);}

// Returns an explicit agreement; neither employee rates nor old balances are inferred.
export function applyPayroll(order,payload,now=new Date().toISOString(),transactions=[]){
  if(!order||order.legacy)fail('В исторической выгрузке нет подтверждённых правил зарплаты. Начисление недоступно.');
  if(['cancelled','lost'].includes(order.status))fail('Заказ без ремонта не участвует в начислении.');
  if(order.priceConfirmed===false)fail('Сначала согласуйте общую стоимость ремонта.');
  if(!payload||typeof payload!=='object'||Array.isArray(payload))fail('Некорректное начисление.');
  const currentBase=workAmount(order);if(!Number.isSafeInteger(currentBase)||currentBase<0)fail('Проверьте стоимость работы в заказе.');
  const expectedBase=money(payload.workTotalKopeks??payload.baseKopeks,'стоимость всех работ');
  if(expectedBase!==currentBase)fail('Стоимость работы изменилась. Обновите заказ и согласуйте начисления заново.');
  const old=payrollLines(order),input=Array.isArray(payload.lines)?payload.lines:[payload];
  if(input.length>30)fail('В заказе можно согласовать до 30 строк начислений.');
  const seen=new Set();
  const lines=input.map(raw=>{
    if(!raw||typeof raw!=='object'||Array.isArray(raw))fail('Проверьте строку начисления.');
    const employee=text(raw.employee,'сотрудник',100),workName=text(raw.workName,'работа',500);if(employee==='Не назначен')fail('Выберите сотрудника для начисления.');
    let lineId=raw.id||(!Array.isArray(payload.lines)&&old.length===1?old[0].id:'');
    if(lineId){if(typeof lineId!=='string'||!old.some(l=>l.id===lineId))fail('Строка начисления не найдена. Обновите заказ.');}else lineId='payline_'+crypto.randomUUID();
    if(seen.has(lineId))fail('Строка начисления повторяется.');seen.add(lineId);
    const baseKopeks=money(raw.baseKopeks,'основание по работе');if(!['percent','manual'].includes(raw.method))fail('Выберите процент или ручную сумму начисления.');
    let rate=null,amountKopeks;
    if(raw.method==='percent'){
      if(raw.rate===null||raw.rate===undefined||typeof raw.rate==='string'&&!raw.rate.trim())fail('Укажите ставку для этой работы.');rate=Number(raw.rate);
      if(!Number.isFinite(rate)||rate<0||rate>100||Math.abs(Math.round(rate*100)-rate*100)>0.0000001)fail('Ставка должна быть от 0 до 100%, не более двух знаков после запятой.');amountKopeks=Math.round(baseKopeks*rate/100);
    }else amountKopeks=money(raw.amountKopeks,'ручное начисление');
    const line={id:lineId,employee,workName,method:raw.method,rate,baseKopeks,amountKopeks,updatedAt:now},previous=old.find(l=>l.id===lineId);
    if(previous&&payrollPaid(transactions,order.id,lineId)>0){if(['employee','workName','method','rate','baseKopeks','amountKopeks'].some(k=>(previous[k]??null)!==(line[k]??null)))fail('По этой строке уже учтена выплата. Менять её основание, сотрудника или сумму нельзя.');line.updatedAt=previous.updatedAt;}
    return line;
  });
  if(lines.reduce((n,l)=>n+l.baseKopeks,0)>currentBase)fail('Сумма оснований по строкам превышает стоимость всех работ. Разделите стоимость между работами и сотрудниками.');
  for(const previous of old)if(!seen.has(previous.id)&&payrollPaid(transactions,order.id,previous.id)>0)fail('Удалить уже оплаченную строку нельзя. Выплата должна остаться связанной с работой.');
  return {version:2,lines,workTotalKopeks:currentBase,sourceWorkName:order.workName||'',updatedAt:now};
}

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

export function preparePayrollPayment(state,payload){
  const employee=text(payload?.employee,'сотрудник',100),requested=payload?.allocations;
  if(!Array.isArray(requested)||!requested.length||requested.length>80)fail('Выберите от 1 до 80 строк для выплаты.');
  const rows=payrollProjection(state).rows,seen=new Set(),payrollAllocations=[];
  for(const allocation of requested){
    const {orderId,lineId}=allocation||{},key=String(orderId)+'\0'+String(lineId);if(seen.has(key))fail('Строка выплаты повторяется.');seen.add(key);
    const row=rows.find(r=>r.orderId===orderId&&r.lineId===lineId);if(!row||row.employee!==employee)fail('Строка начисления не принадлежит выбранному сотруднику или отсутствует.');
    if(!row.eligible)fail(row.stale?'После изменения ремонта сначала пересогласуйте начисление.':'Выплата доступна только по выданным заказам.');
    const amount=money(allocation.amount,'выплата по работе');if(amount<=0||amount>row.remainingKopeks)fail('Выплата превышает остаток по работе или равна нулю.');
    payrollAllocations.push({orderId,lineId,employee,amount});
  }
  const amount=payrollAllocations.reduce((n,a)=>n+a.amount,0);if(payload.amount!==undefined&&money(payload.amount,'итог выплаты')!==amount)fail('Итог выплаты не совпадает с выбранными строками.');
  return {employee,payrollAllocations,amount};
}
