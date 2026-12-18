import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,mkdtempSync,readdirSync,statSync,unlinkSync,linkSync,rmSync,createReadStream,createWriteStream,constants,copyFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {createGzip} from 'node:zlib';
import {pipeline} from 'node:stream/promises';

process.umask(0o077);
const database=process.env.REMOBILE_DB||'/opt/remobile/data/remobile.sqlite';
const folder=resolve(process.env.REMOBILE_BACKUPS||'/opt/remobile/backups');
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const target=join(folder,'remobile-'+stamp+'.sqlite.gz');
if(!statSync(database).isFile())throw Error('Missing source database');
mkdirSync(folder,{recursive:true});
const temporary=mkdtempSync(join(folder,'.remobile-snapshot-'));
const copy=join(temporary,'copy.sqlite'),partial=join(temporary,'archive.gz.partial');
try{
  const db=new DatabaseSync(database,{readOnly:true});
  try{
    db.exec('PRAGMA busy_timeout=5000');
    db.prepare('SELECT revision FROM remobile_workspaces LIMIT 1').get();
    db.prepare('VACUUM INTO ?').run(copy);
  }finally{db.close();}

  // Keep staff and audit history. Session digests could revive old cookies after a restore.
  // Only the private copy is changed, never the active database.
  const snapshot=new DatabaseSync(copy);
  try{
    snapshot.exec('PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON');
    const present=snapshot.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?");
    for(const table of ['remobile_sessions','remobile_staff_invitations']){
      if(present.get(table))snapshot.exec('DELETE FROM '+table);
    }
    if(snapshot.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid SQLite snapshot');
  }finally{snapshot.close();}
  await pipeline(createReadStream(copy),createGzip(),createWriteStream(partial,{flags:'wx',mode:0o600}));
  // Both paths share the backup filesystem. An existing name cannot be overwritten.
  try{linkSync(partial,target);}
  catch(error){
    if(!['EPERM','ENOTSUP','ENOSYS'].includes(error.code))throw error;
    copyFileSync(partial,target,constants.COPYFILE_EXCL);
  }
}finally{
  if(dirname(temporary)===folder)rmSync(temporary,{recursive:true,force:true});
}
const pattern=/^remobile-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.sqlite\.gz$/;
const files=readdirSync(folder,{withFileTypes:true}).filter(entry=>entry.isFile()&&pattern.test(entry.name)).map(entry=>entry.name).sort().reverse();
for(const name of files.slice(14))unlinkSync(join(folder,name));
console.log('Backup completed. Retained daily copies: '+Math.min(14,files.length));
