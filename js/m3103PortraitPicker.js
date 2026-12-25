'use strict';
(()=>{
  const pageSize=6;
  const knownIds=new Set(['n2ActorSelect','n2LifePeer','n2GossipTarget','pcActor','pcTarget',
    'neighborAffairActor','neighborAffairTarget','neighborRevealActor','neighborEndActor','anonymousSceneTarget',
    'm332NightTarget','m333TeaPerson','m334TeaOther','m354Guest','n2HotelGuest','n2HotelGuest2','n2HotelGuest3',
    'm394Lead','officePeer','officePerson','m348SingleGuest','secretCandidate','secretLead','outsideInviteLead',
    'outsideForceCandidate','outsideTestLead','monasticCandidate','emptyMatchboardLeft','selectMalePin','selectFemalePin',
    'childParentagePerson','n2FamilyLead','outsideOpenParty','outsideTestMarriage','sbTargetMarriage',
    'a5AffairLead','a5AffairMate','a5ShowLead','a5ShowMate','m3249Pair']);
  const namedRoles=new Set(['secretLead','outsideInviteLead','outsideTestLead','officePerson','n2FamilyLead']);
  const watched=new WeakMap();
  const model=()=>{
    const e=window.GameEngine, rows=window.FamilyLife?.roster?.(e,{includeOrdained:true});
    if(!rows)return {byId:new Map(),byName:[],e};
    const people=[...rows.values()].map(list=>list[0]).filter(Boolean);
    const names=new Map();
    for(const p of people)if(p.name){const a=names.get(p.name)||[];a.push(p);names.set(p.name,a);}
    return {byId:new Map(people.map(p=>[p.id,p])),byName:[...names].sort((a,b)=>b[0].length-a[0].length),e};
  };
  const norm=v=>String(v??'').normalize('NFKC').trim().toLocaleLowerCase();
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const optionLabel=o=>(o?.label||o?.textContent||'').trim();
  function resolve(o,select,m){
    // 邂逅对象还不在名册里，要另外找。
    const id=o.dataset.m3103Person;
    if(id)return m.byId.get(id)||window.N2?.lookup?.(id)||m.e?.state?.m3Flings?.find(f=>f?.stranger?.id===id)?.stranger;
    const exact=m.byId.get(o.value);
    if(exact||!namedRoles.has(select.id))return exact;
    const label=optionLabel(o);
    return m.byName.find(([name,items])=>items.length===1&&(label===name||
      [name+'（',name+' (',name+' ·'].some(start=>label.startsWith(start))))?.[1][0];
  }
  const isKnown=s=>knownIds.has(s.id)||s.matches('[data-anonymous-person],[data-anonymous-sandbox-person],[data-npc-who]')||
    /^(?:n2(?:Hotel|Contest|Pawn)(?:Guest|Peer|Person)|m38ContestGuest)[0-9_]+$/.test(s.id);
  const visible=o=>!o.hidden&&!o.parentElement?.hidden;
  const enabled=o=>!o.disabled&&!(o.parentElement?.tagName==='OPTGROUP'&&o.parentElement.disabled);
  const personLine=p=>[Number.isFinite(p?.age)?p.age+' 岁':'',p?.gender==='M'?'男':p?.gender==='F'?'女':''].filter(Boolean).join(' · ');
  const rowInfo=(o,s,m)=>{
    const p=resolve(o,s,m),group=o.parentElement?.tagName==='OPTGROUP'?o.parentElement.label:'';
    const label=optionLabel(o),family=!p?[...(m.e?.state?.marriages||[]),...(m.e?.state?.dating||[])].find(x=>x?.id&&x.id===o.value.replace(/^(?:dating|marriage):/,'')):null;
    const paired=!p&&s.id==='m334TeaOther'?label.split(' ＋ ').flatMap(name=>m.byName.find(([n,items])=>n===name&&items.length===1)?.[1]||[]):[];
    const party=p?[p]:family?[family.male,family.female].filter(Boolean):paired;
    return {option:o,p,party,group,title:p?.name||label,label,mime:o.dataset.personQuery||o.title||''};
  };
  function qualifying(s,m){
    if(s.multiple||s.size>1||!s.isConnected)return false;
    if(isKnown(s))return true;
    const opts=[...s.options].filter(o=>o.value&&enabled(o));
    return opts.length>0&&opts.every(o=>m.byId.has(o.value));
  }
  const dialog=document.createElement('dialog');
  dialog.id='m3103PortraitPicker';dialog.className='m3103-picker';dialog.setAttribute('aria-labelledby','m3103PickerTitle');
  dialog.innerHTML='<header><h2 id="m3103PickerTitle">选择人物</h2><button type="button" class="btn-subtle" data-m3103-close>关闭</button></header>'+
    '<label class="n2-label">查找人物<input type="search" autocomplete="off" placeholder="姓名、职业、年龄或名单信息" data-m3103-search></label>'+
    '<div class="m3103-gender-filter" role="group" aria-label="性别筛选">'+
    '<button type="button" class="btn-subtle" data-m3103-gender="" aria-pressed="true">全部</button>'+
    '<button type="button" class="btn-subtle" data-m3103-gender="F" aria-pressed="false">女</button>'+
    '<button type="button" class="btn-subtle" data-m3103-gender="M" aria-pressed="false">男</button></div>'+
    '<p class="item-desc" role="status" data-m3103-status></p><div data-m3103-rows></div>'+
    '<div class="m3103-pages" data-m3103-pages><button type="button" class="btn-subtle" data-m3103-page="-1">上一页</button>'+
    '<button type="button" class="btn-subtle" data-m3103-page="1">下一页</button></div><div data-m3103-special></div>';
  const q=s=>dialog.querySelector(s);
  const search=q('[data-m3103-search]'),rows=q('[data-m3103-rows]'), specials=q('[data-m3103-special]');
  let active=null,page=0,gender='',composing=false,lastSearch='';
  function focusAfter(sel){const trigger=watched.get(sel);if(trigger?.isConnected&&!trigger.disabled)trigger.focus({preventScroll:true});}
  function dismiss(restore=true){
    const previous=active?.select;active=null;
    if(dialog.open)dialog.close();
    if(restore&&previous)focusAfter(previous);
  }
  function redraw(startSelected=false){
    if(!active)return;
    const select=active.select;
    if(!select.isConnected||select.disabled){dismiss(false);return;}
    const needle=norm(search.value);
    const all=[...select.options].filter(visible).map(o=>rowInfo(o,select,active.model));
    const cards=all.filter(x=>x.option.value&&!x.option.value.startsWith('__n2_')&&
      (!gender||x.party.some(p=>p.gender===gender))&&
      (!needle||norm([x.title,x.label,x.group,x.mime,...x.party.flatMap(p=>[personLine(p),p.job,p.nationality])].join(' ')).includes(needle)));
    const lastPage=Math.max(0,Math.ceil(cards.length/pageSize)-1);
    if(startSelected){const chosen=cards.findIndex(x=>x.option.selected);page=chosen<0?0:Math.floor(chosen/pageSize);}
    page=Math.min(lastPage,Math.max(0,page));
    active.cards=cards.slice(page*pageSize,page*pageSize+pageSize);
    active.special=all.filter(x=>!x.option.value&&enabled(x.option));
    const retained=all.find(x=>x.option.selected&&x.option.value&&!x.option.value.startsWith('__n2_'));
    const pickedOutside=retained&&!cards.includes(retained);
    q('[data-m3103-status]').textContent=(cards.length?'符合 '+cards.length+' 项 · 第 '+(page+1)+' / '+(lastPage+1)+' 页':'没有符合筛选条件的人物。')+
      (pickedOutside?' 已选「'+retained.title+'」不在筛选结果中，仍保留。':'');
    dialog.querySelectorAll('[data-m3103-gender]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.m3103Gender===gender)));
    rows.innerHTML=active.cards.map((x,i)=>{
      const face=faces(x.party);
      const sub=[personLine(x.p),x.group].filter(Boolean).join(' · ');
      const chosen=x.option.selected;
      return '<button type="button" class="m3103-card" data-m3103-card="'+i+'" aria-pressed="'+chosen+'" '+(enabled(x.option)?'':'disabled')+'>'+
        '<span class="m3103-face'+(x.party.length>1?' m3103-face-pair':'')+'" aria-hidden="true">'+(face||esc(x.title[0]||'人'))+'</span>'+
        '<span><strong>'+esc(x.title)+'</strong><small>'+esc(sub)+'</small></span><span class="m3103-mark" aria-hidden="true">'+(chosen?'✓':'')+'</span></button>';
    }).join('');
    specials.innerHTML=active.special.map((x,i)=>'<button class="btn-subtle" type="button" data-m3103-clear="'+i+'">'+
      esc(/请选择|没有匹配/.test(x.title)?'清空选择':x.title)+'</button>').join('');
    q('[data-m3103-pages]').hidden=!lastPage;
    q('[data-m3103-page="-1"]').disabled=page===0;
    q('[data-m3103-page="1"]').disabled=page===lastPage;
  }
  function show(select,trigger){
    if(select.disabled||!select.isConnected||typeof dialog.showModal!=='function')return;
    active={select,model:model()};page=0;gender='';composing=false;search.value=lastSearch='';
    q('#m3103PickerTitle').textContent=trigger.dataset.title;
    redraw(true);dialog.showModal();
    q('[data-m3103-close]').focus({preventScroll:true});
  }
  function choose(option){
    const select=active?.select;
    if(!option||!select?.isConnected||select.disabled||option.closest('select')!==select||!visible(option)||!enabled(option))return;
    const changed=select.value!==option.value;
    select.value=option.value;
    dismiss();
    if(changed){select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));}
    sync(select);
  }
  const faces=party=>party.map(p=>window.PortraitEngine?.renderPortraitSVG(p,{mode:'avatar',decorative:true,ignoreDivorce:true})||'').join('');
  function sync(select,m){
    const trigger=watched.get(select);if(!trigger?.isConnected)return;
    const option=select.selectedOptions[0];
    const label=optionLabel(option)||'请选择人物';
    // 换了人才重画头像；名册只在需要时取一次。
    const now=(option?.value||'')+'|'+label;
    if(trigger.dataset.now!==now){
      trigger.dataset.now=now;trigger.firstElementChild.textContent=label;trigger.setAttribute('aria-label',trigger.dataset.title+'：'+label);
      const party=option?.value?rowInfo(option,select,m||model()).party:[],pic=trigger.querySelector('.m3103-face');
      pic.classList.toggle('m3103-face-pair',party.length>1);pic.innerHTML=faces(party)||'人';
      trigger.lastElementChild.textContent=option?.value?'换人':'选人';
    }
    trigger.disabled=select.disabled||(!select.options.length);
  }
  function register(select,m){
    if(!qualifying(select,m)||typeof dialog.showModal!=='function')return;
    let trigger=watched.get(select);
    if(!trigger){
      const label=select.getAttribute('aria-label')||[...(select.labels?.[0]?.childNodes||[])].filter(x=>x.nodeType===3||x.nodeType===1&&x.tagName==='SPAN')
        .map(x=>x.textContent).join('').trim()||'选择人物';
      trigger=document.createElement('button');trigger.type='button';trigger.className='btn-subtle m3103-picker-button';
      trigger.dataset.title=label;trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',dialog.id);
      trigger.innerHTML='<span></span><span class="m3103-face" aria-hidden="true"></span><span class="m3103-go" aria-hidden="true"></span>';
      select.classList.add('m3103-select-source');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
      select.after(trigger);watched.set(select,trigger);
      trigger.addEventListener('click',()=>show(select,trigger));
      select.addEventListener('invalid',event=>{event.preventDefault();trigger.focus();});
    }
    sync(select,m);
  }
  dialog.addEventListener('click',event=>{
    if(event.target===dialog){dismiss();return;}
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-m3103-close'))dismiss();
    else if(button.hasAttribute('data-m3103-gender')&&active){gender=button.dataset.m3103Gender;page=0;redraw();}
    else if(button.hasAttribute('data-m3103-page')){page+=Number(button.dataset.m3103Page);redraw();}
    else if(button.hasAttribute('data-m3103-card'))choose(active?.cards[Number(button.dataset.m3103Card)]?.option);
    else if(button.hasAttribute('data-m3103-clear'))choose(active?.special[Number(button.dataset.m3103Clear)]?.option);
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  window.addEventListener('keydown',event=>{
    if(!dialog.open||event.key!=='Escape')return;
    event.stopImmediatePropagation();event.preventDefault();dismiss();
  },true);
  function searchChanged(){
    if(search.value===lastSearch)return;
    lastSearch=search.value;page=0;redraw();
  }
  search.addEventListener('compositionstart',()=>{composing=true;});
  search.addEventListener('compositionend',()=>{composing=false;searchChanged();});
  search.addEventListener('input',e=>{if(!composing&&!e.isComposing)searchChanged();});
  function install(){
    document.body.append(dialog);
    const containers=['modalSheet','deskBody','encounterCard'].map(id=>document.getElementById(id)).filter(Boolean);
    const pending=new Set();
    const queue=node=>{
      if(node?.nodeType!==1)return;
      if(node.tagName==='SELECT')pending.add(node);
      node.querySelectorAll('select').forEach(s=>pending.add(s));
    };
    const flush=()=>{
      if(pending.size){const m=model();for(const s of pending){register(s,m);sync(s,m);}pending.clear();}
      if(active&&!active.select.isConnected)dismiss(false);
      else if(active?.select.disabled)dismiss(false);
    };
    const observer=new MutationObserver(mutations=>{
      for(const m of mutations){
        const parent=m.target.parentElement,select=m.target.closest?.('select')||parent?.closest?.('select');
        if(select)pending.add(select);
        for(const node of m.addedNodes)queue(node);
      }
      flush();
    });
    for(const root of containers){
      queue(root);
      observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','hidden','selected']});
      root.addEventListener('change',e=>{if(e.target.tagName==='SELECT')sync(e.target);});
      root.addEventListener('click',()=>queueMicrotask(()=>root.querySelectorAll('select.m3103-select-source').forEach(s=>sync(s))));
    }
    flush();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
  else install();
})();
