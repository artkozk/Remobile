import assert from 'node:assert/strict';
import {connect} from 'node:http2';
import {once} from 'node:events';

const domain=process.argv.includes('--alias')?'e-rd.ru':'remobile48.ru';
const session=connect('https://'+domain);
session.setTimeout(12000,()=>session.destroy(new Error('TLS / HTTP2 timeout')));
try{
  await once(session,'connect');
  assert.equal(session.socket.authorized,true);
  assert.equal(session.alpnProtocol,'h2');
  for(const name of [domain,domain+':443']){
    for(const [path,expected] of [['/',200],['/cabinet/',200],['/office/',302],['/remobile/http-client.js',200],['/api/workspace',401]]){
      const req=session.request({':method':'GET',':authority':name,':path':path});
      const [headers]=await once(req,'response');
      req.resume();
      await once(req,'end');
      assert.equal(headers[':status'],expected,name+path+' '+headers[':status']);
      if(expected===302)assert.equal(headers.location,'https://'+domain+'/cabinet/#login');
    }
    console.log('HTTP/2',name,'public, cabinet, office, JS and private API passed');
  }
}finally{session.destroy();}
