import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {openDatabase} from '../server/self-host/database.mjs';
import {loadWorkspace} from '../server/workspace.mjs';
import {createBackupResponse} from '../server/launch.mjs';
const folder=mkdtempSync(join(tmpdir(),'remobile-backup-'));
const path=name=>join(folder,name);
const employees=['Мастер тестовой смены'];
try{
  const db=openDatabase(path('source.sqlite'));
  const {state}=await loadWorkspace(db,'real',false);
  state.settings.employees=employees;
  db.sqlite.prepare('UPDATE remobile_workspaces SET data=? WHERE id=?').run(JSON.stringify(state),'real');
  const json=await (await createBackupResponse(db,'real')).text();
  writeFileSync(path('data.json'),json);
  execFileSync(process.execPath,['scripts/backup-self-host.mjs'],{env:{...process.env,REMOBILE_DB:path('source.sqlite'),REMOBILE_BACKUPS:folder}});
  db.close();
  const snapshots=readdirSync(folder).filter(file=>file.endsWith('.sqlite.gz'));
  assert.equal(snapshots.length,1);
  writeFileSync(path('from-db.sqlite'),gunzipSync(readFileSync(path(snapshots[0]))));
  execFileSync(process.execPath,['scripts/restore-self-host.mjs',path('data.json'),path('from-json.sqlite')]);
  for(const name of ['from-db.sqlite','from-json.sqlite']){
    const restored=openDatabase(path(name));
    try{
      assert.equal(restored.sqlite.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
      const data=await loadWorkspace(restored,'real',false);
      assert.deepEqual(data.state.settings.employees,employees);
      assert.deepEqual(data.state,state);
    }finally{restored.close();}
  }
  console.log('Checked compressed SQLite snapshot and JSON restore with custom employee list.');
}finally{rmSync(folder,{recursive:true,force:true});}
