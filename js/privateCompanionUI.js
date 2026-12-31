'use strict';

(function(){
  const ui=window.GameUI, drafts=new WeakMap();
  const esc=value=>ui.escapeAttr(String(value??''));
  const cash=amount=>'¥'+Number(amount||0).toLocaleString('zh-CN');
  const makeDraft=()=>({actor:'',target:'',thread:'',query:'',threadQuery:'',gender:'all',limit:12,confirm:false,notice:'',listMode:'all',listScope:'all',folds:{},noticeArea:''});
  function shared(eng){
    if(!drafts.has(eng.state))drafts.set(eng.state,new Map());
    const byRole=drafts.get(eng.state),role=eng.state.n2?.actorId||'';
    if(!byRole.has(role))byRole.set(role,makeDraft());
    return byRole.get(role);
  }
  function personName(p){
    return `${p.name}（${p.gender==='M'?'男':p.gender==='F'?'女':'性别未登记'} · ${p.age} 岁）`;
  }
  function marriageStatus(p,full){
    if(p.relation==='marriages')return '已婚';
    const reported=full.get(p.id)?.marital;
    const base=['未婚','离异','丧偶'].includes(reported)?reported:'单身';
    return p.relation==='dating'?base+' · 交往中':base;
  }
  function portrait(p,full){
    const actor=full.get(p.id)||p;
    return `<span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(actor,{mode:'avatar',decorative:true})}</span>`;
  }
  function personCard(p,full,attr,key,subtitle=''){
    return `<button type="button" class="pc-person btn-subtle" ${attr}="${esc(key)}">${portrait(p,full)}
      <span><strong>${esc(p.name)}</strong><small>${esc(subtitle||personName(p))}</small></span>
    </button>`;
  }

  function draw(host,draft,{tabs='',lockedActor='',onInbox=false}={}){
    const eng=window.GameEngine, api=window.PrivateCompanion, mail=window.PrivateCompanionLetters;
    const model=api.snapshot(eng,lockedActor,{includeRoster:true});
    const people=model.people||[], threads=model.threads||[];
    const full=new Map([...window.FamilyLife.roster(eng)].map(([id,list])=>[id,list[0]]));
    if(lockedActor)draft.actor=lockedActor;
    const canSelect=people.some(p=>p.id===draft.actor);
    if(!canSelect)draft.actor=lockedActor||people[0]?.id||'';
    const onRoster=people.find(p=>p.id===draft.actor);
    const self=lockedActor&&window.N2?.actor?.()?.id===lockedActor?full.get(lockedActor):null;
    const actor=onRoster||(self?{...self,relation:'outside',relationshipLabel:'仅可管理既有关系'}:null);
    const isMine=t=>Boolean((lockedActor||actor?.id)&&t.people.some(p=>p.id===(lockedActor||actor?.id)));
    const myThreads=threads.filter(isMine);
    const active=myThreads.find(t=>t.id===draft.thread&&!t.ended);
    const operable=new Set(people.map(p=>p.id));
    const actingFor=t=>t.ended?null:isMine(t)?actor:t.people.find(p=>!p.unavailable&&operable.has(p.id));
    const scope=lockedActor?'mine':draft.listScope||'all';
    const visibleScope=scope==='mine'?myThreads:[...myThreads,...threads.filter(t=>!isMine(t))];
    const listModes={all:'全部',ready:'今日可记录',done:'今日已记录',ended:'已结束'};
    const matchesMode=(t,mode)=>mode==='ended'?t.ended:!t.ended&&
      (mode==='all'||mode==='done'&&t.intimateToday||mode==='ready'&&!t.intimacyReason);
    const activeCount=visibleScope.filter(t=>!t.ended).length,endedCount=visibleScope.length-activeCount;
    const readyCount=visibleScope.filter(t=>!t.ended&&!t.intimacyReason).length;
    const totalIntimate=visibleScope.reduce((sum,t)=>sum+(Number(t.intimateCount)||0),0);
    const ownActive=myThreads.filter(t=>!t.ended).length,listMode=draft.listMode||'all';
    const threadNeedle=(draft.threadQuery||'').trim().toLowerCase();
    const shownThreads=visibleScope.filter(t=>matchesMode(t,listMode)&&(!threadNeedle||(t.people||[]).some(p=>String(p?.name||'').toLowerCase().includes(threadNeedle))));
    const state=eng.state;
    const incumbent=actor?window.RelationshipDisclosure?.currentPair(eng,actor.id):null;
    const targetPool=onRoster?people.filter(p=>p.id!==actor?.id&&p.id!==incumbent?.partner.id):[];
    const genders={all:'全部',F:'女',M:'男'};
    const target=targetPool.find(p=>p.id===draft.target);
    function matchingTargets(){
      const query=draft.query.trim().toLowerCase(),gender=draft.gender||'all';
      return targetPool.filter(p=>(gender==='all'||p.gender===gender)&&(!query||
        [p.name,p.relationshipLabel,genders[p.gender]||'',p.age].some(x=>String(x??'').toLowerCase().includes(query))));
    }
    function targetOptions(){
      const visible=matchingTargets(),pinned=target&&!visible.includes(target);
      return '<option value="">请选择</option>'+
        (pinned?[target,...visible]:visible).map(p=>`<option value="${esc(p.id)}"${p===target?' selected':''}>
          ${esc(personName(p)+' · '+(p.relationshipLabel||'成年人物')+(pinned&&p===target?'（已选，不在筛选结果）':''))}</option>`).join('');
    }
    const how=p=>actor&&p?api.eligibility(eng,actor.id,p.id):null;
    function candidateMarkup(){
      const matches=matchingTargets();
      return `<div class="pc-people">${matches.slice(0,draft.limit).map(p=>{
        const gate=how(p),role=p.relationshipLabel||'成年人物';
        return personCard(p,full,'data-pc-target',p.id,gate?.ok?(p.relationshipLabel||'可发起私密沟通'):
          role+' · 台账好感 '+api.socialView(eng,actor.id,p.id).affinity+'/60');
      }).join('')}</div>
      ${matches.length>draft.limit?`<button type="button" class="btn-subtle" id="pcMore">再看 ${Math.min(12,matches.length-draft.limit)} 位</button>`:''}
      ${matches.length?'':'<p class="item-desc">没有匹配的人物。</p>'}`;
    }
    const check=how(target);
    const issue=check&&!check.ok?check.reason||check.msg:'';
    const existing=target&&myThreads.find(t=>!t.ended&&t.people.some(p=>p.id===target.id));
    const peer=active&&active.people.find(p=>p.id!==actor?.id);
    const canEnd=Boolean(active&&lockedActor&&actor?.id===lockedActor&&window.N2?.actor()?.id===lockedActor);
    const currentCheck=peer?how(peer):null;
    const currentPartner=peer&&incumbent?.partner.id===peer.id?incumbent:null;
    const threadAffinity=t=>Math.max(Number(t?.affinity)||0,Number(actor&&t?.participantIds?api.socialView(eng,...t.participantIds).affinity:0)||0);
    const threadLabel=t=>`私密沟通 ${t.intimateCount||0} 次 · 好感 ${threadAffinity(t)}/100${t.discovered?' · 已发现':t.discoveryRisk?' · 发现风险 '+t.discoveryRisk+'%':''}`;
    const social=actor&&target?api.socialView(eng,actor.id,target.id):null;
    const previewAffinity=Math.max(Number(social?.affinity)||0,Number(existing?.affinity)||0);
    const depth=Object.entries(api.topics||{});
    const gifts=Object.entries(api.gifts||{});
    function threadCard(t){
      const people=t.people||[];
      const names=people.map(p=>p.name).join(' 与 ');
      const who=actingFor(t),switches=who&&who.id!==actor?.id;
      const status=t.ended?(t.endedByMarriage?'结婚后已结束':'已结束'):t.together?'现任伴侣':t.intimateToday?'今日已记录':t.intimacyReason?'暂不可记录':'今日可记录';
      const state=t.ended?'muted':t.intimateToday?'done':t.intimacyReason?'muted':'ready';
      const aff=Math.max(0,Math.min(100,threadAffinity(t)));
      return `<article class="pc-thread pc-thread-card${active?.id===t.id?' is-current':''}" data-pc-thread-row="${esc(t.id)}">
        <div class="pc-thread-people">${people.map(p=>{
          const content=`${portrait(p,full)}<span class="pc-thread-person-label"><strong>${esc(p.name)}</strong>
            <small>${esc(p.relationshipLabel||'成年人物')}</small></span>`;
          return ui.resolveLinkedProfile(p.id)?
            `<button type="button" class="pc-thread-person pc-thread-profile" data-pc-profile="${esc(p.id)}" aria-label="${esc('查看 '+p.name+' 的个人资料')}">${content}</button>`:
            `<span class="pc-thread-person">${content}</span>`;
        }).join('')}</div>
        <div class="pc-thread-count"><span>累计私密沟通</span><strong>${t.intimateCount||0}</strong><span>次</span></div>
        <div class="pc-thread-meta">
          <div class="pc-thread-metrics"><span class="pc-thread-status is-${state}">${status}</span><span>好感 ${aff}/100</span>
          ${t.discovered?'<span class="pc-thread-alert">已被发现</span>':!t.ended&&t.discoveryRisk?`<span class="pc-thread-alert">发现风险 ${t.discoveryRisk}%</span>`:''}
          <i class="a5m-mini-bar" style="flex-basis:100%" role="presentation"><b style="width:${aff}%"></b></i></div>
          ${who?`<button type="button" class="pc-thread-cta btn-subtle" data-pc-thread="${esc(t.id)}" aria-label="${esc((switches?'以 '+who.name+' 的身份打开 ':'打开 ')+names+' 的互动')}"${active?.id===t.id?' aria-current="true"':''}>${switches?esc('以 '+who.name+' 互动'):'互动 ›'}</button>`:'<span class="pc-thread-cta pc-thread-readonly">仅查看记录</span>'}
        </div>
      </article>`;
    }
    const socialFolds=(kind,disabled=false)=>['topic','gift'].map(type=>{
      const fold=kind+'-'+type, paid=type==='gift';
      return `<details class="pc-section-fold" data-pc-fold="${fold}" ${draft.folds[fold]?'open':''}>
        <summary class="pc-disclosure-head"><strong>${paid?'送礼物':'普通聊天'}</strong><small>${paid?'游戏币':'免费'}</small></summary>
        <div class="pc-disclosure-body">
          <div class="pc-choice-grid">${(paid?gifts:depth).map(([key,t])=>`<button type="button" class="btn-subtle" data-pc-${kind}="${type}" data-pc-key="${esc(key)}" ${disabled?'disabled':''}>
            <strong>${esc(t.label)}</strong>${paid?`<small>${cash(t.cost)}${eng.state.money<t.cost?' · 余额不足':''}</small>`:''}</button>`).join('')}</div>
          ${draft.noticeArea===fold?`<p class="pc-fold-feedback" role="status">${esc(draft.notice)}</p>`:''}
        </div>
      </details>`;
    }).join('');
    const interaction=active?`<details class="county-card pc-active" id="pcActive" aria-label="当前互动" data-pc-fold="current" ${draft.folds.current!==false?'open':''}>
      <summary class="pc-disclosure-head"><strong>与 ${esc(peer?.name||'当事人')} 沟通</strong><small>${esc(threadLabel(active))}</small></summary>
      <div class="pc-disclosure-body">
      ${!currentPartner?`<p class="item-desc">${active.incumbentRisk?'与现任之外的人私聊有被发现的可能；被发现时可能影响原有交往或婚姻。':'聊天与礼物只作用于这段沟通，不改变匿名或第三方记录。'}</p>
      ${currentCheck&&!currentCheck.ok?`<p class="item-desc">${esc(currentCheck.reason||currentCheck.msg)}</p>`:''}`:''}
      ${currentPartner?`<div class="county-plan">
        <p class="item-desc">这位人物是现任伴侣。两人共同参与不算隐瞒。完成后本栏累计 +1，同时记入两人的共同经历。</p>
        ${lockedActor?`<div class="county-choices"><button type="button" class="btn-primary" id="m3147CurrentCompanionTalk" aria-controls="m3148CurrentForm" aria-expanded="false" ${active.intimacyReason?'disabled aria-describedby="m3148CurrentReason"':''}>私密沟通 · 两人确认</button>
          <button type="button" class="btn-subtle" id="pcOpenCurrentPartner">打开伴侣私密邀约</button></div>
          ${active.intimacyReason?`<p class="item-desc" id="m3148CurrentReason">${esc(active.intimacyReason)}</p>`:''}
          <form id="m3148CurrentForm" hidden><fieldset class="m3148-pc-confirm"><legend>请两人分别确认</legend>
            ${[actor,peer].map(who=>`<label><input type="checkbox" name="m3148Consent" value="${esc(who.id)}"> <span>${esc(who.name)} · 本人同意本次沟通</span></label>`).join('')}
            <p class="item-desc">未勾选不记次。完成后不发来信、不扣费、不安排生育，只结算本次精力。</p>
            ${window.M386ExperienceDetails?.activityMarkup(eng,window.M3PartnerInvites?.view()?.own.id===actor.id?[window.M3PartnerInvites.view().own,window.M3PartnerInvites.view().other]:[])||''}
            <div class="county-choices"><button type="submit" class="btn-primary" disabled>完成并记 1 次</button>
              <button type="button" class="btn-subtle" id="m3148CurrentCancel">取消</button></div>
          </fieldset></form>
          <p class="item-desc" role="status" id="m3148CurrentResult" tabindex="-1">${draft.noticeArea==='current'?esc(draft.notice):''}</p>`:''}
      </div>`:''}
      ${!currentPartner?`<div class="pc-disclosure-stack">
        ${socialFolds('action',currentCheck&&!currentCheck.ok)}
      <details class="pc-section-fold pc-intimate-box" aria-label="私密沟通" data-pc-fold="intimate" ${draft.folds.intimate?'open':''}>
        <summary class="pc-disclosure-head"><strong>私密沟通</strong><small id="pcHistory">累计 <b>${active.intimateCount||0}</b> 次</small></summary>
        <div class="pc-disclosure-body">
        <p class="item-desc">只保留次数，不保存逐条往来。精力足够时同一天可以多次沟通，每次完成都记 1 次；普通聊天、送礼不计入。</p>
        ${active.intimacyReason?`<p class="item-desc">${esc(active.intimacyReason)}</p>`:''}
        <div class="county-choices">
          <button class="btn-primary" type="button" id="pcIntimate" data-pc-intimate-mode="safe" ${active.intimacyReason?'disabled':''}>${active.intimateToday?'再次私密沟通':'私密沟通'}</button>
          <button class="btn-subtle" type="button" data-pc-intimate-mode="risk" ${active.intimacyReason||active.birthReason?'disabled':''}>冒险私密沟通 · ${active.riskPercent??api.riskPercent}% 怀孕</button>
          <button class="btn-subtle" type="button" data-pc-intimate-mode="plan" ${active.birthReason?'disabled':''}>自愿生育计划 · 符合条件时 100%</button>
        </div>
        ${active.birthRemaining!==null?`<p class="item-desc">怀孕中 · 距预产期 ${esc(active.birthRemaining)} 天</p>`:''}
        ${active.birthReason&&active.birthReason!==active.intimacyReason?`<p class="item-desc">生育选项：${esc(active.birthReason)}</p>`:''}
        ${draft.noticeArea==='intimate'?`<p class="pc-fold-feedback" role="status">${esc(draft.notice)}</p>`:''}
        </div>
      </details>
      </div>`:''}
      ${canEnd?`<div class="pc-active-end"><button type="button" class="btn-danger-subtle" id="pcEndRelationship">结束关系</button></div>`:''}
      </div>
    </details>`:'';
    const rosterSection=`
      <section class="pc-list" aria-label="私密伴侣列表">
        <div class="pc-list-head"><h3>私密伴侣列表</h3><span class="county-tag">${shownThreads.length} / ${listMode==='ended'?endedCount:activeCount}</span></div>
        ${!lockedActor&&threads.length?`<div class="pc-list-scope" role="group" aria-label="私密伴侣列表范围">
          <button type="button" class="btn-subtle" data-pc-list-scope="all" aria-pressed="${scope==='all'}">全部关系 ${threads.length}</button>
          <button type="button" class="btn-subtle" data-pc-list-scope="mine" aria-pressed="${scope==='mine'}">当前身份 ${myThreads.length}</button>
        </div>`:''}
        ${visibleScope.length?`<div class="pc-list-filter" role="group" aria-label="筛选私密伴侣状态">${Object.entries(listModes).map(([key,label])=>
          `<button type="button" class="btn-subtle" data-pc-list-mode="${key}" aria-pressed="${listMode===key}">${label} ${visibleScope.filter(t=>matchesMode(t,key)).length}</button>`).join('')}</div>`:''}
        ${visibleScope.length>=4?`<label class="a5-pc-search"><input id="pcThreadSearch" type="search" value="${esc(draft.threadQuery||'')}" placeholder="按姓名快速筛选私密伴侣"></label>`:''}
        <div class="pc-thread-list">${shownThreads.length?shownThreads.map(threadCard).join(''):visibleScope.length?
          `<p class="item-desc">${threadNeedle?'没有包含该姓名的私密伴侣。':listMode==='all'?'没有进行中的关系；可在「已结束」查看旧记录。':'没有符合这个筛选条件的关系。'}</p>`:!lockedActor&&scope==='mine'&&threads.length?
          '<p class="item-desc">当前身份没有关系记录，可切换到全部关系。</p>':'<p class="item-desc">还没有沟通记录。从上方选人主动发起，或先接受县城来信中的专属邀请。</p>'}</div>
      </section>`;
    const kpiStrip=model.enabled?`<div class="a5-ledger-kpis" aria-label="私密伴侣概览">
      <button type="button" data-pc-list-mode="all"><span>进行中</span><strong>${activeCount} 段</strong></button>
      <button type="button" data-pc-list-mode="ready" class="${readyCount?'is-hi':''}"><span>今日可记录</span><strong>${readyCount} 段</strong></button>
      <div><span>累计私密沟通</span><strong>${totalIntimate} 次</strong></div>
    </div>`:'';
    const selectedPortrait=target?(()=>{
      const canOpen=Boolean(ui.resolveLinkedProfile(target.id));
      const content=`${portrait(target,full)}<span class="pc-thread-person-label"><strong>已选择：${esc(personName(target))}</strong>
        ${canOpen?'<small>查看人物资料 ›</small>':''}</span>`;
      return canOpen?
        `<button type="button" class="pc-thread-person pc-thread-profile pc-selected-person" id="pcSelectedProfile" data-pc-profile="${esc(target.id)}" aria-label="${esc('查看 '+target.name+' 的个人资料')}">${content}</button>`:
        `<div class="pc-thread-person pc-selected-person">${content}</div>`;
    })():'';
    host.innerHTML=tabs+`<section class="county-panel pc-desk" aria-label="私密伴侣沟通" id="privateCompanionDesk">
      <div class="county-title"><h2 class="section-heading">私密伴侣台账 <span class="relationship-tab-count" aria-label="${lockedActor?ownActive:threads.filter(t=>!t.ended).length} 段仍在往来的关系">${lockedActor?ownActive:threads.filter(t=>!t.ended).length}</span></h2></div>
      <p class="item-desc">这里只记录与现任之外的往来。聊天或送礼可增加好感，满 60 后可发起或接受专属邀请。</p>
      ${kpiStrip}
      ${!model.enabled?'<p class="county-plan">请先开启成人关系与家庭剧情。</p>':!actor?`<p class="county-plan">暂无可操作的成年人物，可查看既有记录。</p>${rosterSection}`:`
      <div class="pc-selects${lockedActor?' pc-locked-selects':''}">${lockedActor?`<div class="pc-locked-actor"><span>当前身份</span> <strong>${esc(actor.name)}</strong><small id="pcActorMarital">${esc(marriageStatus(actor,full))}</small></div>`: `<label>当前操作身份
        <select id="pcActor" aria-describedby="pcActorMarital">${people.map(p=>`<option value="${esc(p.id)}" ${p.id===actor.id?'selected':''}>${esc(personName(p)+' · '+marriageStatus(p,full))}</option>`).join('')}</select>
        <small id="pcActorMarital" class="item-desc">婚姻状态：${esc(marriageStatus(actor,full))}</small></label>`}
        ${onRoster?`<label class="pc-target-select">选择沟通对象<select id="pcTarget">${targetOptions()}</select></label>`:
          '<p class="item-desc">当前身份不能发起新邀请，仍可管理本人的既有关系。</p>'}</div>
      ${onRoster?`<div class="pc-target-tools${target?' has-target':''}"><button class="btn-subtle" type="button" id="pcAutoMatch">自动匹配</button>
      ${target?`<button type="button" class="btn-subtle btn-xs ledger-mobile-shortcut" id="pcSelectedJump" aria-controls="pcSelectedPreview">查看已选对象 ↓</button>`:''}</div>`:''}
      ${target?`<div class="county-plan pc-preview" id="pcSelectedPreview">${selectedPortrait}
        ${social?`<div class="pc-social-overview" id="pcSocialStatus"><span>好感 <b>${previewAffinity}/100</b></span>
          <span>普通聊天 <b>${social.chatCount||0}</b> 次</span><span>礼物 <b>${social.giftCount||0}</b> 次</span></div>`:''}
        ${!existing?`<div class="pc-disclosure-stack">${socialFolds('social')}</div>`:''}
        ${existing?`<button type="button" class="btn-subtle" data-pc-thread="${esc(existing.id)}">打开既有互动</button>`:`
          <div class="pc-invite-controls"><p class="item-desc">${esc(issue||'开场资格已满足；对方仍然可以拒绝。')}</p>
            <label class="county-opt"><input type="checkbox" id="pcConfirm" ${draft.confirm?'checked':''}>以当前人物身份确认发起邀请</label>
            <div class="pc-invite-buttons"><button type="button" class="btn-primary" id="pcStart" ${issue||!draft.confirm?'disabled':''}>主动发起沟通</button>
              <button type="button" class="btn-subtle" id="pcMail" ${issue||!draft.confirm?'disabled':''}>寄送专属邀请</button></div></div>`}
      </div>`:''}
      ${onRoster?`<details class="profile-info-fold" id="pcCandidates" ${draft.openCandidates?'open':''}><summary>可沟通列表（${targetPool.length} 人）</summary>
        <label>按姓名或身份筛选 <input id="pcSearch" type="search" value="${esc(draft.query)}" placeholder="姓名、身份或年龄"></label>
        <label>性别 <select id="pcGender">${Object.entries(genders).map(([id,label])=>
          `<option value="${id}" ${(draft.gender||'all')===id?'selected':''}>${label}</option>`).join('')}</select></label>
        <div data-pc-candidate-results>${candidateMarkup()}</div>
      </details>`:''}
      ${rosterSection}
      <p class="item-desc pc-notice" id="pcNotice" role="status" tabindex="-1">${draft.noticeArea?'':esc(draft.notice)}</p>
      ${interaction}`}
      </section>`;

    const personalBadge=lockedActor&&host.querySelector('[data-msub="private-companion"]');
    if(personalBadge&&model.enabled)personalBadge.textContent='私密伴侣 ('+ownActive+')';
    function render({focus='',scroll=false}={}){
      if(!host.isConnected)return;
      const prior=scroll?null:ui.captureScrollState?.();
      draw(host,draft,{tabs,lockedActor,onInbox});
      if(prior)ui.restoreScrollState?.(prior);
      if(scroll)host.querySelector('#pcActive')?.scrollIntoView({block:'nearest'});
      if(focus)host.querySelector(focus)?.focus({preventScroll:true});
    }
    function commit(out,{scroll=false,balance=false,area='',focus=''}={}){
      draft.notice=out.msg||'';draft.noticeArea=area;
      if(area)draft.folds[area]=true;
      if(scroll&&out.ok)draft.folds={current:true};
      if(out.ok){
        if(out.id&&scroll)draft.thread=out.id;
        if(balance){
          const el=document.getElementById('topMoneyText');
          if(el)el.textContent=cash(eng.state.money);
        }
        if(onInbox)ui.renderAll();
      }
      render({scroll,focus});
    }
    host.querySelectorAll('[data-msub]').forEach(btn=>btn.addEventListener('click',()=>{
      ui.manageSubTab=btn.dataset.msub;ui.renderManage();
    }));
    host.querySelector('#pcActor')?.addEventListener('change',e=>{
      draft.actor=e.target.value;draft.target='';draft.thread='';draft.query='';draft.gender='all';draft.limit=12;draft.listMode='all';draft.confirm=false;draft.notice='';draft.noticeArea='';
      draft.folds={};render({focus:'#pcActor'});
    });
    const setTarget=id=>{if(draft.target!==id){draft.thread='';draft.folds={};}draft.target=id;draft.confirm=false;draft.notice='';draft.noticeArea='';render({focus:'#pcTarget'});};
    host.querySelector('#pcTarget')?.addEventListener('change',e=>setTarget(e.target.value));
    host.querySelector('#pcAutoMatch')?.addEventListener('click',()=>{
      const match=api.recommend(eng,actor?.id,matchingTargets().map(p=>p.id));
      draft.notice=match?(match.ready?'已选符合好感门槛的候选，请另行确认邀请。':
        '已推荐一位可先聊天的候选。好感尚不足，不能直接发起私密沟通。'):
        '没有适合的新对象。可调整筛选或更换操作身份。';
      draft.noticeArea='';
      if(match){draft.target=match.id;draft.confirm=false;draft.thread='';draft.folds={};}
      render({focus:'#pcAutoMatch'});
    });
    host.querySelector('#pcSelectedJump')?.addEventListener('click',()=>{
      const section=host.querySelector('#pcSelectedPreview');
      if(!section)return;
      section.scrollIntoView({block:'start'});
      section.setAttribute('tabindex','-1');
      section.focus({preventScroll:true});
    });
    const candidates=host.querySelector('#pcCandidates'),search=candidates?.querySelector('#pcSearch');
    const candidateGender=candidates?.querySelector('#pcGender'),targetSelect=host.querySelector('#pcTarget');
    const candidateResults=candidates?.querySelector('[data-pc-candidate-results]');
    candidates?.addEventListener('toggle',()=>{draft.openCandidates=candidates.open;});
    if(search&&candidateResults){
      const redraw=()=>{candidateResults.innerHTML=candidateMarkup();};
      function changeFilter(){
        draft.limit=12;redraw();
        if(targetSelect)targetSelect.innerHTML=targetOptions();
      }
      candidateGender?.addEventListener('change',()=>{
        if(!Object.hasOwn(genders,candidateGender.value))return;
        draft.gender=candidateGender.value;changeFilter();
      });
      let composing=false;
      function updateQuery(){
        if(draft.query===search.value)return;
        draft.query=search.value;
        // Only change the results and alternate picker. Keep the live IME input.
        changeFilter();
      }
      search.addEventListener('compositionstart',()=>{composing=true;});
      search.addEventListener('compositionend',()=>{composing=false;updateQuery();});
      search.addEventListener('input',event=>{if(!composing&&!event.isComposing)updateQuery();});
      candidateResults.addEventListener('click',event=>{
        const button=event.target.closest('button');
        if(button?.matches('[data-pc-target]'))return setTarget(button.dataset.pcTarget);
        if(button?.id!=='pcMore')return;
        const oldLimit=draft.limit;
        draft.limit+=12;redraw();
        (candidateResults.querySelector('#pcMore')||candidateResults.querySelectorAll('[data-pc-target]')[oldLimit])
          ?.focus({preventScroll:true});
      });
    }
    host.querySelector('#pcConfirm')?.addEventListener('change',e=>{
      draft.confirm=e.target.checked;
      for(const id of ['#pcStart','#pcMail']){const btn=host.querySelector(id);if(btn)btn.disabled=Boolean(issue)||!draft.confirm;}
    });
    host.querySelector('#pcStart')?.addEventListener('click',()=>{
      const out=api.start(eng,actor.id,target.id,{confirmed:draft.confirm});
      if(out.ok)draft.confirm=false;
      commit(out,{scroll:out.ok});
    });
    host.querySelector('#pcMail')?.addEventListener('click',()=>{
      if(!draft.confirm)return;
      const out=mail.offer(eng,actor.id,target.id);
      if(out.ok){draft.confirm=false;ui.renderAll();}
      commit(out);
    });
    host.querySelectorAll('[data-pc-list-scope]').forEach(btn=>btn.addEventListener('click',()=>{
      const next=btn.dataset.pcListScope;
      if(next!=='all'&&next!=='mine')return;
      draft.listScope=next;
      render({focus:`[data-pc-list-scope="${next}"]`});
    }));
    host.querySelectorAll('[data-pc-list-mode]').forEach(btn=>btn.addEventListener('click',()=>{
      const mode=btn.dataset.pcListMode;
      if(!Object.hasOwn(listModes,mode))return;
      draft.listMode=mode;
      render({focus:`[data-pc-list-mode="${mode}"]${btn.hasAttribute('aria-pressed')?'[aria-pressed]':':not([aria-pressed])'}`}); // KPI strip shares the attribute
    }));
    const threadSearch=host.querySelector('#pcThreadSearch');
    if(threadSearch){
      let tComp=false;
      const syncThreadSearch=()=>{if(draft.threadQuery===threadSearch.value)return;draft.threadQuery=threadSearch.value;render({focus:'#pcThreadSearch'});};
      threadSearch.addEventListener('compositionstart',()=>{tComp=true;});
      threadSearch.addEventListener('compositionend',()=>{tComp=false;syncThreadSearch();});
      threadSearch.addEventListener('input',ev=>{if(!tComp&&!ev.isComposing)syncThreadSearch();});
    }
    host.querySelectorAll('[data-pc-profile]').forEach(btn=>btn.addEventListener('click',()=>{
      const id=btn.dataset.pcProfile, row=btn.closest('[data-pc-thread-row]')?.dataset.pcThreadRow;
      const linked=ui.resolveLinkedProfile(id);
      if(!linked){ui.toast('这位人物的资料目前无法打开。','warn');return;}
      const back=()=>{
        ui.closeModal();
        const area=row?[...host.querySelectorAll('[data-pc-thread-row]')].find(el=>el.dataset.pcThreadRow===row):host.querySelector('#pcSelectedPreview');
        [...(area?.querySelectorAll('[data-pc-profile]')||[])].find(el=>el.dataset.pcProfile===id)?.focus({preventScroll:true});
      };
      if(!row&&lockedActor&&window.N2?.actor()?.id===lockedActor){
        window.N2.openPeerProfile(ui,linked.person,{onClose:back,closeLabel:'返回私密伴侣台账'});
      }else{
        ui.openCharacterProfileModal(linked.person,{...linked.openOpts,profileBackLabel:'返回私密伴侣台账',onProfileBack:back});
      }
    }));
    host.querySelectorAll('[data-pc-thread]').forEach(btn=>btn.addEventListener('click',()=>{
      const thread=visibleScope.find(t=>t.id===btn.dataset.pcThread),who=thread&&actingFor(thread);
      if(!who||lockedActor&&who.id!==lockedActor)return;
      if(who.id!==draft.actor){
        draft.actor=who.id;draft.target='';draft.confirm=false;draft.query='';draft.gender='all';draft.limit=12;
      }
      if(draft.thread!==thread.id)draft.folds={};
      draft.folds.current=true;draft.thread=thread.id;draft.notice='';draft.noticeArea='';render({scroll:true});
    }));
    host.querySelectorAll('[data-pc-fold]').forEach(el=>el.addEventListener('toggle',()=>{
      if(host.contains(el))draft.folds[el.dataset.pcFold]=el.open;
    }));
    host.querySelector('#pcEndRelationship')?.addEventListener('click',event=>{
      const trigger=event.currentTarget;
      if(!canEnd||!peer||host.querySelector('#pcEndDialog'))return;
      const valid=()=>trigger.isConnected&&eng.state===state&&window.N2?.actor()?.id===lockedActor&&draft.thread===active.id;
      if(!valid())return;
      const dialog=document.createElement('dialog');
      dialog.id='pcEndDialog';dialog.className='m344-purchase-dialog';
      dialog.setAttribute('aria-labelledby','pcEndTitle');
      dialog.innerHTML=`<h3 id="pcEndTitle">确认结束关系？</h3><p>只结束与 <strong>${esc(peer.name)}</strong> 的这段关系。既有记录和已登记的子女计划保留，不收费。</p>
        <p class="item-desc" role="status"></p><div class="pc-invite-buttons"><button type="button" class="btn-subtle" id="pcEndCancel">取消</button>
        <button type="button" class="btn-danger-subtle" id="pcEndConfirm">确认结束</button></div>`;
      host.append(dialog);
      const cancel=dialog.querySelector('#pcEndCancel'),confirm=dialog.querySelector('#pcEndConfirm');
      const dismiss=()=>{dialog.close();dialog.remove();if(trigger.isConnected)trigger.focus({preventScroll:true});};
      cancel.onclick=dismiss;
      dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
      dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
      confirm.onclick=()=>{
        if(!dialog.open||!valid())return dismiss();
        confirm.disabled=true;
        const out=api.end(eng,active.id,lockedActor,{confirmed:true});
        if(!out.ok){dialog.querySelector('[role=status]').textContent=out.msg;confirm.disabled=false;return;}
        dismiss();draft.thread='';draft.folds={};commit(out,{focus:'#pcNotice'});
      };
      dialog.showModal();cancel.focus({preventScroll:true});
    });
    host.querySelectorAll('[data-pc-intimate-mode]').forEach(trigger=>trigger.addEventListener('click',()=>{
      const mode=trigger.dataset.pcIntimateMode;
      if(!active||trigger.disabled)return;
      const title={safe:'私密沟通',risk:'冒险私密沟通',plan:'自愿生育计划'}[mode];
      const explanation={
        safe:'两位成年角色分别确认后，剧情淡出。本次完成后，个人档案和台账各记 1 次，先点确认的人消耗精力。不扣游戏币，也不会开启孕期。',
        risk:`双方分别确认愿意进行这次互动并接受生育风险后，在符合条件时有 ${active.riskPercent??api.riskPercent}% 的概率开始孕期。本次完成后，个人档案和台账各记 1 次，先点确认的人消耗精力。`,
        plan:'这是独立的生育计划，不进行私密互动，也不记沟通次数。双方分别确认愿意生育且符合条件后，必定登记孕期。'
      }[mode];
      api.cancelIntimate(eng,active.id);
      const close=()=>{
        api.cancelIntimate(eng,active.id);
        ui.closeModal();trigger.focus({preventScroll:true});
      };
      ui.openModal(`<section id="pcIntimateDialog" aria-labelledby="pcIntimateTitle">
        <h2 class="section-heading" id="pcIntimateTitle" tabindex="-1">${esc(title)} · 双方确认</h2>
        <p class="item-desc">${esc(explanation)} 任何一方都可以取消。</p>
        ${mode==='plan'?'':window.M386ExperienceDetails?.activityMarkup(eng,active.people)||''}
        <div class="county-choices">${active.people.map(p=>`<button type="button" class="btn-subtle" data-pc-intimate-person="${esc(p.id)}">以 ${esc(p.name)} 的身份同意</button>`).join('')}</div>
        <p class="item-desc" id="pcIntimateFeedback" role="status"></p>
        <button type="button" class="btn-subtle" id="pcIntimateCancel">暂不继续</button>
      </section>`);
      const panel=document.getElementById('pcIntimateDialog');
      const overlay=document.getElementById('modalOverlay'),sheet=document.getElementById('modalSheet');
      const watch=new MutationObserver(()=>{
        if(!sheet.contains(panel)||overlay.classList.contains('is-hidden')){
          api.cancelIntimate(eng,active.id);
          watch.disconnect();
        }
      });
      watch.observe(overlay,{attributes:true,attributeFilter:['class']});
      watch.observe(sheet,{childList:true});
      panel.querySelector('#pcIntimateTitle').focus({preventScroll:true});
      panel.querySelector('#pcIntimateCancel').addEventListener('click',close);
      window.M386ExperienceDetails?.bindActivity(panel,()=>{
        api.cancelIntimate(eng,active.id);
        for(const btn of panel.querySelectorAll('[data-pc-intimate-person]')){
          btn.disabled=false;btn.textContent=btn.textContent.replace(/ · 已确认$/,'');
        }
        panel.querySelector('#pcIntimateFeedback').textContent='分类已更新，请双方重新确认。';
      });
      panel.querySelectorAll('[data-pc-intimate-person]').forEach(btn=>btn.addEventListener('click',()=>{
        const run=()=>api.intimate(eng,active.id,btn.dataset.pcIntimatePerson,'confirm',{mode});
        const out=mode==='plan'?run():window.M386ExperienceDetails.withActivity(eng,active.people,panel,run);
        if(out.completed){
          close();commit(out,{area:'intimate',focus:`[data-pc-intimate-mode=${mode}]`});return;
        }
        panel.querySelector('#pcIntimateFeedback').textContent=out.msg||'';
        if(out.ok){btn.disabled=true;btn.textContent+=' · 已确认';}
        else panel.querySelectorAll('[data-pc-intimate-person]').forEach(el=>{el.disabled=true;});
      }));
    }));
    const returnToLedger=()=>{
      ui.closeModal();
      host.querySelector('#m3147CurrentCompanionTalk')?.focus({preventScroll:true});
    };
    const currentTrigger=host.querySelector('#m3147CurrentCompanionTalk'),currentForm=host.querySelector('#m3148CurrentForm');
    if(currentTrigger&&currentForm){
      const submit=currentForm.querySelector('button[type=submit]'),choices=[...currentForm.querySelectorAll('[name=m3148Consent]')];
      const isCurrent=()=>currentForm.isConnected&&eng.state===state&&window.N2?.actor()?.id===lockedActor&&actor?.id===lockedActor&&draft.thread===active.id;
      const stamp={day:state.day,pairId:currentPartner.pair.id,count:active.intimateCount};
      const sync=()=>{submit.disabled=!choices.every(input=>input.checked);};
      currentTrigger.onclick=()=>{
        if(!isCurrent()||currentTrigger.disabled)return;
        currentForm.reset();currentForm.hidden=!currentForm.hidden;
        currentTrigger.setAttribute('aria-expanded',String(!currentForm.hidden));sync();
        if(!currentForm.hidden)choices[0].focus();
      };
      currentForm.addEventListener('change',sync);
      window.M386ExperienceDetails?.bindActivity(currentForm,()=>{for(const choice of choices)choice.checked=false;sync();});
      currentForm.querySelector('#m3148CurrentCancel').onclick=()=>{
        currentForm.reset();currentForm.hidden=true;currentTrigger.setAttribute('aria-expanded','false');sync();currentTrigger.focus({preventScroll:true});
      };
      currentForm.onsubmit=event=>{
        event.preventDefault();
        if(!isCurrent()||currentForm.hidden||submit.disabled||!choices.every(input=>input.checked))return;
        submit.disabled=true;
        const people=window.M3PartnerInvites.view(),ids=choices.filter(input=>input.checked).map(input=>input.value);
        const run=()=>api.completeCurrent(eng,active.id,actor.id,ids,stamp);
        const out=people?.other.id===peer.id&&window.M386ExperienceDetails?
          window.M386ExperienceDetails.withActivity(eng,[people.own,people.other],currentForm,run):run();
        commit(out,{area:'current',focus:'#m3148CurrentResult'});
      };
    }
    host.querySelector('#pcOpenCurrentPartner')?.addEventListener('click',()=>{
      if(window.N2?.actor()?.id===actor?.id&&window.M3PartnerInvites?.view()?.other.id===peer?.id)
        window.M3PartnerInvites.open(ui,'',returnToLedger,{backLabel:'返回私密伴侣台账'});
    });
    host.querySelectorAll('[data-pc-social]').forEach(btn=>btn.addEventListener('click',()=>{
      if(!target||!actor)return;
      draft.confirm=false;
      const out=api.social(eng,actor.id,target.id,btn.dataset.pcSocial,btn.dataset.pcKey);
      commit(out,{balance:btn.dataset.pcSocial==='gift',area:'social-'+btn.dataset.pcSocial,focus:`[data-pc-social][data-pc-key=${btn.dataset.pcKey}]`});
    }));
    host.querySelectorAll('[data-pc-action]').forEach(btn=>btn.addEventListener('click',()=>{
      if(!active||!actor)return;
      const out=api.act(eng,active.id,actor.id,btn.dataset.pcAction,btn.dataset.pcKey);
      commit(out,{balance:btn.dataset.pcAction==='gift',area:'action-'+btn.dataset.pcAction,focus:`[data-pc-action][data-pc-key=${btn.dataset.pcKey}]`});
    }));
  }

  ui.renderPrivateCompanionDesk=function(pane,tabs,opts={}){
    const eng=window.GameEngine,d=shared(eng);
    if(opts?.lockedActor)d.actor=opts.lockedActor;
    draw(pane,d,{tabs,lockedActor:opts?.lockedActor||''});
  };
  ui.showPrivateCompanionDesk=function({actorId,threadId}={}){
    const draft=shared(window.GameEngine);
    if(actorId){if(actorId!==draft.actor)draft.listMode='all';draft.actor=actorId;draft.target='';}
    if(threadId){if(draft.thread!==threadId)draft.folds={};draft.thread=threadId;draft.folds.current=true;}
    draft.notice='';draft.noticeArea='';draft.confirm=false;
    this.manageSubTab='private-companion';this.setTab('manage');
  };
  ui.renderPrivateCompanionMail=function(eng){
    const all=window.PrivateCompanionLetters.list(eng);
    if(!all.length)return '';
    const full=new Map([...window.FamilyLife.roster(eng)].map(([id,list])=>[id,list[0]]));
    return `<section class="county-card county-private pc-mail" id="pcMailInbox"><h3>私密伴侣邀请 · ${all.length} 封</h3>
      ${all.map(letter=>{
        const a=full.get(letter.senderId),b=full.get(letter.recipientId);
        return `<article class="county-plan"><strong>${esc(a?.name||'原发件人')} → ${esc(b?.name||'原收件人')}</strong>
          <p class="item-desc">由收件人选择接受或谢绝。接受只打开沟通，不增加次数。</p>
          <div class="county-choices"><button type="button" class="btn-subtle" data-pc-mail-action="accept" data-pc-letter="${esc(letter.id)}" data-pc-recipient="${esc(letter.recipientId)}">以收件人身份接受</button>
          <button type="button" class="btn-subtle" data-pc-mail-action="decline" data-pc-letter="${esc(letter.id)}" data-pc-recipient="${esc(letter.recipientId)}">谢绝</button></div>
        </article>`;
      }).join('')}</section>`;
  };
  ui.bindPrivateCompanionMail=function(root,eng){
    root.querySelectorAll('[data-pc-mail-action]').forEach(btn=>btn.addEventListener('click',()=>{
      const action=btn.dataset.pcMailAction,recipientId=btn.dataset.pcRecipient;
      if(action!=='accept'&&action!=='decline')return;
      const out=window.PrivateCompanionLetters[action](eng,btn.dataset.pcLetter,recipientId);
      this.toast(out.msg,out.ok?'jade':'warn');
      if(out.ok){
        this.renderAll();
        if(action==='accept'&&out.id)this.showPrivateCompanionDesk({actorId:recipientId,threadId:out.id});
      }
    }));
  };
})();
