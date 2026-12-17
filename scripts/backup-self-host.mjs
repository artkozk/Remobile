import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readdirSync,statSync,unlinkSync,renameSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createReadStream,createWriteStream} from 'node:fs';
import {createGzip} from 'node:zlib';
import {pipeline} from 'node:stream/promises';
process.umask(0o077);
const database=process.env.REMOBILE_DB||'/opt/remobile/data/remobile.sqlite',folder=resolve(process.env.REMOBILE_BACKUPS||'/opt/remobile/backups');mkdirSync(folder,{recursive:true});
const stamp=new Date().toISOString().replace(/[:.]/g,'-'),target=resolve(folder,'remobile-'+stamp+'.sqlite');if(dirname(target)!==folder)throw Error('Invalid backup path');
if(!statSync(database).isFile())throw Error('Missing source database');
const db=new DatabaseSync(database,{readOnly:true});
try{
  db.exec('PRAGMA busy_timeout=5000');
  db.prepare('SELECT revision FROM remobile_workspaces LIMIT 1').get();
  db.prepare('VACUUM INTO ?').run(target);
}finally{db.close();}
const snapshot=new DatabaseSync(target,{readOnly:true});
try{
  if(snapshot.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid SQLite snapshot');
}finally{snapshot.close();}
await pipeline(createReadStream(target),createGzip(),createWriteStream(target+'.gz.partial',{flags:'wx',mode:0o600}));
renameSync(target+'.gz.partial',target+'.gz');unlinkSync(target);
const files=readdirSync(folder).filter(x=>/^remobile-[\dTZ-]+\.sqlite\.gz$/.test(x)).sort().reverse();for(const file of files.slice(14)){const path=resolve(folder,file);if(dirname(path)!==folder)throw Error('Invalid rotation path');if(statSync(path).isFile())unlinkSync(path);}
console.log('Backup completed. Retained daily copies: '+Math.min(14,files.length));
