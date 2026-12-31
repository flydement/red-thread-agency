'use strict';
// A5.50 沙盒控制台：撤销、快照说明、全城恢复、搜索与分组。只在测试档内生效，不读写正式档。
(() => {
  const ui=window.GameUI,E=()=>window.GameEngine,LIMIT=5;
  const GROUPS=[['all','全部'],['common','常用'],['people','人物'],['story','剧情'],['time','时间'],['save','存档']];
  const KIND={n2SandboxSection:'common',sbPressureSection:'common',practiceStorySection:'story',practiceOutsideSection:'story',
    r4AutonomySection:'people',a5ResidentsSection:'people',sbSaveControls:'save'};
  // 这些按钮不改测试档内容，不必留撤销点。
  const SKIP='#closeSbBtn,#rtaPracticeExit,#rtaPracticeCheckpoint,#sbTransferTestSave,#sbExportSave,#r4Pack,#sbPickSaveFile,#r4StorageToggle,#n2SbNeighborhoods,.a5-sb-bar';
  let steps=[],group='all',word='';
  const raw=()=>JSON.stringify(E().savePayload());
  const date=s=>'第'+s.year+'年 '+s.month+'月'+s.dayOfMonth+'日';
  const label=el=>((el.matches('input,select')?el.closest('label')?.textContent||el.getAttribute('aria-label'):el.textContent)||'').trim().replace(/\s+/g,' ').slice(0,18)||'上一步';
  function mark(name){
    if(!E().isSandbox())return;
    const now=raw();
    if(steps.at(-1)?.raw===now)steps.pop();
    steps.push({raw:now,name,when:date(E().state)});
    steps=steps.slice(-LIMIT);
  }
  // 没有实际改动的步骤跳过；先不删，弹出确认框时改动可能还没发生。
  function last(){
    if(!E().isSandbox()){steps=[];return null;}
    const now=raw();
    return steps.findLast(x=>x.raw!==now)||null;
  }
  async function undo(){
    const step=last(),state=E().state;if(!step)return;
    const ok=await ui.confirmDialog({title:'撤销「'+step.name+'」',message:'测试档会回到 '+step.when+'、点「'+step.name+'」之前，之后的改动都会取消。正式档不受影响。',tone:'warn'});
    if(!ok||!E().isSandbox()||E().state!==state||!steps.includes(step))return;
    const out=E().importSaveJSON(step.raw);
    if(out.ok)steps=steps.slice(0,steps.indexOf(step));
    ui.renderAll();ui.toast(out.ok?'已撤销「'+step.name+'」。':out.msg,out.ok?'jade':'warn');ui.openSandboxModal();
  }
  // 全城恢复：只补状态，不改五维、关系、怀孕与避孕。
  function restoreAll(){
    const e=E(),n=window.N2;if(!e.isSandbox())return {ok:false,msg:'只在沙盒里可用。'};
    let count=0;
    for(const p of n.people()){
      if(!e.state.n2?.profiles?.['p:'+p.id])continue;
      window.M3174ProfileHealth.restoreFull(n.profile(p.id));n.setEnergy(p.id,n.energyCap(p.id));count++;
    }
    const copies=(e.state.members||[]).concat((e.state.marriages||[]).filter(m=>!e.isMarriageArchived(m)).flatMap(m=>[m.male,m.female]));
    for(const p of copies)if(p)p.patience=100;
    return e.saveSandboxChanges({ok:true,msg:'已恢复全城：'+count+' 份个人档案的精力、健康、整洁，在册与已婚人物的耐心。'});
  }
  function snapshotText(){
    try{
      const text=window.M3Storage.read(E().sandboxCheckpointKey());if(!text)return '还没有测试快照。';
      const s=JSON.parse(text);
      return '快照：'+date(s)+' · 经费 ¥'+Number(s.money||0).toLocaleString()+' · 在册 '+(s.members||[]).length+' 人';
    }catch{return '快照暂时读不出来，恢复前请先导出当前测试档。';}
  }
  function filter(root){
    const q=word.trim().toLowerCase();let hits=0;
    for(const sec of root.querySelectorAll(':scope > .sb-section')){
      const inGroup=group==='all'||sec.dataset.a5Group===group,title=sec.querySelector('summary')?.textContent.toLowerCase()||'';
      const whole=!q||title.includes(q);let any=whole;
      for(const b of sec.querySelectorAll('.sb-grid > *')){
        const hit=whole||b.textContent.toLowerCase().includes(q);b.classList.toggle('a5-sb-off',!hit);any=any||hit;
      }
      if(!any)any=[...sec.querySelectorAll('label,button')].some(x=>x.textContent.toLowerCase().includes(q));
      const show=inGroup&&any;sec.classList.toggle('a5-sb-off',!show);
      if(show){hits++;if(q&&!sec.open)sec.open=true;}
    }
    const note=root.querySelector('[data-a5-sb-none]');if(note)note.hidden=hits>0;
    for(const b of root.querySelectorAll('[data-a5-sb-group]'))b.setAttribute('aria-pressed',String(b.dataset.a5SbGroup===group));
  }
  function decorate(){
    const notice=document.getElementById('rtaSandboxSaveNotice'),root=notice?.parentElement;if(!root||!E().isSandbox())return;
    for(const sec of root.querySelectorAll(':scope > .sb-section')){
      const t=sec.querySelector('summary')?.textContent||'';
      sec.dataset.a5Group=KIND[sec.id]||(/快进/.test(t)?'time':/客源|成员/.test(t)?'people':/事件|剧情/.test(t)?'story':/存储|存档/.test(t)?'save':'common');
    }
    const s=E().state,step=last(),esc=x=>ui.escapeAttr(x);
    const bar=document.createElement('section');bar.className='a5-sb-bar';bar.setAttribute('aria-label','沙盒控制台');
    bar.innerHTML='<p class="a5-sb-now"><strong>测试档 · '+date(s)+'</strong><span>经费 ¥'+Number(s.money||0).toLocaleString()+' · 在册 '+(s.members||[]).length+' 人</span></p>'+
      '<p class="item-desc" data-a5-sb-shot>'+esc(snapshotText())+'</p>'+
      '<div class="a5-sb-main"><button type="button" class="btn-subtle" data-a5-sb-undo '+(step?'':'disabled')+'>'+(step?'撤销「'+esc(step.name)+'」':'没有可撤销的步骤')+'</button>'+
      '<button type="button" class="btn-jade" data-a5-sb-heal>恢复全城状态</button></div>'+
      '<div class="a5-sb-main" aria-label="资源缓存"><button type="button" class="btn-subtle" data-a5-cache-refresh>刷新资源缓存</button><button type="button" class="btn-subtle" data-a5-cache-warm>预下载立绘和 3D</button></div>'+
      '<p class="item-desc" data-a5-cache-status role="status">读取本地缓存…</p>'+
      '<input type="search" data-a5-sb-find placeholder="搜工具，如 天气、快进、警察" aria-label="搜索沙盒工具" value="'+esc(word)+'">'+
      '<div class="a5-sb-tabs" role="group" aria-label="工具分组">'+GROUPS.map(([id,name])=>'<button type="button" data-a5-sb-group="'+id+'">'+name+'</button>').join('')+'</div>'+
      '<p class="item-desc" data-a5-sb-none hidden>没有找到，换个词或选「全部」。</p>';
    (root.querySelector('.county-sandbox-tools')||notice).after(bar);
    bar.querySelector('[data-a5-sb-undo]').onclick=()=>{undo();};
    bar.querySelector('[data-a5-sb-heal]').onclick=()=>{mark('恢复全城状态');const out=restoreAll();ui.renderAll();ui.toast(out.msg,out.ok?'jade':'warn');ui.openSandboxModal();};
    const cache=window.A5AssetCache,refreshCache=bar.querySelector('[data-a5-cache-refresh]'),warmCache=bar.querySelector('[data-a5-cache-warm]'),cacheNote=bar.querySelector('[data-a5-cache-status]');
    const showCache=async()=>{
      try{const info=await cache.status(),mb=v=>(v/1048576).toFixed(1);cacheNote.textContent='已缓存 '+info.count+' 项（'+mb(info.bytes)+' MB），常用资源 '+info.coreCount+'/'+info.coreTotal+' 项（全部约 '+mb(info.coreBytes)+' MB）。仅资源，不含存档。';}
      catch{cacheNote.textContent='浏览器暂不支持资源缓存。';refreshCache.disabled=warmCache.disabled=true;}
    };
    const runCache=async fn=>{refreshCache.disabled=warmCache.disabled=true;try{await fn();}catch{cacheNote.textContent='资源缓存操作未完成，请检查网络或存储空间。';}finally{refreshCache.disabled=warmCache.disabled=false;}};
    if(cache&&window.caches){
      showCache();
      refreshCache.onclick=()=>runCache(async()=>{await cache.clear();window.PortraitEngine?.retryFailedPortraits?.();await showCache();ui.toast('资源缓存已清理，下次使用自动下载；存档不受影响。','jade');});
      warmCache.onclick=()=>runCache(async()=>{const result=await cache.warm((done,total,failed)=>cacheNote.textContent='预下载 '+done+'/'+total+' 项 · 失败 '+failed+' 项');await showCache();ui.toast(result.failed?'部分资源未下载，网络恢复后可重试。':'常用立绘、街景和 3D 已缓存。',result.failed?'warn':'jade');});
    }else{cacheNote.textContent='资源缓存供 GitHub Pages 发布版使用。';refreshCache.disabled=warmCache.disabled=true;}
    bar.querySelector('[data-a5-sb-find]').oninput=ev=>{word=ev.target.value;filter(root);};
    for(const b of bar.querySelectorAll('[data-a5-sb-group]'))b.onclick=()=>{group=b.dataset.a5SbGroup;filter(root);};
    filter(root);
  }
  function refresh(bar){
    const step=last(),b=bar.querySelector('[data-a5-sb-undo]'),s=E().state;
    b.disabled=!step;b.textContent=step?'撤销「'+step.name+'」':'没有可撤销的步骤';
    bar.querySelector('.a5-sb-now').innerHTML='<strong>测试档 · '+date(s)+'</strong><span>经费 ¥'+Number(s.money||0).toLocaleString()+' · 在册 '+(s.members||[]).length+' 人</span>';
    bar.querySelector('[data-a5-sb-shot]').textContent=snapshotText();
  }
  // 弹窗容器会重复使用，所以只在文档上监听一次。
  const before=ev=>{
    const bar=document.querySelector('#modalSheet .a5-sb-bar');if(!bar||!E().isSandbox())return;
    const el=ev.target.closest?.(ev.type==='change'?'input,select':'button');
    if(!el||el.disabled||el.closest(SKIP)||!bar.parentElement.contains(el))return;
    mark(label(el));
    setTimeout(()=>{if(bar.isConnected)refresh(bar);},0);
  };
  document.addEventListener('click',before,true);document.addEventListener('change',before,true);
  const open=ui.openSandboxModal;
  ui.openSandboxModal=function(...args){
    const again=Boolean(document.querySelector('#modalSheet .a5-sb-bar')),out=open.apply(this,args);
    if(!again){word='';group='all';}
    decorate();return out;
  };
  // 离开沙盒就清掉撤销记录，避免带进下一次测试。
  const exit=E().exitSandbox;
  E().exitSandbox=function(...args){const out=exit.apply(this,args);if(out?.ok)steps=[];return out;};
  window.A5SandboxConsole={undoList:()=>steps.map(x=>x.name),restoreAll,mark};
})();
