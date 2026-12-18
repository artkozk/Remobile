import {DatabaseSync} from 'node:sqlite';
import {readFileSync,createReadStream,createWriteStream,mkdtempSync,rmSync,lstatSync,linkSync,mkdirSync,openSync,readSync,closeSync,constants,copyFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {createGunzip} from 'node:zlib';
import {openDatabase} from '../server/self-host/database.mjs';

process.umask(0o077);
class RestoreError extends Error {}
const ensure=(value,message)=>{if(!value)throw new RestoreError(message);};
const emptyMessage='Destination must be empty. Existing data was not changed.';
const entry=path=>lstatSync(path,{throwIfNoEntry:false});

function format(source){
  const prefix=Buffer.alloc(16),fd=openSync(source,'r');
  try{readSync(fd,prefix);}finally{closeSync(fd);}
  if(prefix[0]===0x1f&&prefix[1]===0x8b)return 'gzip';
  return prefix.toString()==='SQLite format 3\0'?'sqlite':'json';
}

function validate(state){
  const keys=['orders','catalog','stock','purchases','transactions','movements','activity','requestIds'];
  ensure(state?.settings&&Array.isArray(state.settings.employees)&&keys.every(key=>Array.isArray(state[key])),
    'Incomplete workspace collections.');
  ensure(state.transactions.every(row=>Number.isSafeInteger(row?.amount)&&row.amount>=0),'Invalid transaction amount.');
  ensure(state.stock.every(row=>Number.isSafeInteger(row?.quantity)&&row.quantity>=0),'Invalid stock quantity.');
}

function readBackup(source){
  const backup=JSON.parse(readFileSync(source,'utf8').replace(/^\uFEFF/,''));
  ensure(backup?.format==='remobile-backup-v1'&&backup.mode==='real'&&backup.workspace?.state&&
    Number.isSafeInteger(backup.workspace.revision)&&backup.workspace.revision>=0&&Array.isArray(backup.records)&&Array.isArray(backup.imports),
    'Invalid complete Remobile backup.');
  validate(backup.workspace.state);
  ensure(backup.records.length===backup.counts?.legacyRecords&&backup.imports.length===backup.counts?.importRuns,'Backup counts do not match.');
  const runs=new Map(backup.imports.map(run=>[run.id,{run,count:0}]));
  for(const record of backup.records){
    const group=runs.get(record.run_id);
    ensure(group&&group.run.kind===record.kind&&record.data&&typeof record.data==='object','Unmatched archive record.');
    group.count++;
  }
  for(const {run,count} of runs.values()){
    ensure(!run.completed||count===run.expected,'Completed archive count does not match.');
  }
  return backup;
}

function checkEmpty(sqlite){
  const tables=sqlite.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  for(const {name} of tables){
    ensure(/^remobile_[a-z0-9_]+$/.test(name),emptyMessage);
    if(name!=='remobile_schema_migrations')ensure(!sqlite.prepare('SELECT 1 FROM '+name+' LIMIT 1').get(),emptyMessage);
  }
}

function importBackup(sqlite,backup){
  const {workspace}=backup;
  checkEmpty(sqlite);
  sqlite.prepare('INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES(?,?,?,?)')
    .run('real',workspace.revision,JSON.stringify(workspace.state),workspace.updatedAt);
  const imported=sqlite.prepare('INSERT INTO remobile_imports(id,kind,expected,completed,created_at) VALUES(?,?,?,?,?)');
  for(const r of backup.imports)imported.run(r.id,r.kind,r.expected,r.completed,r.created_at);
  const record=sqlite.prepare('INSERT INTO remobile_legacy(id,run_id,kind,location,external_id,sort_at,search_text,data) VALUES(?,?,?,?,?,?,?,?)');
  for(const r of backup.records)record.run(r.id,r.run_id,r.kind,r.location,r.external_id,r.sort_at,r.search_text,JSON.stringify(r.data));
}

function checkIntegrity(sqlite){
  ensure(sqlite.prepare('PRAGMA integrity_check').get().integrity_check==='ok','SQLite integrity check failed.');
}

function finish(path,backup){
  const db=openDatabase(path),sqlite=db.sqlite;
  try{
    sqlite.exec('PRAGMA secure_delete=ON; BEGIN IMMEDIATE');
    let report;
    try{
      if(backup)importBackup(sqlite,backup);
      // Older snapshots can contain revoked sessions or already used invitations.
      sqlite.exec('DELETE FROM remobile_sessions; DELETE FROM remobile_staff_invitations');
      const row=sqlite.prepare("SELECT revision,data FROM remobile_workspaces WHERE id='real'").get();
      ensure(row,'Missing real workspace.');
      const state=JSON.parse(row.data);
      validate(state);
      checkIntegrity(sqlite);
      report={restored:true,revision:row.revision,operationalOrders:state.orders.length,
        archive:sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_legacy').get().n,
        staff:sqlite.prepare('SELECT COUNT(*) AS n FROM remobile_staff').get().n};
      sqlite.exec('COMMIT');
    }catch(error){sqlite.exec('ROLLBACK');throw error;}
    sqlite.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    return report;
  }finally{db.close();}
}

async function restore(){
  const args=process.argv.slice(2);
  ensure(args.length===2,'Usage: node scripts/restore-self-host.mjs backup.json|backup.sqlite.gz|backup.sqlite new.sqlite');
  const [source,target]=args.map(name=>resolve(name)),folder=dirname(target);
  const kind=format(source),backup=kind==='json'?readBackup(source):null;
  ensure(source!==target&&!['-wal','-shm','-journal'].some(ext=>entry(target+ext)),emptyMessage);
  const existing=entry(target);
  if(existing){
    // Retain the original JSON workflow for an empty, already initialised database.
    ensure(backup&&existing.isFile()&&existing.nlink===1,emptyMessage);
    if(existing.size){
      const db=new DatabaseSync(target,{readOnly:true});
      try{checkEmpty(db);}finally{db.close();}
    }
    return finish(target,backup);
  }
  mkdirSync(folder,{recursive:true});
  const temporary=mkdtempSync(join(folder,'.remobile-restore-'));
  const copy=join(temporary,'restored.sqlite');
  try{
    if(kind==='gzip'){
      await pipeline(createReadStream(source),createGunzip(),createWriteStream(copy,{flags:'wx',mode:0o600}));
    }else if(kind==='sqlite'){
      const db=new DatabaseSync(source,{readOnly:true});
      try{db.prepare('VACUUM INTO ?').run(copy);}finally{db.close();}
    }
    if(!backup){
      const db=new DatabaseSync(copy,{readOnly:true});
      try{
        checkIntegrity(db);
        ensure(db.prepare("SELECT 1 FROM remobile_workspaces WHERE id='real'").get(),'Missing real workspace.');
      }finally{db.close();}
    }
    const report=finish(copy,backup);
    ensure(!entry(copy+'-wal')?.size,'SQLite checkpoint incomplete.');
    try{linkSync(copy,target);}
    catch(error){
      if(!['EPERM','ENOTSUP','ENOSYS'].includes(error.code))throw error;
      copyFileSync(copy,target,constants.COPYFILE_EXCL);
    }
    return report;
  }finally{
    if(dirname(temporary)===folder)rmSync(temporary,{recursive:true,force:true});
  }
}

try{console.log(JSON.stringify(await restore()));}
catch(error){
  // Parser and SQLite diagnostics may contain fragments of a private record.
  console.error(error instanceof RestoreError?error.message:'Restore failed. Check source, schema and destination.');
  process.exitCode=1;
}
