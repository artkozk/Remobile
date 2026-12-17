import {randomBytes} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createInterface} from 'node:readline/promises';
import {Writable} from 'node:stream';
import {passwordHash} from '../server/self-host/auth.mjs';

const port=7120,home=resolve('.remobile-local'),file=resolve(home,'owner.json');
mkdirSync(home,{recursive:true,mode:0o700});
if(!existsSync(file)){
  if(!process.stdin.isTTY)throw Error('Для первого запуска нужен интерактивный терминал.');
  const quiet=new Writable({write(chunk,encoding,callback){callback();}});
  const terminal=createInterface({input:process.stdin,output:quiet,terminal:true,historySize:0});
  try{
    console.log('Локальная база Remobile. Логин владельца owner.');
    process.stdout.write('Придумайте пароль от 12 до 200 символов. Ввод скрыт. ');
    const password=await terminal.question('');
    if(password.trim().length<12||password.length>200)throw Error('Проверьте длину пароля.');
    process.stdout.write('\nПовторите пароль. ');
    if(password!==await terminal.question(''))throw Error('Пароли различаются.');
    const config={hash:passwordHash(password),secret:randomBytes(48).toString('base64url')};
    writeFileSync(file,JSON.stringify(config),{flag:'wx',mode:0o600});
    console.log();
  }finally{terminal.close();}
}
process.env.REMOBILE_LOCAL_ONLY='1';
delete process.env.REMOBILE_BRIDGE_KEY;
const {hash,secret}=JSON.parse(readFileSync(file,'utf8'));
const {startServer}=await import('../server/self-host/index.mjs');
const origin='http://127.0.0.1:'+port;
const server=startServer({username:'owner',hash,secret,origin,port,host:'127.0.0.1',dbPath:resolve(home,'local.sqlite')});
server.once('listening',()=>console.log('Откройте '+origin+' в браузере. Вход по имени owner. Остановить сервер можно клавишами Ctrl+C.'));
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.remobileShutdown(()=>process.exit(0)));
