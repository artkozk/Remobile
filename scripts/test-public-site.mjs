// Public copy and integration checks with no socket, database or credentials.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {render,paths,searchItems} from '../server/portal/site.mjs';

const origin='https://service.invalid';
const {pages}=JSON.parse(readFileSync(new URL('../server/portal/catalog.json',import.meta.url)));
assert.equal(paths.length,134);
let rows=0,modelPages=0,forms=0;
for(const page of pages){
  const html=render(page.path,origin,{staffLogin:true});
  assert.doesNotMatch(html,/\{\{|\bon\w+=|<script(?! type="module" src="\/portal\/site.js"><\/script>)|<iframe|<style|style=|mc\.yandex|fonts\.google|А ещё планшетов|Цены предварительные/iu,page.path);
  assert.match(html,/href="\/cabinet\/"/);
  assert.ok(html.includes('href="/portal/original.css"'));
  if(page.path==='/'){
    for(const text of ['Рассчитать стоимость','Оставить заявку','Наш сервис','Отзывы наших клиентов','id="catalog"'])
      assert.ok(html.includes(text),text);
  }
  if(html.includes('href="#contact-form"'))assert.ok(html.includes('id="contact-form"'),page.path);
  if(html.includes('id="contact-form"')){
    forms++;
    for(const token of ['action="/api/customer/feedback"','name="consent"','name="contact"','name="message"','id="thanks"'])
      assert.ok(html.includes(token),page.path+' '+token);
    assert.equal(html.split(' selected>').length,2,page.path);
  }
  if(page.kind!=='model')continue;
  modelPages++;
  assert.match(html,/Это окончательная цена/);
  const item=searchItems.find(i=>i.path===page.path);
  assert.equal(item.price,page.listPrice||page.price||'');
  for(const layout of ['desktop','mobile']){
    const entries=html.split('data-service="'+layout+'"').slice(1);
    assert.equal(entries.length,page.services.length,page.path);
    for(const [index,s] of page.services.entries()){
      const price=entries[index].split(' amount">')[1].split('</p>')[0].replaceAll('&nbsp;',' ');
      assert.equal(price,s.price,page.path+' '+s.name);
    }
  }
  rows+=page.services.length;
}
assert.deepEqual({rows,modelPages,forms},{rows:1254,modelPages:103,forms:119});
console.log('Public pages passed: 134 pages, 103 model pages, 1,254 rows per layout and 119 forms.');
