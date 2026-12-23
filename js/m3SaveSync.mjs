import {derive,b64,seal,open} from './m3SyncCrypto.mjs';

const root=document.querySelector('meta[name=m3-sync-api]')?.content||'';
const statusName='m3SyncStatus', anchorKey='rta-m3-sync-anchor:', backupKey='rta-m3-sync-before-pull:';
const enc=new TextEncoder();
const digest=async text=>b64(await crypto.subtle.digest('SHA-256',enc.encode(text)));
const game=()=>window.GameEngine;
let session=null,busy=false,pending=null,timer,last='尚未解锁同步。',applying=false;
function refreshBackupButton(){
  const button=document.getElementById('m3SyncBackup');
  if(!button)return;
  try{button.disabled=!localStorage.getItem(backupKey+slot());}
  catch{button.disabled=true;}
}
function status(message){
  last=message;
  refreshBackupButton();
  const el=document.getElementById(statusName);
  if(el)el.textContent=message;
  const controls=document.getElementById('m3SyncChoices');
  if(controls){
    controls.hidden=!pending;
    controls.style.display=pending?'':'none';
    const cloud=document.getElementById('m3SyncCloud');
    if(cloud){const visible=pending?.revision&&pending.mayPull;cloud.hidden=!visible;cloud.style.display=visible?'':'none';}
  }
}
function slot(){return game().isSandbox()?'practice':'formal';}
function snapshot(){
  const g=game(),key=g.currentSaveKey();
  if(!g.state)throw new Error('游戏尚未打开，不能同步。');
  let raw=null,readable=false;
  try{raw=window.M3Storage.read(key);readable=true;}catch{}
  const baseline=g.saveBaseline.get(key)??null;
  return {slot:slot(),raw,key,readable,stable:readable&&baseline===raw,live:JSON.stringify(g.savePayload())};
}
function unchanged(s){
  try{const now=snapshot();return now.slot===s.slot&&now.raw===s.raw&&now.key===s.key&&now.stable===s.stable&&now.live===s.live;}catch{return false;}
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
    const localHash=local.raw===null?null:await digest(local.raw),liveHash=await digest(local.live);
    let unsaved=true;
    try{unsaved=JSON.stringify(JSON.parse(local.raw))!==local.live;}catch{}
    if(session!==sess||!unchanged(local))return;
    const remoteChanged=remote.revision!==(prior?.revision??0),localChanged=localHash!==prior?.hash;
    const reviewKey=local.stable&&!unsaved?localHash:liveHash;
    const choose=direction&&pending?.slot===s&&pending?.revision===remote.revision&&pending?.reviewKey===reviewKey;
    if(direction&&!choose){pending=null;status('进度已变动，请重新检查后再选。');schedule(0);return;}
    if((choose&&direction==='cloud')||(remoteChanged&&!localChanged&&!unsaved&&local.stable&&!choose)){
      if(!local.stable)throw new Error('此页和浏览器存档不一致，不能覆盖。请先备份当前页。');
      if(remote.revision===0)throw new Error('云端没有这类存档，未改动本地。');
      applying=true;
      try{
        const raw=await open(sess.key,remote.ciphertext,s,remote.revision);
        checkMode(raw,s);
        if(session!==sess||!unchanged(local))return;
        // Always back up the open game's progress, including changes not yet written to disk.
        window.M3Storage.write(backupKey+s,local.live);
        const out=game().importSaveJSON(raw,'cloud');
        if(!out.ok)throw new Error(out.msg);
        setAnchor(sess,s,{revision:remote.revision,hash:await digest(snapshot().raw)});
        pending=null;status('已取回云端进度，原本地进度已备份。');
      }finally{applying=false;}
      return;
    }
    if(!choose&&(remoteChanged&&(localChanged||unsaved||!local.stable||!prior)||!prior||!local.stable||manual&&unsaved)){
      pending={slot:s,revision:remote.revision,reviewKey,mayPull:local.stable,liveNeedsConfirm:unsaved||!local.stable};
      status(!local.stable?'本机存档没有成功保存或已在别处变更。可备份当前页，或手动上传这页的进度。':
        unsaved&&!remoteChanged?'当前页有尚未写入本机的进度，可备份后手动上传，或选择云端进度。':
        remote.revision===0?'云端没有这类存档。选择上传本机进度后，才会开始自动同步。':
        '云端和本机进度不同。请选择保留哪一份，未覆盖任何存档。');
      if(!document.getElementById(statusName))window.GameUI?.toast?.('云存档待处理：请打开「更多 → 云存档同步」。','warn');
      return;
    }
    if((choose&&direction==='local')||(localChanged&&!remoteChanged&&prior&&local.stable&&local.raw!==null)){
      // Scheduled sync only uses the last committed save. Manual upload may rescue the open page.
      const rescue=choose&&(!local.stable||unsaved);
      const payload=rescue?local.live:local.raw,hash=rescue?liveHash:localHash;
      checkMode(payload,s);
      const ciphertext=await seal(sess.key,payload,s,remote.revision+1);
      if(ciphertext.length>899000)throw new Error('存档超过云同步大小限制，请使用 JSON 备份。');
      if(session!==sess||!unchanged(local))return;
      const result=await api(sess,s,'PUT',{revision:remote.revision,ciphertext});
      if(result.conflict){pending=null;status('另一台设备刚更新了存档，正在重新检查。');schedule(0);return;}
      pending=null;
      if(rescue){
        // Never let background sync replace a rescued cloud copy with an older disk save.
        session=null;
        status('当前页进度已上传。自动同步已暂停，原本机存档没有被覆盖。');
      }else{
        setAnchor(sess,s,{revision:result.revision,hash});
        status('已同步本机进度。');
      }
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
    <details class="sb-section"><summary>备份当前页进度</summary><div id="m3SyncExportTools"></div></details>
    <div class="relationship-actions" id="m3SyncChoices" hidden>
      <button type="button" class="btn-jade" id="m3SyncCloud">用云端进度</button>
      <button type="button" class="btn-subtle" id="m3SyncLocal">上传本机进度</button></div>
    <div class="relationship-actions"><button type="button" class="btn-subtle" id="m3SyncBackup">下载上次覆盖前的本地备份</button>
    <button type="button" class="btn-subtle" id="m3SyncClose">关闭</button></div></section>`);
  const get=id=>document.getElementById('m3Sync'+id);
  status(last);
  if(window.M3SaveRecovery?.backupTools)get('ExportTools').append(window.M3SaveRecovery.backupTools(
    ()=>game().exportSaveJSON(),slot()==='practice'?'M3-测试档':'M3-正式档').box);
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
  get('Local').onclick=async()=>{
    if(!pending||busy)return;
    if(pending.liveNeedsConfirm){
      const msg='上传当前页尚未保存的进度？这不会覆盖手机本地存档。'+(pending.revision?'云端原进度将被替换。':'');
      const ok=window.GameUI?.confirmDialog?await window.GameUI.confirmDialog({title:'上传进度确认',message:msg,confirmLabel:'确认上传',cancelLabel:'取消'}):window.confirm(msg);
      if(!ok)return;
    }
    void reconcile('local',true);
  };
  get('Close').onclick=()=>ui.closeModal();
  get('Backup').onclick=()=>{
    const s=slot();
    let raw;
    try {raw=window.M3Storage.read(backupKey+s);}
    catch {status('无法读取同步前备份，请检查本机恢复点。');return;}
    if(!raw)return;
    const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');
    a.href=url;a.download='红线事务所-M3-同步前-'+(s==='practice'?'测试':'正式')+'备份.json';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
}
function mountRecoveryDownload(){
  const panel=document.getElementById('m349Recovery'),tools=window.M3SaveRecovery?.backupTools;
  if(!panel||!tools||panel.querySelector('#m3SyncRecovery'))return;
  const section=document.createElement('details');
  section.id='m3SyncRecovery';
  section.className='county-plan';
  section.innerHTML=`<summary>从云端下载备份</summary>
    <p class="item-desc">只读取并下载所选档位，不会导入、覆盖本机存档或开启同步。下载的 JSON 含游戏进度，请妥善保管。</p>
    <form id="m3SyncRecoveryForm">
      <label for="m3SyncRecoverySlot">档位</label>
      <select id="m3SyncRecoverySlot"><option value="formal">正式档</option><option value="practice">测试档</option></select>
      <label for="m3SyncRecoveryCode">同步密码</label>
      <input id="m3SyncRecoveryCode" type="password" maxlength="32" required autocomplete="off" autocapitalize="none" spellcheck="false" style="width:100%;min-height:44px;font-size:16px">
      <button type="submit" class="btn-jade">读取云端备份</button>
    </form>
    <p id="m3SyncRecoveryStatus" class="item-desc" role="status"></p>
    <div id="m3SyncRecoveryTools"></div>`;
  panel.append(section);
  const form=section.querySelector('form'),select=section.querySelector('select'),password=section.querySelector('input'),
    submit=section.querySelector('button'),feedback=section.querySelector('#m3SyncRecoveryStatus'),
    downloads=section.querySelector('#m3SyncRecoveryTools');
  select.value=slot();
  select.onchange=()=>{downloads.replaceChildren();feedback.textContent='';};
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    const s=select.value,code=password.value.trim();
    password.value='';
    downloads.replaceChildren();
    select.disabled=submit.disabled=true;
    feedback.textContent='正在读取云端备份…';
    try{
      // Credentials are scoped only to this read; the normal sync session and
      // its local/remote bookkeeping are never created or changed here.
      const keys=await derive(code),remote=await api(keys,s);
      if(!remote.revision){feedback.textContent='云端没有这个档位的备份。';return;}
      const raw=await open(keys.key,remote.ciphertext,s,remote.revision);
      checkMode(raw,s);
      if(!game().validSaveCore(JSON.parse(raw)))throw new Error('云端备份格式不完整，未改动本机存档。');
      if(!section.isConnected)return;
      const backup=tools(()=>raw,s==='practice'?'M3-云端测试档':'M3-云端正式档');
      downloads.append(backup.box);backup.prepare();
      feedback.textContent='云端备份已准备好。请选择单独下载、分享或复制；本机存档未改动。';
    }catch(error){
      feedback.textContent=error?.name==='TimeoutError'||error instanceof TypeError?'暂时无法连接同步服务，请稍后重试。':
        error?.message||'无法读取云端备份，本机存档未改动。';
    }finally{select.disabled=submit.disabled=false;}
  };
}
if(root){
  mountRecoveryDownload();
  if(document.readyState!=='complete')window.addEventListener('DOMContentLoaded',mountRecoveryDownload,{once:true});
  const btn=document.getElementById('m3SyncOpen');
  if(btn){btn.hidden=false;btn.style.removeProperty('display');btn.addEventListener('click',()=>{window.GameUI.setUtilityMore(false);show();});}
  window.addEventListener('m349-save-state',event=>{if(event.detail?.ok&&!event.detail.unchanged)schedule();});
  window.addEventListener('online',()=>schedule(0));
  window.addEventListener('focus',()=>schedule(0));
  setInterval(()=>{if(!document.hidden)schedule(0);},45000);
}
