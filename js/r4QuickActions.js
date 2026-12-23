'use strict';
// Personal shortcut configuration. Only ordinary public destinations and actions are listed.
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const places=['shop','market','park','milktea','teachers','station','morning_alley','creative_park','river_jog','office_plaza','police_compound','intl_district','film_studio'];
  const actions=Object.freeze({
    daily:['今日行动',ui=>window.M3Desk.open('daily')],
    week:['临江周记',ui=>window.M3Desk.open('week')],
    career:['职业生涯',ui=>window.M3Desk.open('career')],
    enterprise:['个人产业',ui=>window.M3Desk.open('enterprise')],
    housing:['房产与生活',ui=>window.M3Desk.open('housing')],
    wallet:['钱包流水',ui=>window.M3Desk.open('wallet')],
    calendar:['个人周历',ui=>window.N2Life.open(ui,'calendar')],
    inbox:['个人来信',ui=>window.N2Life.open(ui,'inbox')],
    work:['工作与成长',ui=>window.N2Work.open(ui)],
    town:['县城手账',ui=>window.M3Desk.open('town')],
    growth:['成长档案',ui=>window.M3Desk.open('growth')],
    budget:['生活预算',ui=>window.M3Desk.open('budget')],
    todo:['我的待办',ui=>{ui.closeModal();ui.manageSubTab='todo';ui.setTab('manage');}]
  });
  const limitPlaces=6,limitActions=6,limitRecent=5;
  const fail=msg=>({ok:false,msg});
  const clean=(rows,allow,limit)=>Array.isArray(rows)?[...new Set(rows.filter(x=>typeof x==='string'&&allow.includes(x)))].slice(0,limit):[];
  function availablePlaces(){return places.filter(id=>Object.hasOwn(window.GAME_CONFIG.SCENES,id));}
  function read(id=N().selectedId()){
    if(!id||id!==N().selectedId()||N().actor()?.id!==id)return null;
    const p=N().profile(id),raw=p.r4Quick83;
    return {places:clean(raw?.places,availablePlaces(),limitPlaces),
      actions:clean(raw?.actions??['daily','wallet','calendar'],Object.keys(actions),limitActions)};
  }
  function context(){
    const e=E(),id=N().selectedId(),s=e.state,slot=e.saveSlot;
    return {id,s,valid:()=>Boolean(id&&N().actor()?.id===id&&N().selectedId()===id&&e.state===s&&e.saveSlot===slot)};
  }
  function toggle(ctx,kind,key){
    if(!ctx?.valid())return fail('当前角色或存档已切换，请重新打开快捷操作。');
    if(!['places','actions'].includes(kind))return fail('未知快捷分类。');
    const allowed=kind==='places'?availablePlaces():Object.keys(actions),limit=kind==='places'?limitPlaces:limitActions;
    if(!allowed.includes(key))return fail('此选项不能收藏。');
    const old=read(ctx.id),list=old[kind],exists=list.includes(key);
    if(!exists&&list.length>=limit)return fail('最多收藏 '+limit+' 项，请先移除一项。');
    const next={...old,[kind]:exists?list.filter(x=>x!==key):[...list,key]};
    return window.M3VenueInvites.saveAction(E(),()=>{
      if(!ctx.valid())return fail('当前角色或存档已切换。');
      N().profile(ctx.id).r4Quick83=next;
      return {ok:true,msg:exists?'已移除快捷项。':'已收藏快捷项。'};
    },'快捷操作未写入存档，本次修改未生效。');
  }
  function recent(id=N().selectedId()){
    if(!id||id!==N().selectedId()||N().actor()?.id!==id)return [];
    const p=N().profile(id),seen=new Set(),out=[];
    for(const r of (Array.isArray(p.dialogue)?p.dialogue:[]).slice(0,80)){
      if(!r||typeof r.peer!=='string'||r.peer===id||seen.has(r.peer)||!Number.isSafeInteger(r.day)||r.day<1)continue;
      const peer=N().lookup(r.peer);
      if(!peer||!N().playable(peer)||peer.needsParentConfirm||!N().known(peer.id))continue;
      seen.add(r.peer);out.push({id:peer.id,name:peer.name,day:r.day});
      if(out.length>=limitRecent)break;
    }
    return out;
  }
  function go(ctx,ui,place){
    if(!ctx.valid()||!availablePlaces().includes(place))return;
    const r=window.N2Town.travel(place);
    if(!r.ok)return ui.toast(r.msg,'warn');
    ui.closeModal();ui.switchWorldView('scene',place);ui.setTab('matchboard');ui.renderAll();
  }
  function talk(ctx,ui,id){
    if(!ctx.valid()||!recent(ctx.id).some(p=>p.id===id))return ui.toast('这位联系人已不可用。','warn');
    const p=N().lookup(id),a=N().actor(),esc=ui.escapeAttr,T=window.N2Talk;
    if(!p||!a||!T)return;
    const canTalk=p.n2TalkPreference!==false&&a.n2TalkPreference!==false;
    const root=ui.openStandardModal({title:'街坊聊天 · '+p.name,viewKey:'r483-contact-'+id,body:
      '<div data-r483-contact><p class="item-desc">熟悉度 '+N().rapport(id)+'/100 · 仅日常话题。</p>'+
      (canTalk?T.topicButtons(id):'<p class="item-desc">对方现在不方便聊天，请改天再联系。</p>')+
      T.history(ui,id)+'</div>'});
    const panel=root?.querySelector('[data-r483-contact]');
    if(panel&&canTalk)T.bindTopics(ui,panel,id,result=>{if(ctx.valid()){talk(ctx,ui,id);if(result?.msg)ui.toast(result.msg,result.ok?'jade':'warn');}});
  }
  function button(ui,kind,key,label){
    return '<button type="button" class="btn-subtle" data-r483-go="'+kind+'" data-r483-key="'+ui.escapeAttr(key)+'">'+ui.escapeAttr(label)+'</button>';
  }
  function mount(root,ui){
    if(!root)return;
    const ctx=context(),v=read(ctx.id);
    if(!v)return;
    const esc=ui.escapeAttr,peers=recent(ctx.id);
    root.innerHTML='<section class="r483-shortcuts"><div class="r483-heading"><h2>快捷操作</h2><button class="btn-subtle" type="button" data-r483-edit>管理收藏</button></div>'+
      '<div class="r483-grid" aria-label="常用功能">'+(v.actions.map(k=>button(ui,'action',k,actions[k][0])).join('')||'<small>尚未收藏常用功能。</small>')+'</div>'+
      '<div class="r483-section-label">收藏地点</div><div class="r483-grid">'+(v.places.map(k=>button(ui,'place',k,window.GAME_CONFIG.SCENES[k].shortName)).join('')||'<small>可收藏常去的公共街区。</small>')+'</div>'+
      '<div class="r483-section-label">最近聊天联系人</div><div class="r483-grid">'+(peers.map(p=>button(ui,'peer',p.id,p.name+' · 第'+p.day+'天')).join('')||'<small>普通聊天后自动出现。</small>')+'</div></section>';
    root.querySelector('[data-r483-edit]').onclick=()=>{if(root.isConnected&&ctx.valid())edit(ctx,ui,root);};
    for(const b of root.querySelectorAll('[data-r483-go]'))b.onclick=()=>{
      if(!root.isConnected||!ctx.valid())return;
      const {r483Go:k,r483Key:key}=b.dataset,latest=read(ctx.id);
      if(k==='action'&&latest.actions.includes(key)&&Object.hasOwn(actions,key))actions[key][1](ui);
      else if(k==='place'&&latest.places.includes(key))go(ctx,ui,key);
      else if(k==='peer')talk(ctx,ui,key);
    };
  }
  function edit(ctx,ui,home,feedback=''){
    if(!ctx.valid())return;
    const v=read(ctx.id),esc=ui.escapeAttr;
    const options=(kind,rows)=>rows.map(([id,label])=>'<button type="button" class="btn-subtle" data-r483-toggle="'+kind+'" data-r483-key="'+esc(id)+'" aria-pressed="'+v[kind].includes(id)+'">'+esc(label)+'<small>'+(v[kind].includes(id)?'已收藏 ✓':'收藏 ＋')+'</small></button>').join('');
    const body='<div data-r483-editor class="r483-editor"><p class="item-desc">只对当前角色和当前存档有效。每类最多收藏6项。</p><p role="status">'+esc(feedback)+'</p><h3>公共地点 · '+v.places.length+'/6</h3><div class="r483-grid">'+options('places',availablePlaces().map(id=>[id,window.GAME_CONFIG.SCENES[id].shortName]))+'</div><h3>常用功能 · '+v.actions.length+'/6</h3><div class="r483-grid">'+options('actions',Object.entries(actions).map(([id,x])=>[id,x[0]]))+'</div></div>';
    const root=ui.openStandardModal({title:'管理快捷收藏',body,viewKey:'r483-edit'});
    const el=root.querySelector('[data-r483-editor]');
    el.querySelectorAll('[data-r483-toggle]').forEach(btn=>btn.onclick=()=>{
      if(!el.isConnected||!ctx.valid())return;
      const result=toggle(ctx,btn.dataset.r483Toggle,btn.dataset.r483Key);
      if(home.isConnected)mount(home,ui);
      else if(result.ok)ui.renderActiveTab();
      edit(ctx,ui,document.querySelector('[data-r483-panel]')||home,result.msg);
    });
  }
  window.R4QuickActions=Object.freeze({mount,read,recent,context,toggle});
})();
