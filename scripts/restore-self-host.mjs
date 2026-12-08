import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openDatabase} from '../server/self-host/database.mjs';
const [source,target]=process.argv.slice(2);if(!source||!target)throw new Error('Usage: node scripts/restore-self-host.mjs backup.json database.sqlite');
const backup=JSON.parse(readFileSync(resolve(source),'utf8'));if(backup.format!=='remobile-backup-v1'||backup.mode!=='real'||!backup.workspace?.state||!Array.isArray(backup.records)||!Array.isArray(backup.imports))throw new Error('Invalid complete Remobile backup.');
if(backup.records.length!==backup.counts.legacyRecords||backup.imports.length!==backup.counts.importRuns)throw new Error('Backup counts do not match.');
const db=openDatabase(resolve(target));if(db.sqlite.prepare('SELECT COUNT(*) n FROM remobile_workspaces').get().n||db.sqlite.prepare('SELECT COUNT(*) n FROM remobile_legacy').get().n)throw new Error('Destination must be empty. Existing data was not changed.');
db.sqlite.exec('BEGIN');try{
  const state=backup.workspace.state;state.settings.employees=['Артемий','Данил'];
  db.sqlite.prepare('INSERT INTO remobile_workspaces(id,revision,data,updated_at) VALUES(?,?,?,?)').run('real',backup.workspace.revision,JSON.stringify(state),backup.workspace.updatedAt);
  const imported=db.sqlite.prepare('INSERT INTO remobile_imports(id,kind,expected,completed,created_at) VALUES(?,?,?,?,?)');for(const r of backup.imports)imported.run(r.id,r.kind,r.expected,r.completed,r.created_at);
  const record=db.sqlite.prepare('INSERT INTO remobile_legacy(id,run_id,kind,location,external_id,sort_at,search_text,data) VALUES(?,?,?,?,?,?,?,?)');for(const r of backup.records)record.run(r.id,r.run_id,r.kind,r.location,r.external_id,r.sort_at,r.search_text,JSON.stringify(r.data));
  db.sqlite.exec('COMMIT');console.log(JSON.stringify({restored:true,revision:backup.workspace.revision,operationalOrders:state.orders.length,archive:backup.records.length,imports:backup.imports.length}));
}catch(error){db.sqlite.exec('ROLLBACK');throw error;}finally{db.close();}
