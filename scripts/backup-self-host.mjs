import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readdirSync,statSync,unlinkSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createReadStream,createWriteStream} from 'node:fs';
import {createGzip} from 'node:zlib';
import {pipeline} from 'node:stream/promises';
const database=process.env.REMOBILE_DB||'/opt/remobile/data/remobile.sqlite',folder=resolve(process.env.REMOBILE_BACKUPS||'/opt/remobile/backups');mkdirSync(folder,{recursive:true});
const stamp=new Date().toISOString().replace(/[:.]/g,'-'),target=resolve(folder,'remobile-'+stamp+'.sqlite');if(dirname(target)!==folder)throw Error('Invalid backup path');
const db=new DatabaseSync(database);try{db.prepare('VACUUM INTO ?').run(target);}finally{db.close();}
await pipeline(createReadStream(target),createGzip(),createWriteStream(target+'.gz'));unlinkSync(target);
const files=readdirSync(folder).filter(x=>/^remobile-[\dTZ-]+\.sqlite\.gz$/.test(x)).sort().reverse();for(const file of files.slice(14)){const path=resolve(folder,file);if(dirname(path)!==folder)throw Error('Invalid rotation path');if(statSync(path).isFile())unlinkSync(path);}
console.log('Backup completed. Retained daily copies: '+Math.min(14,files.length));
