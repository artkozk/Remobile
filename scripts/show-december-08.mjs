// Run from a full checkout: node scripts/show-december-08.mjs <path-to-output.html>.
import { buildSync } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dest = process.argv[2];
if (!dest?.endsWith('.html')) throw Error('Укажите выходной файл .html');

const revisions = [
  ['363de669661f05cb5857d588d578ba18bd4648d3', '15:28'],
  ['556e37cce229d7d612e578c34e0de4639380f9d8', '19:52']
];
const adapter = `
import { demoState, executeCommand } from './server/domain.mjs';
import { periodFor, summarizePeriods } from './public/remobile/report-data.js';
const sessions = new Map();
const json = (object, status=200) => Response.json(object, { status });
window.fetch = async (path, opts={}) => {
  const {pathname, searchParams:q}=new URL(path, 'https://offline.invalid');
  const mode=q.get('mode') || 'real';
  if (!sessions.has(mode)) sessions.set(mode,{ revision:0, state:demoState() });
  const session=sessions.get(mode);
  try {
    if (pathname==='/api/workspace') {
      if (opts.method==='POST') {
        const {revision, command}=JSON.parse(opts.body);
        if (revision!==session.revision) return json(session,409);
        const result=executeCommand(session.state,command,'Учебный сотрудник');
        session.state=result.state;
        session.revision++;
        return json({...session,resultId:result.resultId});
      }
      if(q.get('view')==='history') return json({revision:session.revision,orders:session.state.orders,legacyCounts:{}});
      return json(session);
    }
    if (pathname==='/api/reports') {
      const period=periodFor(q.get('period')||'month',q.get('from'),q.get('to'));
      return json({period,...summarizePeriods(session.state,[],period)});
    }
    if (pathname==='/api/suppliers') return json({offers:[],suppliers:[]});
    if (pathname==='/api/pricing') return json({samples:[]});
    if (pathname==='/api/migration' && !opts.method) return json({records:[],total:0});
    return json({error:'В копии нет подключения к серверу и поставщикам.'},403);
  } catch(e) { return json({error:e.message},400); }
};
document.addEventListener('click', event=>{
  const link=event.target.closest('a');
  if (link && link.getAttribute('href')!=='#') event.preventDefault();
},true);
`;

function snapshot(ref) {
  const dir=mkdtempSync(join(tmpdir(),'remobile-history-'));
  try {
    const tar=execFileSync('git',['archive','--format=tar',ref,'public/remobile',
      ...['domain','launch','payroll','sales'].map(n=>'server/'+n+'.mjs')],{cwd:root,maxBuffer:16000000});
    execFileSync('tar',['-xf','-','-C',dir],{input:tar});
    const asset=name=>readFileSync(join(dir,'public','remobile',name));
    const code=buildSync({stdin:{contents:adapter+"\nrequire('./public/remobile/app.js');",resolveDir:dir},
      bundle:true,platform:'browser',format:'iife',target:'es2022',write:false,charset:'utf8'}).outputFiles[0].text;
    const css=name=>asset(name).toString().replace(/url\("\.\/([\w-]+\.woff2)"\)/g,
      (_,font)=>'url(data:font/woff2;base64,'+asset(font).toString('base64')+')');
    const license=ref===revisions[1][0]?'<!--\n'+asset('roboto-OFL.txt').toString()+'\n-->':'';
    return asset('index.html').toString()
      .replace(/<link rel="icon"[^>]+>/,'')
      .replace(/<link rel="stylesheet" href="\/remobile\/([\w.-]+)"([^>]*)>/g,
        (_,name,media)=>'<style'+media+'>'+css(name)+'</style>')
      .replace(/<script[^>]+><\/script>/,'')
      .replace('</body>',()=>license+'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script></body>');
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
const pages=revisions.map(([ref])=>snapshot(ref));
const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; frame-src about:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Remobile · 8 декабря 2026 · архив</title>
<style>
*{box-sizing:border-box}body{margin:0;display:flex;flex-direction:column;height:100dvh;font:14px system-ui;color:#fff;background:#172d45}
header{display:flex;align-items:center;gap:12px;padding:7px 15px;flex-wrap:wrap}
select{font:inherit;border:0;border-radius:4px;padding:5px;color:#142c46}
span{color:#d8e6f4;font-size:13px}iframe{width:100%;border:0;min-height:0;flex:1;background:white}
@media(max-width:640px){header{gap:4px 8px;padding:6px 9px}span{font-size:12px}}
</style></head><body>
<header><label for="version">Архив · 8 декабря 2026</label>
<select id="version">${revisions.map(([ref,time],i)=>'<option value="'+i+'">'+time+' МСК · '+ref.slice(0,7)+'</option>').join('')}</select>
<span>Только для сравнения. Оба режима учебные, все цены для примера. Смена версии и перезагрузка сбрасывают изменения.</span></header>
<iframe sandbox="allow-scripts allow-forms" title="Историческое рабочее место Remobile"></iframe>
<script>
const pages=${JSON.stringify(pages).replaceAll('<','\\u003c')};
const choice=document.querySelector('select');
function show(){document.querySelector('iframe').srcdoc=pages[choice.value]}
choice.addEventListener('change',show);show();
</script></body></html>`;
writeFileSync(dest,html);
console.log('8 декабря 2026',revisions.map(([ref])=>ref.slice(0,7)),Buffer.byteLength(html));
