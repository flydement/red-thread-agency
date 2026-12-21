import {handleSetup} from './setup-page.mjs';
// Single-owner vault. Provision AUTH_SHA256 using the setup command documented in README.
const LIMIT=900000;
const VALID_ORIGIN='https://flydement.github.io';
const FORMAT=/^[A-Za-z0-9_-]+$/;
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
function equalHash(a,b){
  if(typeof a!=='string'||typeof b!=='string'||a.length!==64||b.length!==64)return false;
  let n=0;
  for(let i=0;i<64;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);
  return n===0;
}
async function bodyText(req){
  const r=req.body?.getReader();
  if(!r)return '';
  let size=0;
  const decoder=new TextDecoder();
  let value='';
  while(true){
    const {done,value:chunk}=await r.read();
    if(done)return value+decoder.decode();
    size+=chunk.byteLength;
    if(size>LIMIT){await r.cancel();throw new RangeError('size');}
    value+=decoder.decode(chunk,{stream:true});
  }
}
export default {async fetch(req,env){
  const origin=req.headers.get('Origin');
  const cors=origin===(env.GAME_ORIGIN||VALID_ORIGIN);
  const headers={'Cache-Control':'no-store','Content-Type':'application/json','Vary':'Origin',
    'X-Content-Type-Options':'nosniff'};
  if(cors)headers['Access-Control-Allow-Origin']=origin;
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  const path=new URL(req.url).pathname,match=/^\/v1\/save\/(formal|practice)$/.exec(path);
  if(env.OWNER_EMAIL&&(path==='/setup'||path==='/setup.js')){
    try{return await handleSetup(req,env,path);}catch{return reply({error:'setup_unavailable'},503);}
  }
  if(!cors||!match)return reply({error:'not_found'},404);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,
    'Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,PUT,OPTIONS',
    'Access-Control-Max-Age':'600'}});
  if(!['GET','PUT'].includes(req.method))return reply({error:'method'},405);
  if(!env.DB)return reply({error:'not_configured'},503);
  const token=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.get('Authorization')||'')?.[1];
  if(!token)return reply({error:'unauthorized'},401);
  const actual=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)));
  const slot=match[1];
  try{
    const verifier=env.AUTH_SHA256||(env.OWNER_EMAIL&&(await env.DB.prepare('SELECT verifier FROM vault_owner WHERE id=1').first())?.verifier);
    if(!equalHash(actual,verifier))return reply({error:'unauthorized'},401);
    if(req.method==='GET'){
      const row=await env.DB.prepare('SELECT revision,ciphertext,updated FROM saves WHERE slot=?').bind(slot).first();
      return row?reply(row):reply({revision:0});
    }
    if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply({error:'type'},415);
    let data;
    try{data=JSON.parse(await bodyText(req));}catch(e){return reply({error:'body'},e instanceof RangeError?413:400);}
    const {revision,ciphertext}=data||{};
    if(!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER||
       typeof ciphertext!=='string'||ciphertext.length<40||!FORMAT.test(ciphertext))return reply({error:'format'},400);
    const updated=Date.now();
    const res=revision===0?
      await env.DB.prepare('INSERT INTO saves (slot,revision,ciphertext,updated) VALUES (?,1,?,?) ON CONFLICT(slot) DO NOTHING')
        .bind(slot,ciphertext,updated).run():
      await env.DB.prepare('UPDATE saves SET revision=revision+1,ciphertext=?,updated=? WHERE slot=? AND revision=?')
        .bind(ciphertext,updated,slot,revision).run();
    return res.meta.changes===1?reply({revision:revision+1,updated}):reply({error:'conflict'},409);
  }catch{return reply({error:'storage'},503);}
}};
