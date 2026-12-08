import {spawn} from 'node:child_process';
import {writeFileSync,renameSync} from 'node:fs';
const binary=process.env.CLOUDFLARED||'/opt/remobile/runtime/cloudflared',path=process.env.REMOBILE_ORIGIN_FILE||'/opt/remobile/data/tunnel-origin';
const child=spawn(binary,['tunnel','--no-autoupdate','--protocol','http2','--url','http://127.0.0.1:'+(process.env.PORT||2160)],{stdio:['ignore','pipe','pipe']});
function log(chunk){const text=chunk.toString(),url=text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/)?.[0];if(url){writeFileSync(path+'.tmp',url+'\n',{mode:0o600});renameSync(path+'.tmp',path);console.log('Remobile HTTPS: '+url);}process.stderr.write(text);}
child.stdout.on('data',log);child.stderr.on('data',log);child.on('close',code=>process.exit(code||1));process.on('SIGTERM',()=>child.kill('SIGTERM'));process.on('SIGINT',()=>child.kill('SIGTERM'));
