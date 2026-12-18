// Run as the service account. Only a separate, never-overwritten destination is restored.
import {DatabaseSync} from 'node:sqlite';
import {createGzip,createGunzip} from 'node:zlib';
import {createReadStream,createWriteStream,existsSync,mkdtempSync,statSync,rmSync,linkSync,unlinkSync,readdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import {Transform} from 'node:stream';

const disposable=['customer_attempts','customer_invites','customer_sessions'];
const durable=['customer_accounts','customer_links','customer_feedback'];
function check(database){
  if(database.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||
     database.prepare('PRAGMA foreign_key_check').get())throw Error('Invalid SQLite file');
  const tables=database.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all().map(row=>row.name);
  if(![...disposable,...durable].every(name=>tables.includes(name))||tables.includes('remobile_workspaces'))
    throw Error('Not a customer database');
  for(const name of disposable)if(database.prepare('SELECT 1 FROM '+name+' LIMIT 1').get())throw Error('Session material in archive');
  return durable.map(name=>database.prepare('SELECT count(*) AS n FROM '+name).get().n);
}

async function transaction(folder,action){
  const temp=mkdtempSync(join(folder,'.remobile-customer-'));
  try{return await action(join(temp,'copy.sqlite'),join(temp,'copy.gz'));}
  finally{if(dirname(temp)===folder)rmSync(temp,{recursive:true,force:true});}
}

export async function restore(source,target){
  const dest=resolve(target);
  if(existsSync(dest)||!statSync(source).isFile())throw Error('Require an archive and a new target file');
  return transaction(dirname(dest),async copy=>{
    let size=0;
    await pipeline(createReadStream(source),createGunzip(),new Transform({transform(chunk,encoding,next){
      size+=chunk.length;
      next(size>1024*1024*1024?Error('Archive too large'):null,chunk);
    }}),createWriteStream(copy,{flags:'wx',mode:0o600}));
    const database=new DatabaseSync(copy,{readOnly:true});
    let counts;
    try{counts=check(database);}finally{database.close();}
    linkSync(copy,dest);
    return counts;
  });
}
export async function snapshot(file,folder){
  if(!statSync(file).isFile())throw Error('Missing customer database');
  const dir=resolve(folder);
  const target=join(dir,'customer-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite.gz');
  await transaction(dir,async(copy,partial)=>{
    const source=new DatabaseSync(file,{readOnly:true});
    try{source.exec('PRAGMA busy_timeout=5000');source.prepare('VACUUM INTO ?').run(copy);}
    finally{source.close();}
    const db=new DatabaseSync(copy);
    try{
      db.exec('PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; PRAGMA foreign_keys=ON');
      for(const name of disposable)db.exec('DELETE FROM '+name);
      db.exec('VACUUM');
      check(db);
    }finally{db.close();}
    await pipeline(createReadStream(copy),createGzip(),createWriteStream(partial,{flags:'wx',mode:0o600}));
    linkSync(partial,target);
  });
  const copies=readdirSync(dir,{withFileTypes:true}).filter(entry=>entry.isFile()&&
    /^customer-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z\.sqlite\.gz$/.test(entry.name)).map(entry=>entry.name).sort().reverse();
  for(const name of copies.slice(14))unlinkSync(join(dir,name));
  return target;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  process.umask(0o077);
  if(process.argv.length===2){
    await snapshot(process.env.REMOBILE_PORTAL_DB,process.env.REMOBILE_PORTAL_BACKUPS);
    console.log('Customer database snapshot complete.');
  }else if(process.argv[2]==='--restore'&&process.argv.length===5){
    await restore(process.argv[3],process.argv[4]);
    console.log('Customer database restored into a separate file.');
  }else throw Error('Use --restore ARCHIVE NEW_PATH or run without parameters to back up');
}
