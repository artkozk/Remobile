import {emptyState,executeCommand} from '../server/domain.mjs';
import {reportDay} from '../public/remobile/report-data.js';

export const previewStaff=[
  {username:'preview-admin',name:'Ольга Тестова',role:'admin'},
  {username:'preview-front',name:'Павел Примеров',role:'manager'},
  {username:'preview-tech',name:'Алексей Мастеров',role:'technician',scope:'own'},
];

// Mirrors visual-fixture.mjs, but generates linked documents and movements through
// the workshop engine. Never copy a database, stored login or file from a user.
export function previewData(now=Date.now()){
  let state=emptyState();
  const names=['Анна Иванова','Сергей','Валерий Кузнецов','Елена Викторовна','Дарья Фролова','Олег Антонов'];
  const devices=['iPhone 13 Pro Max','Samsung Galaxy S24','Xiaomi Redmi Note 13','Infinix Note 60','iPhone 13 Pro','Samsung Galaxy S25 Ultra 5G 512 ГБ'];
  const faults=['Разбит экран, не работает сенсор','Не заряжается','Не включается после попадания влаги','Замена аккумулятора'];
  const date=reportDay(new Date(now).toISOString());
  const day=offset=>new Date(Date.parse(date)+offset*86400000).toISOString().slice(0,10);
  // The newest intake is already overdue. Seed the whole numbered queue
  // in the previous Moscow shift, with four minutes per event step. Only
  // the retail sale (step zero) takes place at the actual preview start.
  const shiftEnd=Date.parse(day(-1)+'T18:00:00+03:00');
  const moment=step=>new Date(step?shiftEnd-step*4*60000:now).toISOString();
  const act=(type,payload,offset=0)=>{
    const result=executeCommand(state,{type,payload},'preview-front',moment(offset));
    state=result.state;
    return result.resultId;
  };
  state.settings.name='Remobile · Тестовая мастерская';
  state.settings.employees=[previewStaff[2].name,'Игорь Тестов'];
  for(let i=30;i>=1;i--){
    const model=i===1?devices[0]:devices[(i-1)%devices.length];
    const label=['Дисплей','Аккумулятор','Разъём зарядки','Задняя крышка','Основная камера'][(i-1)%5];
    act('stock.receive',{
      name:i===1?'Дисплей для iPhone 13 Pro Max в сборе с тачскрином':label+' для '+model,
      sku:'TEST-'+String(i).padStart(3,'0'),model,unitCost:i===1?375000:50000+i*5000,
      saleKopeks:i===1?440000:80000+i*5000,minStock:1,quantity:i===1?3:1+i%4,
      location:'Витрина '+(i%3+1),supplier:'Тестовая поставка',
    },100+i);
  }
  const screen=state.stock[0];
  state.nextPurchase=120;
  state.catalog=[
    {id:'training-battery',model:devices[3],sku:'LOCAL-BAT',name:'Аккумулятор для '+devices[3]},
    {id:'training-charging',model:devices[2],sku:'LOCAL-USB',name:'Разъём зарядки для '+devices[2]},
  ].map(item=>({...item,supplier:'Учебный прайс',source:'manual',priceScope:'Условная цена',price:95000,stock:1,updatedAt:moment(120)}));
  // Two file rows only. Neither offer is a warehouse lot or a live shop.
  const display={model:devices[0],serviceId:'display',source:'manual',supplier:'Учебный прайс дисплеев',
    priceScope:'Учебная цена',updatedAt:moment(120)};
  state.catalog.push(
    {...display,id:'training-display-available',sku:'TRAIN-13PM-S',name:'Дисплей iPhone 13 Pro Max Soft OLED с рамкой',price:510000,stock:2},
    {...display,id:'training-display-empty',sku:'TRAIN-13PM-H',name:'Дисплей iPhone 13 Pro Max Hard OLED без рамки',price:460000,stock:0},
  );
  const statuses=['approval','new','waiting','repair','ready','issued','cancelled','lost',
    'approval','new','repair','repair','ready','new','waiting','diagnostics',
    'approval','new','waiting','repair','approval','new','waiting','repair','new'];
  state.nextOrder=12561-statuses.length;
  for(let i=statuses.length-1;i>=0;i--){
    const status=statuses[i],offset=10+i*3;
    const order={
      customer:i===16?'Александра Константиновна Смирнова':names[i%names.length],
      phone:'+7 000 000-00-'+String(i).padStart(2,'0'),device:i===16?devices[5]:i===14?devices[3]:devices[i%devices.length],
      deviceType:'Смартфон',orderType:'Ремонт',serial:'DEMO-'+String(1000+i),
      fault:i===16?'После падения не включается экран. Проверить шлейфы и согласовать стоимость ремонта до начала работ.':faults[i%faults.length],
      color:i%2?'Чёрный':'Синий',kit:i%2?'Телефон без аксессуаров':'Телефон и кабель',
      appearance:i%2?'':'Потёртости на рамке',master:state.settings.employees[i%2],
      dueAt:i===0||i===16?day(-1):i%2?date:day(1),urgent:i===1||i===7||i===19,
      pricingMode:'included',repairTotalKopeks:i===0?650000:i===9?null:i===11?0:i===16?4567890:210000,
      deposit:i===0?150000:0,account:'cash',
    };
    const id=i===0?act('order.intakeWithPart',{order,selection:{
      source:'stock',partId:screen.id,serviceId:'display',repairTotalKopeks:650000,
    }},offset):act('order.create',order,offset);
    const current=state.orders[0];
    current.location='Мастерская';
    current.warranty='30 дней';
    // As in the visual fixture these are prior balances, not receipts of this shift.
    if(i===3||i===5)current.importedPaidKopeks=210000;
    if(i===10)current.importedPaidKopeks=240000;
    if(i===14||i===2){
      act('order.addPart',{orderId:id,source:'catalog',partId:state.catalog[i===14?0:1].id},offset);
      if(i===14)act('purchase.confirm',{purchaseId:state.purchases[0].id,reference:'УЧ-120',eta:day(1)},offset);
    }
    if(status==='issued'){
      act('order.status',{orderId:id,status:'ready'},offset-1);
      act('order.issue',{orderId:id,payments:[]},offset-2);
    }else if(status!=='new')act('order.status',{orderId:id,status},offset-1);
  }
  act('sale.create',{customer:names[1],cashKopeks:screen.saleKopeks,lines:[
    {kind:'stock',stockId:screen.id,quantity:1,unitPriceKopeks:screen.saleKopeks},
  ]});
  return state;
}
