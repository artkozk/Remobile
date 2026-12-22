// All requests, including the actual UI and product dictionaries, are fulfilled
// from this checkout. Only synthetic workshop data enters the test context.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {emptyState,executeCommand} from '../server/domain.mjs';
import {userSession,workspaceResponse} from '../server/self-host/access.mjs';
import {canonicalDevice,keyboardVariants,deviceSearchVariants,matchesSamsungVariant} from '../public/remobile/device-model.js';
import {adaptiveMatch} from '../public/remobile/adaptive-search.js';
import {identifyDevice,suggestDevices,deviceInputValues} from '../public/remobile/device-suggestions.js';
import {findModelCodes,loadModelCodes,modelVocabulary} from '../public/remobile/model-codes.js';

const brands=value=>suggestDevices(value,null,{kind:'brand'});
assert.deepEqual(brands('smsun'),['Samsung'],'Core suggestions work before model codes finish loading');
const size=await loadModelCodes();
assert.ok(size>14000);
for(const name of modelVocabulary().brands){
  const expected=({Google:'Google Pixel',Yandex:'Яндекс'})[name]||name;
  assert.equal(brands(name)[0]?.toLowerCase(),expected.toLowerCase(),name);
}
for(const [input,brand] of Object.entries({
  smsun:'Samsung',ыьыгт:'Samsung',самснг:'Samsung',Сасмунг:'Samsung',Redim:'Redmi',Infinx:'Infinix',
  'Моторола':'Motorola',Motrola:'Motorola','ьщещкщдф':'Motorola',Nothign:'Nothing','мейзу':'Meizu',
  'айфн':'Apple',iphne:'Apple',хуавй:'Huawei',Nokai:'Nokia',vvo:'vivo',OnePlsu:'OnePlus',Xioami:'Xiaomi',ксаоми:'Xiaomi',
})){
  assert.deepEqual(brands(input),[brand],input);
  assert.equal(deviceInputValues(input,'').brand,input,'A suggestion must not rewrite a free-form brand on save');
}
for(const input of ['тест','Новая марка','X-98237'])assert.deepEqual(brands(input),[]);
assert.ok(brands('Meiz').length>=2);
for(const [input,brand,result] of [
  ['Galxy S25 Ultra','','Samsung Galaxy S25 Ultra'],
  ['S25 Ulrta','Samsung','Samsung S25 Ultra'],
  ['iPhone 13 Pro Mxa','','iPhone 13 Pro Max'],
  ['Mto G54 5G','','Motorola moto g54 5G'],
  ['Pixl 9 Pro','','Google Pixel 9 Pro'],
  ['Phne 2a','Nothing','Nothing Phone (2a)'],
])assert.deepEqual(suggestDevices(input,null,{brand}),[result],input);
assert.deepEqual(suggestDevices('Mto G54 4G',null),[]);
assert.deepEqual(suggestDevices('SM-A525G',null),[]);
assert.equal(identifyDevice('Mto G54 5G'),null);
assert.equal(identifyDevice('SM-A525G'),null);
assert.equal(deviceInputValues('Samsung','S25 Ulrta 256 Гб').model,'S25 Ulrta 256 Гб');
assert.ok(keyboardVariants('gtcn').includes('пест'));
for(const input of ['сам','ыфь','cfv','ыфьыгтп','cfvceyu','Самсунг']){
  assert.deepEqual(suggestDevices(input,null,{kind:'brand'}),['Samsung']);
  assert.ok(deviceSearchVariants(input).includes('samsung'));
  assert.ok(adaptiveMatch(input,'Дисплей Samsung Galaxy A52'));
}
for(const [input,brand] of Object.entries({
  эппл:'Apple',айфон:'Apple',сяоми:'Xiaomi',редми:'Redmi',хуавей:'Huawei',хонор:'Honor',
  асус:'Asus',леново:'Lenovo',реалми:'realme',текно:'TECNO',ванплас:'OnePlus',инфиникс:'Infinix',оппо:'OPPO',
})){
  assert.deepEqual(suggestDevices(input,null,{kind:'brand'}),[brand]);
  assert.equal(deviceInputValues(input,'').brand,brand);
}
for(const [code,brand,model] of [
  ['sm-a525f','Samsung','Galaxy A52 4G'],['SMА526B','Samsung','Galaxy A52 5G'],
  ['СМ-А528Б','Samsung','Galaxy A52s 5G'],['ыь-ф525а','Samsung','Galaxy A52 4G'],
  ['SM-S931B','Samsung','Galaxy S25'],['SM-F956B','Samsung','Galaxy Z Fold'],
  ['A2111','Apple','iPhone 11'],['A2643','Apple','iPhone 13 Pro Max'],
  ['M2101K6G','Redmi','Note 10 Pro'],['VOG-L29','Huawei','P30 Pro'],
  ['RMX3085','realme','8'],['V2145','vivo','X80 Pro'],['X6731B','Infinix','ZERO 30'],
  ['GZDQ6','Google','Pixel 11 Pro Fold'],
]){
  const item=identifyDevice(code);
  assert.equal(item?.brand,brand,code);
  assert.ok(item.model.startsWith(model),code);
  assert.equal(item.type,'Смартфон',code);
  assert.ok(deviceInputValues(item.brand,item.model).device.includes(item.code),code);
}
for(const [value,type] of [
  ['SM-X710','Планшет'],['Galaxy Tab S9 FE','Планшет'],['iPad Air','Планшет'],
  ['макбук Air','Ноутбук'],['Lenovo Tab M10','Планшет'],['PS5','Игровая приставка'],
  ['Galaxy А52','Смартфон'],['шзрщту 13 зкщ ьфч','Смартфон'],
])assert.equal(identifyDevice(value)?.type,type,value);
for(const value of ['A52','А52','SM-A226B','SM-','SM-A52','Неизвестный терминал'])assert.equal(identifyDevice(value),null,value);
for(const model of ['SM-A226B','STK-LX1','Неизвестный терминал','ZX-77 (особая версия)']){
  assert.deepEqual(deviceInputValues('',model),{brand:'',model,device:model});
}
assert.equal(identifyDevice('A52','OPPO').brand,'OPPO');
assert.equal(identifyDevice('A52','Samsung').brand,'Samsung');
assert.equal(identifyDevice('SM-A525F','Apple'),null);
assert.ok(findModelCodes('SM-').items.every(item=>item.brand==='Samsung'));
for(const code of ['SM-A525F','SM-A526B','SM-A528B']){
  assert.ok(findModelCodes('sm-a52').items.some(item=>item.code===code),code);
  for(const suffix of ['/DS','/DSN']){
    const item=identifyDevice(code+suffix);
    assert.ok(item.model.endsWith('('+code+suffix+')'));
    assert.equal(canonicalDevice(item.label),canonicalDevice(code));
  }
}
assert.equal(identifyDevice('SM-A525F/other'),null);
assert.equal(identifyDevice('SM-A226B/DS'),null);
assert.equal(canonicalDevice('SM-A525F'),'samsung a52 4g');
assert.equal(canonicalDevice('СМ-А526В'),'samsung a52 5g');
assert.equal(canonicalDevice('SM-A528B'),'samsung a52s 5g');
assert.equal(canonicalDevice('OPPO A52'),'oppo a52');
assert.equal(canonicalDevice('Asus ROG Phone 5'),'asus rog phone 5');
assert.equal(canonicalDevice('Nothing Phone 2a'),'nothing phone 2 a');
assert.equal(canonicalDevice('ыфьыгтп ы25 гдекф'),'samsung s25 ultra');
assert.equal(canonicalDevice('cfvceyu c25 ekmnhf'),'samsung s25 ultra');
assert.equal(matchesSamsungVariant('samsung a52 4g','Samsung A52 5G',''),false);
assert.equal(matchesSamsungVariant('samsung a52s 5g','Samsung A52 5G',''),false);
assert.equal(matchesSamsungVariant('samsung galaxy tab a9','Samsung A9',''),false);
assert.equal(deviceInputValues('Samsung','S25 Ultra 256 Гб').model,'S25 Ultra 256 Гб');

