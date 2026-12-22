"""Build the offline acceptance handbook with markdown-it-py."""
from pathlib import Path
from html import escape
import argparse, re
from markdown_it import MarkdownIt

base=Path(__file__).resolve().parents[1]
folder=base/'docs'
def make(output):
    def current(stem):
        return (folder/(stem+'.md')).read_text(encoding='utf-8').split('<!-- draft-history -->')[0]
    md=MarkdownIt("commonmark",{'html':False}).enable('table')
    spec=current('quick-shift-spec')
    main=spec.split('\n## ')[1:]
    sections=[(key.split('\n',1)[0],key.split('\n',1)[1]) for key in main]
    count=len(re.findall(r'^\|[А-Я]\d\d\|',spec,re.M))
    assert count==90
    annex=[('Протокол приёмки','quick-shift-result'),('Сценарий PS4','quick-shift-check'),('Источники Лайвсклада','quick-intake-data'),('Устройства','device-picker'),('Поиск и сокращения','gaming-search'),('Жалобы и поля','fault-suggestions'),('Работы и цены','work-picker'),('Поступление и продажа','stock-payment-choices'),('Карта действий','control-map')]
    intro=spec.split('\n## ')[0].split('\n',1)[1]
    items=[(title,current(stem).split('\n',1)[1],stem) for title,stem in annex]
    items.extend((title,text,'spec'+str(i+1)) for i,(title,text) in enumerate(sections))
    sections=[]; nav=[]
    for i,(title,description,slug) in enumerate(items):
        if i==0:nav.append('<b>Проверка и инструкции</b>')
        if i==len(annex):nav.append('<b>Задание · '+str(count)+' критериев</b>')
        nav.append(f'<a href="#{slug}">{escape(title)}</a>')
        body=md.render(description)
        for _,link in annex:
            body=body.replace(f'href="{link}.md"',f'href="#{link}"')
        body=body.replace('href="quick-shift-spec.md"','href="#spec1"')
        body=re.sub(r'href="(?!https://|#)([^"]+)"',lambda m:'href="https://github.com/artkozk/Remobile/blob/main/'+('' if m[1].startswith('../') else 'docs/')+m[1].removeprefix('../')+'"',body)
        body=body.replace('<table>', '<div class="table"><table>').replace('</table>', '</table></div>')
        sections.append(f'<section id="{slug}"><h2>{escape(title)}</h2>{body}</section>')
    page=template.replace('NAVLINKS',''.join(nav)).replace('INTRO',md.render(intro)).replace('DOCUMENTS',''.join(sections))
    output.write_text(page,encoding='utf-8')
    print(output.name,count,'criteria',len(items),'sections')

