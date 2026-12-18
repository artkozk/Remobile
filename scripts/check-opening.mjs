// High-risk paths on throwaway SQLite databases. Do not pass server credentials to child processes.
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const python=process.env.PYTHON|| (process.platform==='win32'?'python':'python3');
const options=process.argv.slice(2);
if(options.some(v=>!['--xlsx','--spreadsheet'].includes(v)))throw Error('Use --xlsx and/or --spreadsheet.');
const cases=[
  ...(options.includes('--spreadsheet')?['test-transfer-spreadsheet']:[]),
  ...(options.includes('--xlsx')?['test-prepare-livesklad.py','test-livesklad-volume.py']:[]),
  'test-loopback-release','test-first-launch','test-session','test-local-sessions','test-staff','test-staff-ui',
  'test-registration','test-registration-ui','test-service-flow','test-shift-ui','test-workshop-ui',
  'test-action-priority','test-issue','test-opening-shift','test-sale-refunds','verify-sale-refunds','test-repair-quotes',
  'test-catalog-coverage','test-catalog-file','test-catalog-file-ui','test-parts-selection',
  'test-smart48-account','test-smart48-status','test-supplier-snapshots',
  'test-transfer','verify-transfer','test-access-archive-ui','test-legacy-import','test-backups',
  'test-owner-access.py','test-customer-api','test-customer-id','test-portal-release','test-portal-staff-ui','test-portal-ui',
  'test-unified-entry','test-print-customer',
];
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>
  /^(path|systemroot|windir|systemdrive|home|userprofile|localappdata|appdata|temp|tmp|tmpdir|lang|lc_all|comspec|pathext|playwright_browsers_path|browser_path|pythonpath|jspreadsheet_modules)$/i.test(k)));
env.PYTHONUTF8='1';
env.REMOBILE_TEST_PYTHON=process.env.REMOBILE_TEST_PYTHON||python;
const keep=!!process.env.CHECK_OUTPUT;
const dir=keep?resolve(process.env.CHECK_OUTPUT):mkdtempSync(join(tmpdir(),'remobile-opening-'));
let passed=0;
try{
  for(const name of cases){
    const py=name.endsWith('.py'),folder=join(dir,name);
    const file=join(root,'scripts',name+(py?'':'.mjs'));
    const args=py?['-B',file,...(name==='test-owner-access.py'?[process.execPath]:[])]:[file];
    const start=Date.now();
    const res=spawnSync(py?python:process.execPath,args,{cwd:root,timeout:180000,windowsHide:true,
      stdio:'inherit',env:{...env,VISUAL_DIR:folder,TRANSFER_VISUAL_DIR:folder,REFUND_VISUAL_DIR:folder}});
    if(res.status!==0)throw Error('Failed '+name+' after '+passed+' successful checks. '+(res.error?.code||''));
    console.log('PASS',name,Date.now()-start,'ms');
    passed++;
  }
  console.log('Opening checks passed:',passed,'of',cases.length);
}finally{
  if(!keep)rmSync(dir,{recursive:true,force:true});
}
