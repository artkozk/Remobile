// Production commands, in-memory state, synthetic data and a print-only browser.
// No listener, application database, network requests or files sent to a printer.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {saleReceipt} from '../public/remobile/sales-ui.js';

let state=emptyState();
const profile={name:'Мастерская & тест',city:'Город',address:'Примерная, 1',phone:'000-00-00'};
Object.assign(state.settings,profile,{warrantyText:'INTERNAL_TERMS'});
const apply=(type,payload,at='2026-12-31T21:05:00Z')=>{
  const result=executeCommand(state,{type,payload},'INTERNAL_ACTOR',at);
  state=result.state;
  return result.resultId;
};
const sale=()=>state.sales[0];
function markup(){
  const before=structuredClone(state);
  const html=saleReceipt(state,sale(),'real');
  assert.deepEqual(state,before);
  assert.doesNotMatch(html,/INTERNAL_|<script|receipt-cabinet|Новый адрес|543210/);
  return html;
}

const stockId=apply('stock.receive',{name:'Стекло',sku:'TEST',quantity:3,unitCost:543210});
apply('sale.create',{customer:'Другой покупатель',cashKopeks:1234,
  lines:[{kind:'service',name:'Другая услуга',quantity:1,unitPriceKopeks:1234}]});
const saleId=apply('sale.create',{
  customer:'Покупатель <script>',cashKopeks:19377,bankKopeks:11625,discountKopeks:1000,
  lines:[{kind:'stock',stockId,quantity:3,unitPriceKopeks:10001},
    {kind:'service',name:'Установка',quantity:1,unitPriceKopeks:1999}],
});
assert.deepEqual(sale().receiptSettings,profile);
state.settings.address='Новый адрес';
const initial=markup();
assert.match(initial,/Мастерская &amp; тест<br>Город, Примерная, 1<br>000-00-00/);
assert.match(initial,/Товарный документ П-2 от 01\.01\.2027/);
assert.match(initial,/Покупатель &lt;script&gt;/);
assert.doesNotMatch(initial,/Другой покупатель|12,34|Возвращено|sale-returns|УЧЕБНЫЙ/);
assert.match(initial,/До скидки 320,02 ₽ · Скидка 10,00 ₽/);
assert.match(initial,/Итого при продаже 310,02 ₽/);
assert.match(initial,/Оплата · Наличные 193,77 ₽/);
assert.match(initial,/Оплата · Счёт \/ карта 116,25 ₽/);
const line=index=>({lineId:sale().lines[index].id,quantity:1,restock:false});
const refund=(account,amount,lines,at)=>apply('sale.refund',{saleId,lines,account,
  expectedAmountKopeks:amount,reason:'INTERNAL_REASON'},at);
refund('cash',9688,[line(0)],'2027-01-02T08:00:00Z');
const partial=markup();
assert.match(partial,/Возвращено покупателю 96,88 ₽/);
assert.match(partial,/Итого с учётом возвратов 213,14 ₽/);
refund('cash',9689,[line(0)],'2027-01-03T08:00:00Z');
assert.match(markup(),/Итого с учётом возвратов 116,25 ₽/);
refund('bank',11625,[line(0),line(1)],'2027-01-04T08:00:00Z');
const full=markup();
assert.match(full,/Возвращено покупателю 310,02 ₽/);
assert.match(full,/Итого с учётом возвратов 0,00 ₽/);
assert.match(full,/Итого при продаже 310,02 ₽/);
assert.equal((full.match(/Оплата · /g)||[]).length,2);
assert.match(full,/Не является фискальным чеком/);
const legacy=saleReceipt(state,{number:'001',lines:[{name:'Пример',quantity:2,netKopeks:1500}],
  discountKopeks:0,totalKopeks:1500},'demo');
assert.match(legacy,/Новый адрес/);
assert.match(legacy,/Реквизиты сервиса на дату печати/);
assert.match(legacy,/Способ оплаты не указан/);
assert.match(legacy,/УЧЕБНЫЙ ДОКУМЕНТ/);
assert.doesNotMatch(legacy,/NaN|undefined|Invalid Date|Наличные|Счёт \/ карта|от 0/);

const css=await readFile(new URL('../public/remobile/print.css',import.meta.url),'utf8');
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',viewport:{width:703,height:1031}});
  await page.route('**/*',route=>route.abort());
  await page.emulateMedia({media:'print'});
  const render=async html=>{
    await page.setContent('<!doctype html><html lang="ru"><head><style>'+css+'</style></head>'+
      '<body><div id="print-area">'+html+'</div></body></html>');
    const overflow=await page.locator('#print-area, article, table, td, th, p').evaluateAll(elements=>
      elements.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.tagName));
    assert.deepEqual(overflow,[]);
    const pdf=await page.pdf({format:'A4',preferCSSPageSize:true});
    return (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
  };
  const rows=table=>page.locator(table+' tbody tr').evaluateAll(items=>items.map(row=>
    Array.from(row.cells,cell=>cell.textContent.trim())));
  assert.equal(await render(full),1);
  const widths=await page.locator('.sale-lines th').evaluateAll(cols=>cols.map(cell=>cell.clientWidth));
  assert.ok(widths[0]>2*widths[1]&&widths.slice(2).every(width=>width>=80),JSON.stringify(widths));
  assert.deepEqual(await rows('.sale-lines'),[
    ['Стекло','3','100,01','300,03','9,37','290,66'],
    ['Установка','1','19,99','19,99','0,63','19,36'],
  ]);
  assert.deepEqual(await rows('.sale-returns'),[
    ['02.01.2027','Наличные','Стекло','1','96,88'],
    ['03.01.2027','Наличные','Стекло','1','96,89'],
    ['04.01.2027','Счёт / карта','Стекло','1','96,89'],
    ['04.01.2027','Счёт / карта','Установка','1','19,36'],
  ]);
  if(process.env.REMOBILE_SALE_PDF){
    const example={...sale(),customer:'Анна Примерова',receiptSettings:{
      name:'Remobile',city:'Тестовый город',address:'ул. Примерная, 1',phone:'000-00-00',
    }};
    assert.equal(await render(saleReceipt(state,example,'demo')),1);
    await page.pdf({path:process.env.REMOBILE_SALE_PDF,format:'A4',preferCSSPageSize:true});
  }
  assert.equal(await render(legacy),1);
  assert.deepEqual(await rows('.sale-lines'),[['Пример','2','—','—','—','15,00']]);
  apply('sale.create',{customer:'Ю'.repeat(120),cashKopeks:300000,
    lines:Array.from({length:30},(_,i)=>({kind:'service',name:i+' '+('Я'.repeat(295)),quantity:1,unitPriceKopeks:10000}))});
  assert.ok(await render(saleReceipt(state,sale(),'real'))>1);
  assert.equal((await rows('.sale-lines')).length,30);
}finally{
  await browser.close();
}
console.log('Sale print OK. Mixed payment, kopeks, three partial returns, full refund, saved contacts, legacy data and A4 layout.');
