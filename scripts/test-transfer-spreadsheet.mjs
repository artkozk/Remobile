// Optional cross-engine acceptance with synthetic CSV and in-memory SQLite.
// Default: stdin/stdout via pandas. Use --jspreadsheet for a real CSV download.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace,mutateWorkspace} from '../server/workspace.mjs';
import {handleTransfer} from '../server/transfer.mjs';
import {balance,paid} from '../public/remobile/shared.js';

const reader=String.raw`
import csv, io, sys
import pandas as pd
raw = sys.stdin.buffer.read().decode("utf-8-sig")
rows = list(csv.reader(io.StringIO(raw, newline=""), dialect="excel", delimiter=";", strict=True))
assert len(rows) > 1 and all(len(row) == len(rows[0]) for row in rows)
assert not any(cell.lstrip().startswith(("=", "+", "-", "@")) for row in rows for cell in row)
# Enable type inference and the Russian decimal separator. Identifiers must
# survive even when the operator did not explicitly set their column types.
data = pd.read_csv(io.StringIO(raw, newline=""), sep=";", decimal=",", keep_default_na=False)
assert len(data) == len(rows)-1 and len(data.columns) == len(rows[0])
result = data.to_csv(index=False, sep=",", decimal=".", lineterminator="\r\n")
sys.stdout.buffer.write(result.encode("utf-8"))
`;
const files={
  clients:'externalId;name;phone\r\n000001;"Тест, ""Ёж""";+70000000001\r\n000002;=1+1;0000002',
  stock:'externalId;name;sku;quantity;unitCost;saleKopeks\r\n000010;Кабель;000123;2;1,05;15,99',
  orders:'externalId;number;customer;phone;createdAt;total;paid;serial;comment\r\n000020;000031;"Тест, ""Ёж""";+70000000001;01.01.2026;1000,01;100,01;1234567890123456789012;"@Текст; первая строка\nВторая строка"',
  catalog:'supplier;sku;name;price;stock\r\nСинтетический;12E04;Деталь;123,45;0',
};
function viaSpreadsheet(csv){
  const result=spawnSync(process.env.REMOBILE_TEST_PYTHON||'python',['-I','-B','-c',reader],{input:csv,maxBuffer:2**20});
  if(result.status!==0)throw new Error('Требуется Python 3 с pandas. '+(result.stderr?.toString()||result.error));
  return result.stdout;
}
// Optional isolated Jspreadsheet CE acceptance. Only synthetic exports are
// supplied to the engine. All network requests are intercepted in memory.
async function startEditor(){
  const {chromium}=await import('playwright-core');
  const {readFile}=await import('node:fs/promises');
  const {join}=await import('node:path');
  const modules=process.env.JSPREADSHEET_MODULES;
  assert(modules,'Set JSPREADSHEET_MODULES to the isolated node_modules directory (docs/transfer.md).');
  const browser=await chromium.launch({
    executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-background-networking'],
  });
  async function openSheet(csv){
    const context=await browser.newContext({locale:'ru-RU',acceptDownloads:true,serviceWorkers:'block'});
    await context.route('**/*',route=>{
      const url=route.request().url();
      if(url==='https://sheet.invalid/')return route.fulfill({contentType:'text/html',body:'<div id="grid"></div>'});
      if(url==='https://sheet.invalid/fixture.csv')return route.fulfill({contentType:'text/csv;charset=utf-8',body:csv});
      return route.abort();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(7500);
    await page.goto('https://sheet.invalid/');
    for(const file of ['jsuites/dist/jsuites.js','@jspreadsheet/formula/dist/index.js','jspreadsheet-ce/dist/index.js']){
      await page.addScriptTag({path:join(modules,file)});
    }
    await page.evaluate(()=>{
      window.sheet=jspreadsheet(document.querySelector('#grid'),{
        csv:'/fixture.csv',csvDelimiter:';',csvHeaders:false,parseFormulas:true,copyCompatibility:true,
        onload(){window.loaded=true;},
      });
    });
    await page.waitForFunction(()=>window.loaded===true);
    return page;
  }
  async function save(kind,csv){
    const page=await openSheet(csv);
    const original=await page.evaluate(()=>window.sheet.getData());
    if(kind==='clients'){
      const literal=await page.evaluate(()=>window.sheet.getValue('B3',true));
      assert.equal(literal,"'=1+1",'Formula-like customer name must remain text.');
    }
    if(kind==='stock'){
      assert.equal(original[0][6],'Количество');
      assert.equal(original[1][6],'2');
      // Observe a change first, then compute the original quantity for export.
      const computed=await page.evaluate(()=>['=2+7','=1+1'].map(formula=>{
        window.sheet.setValue('G2',formula);
        return String(window.sheet.getValue('G2',true));
      }));
      assert.deepEqual(computed,['9','2'],'The calculation engine must be active.');
    }
    const [download]=await Promise.all([
      page.waitForEvent('download'),page.evaluate(()=>window.sheet.download(false)),
    ]);
    const result=await readFile(await download.path());
    await page.context().close();
    const reopened=await openSheet(result);
    assert.deepEqual(await reopened.evaluate(()=>window.sheet.getData()),original,kind+' reopened by Jspreadsheet');
    await reopened.context().close();
    return result;
  }
  return {save,close:()=>browser.close()};
}
const source=openDatabase(':memory:'),target=openDatabase(':memory:');
const mode='real',actor='qa';
const current=db=>loadWorkspace(db,mode,false);
async function request(db,kind,action,body,ticket,status=200){
  const request=new Request('https://remobile.invalid/api/transfer/'+action+'?kind='+kind,{
    method:action==='export'?'GET':'POST',body,headers:ticket?{'X-Transfer-Id':ticket}:{},
  });
  const result=await handleTransfer({db,mode,request,actor});
  assert.equal(result.status,status,kind+' '+action);
  return action==='export'?Buffer.from(await result.arrayBuffer()):result.json();
}
async function apply(db,kind,file){
  const before=await current(db);
  const review=await request(db,kind,'preview',file);
  assert.equal(review.errors,0,kind+': '+review.issues.map(x=>x.message).join(', '));
  assert.equal(review.duplicates,0);
  assert(review.ticket);
  assert.deepEqual(await current(db),before);
  await request(db,kind,'apply',undefined,review.ticket);
  const after=await current(db);
  assert.equal(after.revision,before.revision+1);
  await request(db,kind,'apply',undefined,review.ticket,409);
  const repeated=await request(db,kind,'preview',file);
  assert.deepEqual([repeated.errors,repeated.duplicates,repeated.inserted,repeated.ticket],[0,review.inserted,0,undefined]);
  assert.deepEqual(await current(db),after);
}
let editor;
try{
  if(process.argv.includes('--jspreadsheet'))editor=await startEditor();
  await current(source);
  const start=await current(target);
  await mutateWorkspace(target,mode,{requestId:randomUUID(),revision:start.revision,command:{type:'finance.contribution',
    payload:{amount:45001,account:'bank',description:'Проверка итогов переноса'}}},actor);
  const baseline=(await current(target)).state;
  for(const [kind,input] of Object.entries(files)){
    await apply(source,kind,input);
    const raw=await request(source,kind,'export');
    assert.deepEqual(raw.subarray(0,3),Buffer.from([239,187,191]),'UTF-8 BOM');
    const converted=editor?await editor.save(kind,raw):viaSpreadsheet(raw);
    assert(!converted.equals(raw),kind+': expected a rewritten CSV.');
    await apply(target,kind,converted);
    const before=await current(target);
    const direct=await request(target,kind,'preview',raw);
    assert.deepEqual([direct.errors,direct.inserted,direct.duplicates],[0,0,kind==='clients'?2:1],kind);
    assert.deepEqual(await current(target),before);
  }
  const {state}=await current(target);
  assert.deepEqual(state.transactions,baseline.transactions);
  assert.equal(balance(state,'bank'),45001);
  assert.equal(balance(state,'cash'),0);
  assert.equal(state.clients.length,2);
  assert.equal(state.clients[0].externalId,'000001');
  assert.equal(state.clients[0].name,'Тест, "Ёж"');
  assert.equal(state.clients[0].phone,'+70000000001');
  assert.equal(state.clients[1].name,'=1+1');
  assert.equal(state.clients[1].phone,'0000002');
  assert.equal(state.stock[0].sku,'000123');
  assert.equal(state.stock[0].unitCost,105);
  assert.equal(state.stock[0].saleKopeks,1599);
  assert.equal(state.stock[0].quantity,2);
  assert.deepEqual(state.movements.map(m=>m.delta),[2]);
  assert.equal(state.orders[0].number,'000031');
  assert.equal(state.orders[0].serial,'1234567890123456789012');
  assert.equal(state.orders[0].comment,'@Текст; первая строка\nВторая строка');
  assert.equal(paid(state,state.orders[0].id),10001);
  assert.equal(state.catalog[0].sku,'12E04');
  assert.equal(state.catalog[0].stock,0);
  assert.equal(state.catalog[0].price,12345);
  console.log(editor?'Jspreadsheet CE':'pandas','CSV OK: four imports, safe text and identifiers, unchanged cash, no duplicate receipts.');
}finally{
  source.close();target.close();
  await editor?.close();
}
