// Run on a disposable snapshot. All conversions are in memory. No imports are applied.
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {exportCSV,prepareRows} from '../server/transfer-rows.mjs';
import {renderPage} from '../public/remobile/views.js';
import {join,dirname,resolve} from 'node:path';
import {mkdtempSync,rmSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const input=process.argv[2];
if(!input)throw Error('Provide a SQLite backup filename');
const temp=mkdtempSync(join(dirname(resolve(input)),'.remobile-verify-'));
const target=join(temp,'copy.sqlite');
let db;
try{
  const source=new DatabaseSync(resolve(input),{readOnly:true});
  try{
    assert.equal(source.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    source.prepare('VACUUM INTO ?').run(target);
  }finally{source.close();}
  db=openDatabase(target);
  const old=db.sqlite.prepare('select revision,data from remobile_workspaces where id=?').get('real');
  if(!old)throw Error('Missing real workspace');
  const {state,revision}=await loadWorkspace(db,'real',true);
  assert.equal(old.revision,revision);
  for(const kind of ['clients','orders','stock','catalog']){
    const {count,csv}=exportCSV(kind,state);
    if(!count){console.log(kind,'empty');continue;}
    const {summary}=prepareRows(kind,state,new TextDecoder().decode(Buffer.from(csv)),new Date().toISOString());
    const {errors,duplicates,inserted}=summary;
    console.log(kind,{count,errors,duplicates,inserted});
    if(errors||duplicates!==count||inserted)throw Error('Review '+kind+' before switching releases');
  }
  for(const page of ['orders','clients','stock','purchases','parts','reports','sales','settings','overview','finance','payroll']){
    const html=renderPage(state,{page,mode:'real',stockTab:'stock',q:'',status:'repair',archiveReady:true,financeTab:'cash',financeRange:'month',reportRange:'month'});
    assert.ok(html.length>20);
  }
  assert.ok(old.data===db.sqlite.prepare('select data from remobile_workspaces where id=?').get('real').data);
  assert.equal(db.sqlite.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  console.log('Verified revision',revision,'migrations',db.sqlite.prepare('select count(*) n from remobile_schema_migrations').get().n);
}finally{
  db?.close();
  rmSync(temp,{recursive:true,force:true});
}
