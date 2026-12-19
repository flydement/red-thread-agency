'use strict';
(()=>{
  const E=()=>window.GameEngine;
  const uniq=(xs)=>[...new Set(xs)];
  const playable=p=>Boolean(p?.id&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&
    !['dead','deceased','archived','arrested','ordained'].includes(p.status));
  // A single render can read the roster hundreds of times. Never retain it across actions.
  let rendering=null;
  const people=()=>rendering?.list||[...window.FamilyLife.roster(E()).values()].map(list=>list.find(playable)).filter(Boolean);
  const lookup=id=>rendering?rendering.byId.get(id):people().find(p=>p.id===id);
  function withRoster(fn){
    if(rendering||!selectedId())return fn();
    const list=people();
    rendering={list,byId:new Map(list.map(p=>[p.id,p]))};
    try{return fn();}finally{rendering=null;}
  }
  const data=()=>{
    const s=E().state;
    if(!s.n2||typeof s.n2!=='object'||Array.isArray(s.n2))s.n2={};
    if(!s.n2.profiles||typeof s.n2.profiles!=='object'||Array.isArray(s.n2.profiles))s.n2.profiles={};
    if(!s.n2.rapport||typeof s.n2.rapport!=='object'||Array.isArray(s.n2.rapport))s.n2.rapport={};
    return s.n2;
  };
  const selectedId=()=>E().state?.n2?.actorId||'';
  const actor=()=>selectedId()?lookup(selectedId())||null:null;
  const money=()=>Number.isFinite(E().state?.money)?E().state.money:0;
  const walletMode=(id=actor()?.id)=>E().state?.n2?.profiles?.['p:'+id]?.walletSource==='shared'?'shared':'personal';
  const walletLabel=(id=actor()?.id)=>walletMode(id)==='shared'?'共用钱包':'个人钱包';
  const startingFunds=p=>({1:10000,2:20000,3:35000,4:55000}[p?.wealthTier]??20000);
  const liquidity=amount=>amount>=35000?'宽裕':amount>=15000?'稳健':amount>=5000?'一般':'紧张';
  const clamp=(n,lo,hi,fallback)=>Number.isFinite(n)?Math.min(hi,Math.max(lo,Math.round(n))):fallback;
  const profile=id=>{
    const key='p:'+id,d=data().profiles;
    if(!Object.hasOwn(d,key)||!d[key]||typeof d[key]!=='object'||Array.isArray(d[key]))d[key]={};
    const p=d[key],person=lookup(id);
    // Migrate existing savings exactly once; only new wallets are seeded by wealth tier.
    const walletField=Object.getOwnPropertyDescriptor(p,'balance');
    if(!Number.isFinite(p.personalBalance))
      p.personalBalance=clamp(walletField?.value??p.legacyBalance,0,1e9,startingFunds(person));
    if(!walletField?.get){
      Object.defineProperty(p,'balance',{get:()=>walletMode(id)==='shared'?money():p.personalBalance,
        enumerable:false,configurable:true});
    }
    p.charm=clamp(p.charm,0,100,person?.charm??50);
    p.appeal=clamp(p.appeal,0,100,person?.appeal??50);
    p.socialSkill=clamp(p.socialSkill,0,100,50);
    p.lifeSkill=clamp(p.lifeSkill,0,100,50);
    p.contraceptionUntil=clamp(p.contraceptionUntil,0,1e7,0);
    p.sterile=p.sterile===true;
    return p;
  };
  const protectedAt=(id,state=E().state)=>Boolean(id&&state?.n2?.profiles?.['p:'+id]&&
    (state.n2.profiles['p:'+id].sterile===true||state.n2.profiles['p:'+id].contraceptionUntil>state.day));
  const save=()=>{
    E().saveGame();
    const current=actor(),money=document.getElementById('topMoneyText');
    if(current&&money)money.textContent='¥'+profile(current.id).balance.toLocaleString();
  };
  const balance=(id=actor()?.id,source=walletMode(id))=>source==='shared'?money():profile(id).personalBalance;
  const pay=(amount,id=actor()?.id,{source=walletMode(id)}={})=>{
    const s=E().state;
    if(!lookup(id)||!Number.isSafeInteger(amount)||amount<0||balance(id,source)<amount)return false;
    if(source==='shared'){s.money-=amount;s.stats.totalExpense=(s.stats.totalExpense||0)+amount;}
    else profile(id).personalBalance-=amount;
    return true;
  };
  const credit=(amount,id=actor()?.id,{source=walletMode(id)}={})=>{
    const s=E().state;
    if(!lookup(id)||!Number.isSafeInteger(amount)||amount<0||balance(id,source)+amount>1e9)return false;
    if(source==='shared'){s.money+=amount;s.stats.totalIncome=(s.stats.totalIncome||0)+amount;}
    else profile(id).personalBalance+=amount;
    return true;
  };
  function setWalletMode(id,source){
    if(actor()?.id!==id||!['personal','shared'].includes(source))return false;
    profile(id).walletSource=source;save();return true;
  }
  const listRelationMates=(id)=>{
    const s=E().state;
    return [...(s.friends||[]),...(s.dating||[]),...(s.marriages||[]).filter(m=>!E().isMarriageArchived(m))]
      .flatMap(r=>[r.male,r.female].some(p=>p?.id===id)?[r.male,r.female].filter(p=>p.id!==id):
        (r.outsideRelations||[]).filter(row=>row.person?.id===id).flatMap(row=>
          row.state==='hidden'?[r[row.lead==='female'?'female':'male']]:[r.male,r.female]));
  };
  const bondKey=(a,b)=>JSON.stringify([a,b].sort());
  const rapport=id=>actor()&&id&&id!==actor().id?clamp(data().rapport[bondKey(actor().id,id)],0,100,0):0;
  const known=id=>Boolean(rapport(id)||actor()&&listRelationMates(actor().id).some(p=>p.id===id));
  const peerById=id=>lookup(id)||window.N2Town?.nearby().find(p=>p.id===id);
  const recognize=p=>{
    const a=actor();if(!a||!playable(p)||p.id===a.id||!peerById(p.id))return false;
    const key=bondKey(a.id,p.id);
    if(!data().rapport[key])data().rapport[key]=1;return true;
  };
  const backgroundBonus=(viewer,target)=>clamp(window.RelationshipBackground?.bonus(viewer,target),0,3,0);
  function syncFriend(a,b,value){
    const pair=E().state.friends?.find(r=>[r.male.id,r.female.id].includes(a)&&[r.male.id,r.female.id].includes(b));
    if(pair)pair.familiarity=Math.min(100,Math.max(Number(pair.familiarity)||0,value));
  }
  function gainRapport(peerId,amount){
    const a=actor(),peer=peerById(peerId);
    if(!a||!peer||a.id===peerId||!Number.isFinite(amount)||amount<0)return 0;
    const key=bondKey(a.id,peerId),before=rapport(peerId);
    data().rapport[key]=Math.min(100,before+amount);
    syncFriend(a.id,peerId,data().rapport[key]);
    return data().rapport[key]-before;
  }
  const talk=p=>{
    const a=actor();p=a&&peerById(p?.id);
    if(!p||p.n2TalkPreference===false||a.n2TalkPreference===false||!recognize(p))
      return {ok:false,msg:'对方现在不方便交谈，改天再聊吧。',rapport:0};
    const extra=backgroundBonus(a,p), key=bondKey(a.id,p.id), before=data().rapport[key];
    const skill=Math.max(0,Math.floor((profile(a.id).socialSkill-50)/5));
    const r=Math.min(100,before+8+skill+extra), applied=Math.max(0,r-before-8-skill);
    data().rapport[key]=r;syncFriend(a.id,p.id,r);personalProgress('chat');save();
    return {ok:true,msg:`${a.name}和${p.name}聊了聊，熟悉度 ${r}/100。`+(applied?` 符合本人背景偏好，额外 +${applied}。`:''),rapport:r};
  };
  const careerFee=120;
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
    if(!pay(careerFee,a.id))return {ok:false,msg:'当前钱包余额不足，未办理换职。'};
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
    save();return {ok:true,msg:`已由 ${old||'未登记'} 换为 ${job}，保留从业记录；已支付 ¥${careerFee} 办理费。`};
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
    const live=window.N2Town.nearby().find(c=>c.id===p?.id);
    if(!a||!live||lookup(live.id))return fail('只能邀请当前街景中尚未建档的陌生人。');
    if(!(live.age>=18)||live.needsParentConfirm||live.willingness===0||live.n2InvitePreference===false||live.n2TalkPreference===false)return fail('该人物目前不愿或不能登记。');
    if(rapport(live.id)<17)return fail('先聊几句；认识后才能询问对方是否愿意入会。');
    if(Math.random()>=Math.min(.94,.4+rapport(live.id)/200+(live.willingness||60)/250+backgroundBonus(a,live)/100))return fail('对方想再考虑一下，没有收费。');
    const r=e.registerMember(live);
    if(!r.ok)return r;
    const bonus=walletMode(a.id)==='personal'?Math.floor(r.fee*.5):0;
    const received=bonus&&credit(bonus,a.id)?bonus:0;
    if(received){s.money-=received;s.stats.totalIncome-=received;}
    save();return {ok:true,msg:received?`对方自愿完成建档。个人收到 ¥${received} 推荐费。`:`对方自愿完成建档。共用钱包收到登记费 ¥${r.fee}。`};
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
  function openOwnProfile(ui){
    const a=actor();if(!a)return;
    const p=profile(a.id),esc=ui.escapeAttr, e=E(),cfg=window.GAME_CONFIG;
    const t=cfg.MAIN_TRAITS[a.mainTrait],w=cfg.WEALTH_TIERS[a.wealthTier], look=cfg.APPEARANCE_TIERS[a.appTier];
    const face=a.gender==='F'?look?.labelF:look?.labelM;
    const style=cfg.STYLE_TAGS?.find(row=>row.id===a.styleTag)?.name;
    const ownBackground=window.RelationshipBackground?.options.find(r=>r.id===window.RelationshipBackground.get(a))?.label||'全部';
    const preg=window.FamilyLife.pregnancyInfo(e,a,{includeAnonymous:window.HouseholdRelations.adults(e)});
    const children=window.FamilyGrowth?.profileChildren(e,a);
    const relations=ui.currentProfileRelationships(a.id);
    const marriage=e.state.marriages.find(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(x=>x?.id===a.id));
    const partnerRole=marriage?.male.id===a.id?'male':'female';
    const history=(list,key)=>Array.isArray(list)&&list.length?list.slice(-10).map(row=>
      `<li>${esc(typeof row==='string'?row:[row[key],row.to].filter(Boolean).join(' → '))}${row?.date?' · '+esc(row.date):''}</li>`).join(''):'<li>暂无变动记录</li>';
    ui.openModal(`<div class="profile-modal-head"><div class="profile-modal-portrait">
        ${window.PortraitEngine.renderPortraitSVG(a,{mood:'calm',ignoreDivorce:!!marriage})}
      </div><div><h2 class="section-heading">我的档案 · ${esc(a.name)}</h2>
      <p>${esc(a.job)} · ${a.age} 岁 · ${status(a.id)} · ${esc(e.formatMarriageCount(a,!!marriage))}</p>
      <p>学历：${esc(a.edu||'未登记')} · 街区：${esc(a.district||'未登记')}</p>
      <p>外观：${esc(face||'未登记')}${style?' · '+esc(style):''} · 家境：${esc(w?.name||'未登记')} · 性格：${esc(t?.name||'未登记')}</p>
      <p class="item-desc">背景：${esc(a.nationality||'未登记')}${a.ethnicityTag&&a.ethnicityTag!=='本地'?' · '+esc(a.ethnicityTag):''}${a.faith?' · '+esc(a.faith):''} · 本人偏好：${esc(ownBackground)}</p>
      </div></div>
      <p>个人余额 ¥${p.personalBalance.toLocaleString()}（财力：${liquidity(p.personalBalance)}） · 共用余额 ¥${money().toLocaleString()}</p>
      <p data-n2-profile-stats>魅力 <strong>${p.charm}</strong>/100 · 性感 <strong>${p.appeal}</strong>/100</p>
      <p>耐心 ${a.patience??65}/100 · 社交力 ${p.socialSkill}/100 · 生活力 ${p.lifeSkill}/100</p>
      <p class="item-desc">${protectedAt(a.id)?'当前生育保护已生效。':'当前没有生育保护。'}</p>
      <p class="item-desc">子女：${children?.atLeast?'至少 ':''}${children?.count??0} 位${children?.care?' · 共同照护 '+children.care+' 位':''}</p>
      ${preg?`<p class="item-desc">本人孕期 · 距预产期 ${preg.remaining} 天</p>`:''}
      ${marriage?`<p class="item-desc">婚姻满意度 ${marriage.satisfaction}/100 · 契合度 ${marriage.compatibility}/100 · 本人忍耐度 ${e.getSpousePatienceStatus(e.ensureMarriagePatience(marriage)[partnerRole]).value}/100</p>`:''}
      ${ui.renderProfilePersonalDetails(a)}
      <details class="profile-fold"><summary>履历与当前关系</summary>
       <h3>职业轨迹</h3><ul>${history(a.occupationHistory,'job')}</ul>
       <h3>学历轨迹</h3><ul>${history(a.educationHistory,'edu')}</ul>
       <h3>当前关系</h3><ul>${relations.length?relations.map(r=>`<li>${esc(r.person.name)} · ${esc(r.label)}</li>`).join(''):'<li>暂无在册关系。</li>'}</ul>
       ${a.exes?.length?`<h3>前任记录</h3><ul>${a.exes.map(p=>`<li>${esc(p.label||'前任')}：${esc(p.name||'未登记')}</li>`).join('')}</ul>`:''}
      </details>
      <p class="item-desc">档案只用于查看。改动请到商业街，由本人付费办理。</p>
      <div class="county-choices"><button id="n2ProfileGoShop" type="button" class="btn-primary">去华润商场</button>
      <button id="n2CloseProfile" type="button" class="btn-subtle">关闭</button></div>`);
    document.getElementById('n2ProfileGoShop').onclick=()=>{if(actor()?.id===a.id)window.N2Street.shop(ui);};
    document.getElementById('n2CloseProfile').onclick=()=>ui.closeModal();
  }
  function settings(ui){
    const a=actor();if(!a)return;
    const p=profile(a.id),esc=ui.escapeAttr;
    const opts=(key,name)=>`<label class="n2-label">${name}
      <select data-n2-mypref="${key}"><option value="">保持默认</option>
        <option value="yes" ${a[key]===true?'selected':''}>愿意考虑</option>
        <option value="no" ${a[key]===false?'selected':''}>不接受</option>
      </select></label>`;
    ui.openModal(`<h2 class="section-heading">个人设置 · ${esc(a.name)}</h2>
      <p class="item-desc">这里只改收支方式和本人意愿。人物属性不能在此编辑。</p>
      <label class="n2-label">当前收支钱包 <select id="n2WalletSource">
        <option value="personal" ${walletMode(a.id)==='personal'?'selected':''}>自己的钱包（默认） · ¥${p.personalBalance.toLocaleString()}</option>
        <option value="shared" ${walletMode(a.id)==='shared'?'selected':''}>红娘的共用钱包 · ¥${money().toLocaleString()}</option>
      </select></label>
      <div class="n2-pref-grid">
        ${opts('n2TalkPreference','聊天来往')}${opts('n2FollowupPreference','深入交谈和追问')}
        ${opts('n2OutingPreference','出行和约会')}${opts('n2VisitPreference','家中做客')}
        ${opts('n2GiftPreference','关系内赠礼')}${opts('n2RepairPreference','修复谈心')}
        ${opts('n2RelationshipPreference','关系推进')}${opts('n2EndPreference','协商结束关系')}
        ${opts('n2DisclosurePreference','分享个人统计')}${opts('n2HearDisclosurePreference','听取对方坦白')}
        ${opts('n2HotelPreference','酒店邀约')}${opts('childPlanPreference','生育剧情')}
      </div>
      ${window.RelationshipBackground?.markup(ui,a)||''}
      <div class="county-choices"><button id="n2SaveSettings" type="button" class="btn-primary">保存设置</button><button id="n2CloseSettings" type="button" class="btn-subtle">关闭</button></div>`);
    const sheet=document.getElementById('modalSheet');
    const prefKeys=new Set([...sheet.querySelectorAll('[data-n2-mypref]')].map(el=>el.dataset.n2Mypref));
    document.getElementById('n2SaveSettings').onclick=()=>{
      if(actor()?.id!==a.id)return ui.closeModal();
      const copies=window.FamilyLife.roster(E()).get(a.id)||[a];
      for(const q of copies)for(const el of sheet.querySelectorAll('[data-n2-mypref]')){
        if(!prefKeys.has(el.dataset.n2Mypref))continue;
        if(!el.value)delete q[el.dataset.n2Mypref];
        else q[el.dataset.n2Mypref]=el.value==='yes';
      }
      profile(a.id).walletSource=document.getElementById('n2WalletSource').value==='shared'?'shared':'personal';
      const background=sheet.querySelector('[data-background-pref]');
      if(background)window.RelationshipBackground?.set(E(),a,background.value);
      save();ui.closeModal();ui.renderAll();ui.toast('个人设置已保存，属性未改动。','jade');
    };
    document.getElementById('n2CloseSettings').onclick=()=>ui.closeModal();
  }
  function contact(ui,p){
    if(!actor()||!p)return;
    if(p.id===actor()?.id)return openOwnProfile(ui);
    if(window.N2Gossip.source(p.id))return window.N2Gossip.open(ui,p.id);
    if(lookup(p.id))return window.N2Relations.open(ui,lookup(p.id));
    return window.N2Talk.guest(ui,p.id);
  }
  const meMoney=a=>`¥${profile(a.id).balance.toLocaleString()}`;
  const tabLabels={matchboard:['红线牵线板','个人行动'],dossiers:['现场与档案','现场与来往'],marriages:['婚后与口碑','访问家庭'],manage:['经营与活动','待办与活动']};
  function select(ui,id){
    if(id&&!lookup(id))return;
    document.getElementById('n2Welcome')?.remove();
    const s=E().state,d=data(),next=window.N2Town.locationFor(id,selectedId());
    if(id){data().actorId=id;data().actorName=lookup(id).name;}
    else{delete d.actorId;delete d.actorName;delete d.officeScene;}
    s.currentScene=next;
    if(id)window.N2Town.visit(next);
    ui.pendingDateReport=null;
    ui.closeEncounter();ui.closeModal();
    ui.manageSubTab='todo';
    document.querySelectorAll('.desk-body .tab-pane,#modalSheet,#encounterActions,#toastStack').forEach(node=>node.replaceChildren());
    ui.switchWorldView('scene',next);
    ui.setTab('matchboard');save();ui.renderAll();
    document.getElementById('deskBody').scrollTop=0;
  }
  const unread=()=>actor()?window.N2Life.unread(selectedId())+window.N2Conversation.unread(selectedId()):0;
  function utility(ui,kind){
    if(!actor())return chooser(ui);
    if(kind==='profile')return openOwnProfile(ui);
    if(kind==='refresh')return window.N2Town.refresh(ui);
    if(kind==='book')return window.N2Town.notebook(ui);
    if(['calendar','inbox'].includes(kind))return window.N2Life.open(ui,kind);
  }
  function personalEventUI(ui,type,payload){
    // Office popups may contain other families' information and agency spending controls.
    if(!['toast','levelup','marriage_created','marriage_event','identity_reveal','birth_celebration',
      'secret_eruption','divorce_return','year_end','story_event','wedding_arrest'].includes(type))return false;
    const m=payload?.marriage;
    if(m&&[m.male?.id,m.female?.id].includes(selectedId())){
      const msg={birth_celebration:'家里添了一位新成员，回家看看吧。',marriage_event:'家里有了新近况，和伴侣聊聊吧。',
        divorce_return:'婚姻关系发生变化，详情可以在我的档案查看。',secret_eruption:'伴侣有心事，找个时间聊聊吧。'};
      if(msg[type])ui.toast(msg[type],'gold');
      if(type==='marriage_created')window.AudioSys.play('match');
    }
    return true;
  }
  function top(ui){
    const a=actor(),el=document.getElementById('n2ActorButton');
    const chosen=Boolean(selectedId());
    if(welcomeState&&welcomeState!==E().state){
      document.getElementById('n2Welcome')?.remove();
      welcomeState=null;
    }
    if(a)data().actorName=a.name;
    el.textContent=a?a.name+' · 本人':chosen?(data().actorName||'当前人物')+' · 暂不可用':'红娘 · 选人物';
    document.body.classList.toggle('n2-personal',chosen);
    document.querySelector('.desk-panel').setAttribute('aria-label',chosen?'个人生活与来往':'红娘案头工作台');
    const labels=chosen?[walletMode(a?.id)==='shared'?'共用余额':'个人余额','认识街坊','街区印章']:['账面资金','县城口碑','累计成单'];
    document.querySelectorAll('.metrics-bar .metric-label').forEach((label,i)=>label.textContent=labels[i]);
    if(chosen){
      const members=a?people().filter(p=>p.id!==a.id&&status(p.id)!=='第三者'):[];
      const book=window.N2Town.progress();
      document.getElementById('topShopLevel').textContent=a?jobLine(a):'请重新选择人物';
      document.getElementById('topMoneyText').textContent=a?meMoney(a):'—';
      document.getElementById('topRepText').textContent=members.filter(p=>known(p.id)).length+' 人';
      document.getElementById('topDealsText').textContent=book.stamps+' / '+book.total;
      document.getElementById('dossierCountText').textContent='('+members.length+')';
      document.getElementById('marriageCountText').textContent='('+families().length+')';
      document.getElementById('manageDatingCount').textContent='';
      document.getElementById('topFestivalText').textContent=[E().getCurrentWeather().name,E().getCurrentFestival()?.name].filter(Boolean).join(' · ');
    }
    for(const [selector,wide,short] of [
      ['openCountyBtn',chosen?'个人周历':'社区周历','周历'],
      ['openInboxBtn',chosen?'个人来信':'县城来信','来信'],
      ['openDebugBtn',chosen?'我的档案':'沙盒与存档',chosen?'档案':'沙盒']]){
      const btn=document.getElementById(selector);
      btn.querySelector('.nav-label-wide').textContent=wide;
      btn.querySelector('.nav-label-short').textContent=short;
      if(selector!=='openInboxBtn')btn.setAttribute('aria-label',wide);
    }
    document.getElementById('openHandbookBtn').textContent=chosen?'临江手账':'红娘手账';
    for(const b of document.querySelectorAll('.desk-tabs [data-tab]')){
      const labels=tabLabels[b.dataset.tab];if(!labels)continue;
      const textNode=[...b.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
      if(textNode)textNode.textContent=labels[chosen?1:0]+' ';
    }
  }
  const jobLine=a=>[a.age+' 岁',status(a.id)].join(' · ');
  const families=()=>E().state.marriages.filter(m=>!E().isMarriageArchived(m)&&[m.male,m.female].every(playable));
  let welcomeState=null;
  function welcome(ui){
    const cast=people().slice(0,3),esc=ui.escapeAttr;
    if(!cast.length||selectedId())return;
    const el=document.createElement('section');
    el.id='n2Welcome';el.setAttribute('aria-label','选择个人身份开始游戏');
    el.innerHTML=`<strong>以个人开局</strong>
      ${cast.map(p=>`<button type="button" data-n2-start="${esc(p.id)}">
        <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(p,{mode:'avatar',decorative:true})}</span>
        <span>${esc(p.name)}<small>${p.age} 岁</small></span></button>`).join('')}
      <button type="button" id="n2KeepAgency">继续当红娘</button>`;
    welcomeState=E().state;
    document.querySelector('.world-panel').prepend(el);
    el.querySelectorAll('[data-n2-start]').forEach(b=>b.onclick=()=>select(ui,b.dataset.n2Start));
    el.querySelector('#n2KeepAgency').onclick=()=>{el.remove();welcomeState=null;};
  }
  function chooser(ui){
    const esc=ui.escapeAttr, a=actor();
    const candidates=people().map(p=>({p,label:status(p.id)==='第三者'?'街坊':status(p.id),job:window.N2Town.job(p,a)}))
      .sort((a,b)=>a.p.name.localeCompare(b.p.name,'zh'));
    ui.openModal(`<h2 class="section-heading">选择当前人物</h2>
      <p class="item-desc">选一位街坊逛临江、交朋友、工作和生活。每人有自己的钱包、来信和手账。切回红娘可经营事务所。</p>
      <div id="n2Cast" class="n2-cast"></div>
      <label class="n2-label">查找人物 <input type="search" id="n2ActorSearch" placeholder="按姓名、职业或关系状态搜索" autocomplete="off"></label>
      <label class="n2-label">当前身份 <select id="n2ActorSelect"><option value="">红娘 · 事务所</option></select></label>
      <p class="item-desc" id="n2ActorCount" role="status"></p>
      <div class="county-choices"><button id="n2ActorConfirm" class="btn-primary" type="button">确认切换</button>
      <button id="n2ActorCancel" class="btn-subtle" type="button">取消</button></div>`);
    const search=document.getElementById('n2ActorSearch'),picker=document.getElementById('n2ActorSelect');
    const cast=document.getElementById('n2Cast');
    let matches=[];
    const preview=()=>{
      const id=picker.value;
      const cards=matches.slice(0,3),choice=matches.find(row=>row.p.id===id);
      if(choice&&!cards.includes(choice))cards[2]=choice;
      cards.push({p:matchmaker(),label:'红娘',job:'经营事务所',office:true});
      cast.innerHTML=cards.map(({p,label,job,office})=>`<button type="button" data-n2-pick="${office?'':esc(p.id)}"
          aria-pressed="${!picker.selectedOptions[0]?.disabled&&id===(office?'':p.id)}">
          <span>${window.PortraitEngine.renderPortraitSVG(p,{mode:'card',decorative:true,ignoreDivorce:true})}</span>
          <strong>${esc(p.name)}</strong><small>${office?'事务所':p.age+' 岁 · '+esc(label)}</small><small>${esc(job)}</small></button>`).join('');
      cast.querySelectorAll('[data-n2-pick]').forEach(btn=>btn.onclick=()=>{
        picker.value=btn.dataset.n2Pick;
        document.getElementById('n2ActorConfirm').disabled=false;
        cast.querySelectorAll('[data-n2-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      });
    };
    const paint=keep=>{
      const key=search.value.normalize('NFKC').trim().toLowerCase();
      const found=matches=candidates.filter(({p,label,job})=>!key||[p.name,job,label].some(v=>String(v||'').normalize('NFKC').toLowerCase().includes(key)));
      picker.innerHTML='<option value="">红娘 · 事务所</option>'+found.map(({p,label})=>
        `<option value="${esc(p.id)}">${esc(p.name)} · ${label} · ${p.age} 岁</option>`).join('');
      const retained=found.some(({p})=>p.id===keep);
      if(retained)picker.value=keep;
      if(key&&keep&&!retained){
        const placeholder=new Option('请选择搜索结果，或切回红娘','',true,true);
        placeholder.disabled=true;
        picker.prepend(placeholder);
        placeholder.selected=true;
      }
      document.getElementById('n2ActorCount').textContent=found.length?`${found.length} 位人物可切换`:'没有找到人物。仍可切换回红娘。';
      document.getElementById('n2ActorConfirm').disabled=Boolean(key&&keep&&!retained);
      preview();
    };
    picker.addEventListener('change',()=>{document.getElementById('n2ActorConfirm').disabled=false;preview();});
    search.addEventListener('input',()=>paint(picker.value));
    paint(a?.id);
    document.getElementById('n2ActorConfirm').onclick=()=>select(ui,document.getElementById('n2ActorSelect').value);
    document.getElementById('n2ActorCancel').onclick=()=>ui.closeModal();
  }
  const personalGoals={chat:'与一位街坊聊聊',visit:'拜访一户家庭',help:'帮一位街坊的忙'};
  const completed=row=>Boolean(row.done.chat&&(row.done.visit||row.done.help));
  const personalToday=p=>{
    const day=E().state.day,row=p.personalTodo;
    if(row?.day===day&&row.done&&typeof row.done==='object')return row;
    return {day,done:{},claimed:false};
  };
  function personalProgress(kind){
    const a=actor();
    if(!a||!Object.hasOwn(personalGoals,kind))return;
    const p=profile(a.id),row=personalToday(p);
    if(row.done[kind]===true)return;
    row.done[kind]=true;p.personalTodo=row;save();
  }
  function claimPersonalTodo(){
    const a=actor();if(!a)return fail('请先选择本人。');
    const p=profile(a.id),row=personalToday(p);
    if(row.claimed||!completed(row))return fail('待办尚未完成或已经领取。');
    if(!credit(45,a.id))return fail('暂时无法记入当前钱包。');
    row.claimed=true;p.personalTodo=row;save();
    return {ok:true,msg:'今日个人待办完成，'+walletLabel(a.id)+' +¥45。'};
  }
  function personalEvents(id){
    const e=E(), day=e.state.day,b=window.CountyChronicle.data(e.state),p=profile(id);
    const current=b.program, live=new Map(), entries=p.communityParticipation||{};
    if(current?.runId){
      const def=window.CountyChronicle.programs.find(x=>x.id===current.id);
      if(def)live.set(current.runId,{id:current.runId,pid:current.id,day:current.day,name:def.name,settled:false});
    }
    for(const r of b.programLog||[])if(typeof r?.runId==='string'&&day-r.day<=2)
      live.set(r.runId,{id:r.runId,pid:r.pid,day:r.day,name:r.name,settled:true});
    return [...live.values()].map(event=>{
      const state=entries[event.id];
      const legacy=Object.entries(p.rsvps||{}).some(([key,value])=>value===event.day&&key.endsWith('|'+event.name+' · 活动结算'));
      return {...event, stage:state?.stage||(legacy?'signed':''),legacy};
    });
  }
  function personalEvent(runId,action){
    const a=actor(),day=E().state.day;
    if(!a)return fail('请先选择本人。');
    const event=personalEvents(a.id).find(r=>r.id===runId);
    if(!event)return fail('活动已取消或超过办理期限。');
    const p=profile(a.id), row={day:event.day,name:event.name}, stage=event.stage;
    let msg;
    if(action==='signup'&&!stage&&day<=event.day&&!event.settled){row.stage='signed';msg='已报名。活动当天需本人签到。';}
    else if(action==='cancel'&&stage==='signed'&&day<=event.day){row.stage='canceled';msg='已取消本人报名。';}
    else if(action==='signup'&&stage==='canceled'&&day<=event.day&&!event.settled){row.stage='signed';msg='已重新报名。';}
    else if(action==='attend'&&stage==='signed'&&day===event.day){row.stage='attended';msg='已签到参加。该场活动结算后可领取个人补贴。';}
    else if(action==='claim'&&stage==='attended'&&event.settled&&day>=event.day&&day<=event.day+2){
      if(!credit(80,a.id))return fail('暂时无法记入当前钱包。');
      row.stage='claimed';msg='活动已结算，'+walletLabel(a.id)+' +¥80。';
    }else return fail('当前阶段不能执行此操作；没有扣费或发放奖励。');
    const kept=Object.fromEntries(Object.entries(p.communityParticipation||{}).filter(([,r])=>r&&r.day+2>=day));
    kept[event.id]=row;p.communityParticipation=kept;save();
    return {ok:true,msg};
  }
  function lifeTools(a){
    const count=unread(),work=window.N2Work.snapshot();
    return `<section class="n2-life-shortcuts">
      <div class="n2-heading"><h2>我的生活</h2><button class="n2-link" data-n2-section="anonymous" type="button">前往匿名者 ›</button></div><div class="n2-life-grid">
        <button class="btn-subtle" data-n2-life="calendar" type="button"><strong>个人周历</strong><small>已约行程与社区报名</small></button>
        <button class="btn-subtle" data-n2-life="inbox" type="button"><strong>个人来信${count?' · '+count:''}</strong><small>收信、同意或谢绝</small></button>
        <button class="btn-subtle" data-n2-life="invite" type="button"><strong>安排邀约</strong><small>约个日子一起出门</small></button>
        <button class="btn-subtle" data-n2-work type="button"><strong>工作与成长</strong><small>${work?.done?'今日已下班':'今日可赚 ¥'+(work?.wage||0)}</small></button>
        <button class="btn-subtle" id="n2GossipNotebookButton" type="button"><strong>街坊传闻</strong><small>本人听过的线索与八卦</small></button>
        <button class="btn-subtle" id="n2PersonalSettings" type="button"><strong>个人设置</strong><small>钱包与本人意愿</small></button>
      </div></section>`;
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
      const desk=window.N2Desk;
      let content='';
      if(ui.activeTab==='dossiers'){
        content=desk.contacts(ui,a,people().filter(q=>q.id!==a.id&&status(q.id)!=='第三者'));
      }else if(ui.activeTab==='marriages'){
        content=desk.families(ui,a,families());
      }else if(ui.activeTab==='manage'){
        const tasks=personalToday(p),done=completed(tasks);
        const events=personalEvents(a.id);
        const ownIds=new Set(s.marriages.filter(m=>!e.isMarriageArchived(m)&&[m.male,m.female].some(q=>q.id===a.id)).map(m=>m.id));
        const officeTodo=(e.getDailyTodoData({}).items||[]).filter(r=>r.targetId===a.id||ownIds.has(r.targetId));
        const relatedView=officeTodo.length?`<h3>与我有关的事务所待办</h3>
          ${officeTodo.map(r=>`<button type="button" class="btn-subtle n2-todo" ${r.targetId===a.id?
            `data-n2-person="${esc(a.id)}"`:`data-n2-family="${esc(r.targetId)}"`}>${esc(r.categoryLabel)} · ${esc(r.reason)}</button>`).join('')}`:'';
        const button=(event,key,label)=>`<button class="btn-subtle" type="button" data-n2-event="${esc(event.id)}" data-n2-event-act="${key}">${label}</button>`;
        const eventView=events.map(event=>{
          const stage=event.stage, today=event.day===s.day;
          const controls=stage==='claimed'?'已领取个人补贴':
            stage==='attended'?(event.settled?button(event,'claim','领取个人补贴 ¥80'):'已到场，等待结算'):
            stage==='signed'?(today?button(event,'attend','本人签到'):'')+(event.day>=s.day?button(event,'cancel','取消报名'):'已错过签到'):
            !event.settled&&event.day>=s.day?button(event,'signup','个人报名'):'已结束';
          return `<article class="county-plan"><strong>第 ${event.day} 天 · ${esc(event.name)}</strong><div class="county-choices">${controls}</div></article>`;
        }).join('')||'<p class="item-desc">还没有开放的社区活动。事务所预约后会在此出现。</p>';
        content=nav+`<h2 class="section-heading">我的待办</h2>
          <p class="item-desc">每天聊一次天，再拜访家庭或帮一次忙，可领取 ¥45。</p>
          <ul><li>${personalGoals.chat} · ${tasks.done.chat?'已完成':'待完成'}</li>
          <li>拜访家庭或帮街坊的忙 · ${tasks.done.visit||tasks.done.help?'已完成':'待完成'}</li></ul>
          <div class="county-choices"><button type="button" class="btn-subtle" data-n2-tab="dossiers">去聊天</button>
          <button type="button" class="btn-subtle" data-n2-host>去帮忙</button>
          <button type="button" class="btn-subtle" data-n2-tab="marriages">去拜访</button>
          ${tasks.claimed?'已领取 ¥45':done?'<button type="button" class="btn-primary" id="n2ClaimPersonalTodo">领取今日补贴 ¥45</button>':''}</div>
          ${relatedView}
          <h3>参加社区活动</h3><p class="item-desc">先报名，当天签到，活动实际结算后两天内领取个人补贴。</p>${eventView}
          <div class="county-choices"><button class="btn-subtle" data-n2-street type="button">临江县商业街</button></div>`;
      }else{
        content=desk.home(ui,a,personalToday(p))+lifeTools(a);
      }
      el.innerHTML=`<section class="n2-panel n2-town">${content}</section>`;
      desk.bind(ui,el,a);
    }
    el.querySelectorAll('[data-n2-person]').forEach(b=>b.onclick=()=>contact(ui,lookup(b.dataset.n2Person)));
    el.querySelectorAll('[data-n2-family]').forEach(b=>b.onclick=()=>{
      const m=E().state.marriages.find(m=>m.id===b.dataset.n2Family&&!E().isMarriageArchived(m));
      if(m)window.N2Relations?.family(ui,m);
    });
    const respond=out=>{if(out.ok){top(ui);ui.renderActiveTab();}ui.toast(out.msg,out.ok?'jade':'warn');};
    el.querySelectorAll('[data-n2-event]').forEach(b=>b.onclick=()=>{
      if(a.id===actor()?.id)respond(personalEvent(b.dataset.n2Event,b.dataset.n2EventAct));
    });
    const claim=el.querySelector('#n2ClaimPersonalTodo');
    if(claim)claim.onclick=()=>{if(a.id===actor()?.id)respond(claimPersonalTodo());};
    el.querySelectorAll('[data-n2-street]').forEach(b=>b.onclick=()=>window.N2Street?.open(ui));
    el.querySelectorAll('[data-n2-host]').forEach(b=>b.onclick=()=>window.N2Gossip.open(ui,window.N2Town.host().id));
    el.querySelectorAll('[data-n2-life]').forEach(b=>b.onclick=()=>window.N2Life.open(ui,b.dataset.n2Life));
    el.querySelectorAll('[data-n2-work]').forEach(b=>b.onclick=()=>window.N2Work?.open(ui));
    el.querySelectorAll('[data-n2-tab]').forEach(b=>b.onclick=()=>ui.setTab(b.dataset.n2Tab));
    el.querySelectorAll('[data-n2-section]').forEach(b=>b.onclick=()=>{ui.manageSubTab=b.dataset.n2Section;ui.setTab('manage');});
    el.querySelector('#n2GossipNotebookButton')?.addEventListener('click',()=>window.N2Gossip.notebook(ui));
    el.querySelector('#n2PersonalSettings')?.addEventListener('click',()=>settings(ui));
  }
  const originalProfile=ui.openCharacterProfileModal,originalEncounter=ui.openEncounter,originalActive=ui.renderActiveTab,
    originalAll=ui.renderAll,originalInit=ui.init,originalWorld=ui.handleWorldEntityClick;
  ui.openCharacterProfileModal=function(ch,...args){
    if(selectedId())return actor()?contact(this,typeof ch==='string'?lookup(ch)||E().findCharacterTarget(ch)?.char:ch):chooser(this);
    return originalProfile.call(this,ch,...args);
  };
  ui.openEncounter=function(ent){
    if(!selectedId())return originalEncounter.call(this,ent);
    if(!actor())return chooser(this);
    return window.N2Gossip?.source(ent?.id)?window.N2Gossip.open(this,ent.id):contact(this,ent?.char);
  };
  ui.handleWorldEntityClick=function(ent){
    if(selectedId()&&!actor())return chooser(this);
    if(actor()){
      if(ent?.char){window.AudioSys.play('tea');return this.openEncounter(ent);}
      if(ent?.action==='open_matchboard')return window.N2Town.notebook(this);
      if(ent?.action==='open_dossiers'||ent?.action==='open_marriages'){
        this.setTab(ent.action==='open_dossiers'?'dossiers':'marriages');
        if(window.innerWidth<=1100)document.querySelector('.desk-panel')?.scrollIntoView({block:'start'});
        return;
      }
    }
    return originalWorld.call(this,ent);
  };
  ui.renderActiveTab=function(...args){
    if(!selectedId())return originalActive.apply(this,args);
    if(actor())return withRoster(()=>personal(this));
    const el=document.getElementById('pane-'+this.activeTab);
    if(!el)return;
    el.innerHTML=`<section class="county-panel"><h2 class="section-heading">当前人物暂不可用</h2>
      <p class="item-desc">${this.escapeAttr(data().actorName||'已选择的人物')}目前不在可操作名单中。可能已离场、归档或退出本局。</p>
      <p>不会自动进入红娘模式。请手动选择下一位人物，或切回红娘。</p>
      <button type="button" class="btn-primary" id="n2UnavailableChoose">选择人物</button></section>`;
    el.querySelector('#n2UnavailableChoose').onclick=()=>chooser(this);
  };
  ui.renderAll=function(...args){return withRoster(()=>{const r=originalAll.apply(this,args);top(this);return r;});};
  ui.init=function(...args){
    if(actor())window.N2Town.visit(E().state.currentScene);
    document.getElementById('n2ActorButton').onclick=()=>chooser(this);
    document.getElementById('n2CommerceStreet').onclick=()=>actor()?window.N2Street?.open(this):chooser(this);
    return originalInit.apply(this,args);
  };
  function matchmaker(){
    return {id:'n2-matchmaker',name:'红娘',gender:'F',age:29,job:'婚介所老板',look:{skin:'#fde4d2',templateId:'f_career_thirty'},
      portraitStyling:{color:'vermilion',accessory:'camellia_brooch'}};
  }
  window.N2={actor,profile,people,playable,lookup,contact,pay,credit,save,known,protected:protectedAt,recognize,talk,rapport,careers,careerFee,setCareer,
    welcome,unread,utility,personalEventUI,
    selectedId,balance,walletMode,walletLabel,setWalletMode,get sharedWallet(){return walletMode()==='shared';},hotelPregnancy,invite,matchmaker,redSprite,status,select,gainRapport,personalProgress,personalEvents,personalEvent,claimPersonalTodo};
})();
