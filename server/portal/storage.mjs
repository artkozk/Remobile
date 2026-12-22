import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {chmodSync,existsSync,realpathSync,statSync} from 'node:fs';
import {createCustomerApi} from './customer.mjs';

// The portal has its own file. Never initialise customer tables in the CRM.
export function openPortal({db,dbPath,portalDbPath,origin,alias=''}){
  if(!dbPath||!portalDbPath||resolve(dbPath)===resolve(portalDbPath))throw Error('Separate portal database required');
  if(existsSync(portalDbPath)){
    const info=statSync(portalDbPath);
    if(!info.isFile()||info.nlink!==1||realpathSync(portalDbPath)===realpathSync(dbPath))
      throw Error('Invalid portal database path');
  }
  const sqlite=new DatabaseSync(portalDbPath);
  try{
    if(process.platform!=='win32')chmodSync(portalDbPath,0o600);
    sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
    if(sqlite.prepare("SELECT 1 FROM sqlite_schema WHERE name='remobile_workspaces'").get())throw Error('Incorrect database');
    const api=createCustomerApi({db,sqlite,origin,alias});
    return {...api,close:()=>sqlite.close()};
  }catch(e){sqlite.close();throw e;}
}
