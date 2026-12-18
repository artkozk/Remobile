import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export async function testPreview(run){
  const unpacked=process.argv[2]==='--unpacked'?resolve(process.argv[3]):null;
  const entry=unpacked?join(unpacked,'scripts','preview.mjs'):fileURLToPath(new URL('./preview.mjs',import.meta.url));
  const child=spawn(process.execPath,[entry,'0'],{
    cwd:unpacked||undefined,
    env:{SystemRoot:process.env.SystemRoot||'',REMOBILE_DB:'invalid/:forbidden',APP_ORIGIN:'https://invalid.invalid'},
    windowsHide:true,stdio:['ignore','pipe','pipe'],
  });
  const done=once(child,'exit');
  let timer;
  try{
    const origin=await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(new Error('Preview did not start')),12000);
      child.on('error',reject);
      child.on('exit',()=>reject(new Error('Preview exited before startup')));
      let output='';
      child.stdout.on('data',chunk=>{
        output+=chunk;
        const match=/http:\/\/127\.0\.0\.2:\d+(?=\/)/.exec(output);
        if(match)resolve(match[0]);
      });
    });
    clearTimeout(timer);
    await run(origin);
  }finally{
    clearTimeout(timer);
    child.kill();
    await done;
  }
}
