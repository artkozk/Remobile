import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {openBridge,sealBridge,compressBody,decompressBody} from '../bridge-crypto.mjs';
export function createBridgeHandler({key,handle,getOrigin,now=Date.now}){
  const seen=new Map();
  return async request=>{
    if(request.method==='GET'&&new URL(request.url).pathname==='/health')return Response.json({ok:true,bridge:'Remobile'});
    if(request.method!=='POST'||new URL(request.url).pathname!=='/bridge')return new Response('Not found',{status:404});
    try{
      let size=0;const chunks=[];for await(const chunk of request.body){size+=chunk.length;if(size>2000000)return new Response('Request too large',{status:413});chunks.push(chunk);}const raw=Buffer.concat(chunks),decoded=await openBridge(JSON.parse(raw.toString()),key),m=decoded.meta;
      if(typeof m.id!=='string'||m.id.length>100||!Number.isFinite(m.at)||Math.abs(now()-m.at)>60000||seen.has(m.id)||!['GET','HEAD','POST'].includes(m.method)||typeof m.path!=='string'||!m.path.startsWith('/')||m.path.startsWith('//')||m.path.length>3000)return new Response('Unauthorized',{status:401});
      for(const [id,time]of seen)if(now()-time>60000)seen.delete(id);if(seen.size>=3000)return new Response('Busy',{status:429});seen.set(m.id,now());
      const headers=new Headers();for(const [name,value]of m.headers||[])if(['content-type','cookie'].includes(name.toLowerCase()))headers.set(name,value);if(m.method==='POST')headers.set('origin',getOrigin());
      const input=new Request(getOrigin()+m.path,{method:m.method,headers,...(m.gzip&&['POST'].includes(m.method)?{body:decompressBody(decoded.body),duplex:'half'}:{})}),response=await handle(input,{ip:'private-bridge',trustedStaff:m.staff===true});
      const selected=[];for(const name of ['content-type','content-disposition','location','set-cookie']){const value=response.headers.get(name);if(value&&(name!=='set-cookie'||value.startsWith('remobile_session=')))selected.push([name,value]);}
      const empty=!response.body||[204,304].includes(response.status),body=empty?new Uint8Array():await compressBody(response.body),envelope=await sealBridge({id:m.id,at:now(),status:response.status,headers:selected,empty},body,key);
      return Response.json(envelope,{headers:{'Cache-Control':'no-store'}});
    }catch{return new Response('Unauthorized',{status:401});}
  };
}
export function startBridge({key,handle,getOrigin,port=2162}){
  const handler=createBridgeHandler({key,handle,getOrigin}),server=createServer({requestTimeout:15000,headersTimeout:10000,keepAliveTimeout:5000},async(req,res)=>{try{const request=new Request('http://bridge'+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})}),response=await handler(request);res.writeHead(response.status,Object.fromEntries(response.headers));if(response.body)Readable.fromWeb(response.body).pipe(res);else res.end();}catch{res.writeHead(503);res.end();}});server.maxConnections=60;server.listen(port,'0.0.0.0');return server;
}
