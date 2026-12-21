import {derive,b64,seal,open} from './m3SyncCrypto.mjs';

const root=document.querySelector('meta[name=m3-sync-api]')?.content||'';
const statusName='m3SyncStatus', anchorKey='rta-m3-sync-anchor:', backupKey='rta-m3-sync-before-pull:';
const enc=new TextEncoder();
const digest=async text=>b64(await crypto.subtle.digest('SHA-256',enc.encode(text)));
const game=()=>window.GameEngine;
let session=null,busy=false,pending=null,timer,last='尚未解锁同步。',applying=false;
function status(message){
  last=message;
  const el=document.getElementById(statusName);
  if(el)el.textContent=message;
  const controls=document.getElementById('m3SyncChoices');
  if(controls){
    controls.hidden=!pending;
    controls.style.display=pending?'':'none';
    const cloud=document.getElementById('m3SyncCloud');
    if(cloud){cloud.hidden=!pending?.revision;cloud.style.display=pending?.revision?'':'none';}
  }
}
function slot(){return game().isSandbox()?'practice':'formal';}
function snapshot(){
  const g=game(),key=g.currentSaveKey(),raw=localStorage.getItem(key);
  // A stale tab must not promote outdated in-memory values or another tab's partial write.
  if(raw===null||g.saveBaseline.get(key)!==raw)throw new Error('请先确认当前本地存档已保存，再打开同步。');
  return {slot:slot(),raw,key,live:JSON.stringify(g.savePayload())};
}
function unchanged(s){
  try{const now=snapshot();return now.slot===s.slot&&now.raw===s.raw&&now.key===s.key&&now.live===s.live;}catch{return false;}
}
const checkMode=(raw,s)=>{
  const value=JSON.parse(raw)?.saveMode;
  if(s==='practice'?value!=='practice':value!=='normal')throw new Error('存档模式不匹配，未改动本地进度。');
};
const anchorPath=(sess,s)=>anchorKey+sess.namespace+':'+s;
function anchor(sess,s){
  try{return JSON.parse(localStorage.getItem(anchorPath(sess,s))||'null');}
  catch{return null;}
}
const setAnchor=(sess,s,v)=>localStorage.setItem(anchorPath(sess,s),JSON.stringify(v));
async function api(sess,s,method='GET',body){
  const result=await fetch(new URL('v1/save/'+s,root.replace(/\/?$/,'/')),{method,cache:'no-store',
    credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{Authorization:'Bearer '+sess.token,...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{})});
  if(result.status===409)return {conflict:true};
  if(result.status===401)throw new Error('同步密码不正确，未改动存档。');
  if(result.status===413)throw new Error('存档超过云同步大小限制，请使用 JSON 备份。');
  if(!result.ok)throw new Error('同步服务暂不可用，本地存档不受影响。');
  const data=await result.json();
  if(!Number.isSafeInteger(data.revision)||data.revision<0)throw new Error('云端返回的数据无效。');
  return data;
}
async function reconcile(direction,manual=false){
  if(busy||!session||(!manual&&pending?.slot===slot()))return;
  const sess=session;busy=true;
  try{
    const local=snapshot(),s=local.slot,prior=anchor(sess,s);
    const remote=await api(sess,s);
    const localHash=await digest(local.raw);
    const unsaved=JSON.stringify(JSON.parse(local.raw))!==local.live;
    if(session!==sess||!unchanged(local))return;
    const remoteChanged=remote.revision!==(prior?.revision??0),localChanged=localHash!==prior?.hash;
    const choose=direction&&pending?.slot===s&&pending?.revision===remote.revision&&pending?.localHash===localHash;
    if(direction&&!choose){pending=null;status('进度已变动，请重新检查后再选。');schedule(0);return;}
    if((choose&&direction==='cloud')||(remoteChanged&&!localChanged&&!unsaved&&!choose)){
      if(unsaved)throw new Error('本机仍有未保存内容，未覆盖本地进度。请先保存。');
      if(remote.revision===0)throw new Error('云端没有这类存档，未改动本地。');
      applying=true;
      try{
        const raw=await open(sess.key,remote.ciphertext,s,remote.revision);
        checkMode(raw,s);
        if(session!==sess||!unchanged(local))return;
        localStorage.setItem(backupKey+s,local.raw);
        const out=game().importSaveJSON(raw);
        if(!out.ok)throw new Error(out.msg);
        setAnchor(sess,s,{revision:remote.revision,hash:await digest(snapshot().raw)});
        pending=null;status('已取回云端进度，原本地进度已备份。');
      }finally{applying=false;}
      return;
    }
    if(!choose&&(remoteChanged&&(localChanged||unsaved||!prior)||remote.revision===0&&!prior)){
      pending={slot:s,revision:remote.revision,localHash};
      status(remote.revision===0?'云端没有这类存档。选择上传本机进度后，才会开始自动同步。':
        '云端和本机进度不同。请选择保留哪一份，未覆盖任何存档。');
      if(!document.getElementById(statusName))window.GameUI?.toast?.('云存档待处理：请打开「更多 → 云存档同步」。','warn');
      return;
    }
    if((choose&&direction==='local')||(localChanged&&!remoteChanged&&prior)){
      if(unsaved)throw new Error('本机仍有未保存内容，未上传。请先保存本机进度。');
      checkMode(local.raw,s);
      const ciphertext=await seal(sess.key,local.raw,s,remote.revision+1);
      if(ciphertext.length>899000)throw new Error('存档超过云同步大小限制，请使用 JSON 备份。');
      if(session!==sess||!unchanged(local))return;
      const result=await api(sess,s,'PUT',{revision:remote.revision,ciphertext});
      if(result.conflict){pending=null;status('另一台设备刚更新了存档，正在重新检查。');schedule(0);return;}
      setAnchor(sess,s,{revision:result.revision,hash:localHash});
      pending=null;status('已同步本机进度。');
      return;
    }
    pending=null;status('本机与云端进度一致。');
  }catch(error){
    if(session===sess)status(error?.name==='TimeoutError'||error instanceof TypeError?'网络未连接。本地存档仍在，可稍后重试。':error.message||'同步失败。本地存档仍在。');
  }finally{busy=false;}
}
function schedule(delay=1250){
  if(!session||applying)return;
  clearTimeout(timer);
  timer=setTimeout(()=>{if(busy)schedule(250);else void reconcile();},delay);
}
function show(){
  const ui=window.GameUI;
  ui.openModal(`<section aria-labelledby="m3SyncHeading">
    <h2 id="m3SyncHeading" class="section-heading">云存档同步</h2>
    <p class="item-desc">测试档与正式档分开。关掉此页后，下次打开游戏需重新输入同步密码。</p>
    <p><a href="${new URL('setup',root.replace(/\/?$/,'/')).href}" target="_blank" rel="noopener noreferrer">首次设置同步密码</a></p>
    <form id="m3SyncForm"><label for="m3SyncCode">同步密码</label><input id="m3SyncCode" type="password" maxlength="32"
      required autocomplete="off" autocapitalize="none" spellcheck="false" style="width:100%;min-height:44px;font-size:16px">
      <div class="relationship-actions"><button class="btn-primary">解锁并检查</button>
      <button type="button" class="btn-subtle" id="m3SyncLock">暂停同步</button></div></form>
    <p id="${statusName}" class="item-desc" role="status"></p>
    <div class="relationship-actions" id="m3SyncChoices" hidden>
      <button type="button" class="btn-jade" id="m3SyncCloud">用云端进度</button>
      <button type="button" class="btn-subtle" id="m3SyncLocal">上传本机进度</button></div>
    <div class="relationship-actions"><button type="button" class="btn-subtle" id="m3SyncBackup">下载上次覆盖前的本地备份</button>
    <button type="button" class="btn-subtle" id="m3SyncClose">关闭</button></div></section>`);
  const get=id=>document.getElementById('m3Sync'+id);
  status(last);
  if(pending)get('Cloud').hidden=!pending.revision;
  get('Form').onsubmit=async event=>{
    event.preventDefault();
    if(busy)return;
    const code=get('Code').value.trim();get('Code').value='';
    try{
      busy=true;
      const keys=await derive(code),namespace=await digest(keys.token);
      if(!event.target.isConnected)return;
      session={...keys,namespace};pending=null;
      status('正在检查云存档…');
    }catch(err){status(err.message);return;}
    finally{busy=false;}
    void reconcile(null,true);
  };
  get('Lock').onclick=()=>{session=null;pending=null;clearTimeout(timer);status('已暂停同步，本地仍会照常保存。');};
  get('Cloud').onclick=()=>void reconcile('cloud',true);
  get('Local').onclick=()=>void reconcile('local',true);
  get('Close').onclick=()=>ui.closeModal();
  get('Backup').disabled=!localStorage.getItem(backupKey+slot());
  get('Backup').onclick=()=>{
    const s=slot(),raw=localStorage.getItem(backupKey+s);if(!raw)return;
    const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');
    a.href=url;a.download='红线事务所-M3-同步前-'+(s==='practice'?'测试':'正式')+'备份.json';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
}
if(root){
  const btn=document.getElementById('m3SyncOpen');
  if(btn){btn.hidden=false;btn.style.removeProperty('display');btn.addEventListener('click',()=>{window.GameUI.setUtilityMore(false);show();});}
  window.addEventListener('m349-save-state',event=>{if(event.detail?.ok)schedule();});
  window.addEventListener('online',()=>schedule(0));
  window.addEventListener('focus',()=>schedule(0));
  setInterval(()=>{if(!document.hidden)schedule(0);},45000);
}
