import assert from 'node:assert/strict';
import {paths,render} from '../server/portal/site.mjs';

for (const origin of ['https://e-rd.ru','https://service.example.test']) {
  for (const path of paths) {
    const html=render(path,origin,{staffLogin:true});
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'),path);
    assert.ok(html.includes('property="og:url" content="'+origin+path+'"'),path);
    if (path==='/politika-konfidencialnosti/') {
      assert.ok(html.includes('пользователей сайта '+new URL(origin).hostname+' '));
      assert.ok(!html.includes('remobile48.ru'));
    }
  }
  const login=render('/cabinet/',origin,{staffLogin:true});
  assert.equal(login.split('action="/api/sign-in"').length-1,1);
  assert.doesNotMatch(login,/data-tab="(?:staff|customer)"|staff-fields|action="\/api\/(?:login|customer\/login)"/);
  for (const link of ['/cabinet/#login','/login#register','/api/customer/activate','/api/customer/register'])assert.ok(login.includes(link));
  const isolated=render('/cabinet/',origin);
  assert.ok(isolated.includes('action="/api/customer/login"'));
  for (const link of ['/api/sign-in','/cabinet/#login','/login#register'])assert.ok(!isolated.includes(link));
  assert.ok(login.includes('name="robots" content="noindex"'));
}
console.log('Public domain rendering passed for '+paths.length+' paths and the sign-in form on two origins.');