const origin='https://device.invalid',errors=[];
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
const session=userSession({id:'intake',name:'Приёмщик',role:'manager',scope:'all'},{masters:()=>[]});
const output=process.env.REMOBILE_PHONE_SCREENSHOTS;
if(output)await mkdir(output,{recursive:true});
async function checkDrawerOptions(page,model,chosen){
  const check=async above=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const box=await model.evaluate(input=>{
      const list=document.getElementById(input.getAttribute('aria-controls'));
      const menu=list.getBoundingClientRect(),field=input.closest('label').getBoundingClientRect();
      const area=input.closest('.drawer-content').getBoundingClientRect();
      const rows=[...list.children].filter(row=>row.offsetTop<list.clientHeight);
      return {
        bounds:[menu.top,menu.bottom,menu.width,area.top,area.bottom,field.top,field.bottom],
        above:menu.bottom<=field.top,below:menu.top>=field.bottom,
        fits:menu.top>=area.top&&menu.bottom<=area.bottom&&Math.abs(menu.width-input.offsetWidth)<1,
        full:rows.length>0&&rows.every(row=>row.offsetHeight>=44&&row.offsetTop+row.offsetHeight<=list.clientHeight),
      };
    });
    assert.ok(box.fits&&box.full&&(above?box.above:box.below),JSON.stringify({size:page.viewportSize(),box}));
    const bounds=await chosen.boundingBox();
    const point=[bounds.x+bounds.width/2,bounds.y+bounds.height/2];
    assert.ok(await chosen.evaluate((row,p)=>row.contains(document.elementFromPoint(...p)),point));
    return point;
  };
  for(const [width,height] of [[390,844],[375,667],[320,640]]){
    await page.setViewportSize({width,height});
    await check(true);
    if(output)await page.screenshot({path:join(output,'models-'+width+'.png')});
  }
  // Moving the input towards the top must move the same open list below it.
  const start=await model.evaluate(input=>{
    const area=input.closest('.drawer-content'),start=area.scrollTop;
    area.scrollTop+=input.getBoundingClientRect().top-area.getBoundingClientRect().top-50;
    return start;
  });
  await check(false);
  await model.evaluate((input,top)=>{input.closest('.drawer-content').scrollTop=top;},start);
  // Use screen coordinates. Locator.tap() would scroll hidden options into view.
  const [x,y]=await check(true);
  await page.touchscreen.tap(x,y);
}
async function open(browser,width,delayedCase=''){
  const mobile=width<600;
  const page=await browser.newPage({viewport:{width,height:mobile?760:900},isMobile:mobile,
    hasTouch:mobile,locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));
  const pending=Promise.withResolvers();
  let state=emptyState(),revision=0;
  state.clients=[{id:'one',name:'Тестов Антон',phone:'+7 (000) 100-20-30'},
    {id:'two',name:'Тестова Инга',phone:'+7 (000) 100-20-31'}];
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    try{
      assert.equal(url.origin,origin);
      if(url.pathname==='/api/workspace'){
        let resultId;
        if(req.method()==='POST'){
          const {command}=req.postDataJSON();
          assert.equal(command.type,'order.create');
          const result=executeCommand(state,command,session.name);
          state=result.state;resultId=result.resultId;revision++;
        }
        return route.fulfill({json:workspaceResponse({state,revision,resultId},session)});
      }
      const path=url.pathname==='/'?'/remobile/index.html':url.pathname;
      assert.equal(req.method(),'GET');
      assert.match(path,/^\/(remobile|fonts)\/[\w.-]+\.(js|css|html|json|woff2?|svg)$/);
      if(path.endsWith('/model-codes.android.json'))await pending.promise;
      const body=await readFile(new URL('../public'+path,import.meta.url));
      return route.fulfill({contentType:mime[path.split('.').at(-1)],body});
    }catch(error){errors.push(error.message);return route.abort();}
  });
  await page.goto(origin);
  await page.locator('[data-action=intake]:visible').first().click();
  const field=name=>page.locator('#intake-form [name='+name+']');
  const brand=field('brand'),model=field('device'),type=field('deviceType');
  const options=page.locator('.device-options:visible [role=option]');
  if(delayedCase){
    if(delayedCase==='replace'){
      await model.fill('VOG-L29');
      await model.press('Tab');
      await brand.fill('Xbox');
      await brand.fill('');
    }else{
      await brand.fill('A2643');
      await brand.press('Tab');
    }
    pending.resolve();
    await page.evaluate(async ()=>(await import('/remobile/model-codes.js')).loadModelCodes());
    if(delayedCase==='replace'){
      assert.equal(await brand.inputValue(),'');
      assert.equal(await model.inputValue(),'VOG-L29');
      assert.equal(await type.inputValue(),'Смартфон');
    }else{
      assert.equal(await brand.inputValue(),'Apple');
      assert.equal(await model.inputValue(),'iPhone 13 Pro Max (A2643)');
    }
    return page.close();
  }
  await brand.pressSequentially('smsun');
  assert.deepEqual(await options.allTextContents(),['Samsung']);
  assert.notEqual(await options.first().getAttribute('data-tab-choice'),null);
  if(output){
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:join(output,'smsun-'+width+'.png'),animations:'disabled'});
  }
  if(mobile)await options.first().tap();
  else await brand.press('Tab');
  assert.equal(await brand.inputValue(),'Samsung');
  await brand.fill('');
  if(!mobile){
    await model.fill('VOG-L29');
    await model.press('Tab');
    assert.equal(await model.inputValue(),'VOG-L29');
    assert.equal(await page.evaluate(()=>document.activeElement.name),'color');
    pending.resolve();
    await page.waitForFunction(()=>document.querySelector('[name=device]').value==='P30 Pro (VOG-L29)');
    assert.equal(await brand.inputValue(),'Huawei');
    await model.fill('');
    await brand.fill('smsun');await field('fault').focus();
    assert.equal(await brand.inputValue(),'smsun');
    await brand.fill('smsun ');await brand.press('Escape');await brand.press('Tab');
    assert.equal(await brand.inputValue(),'smsun ');
    await brand.fill('Meiz');await brand.press('Tab');
    assert.equal(await brand.inputValue(),'Meiz');
    await brand.fill('Motrola');await brand.press('Tab');
    assert.equal(await brand.inputValue(),'Motorola');
    await model.fill('Mto G54 5G');
    assert.deepEqual(await options.allTextContents(),['Motorola moto g54 5G']);
    await model.press('Tab');
    assert.equal(await model.inputValue(),'moto g54 5G');
    await model.fill('Mto G54 4G');await model.press('Tab');
    assert.equal(await model.inputValue(),'Mto G54 4G');
    await model.fill('');
    await brand.fill('сам');
    assert.equal(await options.first().innerText(),'Samsung');
    await brand.press('Tab');
    assert.equal(await brand.inputValue(),'Samsung');
    assert.equal(await page.evaluate(()=>document.activeElement.name),'device');
    await model.fill('ы25 гдекф');
    await model.press('Tab');
    assert.equal(await model.inputValue(),'S25 Ultra');
    await model.fill('S25 Ulrta');await model.press('Tab');
    assert.equal(await model.inputValue(),'S25 Ultra');
    await model.fill('SM-A525G');await model.press('Tab');
    assert.equal(await model.inputValue(),'SM-A525G');
    await model.fill('S25 Ultra 256 Гб');
    await model.press('Tab');
    assert.equal(await model.inputValue(),'S25 Ultra 256 Гб');
    await brand.fill('ыфьыгтп');
    await field('fault').focus();
    assert.equal(await brand.inputValue(),'Samsung');
    await brand.fill('сам');await brand.press('Escape');await brand.press('Tab');
    assert.equal(await brand.inputValue(),'сам');
    await brand.fill('Моя мастерская');await brand.press('Tab');
    assert.equal(await brand.inputValue(),'Моя мастерская');
    await model.fill('SM-A525F');await model.press('Tab');
    assert.equal(await brand.inputValue(),'Моя мастерская');
    await brand.fill('');await model.fill('А52');
    assert.ok((await options.allTextContents()).some(t=>t.startsWith('OPPO')));
    await model.press('Tab');
    assert.equal(await brand.inputValue(),'');
    await model.fill('SM-A226B');
    assert.ok(await options.count()>=2);
    const second=await options.nth(1).textContent();
    await model.press('ArrowDown');await model.press('ArrowDown');await model.press('Tab');
    assert.equal('Samsung '+await model.inputValue(),second);
    await model.fill('iPad Air');await model.press('Tab');
    assert.equal(await type.inputValue(),'Планшет');
    assert.equal(await brand.inputValue(),'Apple');
    await model.fill('PS5');await model.press('Tab');
    assert.equal(await type.inputValue(),'Игровая приставка');
    await model.fill('SM-A525F');await model.press('Tab');
    assert.equal(await type.inputValue(),'Смартфон');
    assert.equal(await brand.inputValue(),'Samsung');
    await field('customer').fill('ntcn');
    await field('customer').press('Tab');
    assert.equal(await field('phone').inputValue(),'');
    await field('customer').fill('ntcnjdf');
    await field('customer').press('Tab');
    assert.equal(await field('customer').inputValue(),'Тестова Инга');
    assert.equal(await field('phone').inputValue(),'+7 (000) 100-20-31');
    await field('customer').fill('Учебный клиент');
    assert.equal(await field('phone').inputValue(),'');
    await field('fault').fill('Проверка');
    await page.click('[form=intake-form]');
    await page.locator('#order-tab-info').click();
    assert.equal(state.orders[0].device,'Samsung Galaxy A52 4G (SM-A525F)');
    await page.click('[data-action=order-device-edit]');
    const editor=page.locator('#order-device-form');
    const maker=editor.locator('[name=brand]'),current=editor.locator('[name=device]');
    await current.fill('A2111');
    await current.press('Tab');
    assert.equal(await maker.inputValue(),'Samsung');
    assert.equal(await current.inputValue(),'A2111');
    await current.fill('A2643');
    await options.filter({hasText:'сменить марку'}).first().click();
    assert.equal(await maker.inputValue(),'Apple');
    assert.equal(await current.inputValue(),'iPhone 13 Pro Max (A2643)');
    for(const [name,value] of [
      ['Apple','iPhone 13 Pro Max (A2643)'],['Apple','iPhone 11 (A2111)'],
      ['Samsung','Galaxy Tab S9 FE+ (SM-X610)'],['POCO','X3 Pro (M2102J20SG)'],
      ['Apple','iPhone 13 (особая версия)'],
    ]){
      await maker.fill(name);
      await current.fill(value+' ');
      await current.press('Tab');
      assert.equal((await current.inputValue()).trim(),value);
      assert.equal(await maker.inputValue(),name);
    }
    await maker.fill('Google Pixel');
    await current.fill('GQ57S');
    await current.press('Tab');
    assert.equal(deviceInputValues(await maker.inputValue(),await current.inputValue()).device,'Google Pixel 9 Pro XL (GQ57S)');
    await editor.locator('[name=brand]').fill('');
    await editor.locator('[name=device]').fill('A2111');
    await editor.locator('[name=device]').press('Tab');
    assert.equal(await editor.locator('[name=brand]').inputValue(),'Apple');
    assert.equal(await editor.locator('[name=device]').inputValue(),'iPhone 11 (A2111)');
  }else{
    await brand.fill('Motrola');
    pending.resolve();
    await options.filter({hasText:'Motorola'}).first().waitFor();
    await options.first().tap();
    assert.equal(await brand.inputValue(),'Motorola','Refresh suggestions after the index loads, even without another keystroke');
    await brand.fill('сам');
    await options.first().tap();
    assert.equal(await brand.inputValue(),'Samsung');
    await model.fill('sm-a52');
    const chosen=options.filter({hasText:'SM-A525F'}).first();
    await chosen.waitFor();
    await checkDrawerOptions(page,model,chosen);
    assert.equal(await model.inputValue(),'Galaxy A52 4G (SM-A525F)');
    await page.setViewportSize({width,height:760});
    await page.locator('#intake-device-type + .choice-trigger').tap();
    await page.locator('.choice-menu [role=option]').filter({hasText:'Другое'}).tap();
    await model.fill('SM-X710');
    await model.press('Tab');
    assert.equal(await type.inputValue(),'Другое');
    await field('customer').fill('Учебный клиент');
    await field('fault').fill('Проверка');
    await page.locator('[form=intake-form]').tap();
    await page.locator('#order-tab-info').tap();
    await page.locator('[data-action=order-device-edit]').tap();
    await page.setViewportSize({width:320,height:640});
    const edit=page.locator('#order-device-form [name=device]');
    await edit.fill('SM-A52');
    const item=options.filter({hasText:'SM-A525F'}).first();
    const bounds=await item.boundingBox();
    assert.ok(bounds.height>=44);
    await page.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
    assert.equal(await edit.inputValue(),'Galaxy A52 4G (SM-A525F)');
  }
  await page.close();
}
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,
  args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
  await open(browser,1366,'replace');
  await open(browser,1366,'brand');
  await open(browser,1366);
  await open(browser,390);
  assert.deepEqual(errors,[]);
  console.log('Brand and model suggestions passed:',size,'indexed codes, 1366px keyboard, 390/375/320px touch and drawer bounds.');
}finally{
  await browser.close();
  if(errors.length)console.error(errors);
}
