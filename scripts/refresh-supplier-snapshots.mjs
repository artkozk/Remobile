import {openDatabase} from '../server/self-host/database.mjs';
import {refreshSupplierSnapshots} from '../server/suppliers/snapshots.mjs';

const limit=Number(process.env.REMOBILE_SUPPLIER_REFRESH_LIMIT||24);
if(!Number.isInteger(limit)||limit<1||limit>48)throw new Error('Set a supplier refresh limit between 1 and 48.');
const db=openDatabase(process.env.REMOBILE_DB||'/var/lib/remobile/remobile.sqlite');
try{
  const result=await refreshSupplierSnapshots(db,{limit});
  console.log(JSON.stringify(result));
  if(result.failed&&!result.updated)process.exitCode=1;
}finally{db.close();}
