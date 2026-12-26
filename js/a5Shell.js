'use strict';
// A5.30 phone shell. It only moves the view; every action still goes through the original buttons.
(()=>{
  const phone=window.matchMedia('(max-width:640px)');
  const $=id=>document.getElementById(id);
  const tabs=document.querySelector('.desk-tabs'),desk=document.querySelector('.desk-panel'),top=document.querySelector('.top-bar');
  if(!tabs||!desk||!top)return;
  const world=document.createElement('button');
  world.type='button';world.className='a5-dock-world';world.innerHTML='<svg class="a5-symbol" aria-hidden="true" viewBox="0 0 24 24"><path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3Zm7-3v15m6-12v15"/></svg>街景';world.setAttribute('aria-label','回到街景');
  tabs.prepend(world);
  const bar=document.createElement('div');
  bar.id='a5MiniBar';
  bar.innerHTML='<div><strong></strong><small></small></div><button type="button">推进时段</button>';
  document.body.append(bar);
  const [date,money]=bar.querySelectorAll('strong,small');
  const text=id=>$(id)?.textContent.trim()||'';
  const sync=()=>{document.body.dataset.a5Light=String(window.GameEngine?.state?.period??0);date.textContent=text('topDateText');money.textContent=text('topMoneyText');};
  const watch=new MutationObserver(sync);
  for(const id of ['topDateText','topMoneyText'])if($(id))watch.observe($(id),{childList:true,characterData:true,subtree:true});
  sync();
  bar.querySelector('button').onclick=()=>$('advancePeriodBtn')?.click();

  // Each tab keeps its own reading position.
  const seen=new Map();
  let current='';
  const actorId=()=>window.N2?.selectedId?.()||'';
  let owner=actorId();
  const syncOwner=()=>{
    const id=actorId();
    if(id===owner)return;
    owner=id;
    seen.clear();
  };
  const deskTop=()=>desk.getBoundingClientRect().top+window.scrollY-(bar.offsetHeight||50)-6;
  const activeTab=()=>tabs.querySelector('.seg-btn.is-active')?.dataset.tab||'';
  const inDesk=()=>window.scrollY>=deskTop()-120;
  const place=()=>{
    const atDesk=!phone.matches||inDesk();
    const area=atDesk?'desk':'world';
    if(document.body.dataset.a5Place!==area){
      document.body.dataset.a5Place=area;
      world.setAttribute('aria-pressed',String(!atDesk));
      tabs.querySelector('.seg-btn.is-active')?.setAttribute?.('aria-pressed',String(atDesk));
    }
    bar.classList.toggle('is-on',phone.matches&&top.getBoundingClientRect().bottom<0);
  };
  const go=y=>{window.scrollTo({top:Math.max(0,y),behavior:'instant'});place();};
  tabs.addEventListener('click',event=>{
    const btn=event.target.closest('.seg-btn');
    if(!btn||!phone.matches)return;
    // Capture phase: remember where we were before the tab changes.
    syncOwner();
    current=activeTab();
    if(inDesk())seen.set(current,window.scrollY-deskTop());
  },true);
  tabs.addEventListener('click',event=>{
    const btn=event.target.closest('.seg-btn');
    if(!btn||!phone.matches)return;
    const again=current===btn.dataset.tab;
    const id=owner;
    requestAnimationFrame(()=>{
      syncOwner();
      if(id===owner&&activeTab()===btn.dataset.tab)go(deskTop()+(again?0:seen.get(btn.dataset.tab)||0));
    });
  });
  world.onclick=()=>go(0);
  let queued=false;
  const later=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;place();});};
  window.addEventListener('scroll',later,{passive:true});
  window.addEventListener('resize',later);
  // Another resident means other content, so old positions no longer apply.
  if($('n2ActorButton'))new MutationObserver(syncOwner).observe($('n2ActorButton'),{childList:true,characterData:true,subtree:true});
  place();
})();