template='''<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Remobile · Приёмка рабочей смены</title><style>
*{box-sizing:border-box}[hidden]{display:none!important}html{scroll-padding-top:80px}body{margin:0;font:15px/1.53 "Segoe UI",Arial,sans-serif;color:#14233b}a{color:#124eac;text-underline-offset:3px}header{position:sticky;top:0;z-index:5;background:white;border-bottom:1px solid #dae1ec}
header div,main{max-width:1480px;margin:auto;padding:0 28px}header div{display:flex;align-items:center;gap:20px;min-height:64px}header strong{font-size:21px;color:#0c5099;letter-spacing:-.6px}
input,button{font:inherit;border:1px solid #aebdd0;background:white;min-height:38px;border-radius:6px;padding:5px 12px;color:inherit}input{width:min(420px,55vw);margin-left:auto;min-width:0}button{cursor:pointer}button:hover,nav a:hover,tbody tr:hover{background:#edf5ff}
main{display:grid;grid-template-columns:255px 1fr;gap:40px}nav{align-self:start;position:sticky;top:66px;max-height:calc(100vh - 66px);overflow:auto;padding:16px 10px 24px 0}nav b,nav a{display:block;font-size:14px;padding:6px 10px}nav b{margin:8px 0 4px;color:#425870}nav a{text-decoration:none;border-radius:5px}nav a.current{background:#e2efff;color:#144394;font-weight:600}article{min-width:0;overflow-wrap:anywhere;padding:24px 0 90px}
h1{font-size:29px;letter-spacing:-.7px;margin:0}h2{font-size:23px;margin:0 0 18px;line-height:1.28}h3{font-size:18px}p,li{max-width:90ch}li+li{margin-top:8px}article>p,output{color:#4b617c}output{display:block}section{border-top:1px solid #d5deea;margin:24px 0 30px;padding-top:24px}.table{margin:14px 0 22px;overflow:auto}table{width:100%;border-spacing:0;border-bottom:1px solid #ccd7e4;font-size:14px;line-height:1.48}td,th{padding:10px 12px;vertical-align:top;text-align:left;border-top:1px solid #dbe3ee}th{background:#edf4fb;color:#213b60;font-weight:600}td:first-child{color:#143e70;font-weight:600}
code{font:13px/1.5 Consolas,monospace;color:#34455c;background:#f1f5fa;padding:1px 3px}pre{white-space:pre-wrap}td:first-child{min-width:52px}header a{display:none}
@media(max-width:850px){header div,main{padding:0 14px}header div{gap:9px}header a{display:block;font-size:14px}header strong{font-size:16px}header button{display:none}main{display:flex;flex-direction:column;gap:0}article{order:-1;padding:20px 0}nav{width:100%;position:static;max-height:none}h1{font-size:24px}h2{font-size:21px}table,tbody,tr,td{display:block}tr{padding:12px 0;border-top:1px solid #ccd7e4}thead{display:none}td{border:0;padding:4px 0}td::before{display:block;content:attr(data-caption);color:#445a73;font-size:12px;font-weight:600}td:first-child{font-size:16px}}
@media print{header,nav,output{display:none}main{display:block;padding:0}article{padding:0}h2,h3{break-after:avoid}.table{overflow:visible}tr,li{break-inside:avoid}td,th{font-size:10pt;padding:4px}body{font-size:11pt}}
</style></head>
<body><header><div><strong>Remobile</strong><a href="#nav">Разделы</a><input type="search" aria-label="Поиск по заданию и протоколу" placeholder="Поиск по тексту или коду"><button onclick="print()">Печать</button></div></header>
<main><nav id="nav" aria-label="Содержание">NAVLINKS</nav><article><h1>Рабочая смена · ТЗ и приёмка</h1>INTRO<output aria-live="polite"></output>DOCUMENTS</article></main>
<script>
const all=(s,p=document)=>[...p.querySelectorAll(s)],q=document.querySelector('input'),out=document.querySelector('output');
for(const t of all('table')){
 const labels=all('th',t).map(x=>x.textContent);
 for(const row of all('tbody tr',t))all('td',row).forEach((el,i)=>el.dataset.caption=labels[i]||'');
}
const clean=x=>x.toLowerCase().replaceAll('ё','е');
const parts=all('section').map(s=>({s,text:clean(s.textContent),rows:all('tbody tr',s),a:document.querySelector('nav a[href="#'+s.id+'"]')}));
function filter(){
 const k=clean(q.value.trim());let count=0;
 for(const {s,text,rows,a} of parts){
   s.hidden=a.hidden=!text.includes(k);
   if(s.hidden)continue;
   count++;
   for(const table of all('table',s)){
     const match=all('tbody tr',table).filter(row=>clean(row.textContent).includes(k));
     for(const row of all('tbody tr',table))row.hidden=!!match.length&&!match.includes(row);
   }
 }
 out.textContent=k?'Разделов найдено · '+count+' из '+parts.length:'';
}
q.oninput=()=>{filter();window.scrollTo(0,0)};
function mark(){for(const {s,a} of parts)a.classList.toggle('current',s.id===(location.hash.slice(1)||parts[0].s.id))}
window.onhashchange=mark;mark();
document.querySelector('article').onclick=e=>{if(e.target.closest('a[href^="#"]')){q.value='';filter()}};
</script></body></html>'''
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    make(parser.parse_args().output)
