// Shared by the settings panel, customer list and the self-hosted CSV handlers.
export const chunkSize=768*1024;
export const maxBytes=32*1024*1024;
export const maxRows=30000;

export const transfers={
  clients:{
    label:'Клиенты',required:['name'],
    help:'Укажите имя и телефон или внешний ID. Можно загрузить контакты без заказов.',
    fields:{externalId:'Внешний ID',name:'Имя',phone:'Телефон'},
  },
  stock:{
    label:'Склад',required:['sku','name','quantity','unitCost','saleKopeks'],
    help:'Укажите артикул, название, количество, закупку и цену продажи в рублях. Будут добавлены новые позиции без оплаты поставщику. Резервы не переносятся.',
    fields:{externalId:'Внешний ID',sku:'Артикул',name:'Название',model:'Модели',supplier:'Поставщик',category:'Категория',quantity:'Количество',unitCost:'Закупка, ₽',saleKopeks:'Продажа, ₽',retailKopeks:'Розница, ₽',location:'Расположение',minStock:'Минимум'},
  },
  orders:{
    label:'Заказы',required:['number','customer','createdAt','total'],
    help:'Укажите номер, клиента, дату приёма и сумму в рублях. Пока цена неизвестна, укажите «Не согласована» вместо суммы. Для выданного заказа укажите «Оплачено, ₽» или 0, если оплаты не было. Переносятся основные поля и суммы. Работы, запчасти, резервы, коды доступа и проводки в кассе не переносятся. Для полного восстановления используйте резервную копию.',
    fields:{externalId:'Внешний ID',number:'Номер',location:'Филиал',customer:'Клиент',phone:'Телефон',createdAt:'Дата приёма',status:'Статус',total:'Сумма, ₽',paid:'Оплачено, ₽',refundedAfterIssue:'Возвращено после выдачи, ₽',issuedAt:'Дата выдачи',cancelledAt:'Дата отмены',dueAt:'Срок',master:'Мастер',device:'Устройство',serial:'Серийный номер',fault:'Неисправность',condition:'Состояние',urgent:'Срочный',brand:'Марка',deviceModel:'Модель',deviceType:'Тип устройства',orderType:'Тип заказа',color:'Цвет',kit:'Комплектация',appearance:'Внешний вид',comment:'Комментарий',advertisingSource:'Источник рекламы'},
  },
  catalog:{
    label:'Прайсы поставщиков',required:['supplier','sku','name','price','stock'],
    help:'Укажите поставщика, артикул, название, цену в рублях и точный остаток. Здесь только загруженные прайсы. Предложения с сайтов проверяются отдельно.',
    fields:{supplier:'Поставщик',sku:'Артикул',name:'Название',model:'Модель',quality:'Качество',price:'Цена, ₽',stock:'Остаток',updated_at:'Дата прайса',price_scope:'Ценовая группа'},
  },
};

export function phoneKey(value){
  const digits=String(value||'').replace(/\D/g,'');
  if(digits.length===11&&digits.startsWith('8'))return '7'+digits.slice(1);
  if(digits.length===10)return '7'+digits;
  return digits.length>=7?digits:'';
}

export function groupedClients(state){
  const contacts=new Map();
  for(const order of state.orders){
    const phone=phoneKey(order.phone);
    const key=phone||'order:'+(order.externalId||order.id);
    if(!contacts.has(key))contacts.set(key,{key,name:order.customer,phone:order.phone,orders:[]});
    contacts.get(key).orders.push(order);
  }
  for(const client of state.clients||[]){
    const orderKey=client.externalId?.startsWith('order:')&&contacts.has(client.externalId)?client.externalId:'';
    const key=phoneKey(client.phone)||orderKey||'client:'+client.id;
    const existing=contacts.get(key);
    if(existing)existing.externalId=client.externalId;
    else contacts.set(key,{...client,key,orders:[]});
  }
  return [...contacts.values()];
}
