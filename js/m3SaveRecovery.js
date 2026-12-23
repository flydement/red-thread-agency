'use strict';
(()=>{
 const keys=[
  ['red_thread_agency_m3_save_v1','M3 正式档','normal'],
  ['red_thread_agency_m3_practice_v1','M3 测试沙盒','practice'],
  ['red_thread_agency_m3_practice_checkpoint_v1','M3 测试快照'],
  ['red_thread_agency_m3_direct_checkpoint_v1','M3 旧正式快照'],
  ['red_thread_agency_n2_save_v1','N2 正式档'],
  ['red_thread_agency_r4_save_v1','R4 / 此前共用正式档（只读）'],
  ['red_thread_agency_r4_practice_v1','R4 / 此前共用测试档（只读）']
 ];
 const params=()=>new URLSearchParams(location.search);
 const home=(slot)=>{const path=new URL('./',location.href);if(typeof releaseId==='string'&&releaseId)path.searchParams.set('v',releaseId);if(slot)path.searchParams.set('slot',slot);return path.href;};
 function entries(rejectedKey){
  return keys.map(([key,label,slot])=>{
   try{
    let raw=localStorage.getItem(key);
    if(raw===null)return {key,label,slot,status:'absent'};
    try{
     raw=window.M3Storage.decode(raw);
     const parsed=JSON.parse(raw),day=parsed?.day;
     const valid=key!==rejectedKey&&window.GameEngine.validSaveCore(parsed);
     return {key,label,slot,status:valid?'found':'unreadable',raw,day:valid?day:undefined,people:valid?parsed.members.length:undefined};
    }catch{return {key,label,slot,status:'unreadable',raw};}
   }catch{return {key,label,slot,status:'blocked'};}
  });
 }
 const recoveryLink=()=>{const u=new URL(home());u.searchParams.set('recovery','1');return u.href;};
 const elem=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 function link(text,href){const a=elem('a',text);a.href=href;a.className='btn-subtle';return a;}
 function btn(text,action){const b=elem('button',text);b.type='button';b.className='btn-subtle';b.onclick=action;return b;}
 function backupTools(getRaw,label){
  const box=elem('div');box.className='county-choices m3185-backup-tools';
  const actions=elem('div');actions.className='county-choices';
  const feedback=elem('p');feedback.className='item-desc';feedback.setAttribute('role','status');
  const dl=elem('a','保存 JSON 文件');dl.className='btn-subtle';
  const rawText=elem('textarea');rawText.readOnly=true;rawText.rows=4;rawText.setAttribute('aria-label','存档备份文字');
  rawText.style.cssText='display:none;width:100%;box-sizing:border-box';
  actions.style.display='none';
  let raw='',file,url;
  const say=msg=>{feedback.textContent=msg;};
  const reveal=()=>{rawText.style.display='block';rawText.value=raw;rawText.focus();rawText.select();};
  const share=btn('分享到文件或电脑',async()=>{
   try{await navigator.share({files:[file]});say('已交给系统分享。请确认文件已收到。');}
   catch(error){if(error?.name!=='AbortError')say('系统未完成分享，可以改用下载或复制。');}
  });
  const copy=btn('复制备份文字',async()=>{
   try{await navigator.clipboard.writeText(raw);say('已复制。请保存到自己的文件，不要发到公开聊天。');}
   catch{reveal();say('浏览器未允许自动复制，已选中备份文字，可长按复制。');}
  });
  actions.append(dl,share,copy,btn('显示备份文字',reveal));
  const prepare=(startDownload=false,prepared)=>{
   try{raw=prepared??getRaw();if(typeof raw!=='string'||!raw)throw new Error();}
   catch{say('无法准备备份。请保留当前页面，不要刷新。');return;}
   if(url)URL.revokeObjectURL(url);
   url=null;file=null;
   const name='红线事务所-'+label+'-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.json';
   try{file=new File([raw],name,{type:'application/json'});}catch{}
   try{if(file)url=URL.createObjectURL(file);}catch{}
   dl.style.display=url?'':'none';
   if(url){dl.href=url;dl.download=name;}else dl.removeAttribute('href');
   let canShare=false;try{canShare=!!file&&typeof navigator.share==='function'&&!!navigator.canShare?.({files:[file]});}catch{}
   share.hidden=!canShare;share.style.display=canShare?'':'none';
   actions.style.removeProperty('display');
   if(rawText.style.display!=='none')rawText.value=raw;
   say(url?'备份已准备好。下载无响应时，可改用分享或复制。':'浏览器无法生成下载链接，可改用分享或复制。');
   if(startDownload&&url)dl.click();
  };
  box.append(btn('准备备份',()=>prepare()),actions,rawText,feedback);
  const cleanup=new MutationObserver(()=>{if(!box.isConnected){if(url)URL.revokeObjectURL(url);cleanup.disconnect();}});
  queueMicrotask(()=>{if(box.isConnected)cleanup.observe(document.body,{childList:true,subtree:true});});
  return {box,prepare};
 }
 function show(reason='manual'){
  const shell=document.getElementById('appFrame');
  if(shell)shell.style.display='none';
  const panel=elem('main');panel.id='m349Recovery';panel.className='county-plan';
  panel.style.cssText='max-width:38rem;margin:1rem auto;padding:1rem;max-height:95dvh;overflow:auto';
  const heading=elem('h1','查找本机存档');panel.append(heading);heading.tabIndex=-1;
  const intro=reason==='unreadable'?'当前存档无法完整读取，已停止启动，没有覆盖原档。先下载原始副本。':
    reason==='storage'?'浏览器暂时不允许读取本机存档，已停止启动，没有尝试写入。请检查是否为无痕或换了浏览器。':
    reason==='other'?'当前选择的档位为空，但同一浏览器还有另一份 M3 存档。未自动新开局。':
    reason==='shared'?'检测到此前共用的 R4 档，但本机没有独立 M3 正式档。为避免串写，没有自动复制或创建存档；可先下载旧档，再另开 M3 正式档。':
    '这里仅检查本浏览器。可以先下载一份备份，不会删除、导入或覆盖存档。';
  panel.append(elem('p',intro),elem('p','请用原来玩游戏的浏览器和同一设备打开。若旧标签页仍保留旧进度，先在旧页导出，不要刷新或关闭。'));
  // A valid core can still fail during hydration. Do not offer the same
  // boot-rejected save again; its original JSON remains available to back up.
  const rejectedKey=reason==='unreadable'?window.GameEngine.currentSaveKey():null;
  const rows=entries(rejectedKey);
  for(const r of rows){
   const card=elem('section');card.className='county-plan';card.id='m349-'+r.key;
   const desc={found:'第 '+r.day+' 天 · 在册 '+r.people+' 人',absent:'本浏览器未找到',unreadable:'找到数据，但格式无法确认',blocked:'浏览器阻止读取'};
   card.append(elem('h2',r.label),elem('p',desc[r.status]));
   const actions=elem('div');actions.className='county-choices';
   if(typeof r.raw==='string')actions.append(backupTools(()=>r.raw,r.label).box);
   if(r.status==='found'&&r.slot)actions.append(link('尝试打开此档',home(r.slot)));
   if(actions.childElementCount)card.append(actions);panel.append(card);
  }
  const diagBox=elem('section');diagBox.className='county-plan';diagBox.id='m349Diagnostic';
  const diagStatus=elem('p');diagStatus.className='item-desc';diagStatus.setAttribute('role','status');
  const diagArea=elem('textarea');diagArea.readOnly=true;diagArea.rows=6;diagArea.setAttribute('aria-label','脱敏诊断信息');
  diagArea.style.cssText='display:none;width:100%;box-sizing:border-box';
  const copyDiag=btn('复制脱敏诊断信息',async()=>{
   const text=JSON.stringify(buildDiagnosticReport(),null,2);
   try{
    if(!navigator.clipboard?.writeText)throw new Error();
    await navigator.clipboard.writeText(text);
    diagStatus.textContent='已复制脱敏诊断信息（不含姓名、关系明细或正文）。';
   }catch{
    diagArea.style.display='block';diagArea.value=text;diagArea.focus();diagArea.select();
    diagStatus.textContent='浏览器未允许自动复制，已选中脱敏诊断信息，可长按复制。';
   }
  });
  diagBox.append(copyDiag,diagArea,diagStatus);panel.append(diagBox);
  if(reason==='manual')panel.append(link('回到 M3',home()));
  if(reason==='shared'||reason==='other'&&rows[0].status==='absent'&&rows[1].status==='found'){
   const url=new URL(home('normal'));url.searchParams.set('empty','1');
   panel.append(link('另开空白 M3 正式档（保留原档）',url.href));
  }
  for (const slot of ['normal','practice']) window.M3Backups?.showPoints(panel, slot, true);
  document.body.append(panel);heading.focus();
 }
 function beforeBoot(eng){
  const p=params();if(p.get('recovery')==='1'){show();return false;}
  const explicit=p.get('slot');
  if(['normal','practice'].includes(explicit))eng.selectSaveSlot(explicit);
  const at=eng.isSandbox()?1:0;
  try{
   const current=localStorage.getItem(keys[at][0]);
   if(current===null){
    const exists=localStorage.getItem(keys[1-at][0])!==null;
    const shared=localStorage.getItem('red_thread_agency_r4_save_v1')!==null||localStorage.getItem('red_thread_agency_r4_practice_v1')!==null;
    if(at===0&&!exists&&shared&&!(explicit==='normal'&&p.get('empty')==='1')){show('shared');return false;}
    if((exists&&!(explicit==='normal'&&p.get('empty')==='1'))||explicit==='practice'){show('other');return false;}
   }
  }catch{show('storage');return false;}
  if(p.has('slot')||p.has('empty')){
   const u=new URL(location.href);
   u.searchParams.delete('slot');u.searchParams.delete('empty');history.replaceState(history.state,'',u);
  }
  return true;
 }
 function attachWarnings(eng){
  let banner;
  const update=(ok,reason)=>{
   if(ok){banner?.remove();banner=null;return;}
   if(reason==='conflict') void window.M3Backups?.protectConflict?.(eng);
   if(!banner){
    banner=elem('aside');banner.id='m349SaveWarning';banner.role='alert';banner.className='county-plan';
    banner.style.cssText='position:sticky;top:0;z-index:50;margin:0 auto;max-width:56rem;background:#fff3da;border:2px solid #b5452e';
    const content=elem('p');content.id='m349SaveWarningText';
    const separate=link('在新标签查找本机存档',recoveryLink());separate.target='_blank';separate.rel='noopener';
    const backup=backupTools(()=>eng.exportSaveJSON(),eng.isSandbox()?'测试档':'正式档');
    banner.append(content,backup.box,separate);
    const frame=document.getElementById('appFrame');if(frame)frame.prepend(banner);else document.body.prepend(banner);
   }
   banner.querySelector('p').textContent=reason==='conflict'?
    '其他标签页已更新存档。本页没有覆盖它。先导出本页进度，再打开最新存档。':
    '浏览器未保存本次进度。不要刷新、关闭或清理浏览器；请先导出本页进度。';
  };
  window.addEventListener('m349-save-state',e=>update(e.detail?.ok,e.detail?.reason));
  window.addEventListener('storage',e=>{
   if(e.storageArea===localStorage&&(e.key===null||e.key===eng.currentSaveKey())&&eng.state&&!window.M3Storage.matches(e.newValue,eng.saveBaseline.get(eng.currentSaveKey())))update(false,'conflict');
  });
 }
 function buildDiagnosticReport(input){
  const eng=window.GameEngine,raw=typeof input==='string'?input:null;
  const check=window.R4Save?.preflight?window.R4Save.preflight(input??eng?.savePayload?.(),{engine:eng}):{ok:false,code:'unavailable',msg:'预检模块不可用'};
  const decoded=raw&&window.R4Save?.decode?window.R4Save.decode(raw):null;
  const parsed=decoded?.ok?decoded.parsed:(input&&typeof input==='object'?input:eng?.state||{});
  return {
   version:document.getElementById('gameVersion')?.textContent?.trim()||'unknown',
   slot:check.slot||eng?.saveSlot||'unknown',
   schemaVersion:check.version??parsed?.saveSchemaVersion??null,
   targetSchema:check.targetVersion??window.R4Save?.SCHEMA_VERSION??null,
   preflightCode:check.code||'unknown',
   preflightOk:Boolean(check.ok),
   bytes:raw?raw.length:null,
   memberCount:Array.isArray(parsed?.members)?parsed.members.length:0,
   friendCount:Array.isArray(parsed?.friends)?parsed.friends.length:0,
   datingCount:Array.isArray(parsed?.dating)?parsed.dating.length:0,
   marriageCount:Array.isArray(parsed?.marriages)?parsed.marriages.length:0,
   adultsEnabled:Boolean(parsed?.county?.adults)
  };
 }
 window.M3SaveRecovery={beforeBoot,attachWarnings,show,recoveryLink,backupTools,buildDiagnosticReport};
})();
