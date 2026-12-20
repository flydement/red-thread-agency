'use strict';
(()=>{
 const keys=[
  ['red_thread_agency_m3_save_v1','M3 正式档','normal'],
  ['red_thread_agency_m3_practice_v1','M3 测试沙盒','practice'],
  ['red_thread_agency_m3_practice_checkpoint_v1','M3 测试快照'],
  ['red_thread_agency_m3_direct_checkpoint_v1','M3 旧正式快照'],
  ['red_thread_agency_n2_save_v1','N2 正式档']
 ];
 const params=()=>new URLSearchParams(location.search);
 const home=(slot)=>{const path=new URL('./',location.href);if(typeof releaseId==='string'&&releaseId)path.searchParams.set('v',releaseId);if(slot)path.searchParams.set('slot',slot);return path.href;};
 function download(raw,label){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  a.href=url;a.download='红线事务所-'+label+'-原始备份.json';document.body.append(a);
  try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
 }
 function entries(){
  return keys.map(([key,label,slot])=>{
   try{
    const raw=localStorage.getItem(key);
    if(raw===null)return {key,label,slot,status:'absent'};
    try{
     const parsed=JSON.parse(raw),day=parsed?.day;
     const valid=Array.isArray(parsed?.members)&&Number.isSafeInteger(day)&&day>0;
     return {key,label,slot,status:valid?'found':'unreadable',raw,day:valid?day:undefined,people:valid?parsed.members.length:undefined};
    }catch{return {key,label,slot,status:'unreadable',raw};}
   }catch{return {key,label,slot,status:'blocked'};}
  });
 }
 const recoveryLink=()=>{const u=new URL(home());u.searchParams.set('recovery','1');return u.href;};
 const elem=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 function link(text,href){const a=elem('a',text);a.href=href;a.className='btn-subtle';return a;}
 function btn(text,action){const b=elem('button',text);b.type='button';b.className='btn-subtle';b.onclick=action;return b;}
 function show(reason='manual'){
  const shell=document.getElementById('appFrame');
  if(shell)shell.style.display='none';
  const panel=elem('main');panel.id='m349Recovery';panel.className='county-plan';
  panel.style.cssText='max-width:38rem;margin:1rem auto;padding:1rem;max-height:95dvh;overflow:auto';
  const heading=elem('h1','查找本机存档');panel.append(heading);heading.tabIndex=-1;
  const intro=reason==='unreadable'?'当前存档无法完整读取，已停止启动，没有覆盖原档。先下载原始副本。':
    reason==='storage'?'浏览器暂时不允许读取本机存档，已停止启动，没有尝试写入。请检查是否为无痕或换了浏览器。':
    reason==='other'?'当前选择的档位为空，但同一浏览器还有另一份 M3 存档。未自动新开局。':
    '这里仅检查本浏览器。可以先下载一份备份，不会删除、导入或覆盖存档。';
  panel.append(elem('p',intro),elem('p','请用原来玩游戏的浏览器和同一设备打开。若旧标签页仍保留旧进度，先在旧页导出，不要刷新或关闭。'));
  const rows=entries();
  for(const r of rows){
   const card=elem('section');card.className='county-plan';card.id='m349-'+r.key;
   const desc={found:'第 '+r.day+' 天 · 在册 '+r.people+' 人',absent:'本浏览器未找到',unreadable:'找到数据，但格式无法确认',blocked:'浏览器阻止读取'};
   card.append(elem('h2',r.label),elem('p',desc[r.status]));
   const actions=elem('div');actions.className='county-choices';
   if(typeof r.raw==='string')actions.append(btn('下载原始备份',()=>download(r.raw,r.label)));
   if(r.status==='found'&&r.slot)actions.append(link('尝试打开此档',home(r.slot)));
   if(actions.childElementCount)card.append(actions);panel.append(card);
  }
  if(reason==='manual')panel.append(link('回到 M3',home()));
  if(reason==='other'&&rows[0].status==='absent'&&rows[1].status==='found'){
   const url=new URL(home('normal'));url.searchParams.set('empty','1');
   panel.append(link('另开空白正式档（保留沙盒）',url.href));
  }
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
   if(!banner){
    banner=elem('aside');banner.id='m349SaveWarning';banner.role='alert';banner.className='county-plan';
    banner.style.cssText='position:sticky;top:0;z-index:50;margin:0 auto;max-width:56rem;background:#fff3da;border:2px solid #b5452e';
    const content=elem('p');content.id='m349SaveWarningText';banner.append(content,btn('导出本页进度',()=>download(eng.exportSaveJSON(),eng.isSandbox()?'测试档':'正式档')),link('查找本机存档',recoveryLink()));
    const frame=document.getElementById('appFrame');if(frame)frame.prepend(banner);else document.body.prepend(banner);
   }
   banner.querySelector('p').textContent=reason==='conflict'?
    '其他标签页已更新存档。本页没有覆盖它。先导出本页进度，再打开最新存档。':
    '浏览器未保存本次进度。不要刷新、关闭或清理浏览器；请先导出本页进度。';
  };
  window.addEventListener('m349-save-state',e=>update(e.detail?.ok,e.detail?.reason));
  window.addEventListener('storage',e=>{
   if(e.storageArea===localStorage&&(e.key===null||e.key===eng.currentSaveKey())&&eng.state&&e.newValue!==eng.saveBaseline.get(eng.currentSaveKey()))update(false,'conflict');
  });
 }
 window.M3SaveRecovery={beforeBoot,attachWarnings,show,recoveryLink};
})();
