const encoder=new TextEncoder(),decoder=new TextDecoder(),aad=encoder.encode('remobile-private-bridge-v1');
export function toBase64(bytes){const chunks=[];for(let i=0;i<bytes.length;i+=16384)chunks.push(String.fromCharCode(...bytes.subarray(i,i+16384)));return btoa(chunks.join(''));}
export function fromBase64(value){if(typeof value!=='string')throw Error('Invalid envelope');const text=atob(value.replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(text,c=>c.charCodeAt(0));}
async function importKey(secret){const raw=fromBase64(secret);if(raw.length!==32)throw Error('Invalid bridge key');return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
export async function sealBridge(meta,body,secret){
  const header=encoder.encode(JSON.stringify(meta));if(header.length>16384)throw Error('Bridge metadata too large');const data=new Uint8Array(4+header.length+body.length);new DataView(data.buffer).setUint32(0,header.length);data.set(header,4);data.set(body,4+header.length);const nonce=crypto.getRandomValues(new Uint8Array(12)),key=await importKey(secret),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,additionalData:aad},key,data);return {v:1,n:toBase64(nonce),c:toBase64(new Uint8Array(cipher))};
}
export async function openBridge(envelope,secret){
  if(envelope?.v!==1)throw Error('Invalid envelope');const nonce=fromBase64(envelope.n);if(nonce.length!==12)throw Error('Invalid nonce');const key=await importKey(secret),plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:nonce,additionalData:aad},key,fromBase64(envelope.c)));if(plain.length<4)throw Error('Invalid message');const size=new DataView(plain.buffer).getUint32(0);if(size>16384||size+4>plain.length)throw Error('Invalid metadata');return {meta:JSON.parse(decoder.decode(plain.subarray(4,4+size))),body:plain.subarray(4+size)};
}
export async function compressBody(body){if(!body)return new Uint8Array();return new Uint8Array(await new Response(body.pipeThrough(new CompressionStream('gzip'))).arrayBuffer());}
export const decompressBody=body=>new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'));
