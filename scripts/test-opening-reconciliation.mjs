// One private, in-memory workspace. No live operator, supplier or network calls.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {openDatabase} from '../server/self-host/database.mjs';
import {applyOpeningBalance} from '../server/launch.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {balance} from '../public/remobile/shared.js';
import {launchSection} from '../public/remobile/launch.js';

async function preview(state){
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
  try{
    const origin='https://opening.invalid',errors=[];
    const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',viewport:{width:1280,height:800}});
    page.setDefaultTimeout(4000);
    page.on('pageerror',err=>errors.push(err.message));
    const index=await readFile(new URL('../public/remobile/index.html',import.meta.url),'utf8');
    const styles=index.match(/<link rel="stylesheet"[^>]+>/g).join('');
    const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8">${styles}</head>
      <body><main id="workspace-view"><div class="management-settings">
      <div role="tabpanel" id="settings-panel-launch">${launchSection(state)}</div></div></main>
      <script type="module">
        import {updateOpeningPreview,openingPayload} from '/remobile/launch.js';
        const form=document.querySelector('#opening-balance-form');
        for(const name of ['input','change'])form.addEventListener(name,e=>{
          if(['account','amount'].includes(e.target.name))updateOpeningPreview(form);
        });
        form.addEventListener('submit',e=>{e.preventDefault();window.payload=openingPayload(form);});
      </script></body></html>`;
    await page.route('**/*',async route=>{
      const {pathname,origin:site}=new URL(route.request().url());
      if(site===origin&&pathname==='/')return route.fulfill({contentType:'text/html',body:html});
      if(site!==origin||!/^\/(remobile|fonts)\/[\w.-]+\.(js|css|woff2?|svg)$/.test(pathname)){
        errors.push(pathname);return route.abort();
      }
      return route.fulfill({path:fileURLToPath(new URL('../public'+pathname,import.meta.url))});
    });
    await page.goto(origin);
    const form=page.locator('#opening-balance-form'),entry=form.locator('[name=amount]');
    const button=form.locator('[type=submit]'),select=form.locator('[name=account]');
    const figure=key=>form.locator('[data-opening-'+key+']').evaluate(el=>el.textContent.replace(/\s/g,''));
    await select.selectOption('cash');
    assert.equal(await entry.inputValue(),'');
    assert.equal(await figure('result'),'—');
    assert(await button.isDisabled());
    for(const text of ['0','699,99','1,111','-1','1e3','1 00','100000700.01','  ']){
      await entry.fill(text);
      assert(await button.isDisabled(),text);
      assert(await form.locator('#opening-error').isVisible(),text);
    }
    await entry.fill('1 234,56');
    assert.deepEqual(await Promise.all(['actual','in','out','result'].map(figure)),['1234,56₽','1250₽','550₽','534,56₽']);
    assert(await button.isEnabled());
    for(const width of [1280,390,320]){
      await page.setViewportSize({width,height:800});
      assert(await form.evaluate(f=>f.scrollWidth<=f.clientWidth+1&&f.getBoundingClientRect().right<=innerWidth+1),String(width));
    }
    await select.selectOption('bank');
    assert.equal(await entry.inputValue(),'');
    assert(await button.isDisabled());
    await entry.fill('300.00');
    assert.equal(await figure('result'),'0₽');
    assert(await button.isEnabled());
    await select.selectOption('cash');
    await entry.fill('1234,56');
    await form.locator('[name=reason]').fill('Проверка');
    assert.equal(await page.evaluate(()=>window.payload),undefined);
    await button.click();
    assert.deepEqual(errors,[]);
    return await page.evaluate(()=>window.payload);
  }finally{await browser.close();}
}

const db=openDatabase(':memory:');
const read=()=>loadWorkspace(db,'real');
const packet=(revision,payload,type='finance.opening')=>({revision,requestId:randomUUID(),command:{type,payload}});
const send=(body,options)=>mutateWorkspace(db,'real',body,'Участник проверки',options);
const post=async(type,payload)=>send(packet((await read()).revision,payload,type));
try{
  db.sqlite.exec(`INSERT INTO remobile_imports VALUES('test','transactions',1,1,'2026-01-01');
    INSERT INTO remobile_legacy VALUES('old','test','transactions','','','2026-01-01','','{"signedKopeks":70000,"method":"Наличными"}');`);
  const cash={account:'cash'},transfer={from:'cash',to:'bank'};
  await post('finance.contribution',{...cash,amount:100000,description:'Начало смены'});
  const stale=packet((await read()).revision,{...cash,currentAmount:123456,amount:23456});
  const expense=await post('finance.expense',{...cash,amount:5000,description:'Тест расхода'});
  await post('finance.reverse',{transactionId:expense.state.transactions[0].id,reason:'Сторно расхода'});
  const cancelled=await post('finance.transfer',{...transfer,amount:20000});
  await post('finance.reverse',{transactionId:cancelled.state.transactions[0].id,reason:'Сторно перевода'});
  await post('finance.transfer',{...transfer,amount:30000});
  const before=await read();
  assert.equal(before.state.legacyCounts.transactions,1);
  assert.equal(balance(before.state,'cash'),70000);
  const compatible=applyOpeningBalance(before.state,{...cash,amount:101});
  assert.equal(balance(compatible,'cash'),70101);
  assert.equal(Object.hasOwn(compatible.openingBalances.cash,'currentAmount'),false);
  assert.equal(before.state.openingBalances,undefined);
  const payload=await preview(before.state);
  assert.deepEqual(payload,{...cash,currentAmount:123456,amount:53456,reason:'Проверка'});
  assert((await send(stale)).conflict);
  for(const [changes,pattern] of [
    [{amount:53457},/не совпадает/],[{currentAmount:69999,amount:0},/отрицательным/],
    [{currentAmount:null},/фактическую/],[{currentAmount:123456.01},/фактическую/],
    [{currentAmount:10000070001,amount:10000000001},/превышает/],
  ])await assert.rejects(send(packet(before.revision,{...payload,...changes})),pattern);
  assert.deepEqual(await read(),before);
  const counted=packet(before.revision,payload);
  const opened=await send(counted);
  assert.equal(balance(opened.state,'cash'),123456);
  assert.equal(opened.state.openingBalances.cash.currentAmount,123456);
  assert.equal(opened.state.transactions[0].amount,53456);
  assert.deepEqual(opened.state.transactions.slice(1),before.state.transactions);
  assert((await send(counted)).replayed);
  await assert.rejects(post('finance.opening',payload),{code:'already_initialized'});
  assert.deepEqual(await read(),{revision:opened.revision,state:opened.state});
  const zero=await post('finance.opening',{account:'bank',amount:0,currentAmount:30000});
  assert.equal(zero.state.openingBalances.bank.amount,0);
  assert.equal(balance(zero.state,'bank'),30000);
  assert.deepEqual(zero.state.transactions,opened.state.transactions);
  assert.doesNotMatch(launchSection(zero.state),/opening-balance-form/);
  await assert.rejects(post('finance.opening',{account:'bank',amount:1}),{code:'already_initialized'});
  console.log('Reconciliation passed: counted balance, preview, transfers, reversals, archive isolation, conflict, retry, zero.');
}finally{db.close();}
