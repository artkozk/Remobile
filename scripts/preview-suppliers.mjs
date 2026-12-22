// Standalone preview only. Generate both supplier responses locally, including
// the second request at save. No network implementation or real credentials.
const smart=[
  [94001,'Дисплей Samsung Galaxy A34 оригинал Service Pack в рамке (чёрный)',6500],
  [94002,'Стекло дисплея Samsung Galaxy A34 с OCA',340],
  [94003,'Задняя крышка Samsung Galaxy A34',580],
  [94004,'Стекло дисплея Samsung Galaxy S26 с OCA',400],
  [94005,'Дисплей Samsung Galaxy A56 оригинал',8300],
  [94007,'Дисплей для iPhone 13 Pro Max оригинал Service Pack в сборе с тачскрином (чёрный)',16400],
  [94006,'Стекло дисплея Samsung Galaxy A56 с OCA',310],
];
const liberty=[
  [94011,'Дисплей Samsung Galaxy A34 аналог Incell в рамке (чёрный)',2400],
  [94012,'Защитное стекло Samsung Galaxy A34',80],
  [94013,'Дисплей Samsung Galaxy A34 аналог OLED без рамки',3200],
  [94015,'Дисплей для iPhone 13 Pro Max аналог Soft OLED в сборе с тачскрином (чёрный)',4900],
  [94014,'Дисплей Samsung Galaxy S26 оригинал',11000],
];
const html=content=>new Response(content,{headers:{'content-type':'text/html'}});
export const previewPartId=id=>/^public_(?:smart48_9400[1-7]|liberti_9401[1-5])$/.test(id);
export async function syntheticCatalog(address){
  const url=new URL(address);
  if(url.origin==='https://smart-48.ru'&&url.pathname==='/index.php'&&url.searchParams.get('route')==='product/search'){
    return html(smart.map(([id,name,price])=>`<div id="prod${id}_wrap" class="product-layout"><h4 class="product-name">${name}</h4>
      <div class="product_model">Код: EXAMPLE-${id}</div><div class="product_sku">Артикул: TEST-${id}</div>
      <p class="regular-price">${price} ₽</p><p class="text-available">В наличии</p></div>`).join('')+
      'Показано с 1 по 7 из 7 (всего 1 страниц)');
  }
  if(url.origin==='https://liberti.ru'&&url.pathname==='/search/'){
    return html('<div class="store-manager-confirm-popup__text">Ваш город — Липецк</div>'+
      liberty.map(([id,name,price])=>`<div class="product-list-item" data-id="${id}">
        <a class="product-list-item__name-link" href="/product/${id}/">${name}</a>
        <div class="product-list-item__props">Совместимость: ${name.match(/Samsung Galaxy [AS]\d+|iPhone 13 Pro Max/)[0]}; Цвет: Чёрный</div>
        <div class="product-list-item__article">Артикул: TEST-${id}</div>
        <div class="product-list-item__price"><div class="product-list-item__price-name">Розничная цена</div>
        <div class="product-list-item__price-value">${price} ₽</div></div>
        <div class="product-list-item__availability">В наличии 4 шт.</div></div>`).join(''));
  }
  throw Error('Внешняя сеть отключена в тестовой версии.');
}
