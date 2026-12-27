import {forbidden,nameKey,privileged} from './staff.mjs';

const technicianPages=['orders','stock','parts'];
const managerPages=[...technicianPages,'sales','clients','purchases'];
const adminPages=[...managerPages,'finance','payroll','overview','reports','archive','settings','staff','transfer'];
const technicianCommands=new Set([
  'order.note','order.status','order.workSave','order.workRemove','order.addPart','order.removePart','order.reserveRestoredPart',
]);
const managerCommands=new Set([...technicianCommands,
  'order.create','order.intakeWithPart','order.edit','order.editWithPart','order.receivePart','order.receiveSelectedPart',
  'order.reopen','order.issue','order.refund','order.returnUnrepaired','order.payment',
  'purchase.confirm','purchase.receive','stock.receive','stock.writeoff','sale.create','sale.refund',
]);

export function userSession(user,staff){
  const permissions=privileged(user)?adminPages:user.role==='manager'?managerPages:technicianPages;
  const masters=user.scope==='own'?[user.name]:staff.masters();
  return {...user,permissions,masters};
}
export function checkRoute(user,path){
  if(['/api/suppliers/smart48/status','/api/staff/invitations'].includes(path)&&user.role!=='owner')forbidden();
  if(privileged(user)||!path.startsWith('/api/'))return;
  if(['/api/session','/api/workspace','/api/pricing','/api/suppliers'].includes(path))return;
  if(user.role==='manager'&&path==='/api/procurement')return;
  forbidden();
}
export function checkCommand(user,command){
  if(privileged(user))return;
  const {type,payload}=command||{};
  if(user.role==='manager'){
    if(!managerCommands.has(type)||type==='stock.receive'&&payload?.payNow)forbidden();
    return;
  }
  if(!technicianCommands.has(type)||typeof payload?.orderId!=='string')forbidden();
  if(type==='order.status'&&!['new','diagnostics','approval','waiting','repair','ready'].includes(payload.status))forbidden();
}

const visibleOrder=(user,order)=>user.scope==='all'||nameKey(order.master)===nameKey(user.name);
export function checkOrder(user,command,state){
  if(user.role!=='technician')return;
  const order=state.orders.find(row=>row.id===command.payload.orderId);
  if(!order||!visibleOrder(user,order))forbidden();
}

function assignable(settings,session){
  const manual=settings.employees||[];
  const byKey=new Map([...manual,...session.masters].map(name=>[nameKey(name),name]));
  if(session.role==='technician')return {employees:session.scope==='own'?[session.name]:[...byKey.values()],defaultLabor:settings.defaultLabor};
  return {...settings,manualEmployees:manual,employees:[...byKey.values()]};
}

const repairFields=('id number status master serviceId device deviceType deviceModel serial brand kit appearance fault condition color comment orderType '+
  'createdAt dueAt updatedAt readyAt issuedAt urgent location parts notes workName workLines workCode priceConfirmed warranty '+
  'laborKopeks agreedKopeks pricingMode legacy importSource paidKopeks importedPaidKopeks refundedAfterIssue').split(' ');
const subset=(object,keys)=>Object.fromEntries(keys.filter(key=>Object.hasOwn(object,key)).map(key=>[key,object[key]]));
function repairOrder(order){
  const repair=subset(order,repairFields);
  // A technician can quote a part and see its reservation. Vendor order
  // identifiers, links to the procurement queue and source imports stay private.
  repair.parts=(order.parts||[]).map(line=>subset(line,[
    'id','name','sku','quantity','unitCost','saleKopeks','stockId','status','supplier','warranty','serviceId',
  ]));
  return repair;
}
function managerOrder(order){
  const {payroll,sourceFields,...operational}=order;
  operational.parts=(operational.parts||[]).map(({sourceFields,credentialScope,...part})=>part);
  return operational;
}

function restrictedState(state,session){
  const technician=session.role==='technician';
  const allowed=state.orders.filter(order=>visibleOrder(session,order));
  const orderIds=new Set(allowed.map(order=>order.id));
  const orders=allowed.map(order=>technician?repairOrder(order):managerOrder(order));
  const transactions=[];
  for(const row of state.transactions){
    if(['payment','refund'].includes(row.kind)&&orderIds.has(row.orderId)){
      transactions.push(technician?subset(row,['id','kind','amount','orderId']):row);
    }else if(!technician&&(['sale','sale_refund'].includes(row.kind)||row.kind==='purchase'&&row.purchaseId)){
      // The purchase list needs the paid amount, not the outgoing cash journal.
      transactions.push(row.kind==='purchase'?subset(row,['id','purchaseId','kind','amount']):row);
    }
  }
  // available() subtracts visible reservations in the client. Remove invisible
  // reservations from the supplied quantity without disclosing other orders.
  const hiddenReserves=new Map();
  if(session.scope==='own')for(const order of state.orders){
    if(orderIds.has(order.id))continue;
    for(const line of order.parts||[])if(line.status==='reserved'){
      hiddenReserves.set(line.stockId,(hiddenReserves.get(line.stockId)||0)+line.quantity);
    }
  }
  const stock=state.stock.map(({sourceFields,...item})=>{
    if(hiddenReserves.has(item.id))item.quantity=Math.max(0,item.quantity-hiddenReserves.get(item.id));
    return item;
  });
  const activity=state.activity.filter(event=>orderIds.has(event.entityId)&&event.message!=='Согласованы работы и начисления сотрудникам');
  return {
    version:state.version,orders,stock,transactions,activity,settings:assignable(state.settings,session),
    catalog:(state.catalog||[]).map(({sourceFields,credentialScope,...offer})=>offer),deletedOrders:[],purchases:technician?[]:state.purchases,
    movements:technician?[]:state.movements,sales:technician?[]:state.sales||[],clients:technician?[]:state.clients||[],
    ...(!technician?subset(state,['nextOrder','nextSale','nextPurchase']):{}),
  };
}

// A restricted response is always derived from a complete workspace. Compact
// deltas alone cannot prove ownership of every referenced row or reservation.
export function workspaceResponse(data,session,history=false){
  if(data.state)delete data.state.requestResults;
  if(!privileged(session)){
    if(!data.state||data.changes)forbidden();
    data.state=restrictedState(data.state,session);
  }else if(data.state){
    data.state.settings=assignable(data.state.settings,session);
  }else if(data.changes?.values.settings){
    data.changes.values.settings=assignable(data.changes.values.settings,session);
  }
  if(history)return {revision:data.revision,orders:data.state.orders,legacyCounts:data.state.legacyCounts,session};
  return {...data,session};
}
