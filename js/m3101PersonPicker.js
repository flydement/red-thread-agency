'use strict';
(()=>{
  // Keep Android's native option sheet; regroup only audited person selectors.
  const ids=['n2ActorSelect','n2LifePeer','n2GossipTarget','pcActor','pcTarget',
    'neighborAffairActor','neighborAffairTarget','neighborRevealActor','neighborEndActor',
    'm332NightTarget','m333TeaPerson','m334TeaOther','m354Guest',
    'n2HotelGuest','n2HotelGuest2','n2HotelGuest3','m394Lead','officePeer','m348SingleGuest'];
  const compact=new Set(['neighborAffairActor','neighborAffairTarget','neighborRevealActor','neighborEndActor']);
  const selector=ids.map(id=>'select#'+id).join(',');
  const grouped=new WeakMap();
  const labels=['单身','已婚','其他关系'];
  const liveLabels=e=>{
    const state=e?.state;if(!state)return null;
    const pairIds=rows=>new Set(rows.flatMap(r=>[r?.male?.id,r?.female?.id]).filter(Boolean));
    // Never infer or display anyone's hidden third-party relationships.
    return {married:pairIds((state.marriages||[]).filter(r=>r&&!e.isMarriageArchived(r))),
      dating:pairIds(state.dating||[])};
  };
  function decorate(select,people,relationships){
    if(select.multiple||select.size>1||!select.isConnected||!relationships)return;
    const direct=[...select.children].filter(o=>o.tagName==='OPTION');
    const existing=[...select.children].filter(o=>o.tagName==='OPTGROUP');
    if(existing.some(g=>!g.hasAttribute('data-m3101-group')))return;
    if(!direct.some(o=>people.has(o.value))){
      if(!existing.length)select.classList.remove('m3101-person-picker');
      return;
    }
    // Original option nodes are reused: eligibility, disabled states and attributes stay intact.
    const value=select.value,index=select.selectedIndex,options=[...select.options];
    const top=[],groups=labels.map(()=>[]);
    for(const o of options){
      const p=people.get(o.value);
      if(!p){top.push(o);continue;}
      const i=relationships.married.has(p.id)?1:relationships.dating.has(p.id)?2:0;
      const status=i===1?'已婚':i===2?'交往中':p.marital==='离异'||p.marital==='丧偶'?'单身 · '+p.marital:'单身';
      const original=grouped.get(o)??o.textContent.trim();
      grouped.set(o,original);
      const gender=p.gender==='F'?'女':p.gender==='M'?'男':'性别未登记';
      const metadata=gender+(Number.isFinite(p.age)?' · '+p.age+' 岁':'');
      if(compact.has(select.id)){
        o.textContent=p.name+' · '+gender+(Number.isFinite(p.age)?' '+p.age+' 岁':'');
        o.title=original;
      }else o.textContent=original===p.name?p.name+'（'+metadata+'） · '+status:
        original+(original.includes('岁')?'':' · '+metadata)+(!original.includes(status.split(' · ')[0])?' · '+status:'');
      groups[i].push(o);
    }
    const frag=document.createDocumentFragment();frag.append(...top);
    for(let i=0;i<groups.length;i++)if(groups[i].length){
      const g=document.createElement('optgroup');g.label=labels[i];g.dataset.m3101Group='';g.append(...groups[i]);frag.append(g);
    }
    select.replaceChildren(frag);
    if(index<0)select.selectedIndex=-1;
    else select.value=value;
    select.classList.add('m3101-person-picker');
  }
  function install(){
    const pending=new Set();
    const add=node=>{
      if(node.nodeType!==1)return;
      if(node.matches(selector))pending.add(node);
      node.querySelectorAll(selector).forEach(el=>pending.add(el));
    };
    function flush(){
      if(!pending.size)return;
      const e=window.GameEngine,people=new Map((window.N2?.people?.()||[]).map(p=>[p.id,p])),relationships=liveLabels(e);
      for(const el of pending)decorate(el,people,relationships);
      pending.clear();
    }
    // Limit observation to game UI; this does not listen to, simulate, or fire a change event.
    const observer=new MutationObserver(mutations=>{
      for(const m of mutations){
        const select=m.target.nodeType===1?m.target.closest(selector):null;
        if(select)pending.add(select);
        for(const node of m.addedNodes)add(node);
      }
      flush();
      observer.takeRecords();
    });
    for(const id of ['modalSheet','deskBody']){
      const root=document.getElementById(id);
      if(root){add(root);observer.observe(root,{childList:true,subtree:true});}
    }
    flush();observer.takeRecords();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
  else install();
})();
