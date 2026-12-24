export const setupPage=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>红线事务所 M3｜设置同步密码</title>
<style>body{max-width:35rem;margin:2rem auto;padding:0 1rem;background:#faf6ed;color:#302421;font:1rem/1.6 system-ui}button,a{font:inherit}button{min-height:44px;padding:6px 12px}code{display:block;font-size:1.05rem;overflow-wrap:anywhere;padding:10px;background:#f0eadc}</style>
<h1>设置同步密码</h1>
<p>首次设置后，把同一个密码填进手机和电脑的「云存档同步」。这里不上传任何存档。</p>
<button id="create">生成同步密码</button><p id="setupStatus" role="status"></p>
<code id="syncCode" hidden></code>
<p><a href="https://flydement.github.io/red-thread-agency/A5/">返回 A5 游戏</a></p>
<script src="/setup.js" type="module"></script></html>`;

export const setupScript=`
import {b64,generate,derive} from './m3SyncCrypto.mjs';
const btn=document.getElementById('create'), status=document.getElementById('setupStatus'), target=document.getElementById('syncCode');
let candidate=null;
btn.onclick=async()=>{
  btn.disabled=true;
  try{
    candidate??=generate();
    const {token}=await derive(candidate);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),
      b=>b.toString(16).padStart(2,'0')).join('');
    const res=await fetch('/setup',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({verifier:hash}),cache:'no-store'});
    if(res.status===409){status.textContent='同步密码已经设置过。请使用第一次保存的密码。';return;}
    if(!res.ok)throw new Error();
    target.textContent=candidate;target.hidden=false;
    status.textContent='请把密码存进自己的密码管理器。此页面关闭后不会再显示。';
    btn.hidden=true;
  }catch{status.textContent='暂时无法确认设置结果，留在此页重试。';btn.disabled=false;}
};
`;

export async function handleSetup(req,env,path){
  const h={'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
  const response=(body,status=200,type='text/plain; charset=utf-8')=>new Response(body,{status,headers:{...h,'Content-Type':type}});
  const owner=env.OWNER_EMAIL?.trim().toLowerCase();
  if(!owner||!env.DB)return response('同步接口尚未完成配置。',503);
  const id=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email');
  if(!id||email?.trim().toLowerCase()!==owner){
    if(!id&&req.method==='GET'&&path==='/setup')return response(
      '<!doctype html><meta charset="utf-8"><p>首次设置只对游戏所有者开放。</p><a href="/signin-with-chatgpt?return_to=%2Fsetup" target="_top">验证所有者身份</a>',
      200,'text/html; charset=utf-8');
    return response('仅所有者可设置。',403);
  }
  if(path==='/setup.js')return req.method==='GET'?response(setupScript,200,'text/javascript; charset=utf-8'):response('不支持此操作。',405);
  if(req.method==='GET'){
    const existing=await env.DB.prepare('SELECT verifier FROM vault_owner WHERE id=1').first();
    if(env.AUTH_SHA256||existing)return response('同步密码已设置。请在游戏中输入之前保存的密码。');
    return response(setupPage,200,'text/html; charset=utf-8');
  }
  if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||
      req.headers.get('content-type')!=='application/json')return response('无效请求。',403);
  // A verifier is 64 lowercase hex characters; reject unexpectedly large setup requests.
  const reader=req.body?.getReader();
  if(!reader)return response('无效请求。',400);
  const decoder=new TextDecoder();
  let text='',n=0;
  while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;
    if(n>1000){await reader.cancel();return response('无效请求。',400);}text+=decoder.decode(value,{stream:true});}
  let value;
  try{value=JSON.parse(text+decoder.decode()).verifier;}catch{return response('无效请求。',400);}
  if(typeof value!=='string'||!/^[0-9a-f]{64}$/.test(value))return response('无效请求。',400);
  if(env.AUTH_SHA256)return response('已设置。',409);
  const res=await env.DB.prepare('INSERT INTO vault_owner(id,verifier) VALUES (1,?) ON CONFLICT(id) DO NOTHING').bind(value).run();
  if(res.meta.changes===1)return response('已设置。');
  const existing=await env.DB.prepare('SELECT verifier FROM vault_owner WHERE id=1').first();
  return existing?.verifier===value?response('已设置。'):response('已设置。',409);
}
