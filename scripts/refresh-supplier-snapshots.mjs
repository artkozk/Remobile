import {lstatSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../server/self-host/database.mjs';
import {smart48Session} from '../server/suppliers/smart48-session.mjs';
import {refreshSupplierSnapshots} from '../server/suppliers/snapshots.mjs';

// openDatabase initializes missing files and tables. A scheduled job must not
// silently create a new workspace if the deployment points to the wrong file.
function existingWorkspace(path){
  if(!path||!isAbsolute(path))return false;
  let source;
  try{
    if(!lstatSync(path).isFile())return false;
    source=new DatabaseSync(path,{readOnly:true});
    return !!source.prepare("SELECT 1 FROM remobile_workspaces WHERE id='real'").get()&&
      source.prepare("SELECT count(*) n FROM sqlite_schema WHERE type='table' AND name IN ('remobile_supplier_snapshots','remobile_smart48_status')").get().n===2;
  }catch{return false;}
  finally{source?.close();}
}

const limit=Number(process.env.REMOBILE_SUPPLIER_REFRESH_LIMIT||24),path=process.env.REMOBILE_DB;
if(process.argv.length!==2||!Number.isInteger(limit)||limit<1||limit>48){
  console.error('Укажите лимит от 1 до 48 в REMOBILE_SUPPLIER_REFRESH_LIMIT. Запуск без аргументов.');
  process.exitCode=2;
}else if(![undefined,'0','1'].includes(process.env.REMOBILE_SMART48_REQUIRE_ACCOUNT)||smart48Session?.configured===false){
  console.error('Smart48: проверьте режим и обе настройки кабинета. Обновление не запускалось.');
  process.exitCode=2;
}else if(!existingWorkspace(path)){
  console.error('Проверьте REMOBILE_DB, доступ к рабочей базе и миграции службы.');
  process.exitCode=2;
}else{
  let db;
  try{
    db=openDatabase(path);
    const result=await refreshSupplierSnapshots(db,{limit,details:true});
    console.log(JSON.stringify(result));
    if(result.failed)process.exitCode=1;
  }catch{
    console.error('Не удалось выполнить обновление поставщиков. Проверьте конфигурацию службы и доступ к базе.');
    process.exitCode=1;
  }finally{db?.close();}
}
