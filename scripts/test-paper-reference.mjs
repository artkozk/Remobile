// Isolated Chromium and fictional forms. No workspace, printer or network.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {printMarkup,paperTerms} from '../public/remobile/print.js';

const css=await readFile(new URL('../public/remobile/print.css',import.meta.url),'utf8');
const output=process.env.PAPER_PROOF_DIR;
if(output)await mkdir(output,{recursive:true});
const at='2026-03-10T09:00:00Z';
const settings={name:'Remobile',city:'Липецк',address:'',phone:''};
const base={number:'T012345',id:'example',customer:'Учебный А. А.',device:'Телефон A54',phone:'+7 (000) 000-00-01',
  status:'issued',createdAt:at,issuedAt:at,appearance:'Царапины, потёртости',fault:'Повреждён экран',
  master:'Мастер В. В.',laborKopeks:200000,agreedKopeks:200000,workName:'Ремонт',workCode:'14',warranty:'1 месяц',
  parts:[],notes:[{text:'PRIVATE'}],unlockCode:'PRIVATE',advertisingSource:'PRIVATE'};
const portal={customerId:'63456789',portalOrigin:'https://example.test'};
// Pin the verified transcription independently of the current application
// text. Changing a word, punctuation mark or the blank fee must trigger review.
const reference={
  warranty:'54d9a04387a75cf43f03ccd1783155a040bc9dea2929aec3cf48956974e80232',
  intake:'2fe348baebb879aeb05f2357f223767b3e86e57ca4e90c8516a962fdaa11066f',
};
const markup=(o,kind)=>{
  const state={settings,orders:[o],transactions:[{orderId:o.id,kind:'payment',amount:200000,at,account:'cash'}]};
  const html=printMarkup(state,o,kind,'real',undefined,portal);
  assert.doesNotMatch(html,/PRIVATE|выгрузке|undefined|NaN/);
  assert.ok(html.includes('ID клиента для входа'));
  return html;
};
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server']});
try{
  const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',viewport:{width:703,height:1062}});
  await page.route('**/*',route=>route.abort());
  await page.emulateMedia({media:'print'});
  const render=async(name,html)=>{
    await page.setContent('<!doctype html><html lang="ru"><head><style>'+css+'</style></head>'+
      '<body><main>PRIVATE</main><div id="print-area">'+html+'</div></body></html>');
    const overflow=await page.locator('#print-area, article, table, td, th, p, .signatures, .receipt-terms, .receipt-head').evaluateAll(elements=>
      elements.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName));
    assert.deepEqual(overflow,[],name);
    assert.equal(await page.locator('main').isVisible(),false);
    const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:false,
      ...(output?{path:join(output,name+'.pdf')}:{})});
    return (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
  };
  for(const kind of ['intake','warranty']){
    assert.equal(await render(kind,markup(base,kind)),1);
    const stamp=await page.locator('h2').innerText();
    assert.equal(stamp,(kind==='intake'?'Квитанция':'Гарантийный талон')+' № T012345 от 10.03.2026');
    const text=await page.innerText('.receipt-terms');
    assert.equal(text.match(/^\d\./gm).length,6);
    assert.equal(text,paperTerms[kind]);
    assert.equal(createHash('sha256').update(text).digest('hex'),reference[kind]);
    const stored={settings:{...settings,name:'Сохранённый сервис',intakeTerms:'Старый текст квитанции',warrantyTerms:'Старый текст талона'},transactions:[],order:base};
    const replay=markup({...base,documents:{intake:stored,issue:stored}},kind);
    assert.ok(replay.includes(stored.settings[kind+'Terms']));
    assert.ok(replay.includes(stored.settings.name));
    assert.ok(!replay.includes(paperTerms[kind]));
    assert.equal(await page.innerText('.signatures small'),'с условием гарантии ознакомлен и согласен');
    assert.match(await page.innerText('.receipt-contacts'),/Remobile - Проспект победы[\s\S]*г\. Липецк проспект Победы, 106А/);
    assert.equal(await page.locator('.signatures + .receipt-cabinet').count(),1);
    assert.equal(await page.locator('.receipt-cabinet').evaluate(el=>getComputedStyle(el).borderTopStyle),'dashed');
    assert.match((await page.innerText('.receipt')).replace(/\s/g,''),/Марка\/модель:ТелефонA54\(\)/);
    const sizes=await page.locator('.receipt').evaluate(box=>{
      const {width,height}=box.getBoundingClientRect();
      const logo=box.querySelector('.receipt-logo').getBoundingClientRect();
      const name=box.querySelector('.receipt-contacts p');
      return {ratio:logo.width/width,aspect:height/width,
        label:getComputedStyle(name.firstElementChild).fontWeight,value:getComputedStyle(name.lastElementChild).fontWeight};
    });
    assert.ok(sizes.ratio>.27&&sizes.ratio<.29&&sizes.aspect<.82,JSON.stringify(sizes));
    assert.deepEqual([sizes.label,sizes.value],['700','400']);
    if(kind==='warranty'){
      assert.deepEqual(await page.locator('thead th').allTextContents(),
        ['№','Код','Наименование товаров и услуг','Гар-тия','Кол-во','Цена','Сумма']);
      const widths=await page.locator('thead th').evaluateAll(cols=>cols.map(c=>c.clientWidth));
      assert.ok(widths[2]>=410&&widths[2]>6*widths[1]&&widths[5]>=54,JSON.stringify(widths));
      const wrapped=await page.locator('thead th').evaluateAll(cols=>cols.filter(cell=>{
        const range=document.createRange();range.selectNodeContents(cell);
        return range.getClientRects().length!==1;
      }).map(cell=>cell.textContent));
      assert.deepEqual(wrapped,[]);
      const amounts=await page.locator('tbody tr:first-child td').allTextContents();
      assert.deepEqual(amounts.slice(0,5),['1','14','Ремонт','1 месяц','1 шт.']);
    }else{
      assert.ok(await page.locator('svg.receipt-barcode').isVisible());
      assert.equal(await page.locator('.receipt-client p').count(),2);
      assert.deepEqual(await page.locator('.receipt-intake-details b').allTextContents(),
        ['Марка/модель:','Комплектация:','Внешний вид:','Причина ремонта со слов заказчика:',
          'Предоплата:','Ориентировочная стоимость ремонта:','Ориентировочная дата готовности:','Примечание:']);
      assert.match(await page.innerText('.receipt-intake-details'),/Марка\/модель: Телефон A54/);
      assert.match(text,/наличий следов/);
      assert.match(text,/___ руб в сутки/);
      assert.match((await page.innerText('.receipt-intake-details')).replace(/\s/g,''),/Предоплата:2000,00Ориентировочнаястоимостьремонта:2000,00/);
    }
  }
  assert.equal(await render('unpriced',markup({...base,priceConfirmed:false},'intake')),1);
  assert.equal(await page.locator('.receipt-screen-hint').isVisible(),false);
  // The missing advance and period in an imported order must stay unknown.
  const legacy={...base,legacy:true,workName:'Стоимость по архиву',warranty:'',workCode:'',paidKopeks:200000};
  assert.equal(await render('legacy',markup(legacy,'warranty')+markup(legacy,'intake')),2);
  assert.doesNotMatch(await page.innerText('#print-area'),/1 месяц|Стоимость по архиву/);
  assert.match((await page.innerText('.receipt-intake-details')).replace(/\s/g,''),/Предоплата:Ориентировочнаястоимостьремонта:Ориентировочнаядатаготовности:/);
  const large={...base,customer:'Я'.repeat(150),master:'Я'.repeat(90),serial:'Я'.repeat(80),kit:'Я'.repeat(300),
    appearance:'Я'.repeat(400),fault:'Я'.repeat(420),comment:'Я'.repeat(1000),workCode:'Я'.repeat(70),warranty:'Я'.repeat(120),
    workName:'Я'.repeat(150),laborKopeks:9876543210,agreedKopeks:9876543210};
  assert.ok(await render('long',markup(large,'intake')+markup(large,'package'))>=4);
  const priceLines=await page.locator('tbody:not(.receipt-totals) td:nth-last-child(-n+2)').evaluateAll(cells=>
    cells.map(cell=>{const r=document.createRange();r.selectNodeContents(cell);return r.getClientRects().length;}));
  assert.deepEqual(priceLines,Array(6).fill(1));
  const many={...base,laborKopeks:850000,agreedKopeks:850000,workName:'',
    workLines:Array.from({length:85},(_,i)=>({name:'Работа '+(i+1)+' '+('Я'.repeat(76)),price:10000,quantity:1}))};
  assert.ok(await render('many',markup(many,'warranty'))>1);
  assert.equal(await page.locator('tbody:not(.receipt-totals) tr').count(),85);
  console.log('Paper originals, table and logo ratios, six clauses each, missing legacy values, large prices and 85 lines verified.');
}finally{await browser.close();}
