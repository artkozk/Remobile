import {existsSync} from 'node:fs';
import {openDatabase} from '../server/self-host/database.mjs';
import {checkSmart48} from '../server/suppliers/smart48-status.mjs';

// Run under the supplier refresh service's user and environment. No CRM user,
// CRM password, supplier credentials or search parameters are accepted on argv.
if(process.argv.length!==2||!process.env.REMOBILE_DB||!existsSync(process.env.REMOBILE_DB)){
  console.error('Укажите существующую базу службы через REMOBILE_DB. Запустите проверку без аргументов.');
  process.exitCode=2;
}else{
  let db;
  try{
    db=openDatabase(process.env.REMOBILE_DB);
    const result=await checkSmart48(db);
    console.log(JSON.stringify(result));
    if(result.status!=='verified')process.exitCode=1;
  }catch{
    console.error('Не удалось проверить Smart48. Проверьте конфигурацию службы и доступ к базе.');
    process.exitCode=1;
  }finally{db?.close();}
}
