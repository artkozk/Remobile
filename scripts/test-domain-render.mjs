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
  assert.ok(login.includes('/cabinet/#staff')&&login.includes('/api/customer/'));
  assert.ok(login.includes('name="robots" content="noindex"'));
}
console.log('Public domain rendering passed for '+paths.length+' paths and the sign-in form on two origins.');
