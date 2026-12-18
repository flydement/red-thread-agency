'use strict';
(()=>{
  const E=()=>window.GameEngine;
  const uniq=(xs)=>[...new Set(xs)];
  const people=()=>[...window.FamilyLife.roster(E()).values()].map(list=>list[0]).filter(p=>p.age>=18&&!p.dead&&!p.deceased&&!p.arrested);
  const lookup=id=>people().find(p=>p.id===id);
  const data=()=>{
    const s=E().state;
    if(!s.n2||typeof s.n2!=='object'||Array.isArray(s.n2))s.n2={};
    if(!s.n2.profiles||typeof s.n2.profiles!=='object'||Array.isArray(s.n2.profiles))s.n2.profiles={};
    if(!s.n2.rapport||typeof s.n2.rapport!=='object'||Array.isArray(s.n2.rapport))s.n2.rapport={};
    return s.n2;
  };
  const actor=()=>E().state&&E().state.n2?.actorId?lookup(E().state.n2.actorId)||null:null;
  const clamp=(n,lo,hi,fallback)=>Number.isFinite(n)?Math.min(hi,Math.max(lo,Math.round(n))):fallback;
  const profile=id=>{
    const key='p:'+id,d=data().profiles;
    if(!Object.hasOwn(d,key)||!d[key]||typeof d[key]!=='object'||Array.isArray(d[key]))d[key]={};
    const p=d[key],person=lookup(id);
    p.balance=clamp(p.balance,0,1e9,20000);
    p.charm=clamp(p.charm,0,100,person?.charm??50);
    p.appeal=clamp(p.appeal,0,100,person?.appeal??50);
    p.contraceptionUntil=clamp(p.contraceptionUntil,0,1e7,0);
    p.sterile=p.sterile===true;
    return p;
  };
  const protectedAt=(id,state=E().state)=>Boolean(id&&state?.n2?.profiles?.['p:'+id]&&
    (state.n2.profiles['p:'+id].sterile===true||state.n2.profiles['p:'+id].contraceptionUntil>state.day));
  const save=()=>E().saveGame();
  const pay=(amount,id=actor()?.id)=>{
    if(!lookup(id)||!Number.isSafeInteger(amount)||amount<0||profile(id).balance<amount)return false;
    profile(id).balance-=amount;return true;
  };
  const credit=(amount,id=actor()?.id)=>{
    if(!lookup(id)||!Number.isSafeInteger(amount)||amount<0)return false;
    const p=profile(id);if(p.balance+amount>1e9)return false;p.balance+=amount;return true;
  };
  const listRelationMates=(id)=>{
    const s=E().state;
    return [...(s.friends||[]),...(s.dating||[]),...(s.marriages||[]).filter(m=>!E().isMarriageArchived(m))]
      .flatMap(r=>[r.male,r.female].some(p=>p?.id===id)?[r.male,r.female].filter(p=>p.id!==id):
        (r.outsideRelations||[]).filter(row=>row.person?.id===id).flatMap(row=>
          row.state==='hidden'?[r[row.ownerRole==='female'?'female':'male']]:[r.male,r.female]));
  };
  const bondKey=(a,b)=>JSON.stringify([a,b].sort());
  const rapport=id=>actor()&&id&&id!==actor().id?clamp(data().rapport[bondKey(actor().id,id)],0,100,0):0;
  const known=id=>Boolean(rapport(id)||actor()&&listRelationMates(actor().id).some(p=>p.id===id));
  const recognize=p=>{
    const a=actor();if(!a||!p?.id||p.id===a.id)return false;
    const key=bondKey(a.id,p.id);
    if(!data().rapport[key])data().rapport[key]=1;return true;
  };
  const talk=p=>{
    const a=actor();if(!recognize(p))return {ok:false,msg:'请选择一位其他人物。',rapport:0};
    const key=bondKey(a.id,p.id),r=Math.min(100,data().rapport[key]+8);
    data().rapport[key]=r;save();
    return {ok:true,msg:`${a.name}和${p.name}聊了聊，熟悉度 ${r}/100。`,rapport:r};
  };
  const careers=()=>{
    const cfg=window.GAME_CONFIG,a=actor();
    return uniq([...Object.values(cfg.JOBS_BY_SCENE||{}).flat(),...(cfg.JOBS_YOUTH||[]),...(cfg.JOBS_SENIOR||[]),
      ...(cfg.POLICE_JOBS||[]),...(cfg.UNDERWORLD_JOBS||[]),...(cfg.CELEBRITY_COMPAT_JOBS||[]),
      '自由职业','无业游民',...(cfg.RARE_OCCUPATIONS||[]).filter(r=>a?.age>=r.minAge&&r.genders.includes(a.gender)).map(r=>r.name)])
      .filter(job=>typeof job==='string').filter(job=>!(cfg.RARE_OCCUPATIONS||[]).some(r=>r.name===job&&!(a?.age>=r.minAge&&r.genders.includes(a.gender)))).sort((a,b)=>a.localeCompare(b,'zh'));
  };
  const setCareer=job=>{
    const a=actor(),e=E(),cfg=window.GAME_CONFIG;
    if(!a||!careers().includes(job))return {ok:false,msg:'此职业不适用于当前人物。'};
    if(a.job===job)return {ok:false,msg:'当前已经是该职业。'};
    const old=a.job,rare=(cfg.RARE_OCCUPATIONS||[]).find(r=>r.name===job);
    for(const p of window.FamilyLife.roster(e).get(a.id)||[a]){
      e.recordOccupationHistory(p,old,job,'本人到劳务市场换职');
      p.job=job;p.isRareOccupation=Boolean(rare);p.rareOccName=rare?.name||null;
      if(job!=='明星')delete p.celebTags;
      else p.celebTags=[...(cfg.CELEBRITY_TAGS||[])];
    }
    for(const m of e.state.marriages||[])if(!e.isMarriageArchived(m)){
      const role=['male','female'].find(r=>m[r]?.id===a.id);
      if(role)e.computePartnerJobReaction(m,role,m[role],old,job);
    }
    save();return {ok:true,msg:`已由 ${old||'未登记'} 换为 ${job}，保留从业记录。`};
  };
  function hotelPregnancy(a,b,confirmedIds=[],rng=Math.random){
    const e=E(),s=e.state,life=window.FamilyLife,active=actor();
    if(!active||![a?.id,b?.id].includes(active.id)||a?.id===b?.id)return {ok:false,msg:'当前没有有效的同行者。'};
    const pair=[lookup(a?.id),lookup(b?.id)];
    if(!pair.every(Boolean)||!Array.isArray(confirmedIds)||!pair.every(p=>confirmedIds.includes(p.id))||pair.some(p=>p.childPlanPreference===false)||
      life.related(e,a.id,b.id))return {ok:false,msg:'双方未确认接受生育风险，或不符合登记条件。'};
    if(pair.some(p=>protectedAt(p.id)))return {ok:false,msg:'有避孕或绝育保护，本次不会怀孕。'};
    const m=pair.find(p=>life.canStartPregnancy(p)),f=pair.find(p=>life.canFatherBirth(p));
    if(!m||!f||life.pregnancyOccupied(e,m.id,m))return {ok:false,msg:'当前不符合游戏内登记条件，或已有孕期。'};
    if(rng()>=.2)return {ok:false,msg:'这次没有怀孕。'};
    const current=(s.marriages||[]).find(x=>!e.isMarriageArchived(x)&&[x.male.id,x.female.id].every(id=>pair.some(p=>p.id===id)));
    if(current){
      const msg=window.SpousePregnancy.riskChance(e,current,[m.id,f.id],()=>0);
      save();return {ok:Boolean(current.spousePregnancyPlan),msg};
    }
    for(const p of life.roster(e).get(m.id)||[m]){
      p.isUnmarriedPregnant=true;p.pregnancyDueDay=s.day+270;p.premaritalFather={id:f.id,name:f.name};
    }
    save();return {ok:true,msg:'已登记孕期：270 天后结算，亲生父母按真实角色记录。'};
  }
  const fail=(msg)=>({ok:false,msg});
  function invite(p){
    const e=E(),a=actor(),s=e.state;
    const live=[...s.walkIns,...Object.values(s.sceneCandidates||{}).flat()].find(c=>c.id===p?.id);
    if(!a||!live||lookup(live.id))return fail('只能邀请当前街景中尚未建档的陌生人。');
    if(!(live.age>=18)||live.needsParentConfirm||live.willingness===0)return fail('该人物目前不愿或不能登记。');
    if(rapport(live.id)<17)return fail('先聊几句；认识后才能询问对方是否愿意入会。');
    if(Math.random()>=Math.min(.94,.4+rapport(live.id)/200+(live.willingness||60)/250))return fail('对方想再考虑一下，没有收费。');
    const r=e.registerMember(live);
    if(!r.ok)return r;
    const bonus=Math.floor(r.fee*.5);
    if(bonus&&credit(bonus)){s.money-=bonus;s.stats.totalIncome-=bonus;}
    save();return {ok:true,msg:`对方自愿完成建档。个人收到 ¥${bonus} 推荐费。`};
  }
  const status=(id)=>{
    const e=E(),s=e.state;
    if(s.marriages.some(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(p=>p.id===id)))return '已婚';
    if(s.dating.some(m=>[m.male,m.female].some(p=>p.id===id)))return '交往';
    if(s.friends.some(m=>[m.male,m.female].some(p=>p.id===id)))return '朋友';
    if(s.members.some(p=>p.id===id))return '在册';
    return '第三者';
  };
  const ui=window.GameUI;
  const redSprite=()=>({isFemale:true,skin:'#fde4d2',hair:'#261a17',bunHair:true,top:'#c82829',inner:'#fff7ee',bottom:'#2b2329'});
  function edit(ui){
    const a=actor();if(!a)return;
    const p=profile(a.id),esc=ui.escapeAttr;
    const opts=(key,name)=>`<label class="n2-label">${name}
      <select data-n2-mypref="${key}"><option value="">保持默认</option>
        <option value="yes" ${a[key]===true?'selected':''}>愿意考虑</option>
        <option value="no" ${a[key]===false?'selected':''}>不接受</option>
      </select></label>`;
    ui.openModal(`<h2 class="section-heading">我的档案 · ${esc(a.name)}</h2>
      <p>${esc(a.job)} · ${a.age} 岁 · ${status(a.id)}</p>
      <p>个人余额 ¥${p.balance.toLocaleString()} · 魅力 ${p.charm}/100 · 性感 ${p.appeal}/100</p>
      <label class="n2-label">我的昵称 <input id="n2MyName" value="${esc(a.name)}" maxlength="20"></label>
      <p class="item-desc">${protectedAt(a.id)?'当前生育保护已生效。':'当前没有生育保护。'} 魅力和性感可去华润商场提升。</p>
      ${opts('n2RelationshipPreference','关系推进')}${opts('n2HotelPreference','酒店邀约')}${opts('childPlanPreference','生育剧情')}
      <div class="county-choices"><button id="n2SaveName"  type="button" class="btn-primary">保存</button><button id="n2CloseProfile" type="button" class="btn-subtle">关闭</button></div>`);
    document.getElementById('n2SaveName').onclick=()=>{
      const name=document.getElementById('n2MyName').value.trim();
      if(!name||actor()?.id!==a.id)return ui.toast('请填写昵称。','warn');
      for(const q of window.FamilyLife.roster(E()).get(a.id)||[a]){
        q.name=name;
        for(const el of document.querySelectorAll('[data-n2-mypref]')){
          if(!el.value)delete q[el.dataset.n2Mypref];
          else q[el.dataset.n2Mypref]=el.value==='yes';
        }
      }
      save();ui.closeModal();ui.world.rebuildEntities();ui.renderAll();
    };
    document.getElementById('n2CloseProfile').onclick=()=>ui.closeModal();
  }
  function contact(ui,p){
    if(!p)return;
    if(p.id===actor()?.id)return edit(ui);
    if(lookup(p.id)&&window.N2Relations)return window.N2Relations.open(ui,lookup(p.id));
    const esc=ui.escapeAttr;
    const isGuest=[...E().state.walkIns,...Object.values(E().state.sceneCandidates||{}).flat()].some(c=>c.id===p.id);
    ui.openModal(`<h2 class="section-heading">${esc(p.name||'街坊')}</h2><p>当前以 ${esc(actor()?.name)} 本人的身份交谈。</p>
      <p id="n2TalkStatus" role="status" class="item-desc">${p.id==='n2-matchmaker'?'「我在店里等街坊来牵线。想回到事务所经营，就切回红娘吧。」':'熟悉度 '+rapport(p.id)+'/100'}</p>
      <div class="county-choices">${p.id!=='n2-matchmaker'?'<button class="btn-subtle" id="n2ChatGuest" type="button">聊一聊</button>':''}
      ${isGuest?'<button class="btn-primary" id="n2InviteGuest" type="button">邀请加入会员</button>':''}
      <button class="btn-subtle" id="n2CloseContact" type="button">关闭</button></div>`);
    const out=document.getElementById('n2TalkStatus');
    const chat=document.getElementById('n2ChatGuest'),enroll=document.getElementById('n2InviteGuest');
    if(chat)chat.onclick=()=>{out.textContent=talk(p).msg;};
    if(enroll)enroll.onclick=()=>{const r=invite(p);out.textContent=r.msg;if(r.ok){enroll.disabled=true;ui.world.rebuildEntities();ui.renderAll();}};
    document.getElementById('n2CloseContact').onclick=()=>ui.closeModal();
  }
  const meMoney=a=>`¥${profile(a.id).balance.toLocaleString()}`;
  const tabLabels={matchboard:['红线牵线板','个人行动'],dossiers:['现场与档案','联系会员'],marriages:['婚后与口碑','访问家庭'],manage:['经营与活动','待办与活动']};
  function select(ui,id){
    if(id&&!lookup(id))return;
    if(id)data().actorId=id;
    else delete data().actorId;
    ui.closeEncounter();ui.closeModal();
    ui.manageSubTab='todo';
    ui.setTab('matchboard');ui.world.rebuildEntities();save();ui.renderAll();
  }
  function top(ui){
    const a=actor(),el=document.getElementById('n2ActorButton');
    el.textContent=a?a.name+' · 本人':'红娘 · 选人物';
    document.body.classList.toggle('n2-personal',Boolean(a));
    if(a){
      document.getElementById('topMoneyText').textContent=meMoney(a);
      document.querySelector('.metrics-bar .metric-label').textContent='个人余额';
    }else document.querySelector('.metrics-bar .metric-label').textContent='账面资金';
    for(const b of document.querySelectorAll('.desk-tabs [data-tab]')){
      const labels=tabLabels[b.dataset.tab];if(!labels)continue;
      const textNode=[...b.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
      if(textNode)textNode.textContent=labels[a?1:0]+' ';
    }
  }
  function chooser(ui){
    const esc=ui.escapeAttr, a=actor();
    const options=people().map(p=>`<option value="${esc(p.id)}"${a?.id===p.id?' selected':''}>${esc(p.name)} · ${status(p.id)} · ${p.age} 岁</option>`).join('');
    ui.openModal(`<h2 class="section-heading">选择当前人物</h2>
      <p class="item-desc">默认以红娘经营事务所。切换后只从所选人物的视角行动，个人钱包与事务所分开。</p>
      <label class="n2-label">当前身份 <select id="n2ActorSelect"><option value="">红娘 · 事务所</option>${options}</select></label>
      <div class="county-choices"><button id="n2ActorConfirm" class="btn-primary" type="button">确认切换</button>
      <button id="n2ActorCancel" class="btn-subtle" type="button">取消</button></div>`);
    document.getElementById('n2ActorConfirm').onclick=()=>select(ui,document.getElementById('n2ActorSelect').value);
    document.getElementById('n2ActorCancel').onclick=()=>ui.closeModal();
  }
  function personal(ui){
    const a=actor();if(!a)return;
    const esc=ui.escapeAttr,p=profile(a.id),e=E(),s=e.state,el=document.getElementById('pane-'+ui.activeTab);
    if(!el)return;
    const nav=`<div class="county-choices">
      <button class="btn-subtle" data-n2-section="todo">我的待办</button>
      <button class="btn-subtle" data-n2-section="anonymous">匿名者</button></div>`;
    if(ui.activeTab==='manage'&&ui.manageSubTab==='anonymous'){
      window.AnonymousLedger.render(ui,el,nav);
    }else {
      const humans=people(),avatar=(q)=>`<button type="button" class="n2-person-card" data-n2-person="${esc(q.id)}">
        <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(q,{mode:'avatar'})}</span>
        <span><strong>${esc(q.name)}</strong><small>${status(q.id)} · ${esc(q.job)} · ${q.age} 岁</small></span></button>`;
      let content='';
      if(ui.activeTab==='dossiers'){
        content=`<h2 class="section-heading">联系本地会员</h2>
        <label class="n2-label">搜索人物 <input type="search" id="n2FindPerson" placeholder="姓名或职业"></label>
        <div class="n2-people">${humans.filter(q=>q.id!==a.id&&status(q.id)!=='第三者').map(avatar).join('')||'<p>目前没有其他已建档人物。</p>'}</div>`;
      }else if(ui.activeTab==='marriages'){
        content=`<h2 class="section-heading">访问家庭</h2>
          <div class="n2-people">${s.marriages.filter(m=>!e.isMarriageArchived(m)).map(m=>`<button class="btn-subtle" type="button" data-n2-family="${esc(m.id)}">访问 ${esc(m.male.name)}与${esc(m.female.name)} 家</button>`).join('')||'<p>现在还没有可访问家庭。</p>'}</div>`;
      }else if(ui.activeTab==='manage'){
        const ownFamilies=s.marriages.filter(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(q=>q.id===a.id));
        const ownIds=new Set(ownFamilies.map(m=>m.id));
        const todo=(e.getDailyTodoData({}).items||[]).filter(r=>r.targetId===a.id||ownIds.has(r.targetId));
        const schedule=window.CountyChronicle.calendar(e).filter(d=>d.day>=s.day).flatMap(d=>
          d.cards.filter(c=>c.type==='booking').map((c,i)=>({day:d.day,text:c.label,key:d.day+'|'+i+'|'+c.label})));
        const rsvps=p.rsvps&&typeof p.rsvps==='object'&&!Array.isArray(p.rsvps)?p.rsvps:{};
        const pendingView=`<h3>参加社区活动</h3>${schedule.map((event,i)=>`<button class="btn-subtle n2-todo" type="button" data-n2-rsvp="${i}">
          第 ${event.day} 天 · ${esc(event.text)} · ${Object.hasOwn(rsvps,event.key)?'取消个人报名':'以本人报名'}</button>`).join('')||'<p class="item-desc">还没有开放的社区活动。</p>'}`;
        content=nav+`<h2 class="section-heading">我的经营待办</h2><p class="item-desc">待办只显示与本角色或其家庭有关的条目。事务所接单、批量处理和报表由红娘操作。</p>
          ${todo.map(r=>`<button type="button" class="btn-subtle n2-todo" ${r.targetId===a.id?`data-n2-person="${esc(a.id)}"`:`data-n2-family="${esc(r.targetId)}"`}>${esc(r.categoryLabel)} · ${esc(r.reason)}</button>`).join('')||'<p>目前没有需要你处理的个人待办。</p>'}
          ${pendingView}
          <div class="county-choices"><button class="btn-subtle" data-n2-street type="button">临江县商业街</button></div>`;
        el._n2Schedule=schedule;
      }else{
        content=`<h2 class="section-heading">个人行动</h2>${avatar(a)}
          <p class="item-desc">个人余额 ${meMoney(a)} · 魅力 ${p.charm} · 性感 ${p.appeal}</p>
          <div class="county-choices"><button type="button" class="btn-subtle" data-n2-tab="dossiers">联系会员</button>
           <button type="button" class="btn-subtle" data-n2-tab="marriages">访问家庭</button>
           <button type="button" class="btn-subtle" data-n2-section="anonymous">前往匿名者</button>
           <button type="button" class="btn-primary" data-n2-street>临江县商业街</button></div>`;
      }
      el.innerHTML=`<section class="county-panel n2-panel">${content}</section>`;
    }
    el.querySelectorAll('[data-n2-person]').forEach(b=>b.onclick=()=>contact(ui,lookup(b.dataset.n2Person)));
    el.querySelectorAll('[data-n2-family]').forEach(b=>b.onclick=()=>{
      const m=E().state.marriages.find(m=>m.id===b.dataset.n2Family&&!E().isMarriageArchived(m));
      if(m)window.N2Relations?.family(ui,m);
    });
    el.querySelectorAll('[data-n2-rsvp]').forEach(b=>b.onclick=()=>{
      const r=el._n2Schedule?.[Number(b.dataset.n2Rsvp)];
      if(!r||a.id!==actor()?.id||r.day<s.day)return;
      const p=profile(a.id);
      if(!p.rsvps||typeof p.rsvps!=='object'||Array.isArray(p.rsvps))p.rsvps={};
      p.rsvps=Object.fromEntries(Object.entries(p.rsvps).filter(([,day])=>day>=s.day));
      if(Object.hasOwn(p.rsvps,r.key)){delete p.rsvps[r.key];ui.toast('已取消本人的活动报名。','jade');}
      else {p.rsvps[r.key]=r.day;ui.toast('已记入本人的活动安排。','jade');}
      save();ui.renderActiveTab();
    });
    el.querySelectorAll('[data-n2-street]').forEach(b=>b.onclick=()=>window.N2Street?.open(ui));
    el.querySelectorAll('[data-n2-tab]').forEach(b=>b.onclick=()=>ui.setTab(b.dataset.n2Tab));
    el.querySelectorAll('[data-n2-section]').forEach(b=>b.onclick=()=>{ui.manageSubTab=b.dataset.n2Section;ui.setTab('manage');});
    const find=el.querySelector('#n2FindPerson');
    if(find)find.oninput=()=>{const key=find.value.trim().toLowerCase();el.querySelectorAll('[data-n2-person]').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(key));};
  }
  const originalProfile=ui.openCharacterProfileModal,originalEncounter=ui.openEncounter,originalActive=ui.renderActiveTab,
    originalAll=ui.renderAll,originalInit=ui.init,originalWorld=ui.handleWorldEntityClick;
  ui.openCharacterProfileModal=function(ch,...args){
    if(actor())return contact(this,typeof ch==='string'?lookup(ch)||E().findCharacterTarget(ch)?.char:ch);
    return originalProfile.call(this,ch,...args);
  };
  ui.openEncounter=function(ent){if(actor())return contact(this,ent.char);return originalEncounter.call(this,ent);};
  ui.handleWorldEntityClick=function(ent){
    if(actor()&&ent?.char)return contact(this,ent.char);
    return originalWorld.call(this,ent);
  };
  ui.renderActiveTab=function(...args){if(actor())return personal(this);return originalActive.apply(this,args);};
  ui.renderAll=function(...args){const r=originalAll.apply(this,args);top(this);return r;};
  ui.init=function(...args){
    document.getElementById('n2ActorButton').onclick=()=>chooser(this);
    document.getElementById('n2CommerceStreet').onclick=()=>actor()?window.N2Street?.open(this):chooser(this);
    return originalInit.apply(this,args);
  };
  function matchmaker(){
    return {id:'n2-matchmaker',name:'红娘',gender:'F',age:29,job:'婚介所老板',look:{skin:'#fde4d2'}};
  }
  window.N2={actor,profile,people,pay,credit,save,known,protected:protectedAt,recognize,talk,rapport,careers,setCareer,
    hotelPregnancy,invite,matchmaker,redSprite,status,select};
})();
