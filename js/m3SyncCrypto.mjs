// Standard browser Web Crypto. The enrollment code is generated, never a human-chosen password.
const utf8=new TextEncoder();
const scope='red-thread-agency:M3:save-sync:v1';
export function b64(data){
  let s='';
  const v=new Uint8Array(data);
  for(let i=0;i<v.length;i+=8192)s+=String.fromCharCode(...v.subarray(i,i+8192));
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export const generate=()=>b64(crypto.getRandomValues(new Uint8Array(24)));
export async function derive(code){
  if(typeof code!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(code))throw new Error('请输入完整的 32 位同步密码。');
  const input=await crypto.subtle.importKey('raw',unb64(code),'HKDF',false,['deriveKey','deriveBits']);
  const params=label=>({name:'HKDF',hash:'SHA-256',salt:utf8.encode(scope),info:utf8.encode(label)});
  const key=await crypto.subtle.deriveKey(params('encryption'),input,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const token=b64(await crypto.subtle.deriveBits(params('authentication'),input,256));
  return {key,token};
}
const cap=12*1024*1024;
async function transform(bytes,stream){
  const r=new Blob([bytes]).stream().pipeThrough(stream).getReader(),chunks=[];
  let size=0;
  while(true){
    const {done,value}=await r.read();
    if(done)break;
    size+=value.byteLength;
    if(size>cap){await r.cancel();throw new Error('存档过大，请继续使用 JSON 备份。');}
    chunks.push(value);
  }
  return new Blob(chunks).arrayBuffer();
}
const aad=(slot,revision)=>utf8.encode(JSON.stringify([scope,slot,revision]));
export async function seal(key,raw,slot,revision){
  const bytes=utf8.encode(raw);
  if(bytes.byteLength>cap)throw new Error('存档过大，请继续使用 JSON 备份。');
  const content=await transform(bytes,new CompressionStream('gzip'));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(slot,revision)},key,content));
  const result=new Uint8Array(12+encrypted.length);
  result.set(iv);result.set(encrypted,12);
  return b64(result);
}
export async function open(key,ciphertext,slot,revision){
  if(typeof ciphertext!=='string'||ciphertext.length>900000)throw new Error('云端存档格式不正确。');
  const v=unb64(ciphertext);
  const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:v.subarray(0,12),additionalData:aad(slot,revision)},key,v.subarray(12));
  return new TextDecoder('utf-8',{fatal:true}).decode(await transform(decoded,new DecompressionStream('gzip')));
}
