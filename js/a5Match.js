'use strict';
// Matchboard presentation and read-only, one-person recommendations.
// The engine owns eligibility, ranking and the final transactional selection.
(()=>{
  const e=window.GameEngine,ui=window.GameUI;
  const esc=value=>ui.escapeAttr(String(value??''));
  const portrait=(p,opts)=>window.PortraitEngine.renderPortraitSVG(p,opts);
  const status=p=>p.canNormalMarry?'可以领证':p.canStartDating?'可以交往':p.canDate?'可以约会':'先聊聊';
  function history(p){
    const ex=Array.isArray(p.exes)?p.exes.filter(Boolean):[];
    if(!ex.length)return '';
    const spouses=ex.filter(x=>x.relationType==='spouse').length;
    const hint=ex.map(x=>(x.label||(x.relationType==='spouse'?'前配偶':'前任'))+'：'+x.name+
      (x.relationType==='spouse'&&x.yearsMarried>=1?'（婚'+x.yearsMarried+'年）':'')).join('、');
    const text=[spouses?'前配偶×'+spouses:'',ex.length>spouses?'前任×'+(ex.length-spouses):''].filter(Boolean).join(' · ');
    return `<span class="ex-badge" title="${esc(hint)}">${text}</span>`;
  }
  function card(p,view,side,list,pair){
    const cfg=window.GAME_CONFIG,left=side==='left',name=esc(p.name),id=esc(p.id);
    const wealth=cfg.WEALTH_TIERS[p.wealthTier]?.name||'待了解';
    const trait=p.knownMainTrait?(cfg.MAIN_TRAITS[p.mainTrait]||cfg.MAIN_TRAITS.honest).name:'性格待摸底';
    const knownNote=p.unlockedHidden&&cfg.HIDDEN_TRAITS?.find(h=>h.id===p.hiddenTrait)?.name;
    const mood=view.mood==='heart'?'heart':view.mood==='hesitate'?'hesitate':'disgust';
    const prefs=[p.preferFirstMarriage&&'只找头婚',p.preferNoEx&&'介意有前任',p.preferIntl&&'偏好跨国恋'].filter(Boolean);
    return `<article class="polaroid-card" aria-label="${name}的牵线卡">
      <div class="a5-pin-head">
        <div><strong>${p.starred?'★ ':''}${name}</strong><small>${esc(p.age)} 岁 · ${esc(p.job)}</small></div>
        <select class="polaroid-select" id="${left?'selectMalePin':'selectFemalePin'}" aria-label="选择${left?'左侧':'右侧'}会员">
          ${list.map(x=>`<option value="${esc(x.id)}" ${x.id===p.id?'selected':''}>${x.starred?'★ ':''}${esc(ui.personOptionLabel(x))} (${esc(x.age)}岁·${esc(x.job)})</option>`).join('')}
        </select>
      </div>
      <button type="button" class="polaroid-art clickable-avatar" data-profile-id="${id}" aria-label="查看${name}的完整档案">
        ${portrait(p,{mood:view.mood,ignoreDivorce:true})}
      </button>
      <div class="polaroid-verdict verdict-${mood}"><span>${esc(view.verdict)}</span>
        <span class="polaroid-score">${pair.insightLevel==='fuzzy'?'待了解':view.total+'分'}</span></div>
      <p class="polaroid-thought">「${esc(view.thought)}」</p>
      <div class="a5-pin-facts">
        <span>${esc(e.getMarriageCountShort(p,false))} · 家境${esc(wealth)} · ${esc(trait)}</span>
        ${prefs.map(label=>`<span class="marriage-badge">${label}</span>`).join('')}${history(p)}
        ${p.unlockedHidden?`<span class="portrait-known-note">${knownNote?'已解心事：'+esc(knownNote):'心事已解'}</span>`:'<span class="secret-warn-pill" title="婚后可能出现分歧">心事待了解</span>'}
      </div>
      <div class="a5-pin-tools">
        <button type="button" data-open-tea="${id}" aria-label="找${name}喝茶">喝茶</button>
        <button type="button" data-match-for="${side}" aria-label="为${name}推荐搭档">为TA推荐</button>
      </div>
    </article>`;
  }
  const expanded=new WeakSet();
  function briefing(){
    const {next,choices}=e.agencyToday(),batch=e.streetRegistrationPlan(),week=e.getWeeklyGoalsSummary();
    const task=row=>`<button type="button" data-agency-todo="${row?.id||'all'}" class="${row?.urgent?'is-urgent':''}">
      <span>${row?.label||'经营待办'}</span><strong>${row?row.count+' 项':'查看全部'}</strong></button>`;
    const open=expanded.has(e.state);
    return `<div data-a5-pins></div><section class="a5-brief" aria-label="今日经营">
      <div class="a5-brief-row">
        <button type="button" data-agency-people title="核对全街区入会名单和登记费"><span>全街区入会</span><strong>${batch.people.length} 人可登记</strong></button>
        ${task(next)}
        <button type="button" data-agency-plan aria-expanded="${open}" aria-controls="a5WeeklyPlan"><span>本周目标</span><strong>${week.doneCount} / ${week.totalCount}</strong></button>
      </div>
      <div id="a5WeeklyPlan" ${open?'':'hidden'}>
        ${ui.renderWeeklyGoalStrip(week)}
        <div class="a5-brief-items">${choices.filter(row=>row.count&&row!==next).map(task).join('')}${next?task(null):''}</div>
      </div>
    </section>`;
  }
  function bindBriefing(pane){
    window.A5Finder.mount(pane);
    const root=pane.querySelector('.a5-brief'),context=window.M3Desk.context();
    root.onclick=event=>{
      const b=event.target.closest('button');
      if(!b||!root.isConnected||!window.M3Desk.current(context)||context.actorId)return;
      if(b.hasAttribute('data-agency-plan')){
        const panel=root.querySelector('#a5WeeklyPlan');
        panel.hidden=!panel.hidden;
        b.setAttribute('aria-expanded',String(!panel.hidden));
        if(panel.hidden)expanded.delete(context.state);else expanded.add(context.state);
      }else if(b.hasAttribute('data-agency-people')){
        ui.navigateDesk('dossiers');
      }else if(b.dataset.agencyTodo){
        ui.todoFilter=b.dataset.agencyTodo;
        ui.todoSearch='';
        ui.todoCollapsed=false;
        ui.todoExpanded=false;
        ui.todoFiltersExpanded=true;
        ui.navigateDesk('manage','todo');
      }
    };
  }
  function board(pair,left,right){
    const {male,female,maleView,femaleView,bond}=pair;
    const soft=Math.min(maleView.total,femaleView.total)<40&&pair.forceTotal<100;
    const advice=pair.restrictedPair||pair.preferenceReason?'仅可做朋友':
      male.needsParentConfirm||female.needsParentConfirm?'待本人确认':status(pair);
    const fuzzy=pair.insightLevel==='fuzzy';
    const lScore=Math.max(0,Math.min(100,Math.round(Number(maleView.total)||0)));
    const rScore=Math.max(0,Math.min(100,Math.round(Number(femaleView.total)||0)));
    const avg=Math.round((lScore+rScore)/2);
    const tone=avg>=75?'is-high':avg>=50?'is-mid':'is-low';
    const bonus=window.M3TownEffects?.date?.(e,male,female);
    const bonusTag=bonus&&bonus.value?`<span class="a5-match-bonus ${bonus.value>0?'is-up':'is-down'}">今日约会 ${bonus.value>0?'+':''}${bonus.value}</span>`:'';
    const meter=fuzzy?'':`<div class="a5-match-meter" aria-label="双向契合度">
      <div class="a5-meter-labels"><span>${esc(male.name)} ${lScore}分</span><strong>双向均分 ${avg}</strong><span>${esc(female.name)} ${rScore}分</span></div>
      <div class="a5-meter-track"><i class="a5-meter-fill ${tone}" style="width:${avg}%"></i></div>
    </div>`;
    return `<section class="a5-match" aria-label="牵线组合">
      <div class="a5-match-head">
        <strong>牵线板</strong>
        <button type="button" id="btnSuggestMatch" title="本周最稳一对">最稳一对</button>
        <button type="button" id="btnCycleTopMatch" title="换一组高分速配">换组高分</button>
      </div>
      <div class="corkboard-stage">
        <div class="cork-pair-grid">
          <svg class="red-thread-svg" viewBox="0 0 240 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M4 5 Q70 23 112 12 M128 12 Q170 23 236 5" ${soft?'stroke-dasharray="5 4"':''}/>
            <path d="M111 12 120 3 129 12 120 21Z"/><circle cx="120" cy="12" r="2" fill="currentColor"/>
          </svg>
          ${card(male,maleView,'left',left,pair)}${card(female,femaleView,'right',right,pair)}
        </div>
        ${meter}
        <div class="a5-match-status"><div><strong>${advice}</strong><span>约会 ${bond.dates} / 3</span>${bonusTag}</div>
          <button type="button" data-match-next>查看安排 ↓</button>
        </div>
      </div>
    </section>`;
  }
  async function suggest(button){
    const c=window.M3Desk.context(),s=e.state;
    const left=s.selectedMaleId,right=s.selectedFemaleId;
    const opts={fixedSide:button.dataset.matchFor,allowFreePair:ui.allowFreePair,noExOnly:ui.matchboardNoExOnly,pinnedId:ui.matchboardJumpId};
    const current=()=>window.M3Desk.current(c)&&!c.actorId&&ui.activeTab==='matchboard'&&button.isConnected&&
      left===s.selectedMaleId&&right===s.selectedFemaleId&&opts.allowFreePair===ui.allowFreePair&&opts.noExOnly===ui.matchboardNoExOnly;
    if(!current()||button.disabled)return;
    button.disabled=true;
    let result;
    try{result=await window.M3Tools.suggest(opts);}
    finally{button.disabled=false;}
    if(!result||!current())return;
    const pinned=opts.fixedSide==='left'?left:right;
    const fixed=s.members.find(p=>p.id===pinned);
    if(!fixed)return;
    const rows=result.choices;
    ui.openStandardModal({title:'为'+fixed.name+'推荐搭档',viewKey:'match-preview',body:`
      <section class="a5-match-options">
        <p>${rows.length?'按双向眼缘、契合度和关系进度排序，最多列出 5 位其他会员。选中只更换搭档。':'当前筛选下没有其他合适的成年会员。可以先登记新会员，或返回牵线板更改筛选。'}</p>
        ${rows.map((r,index)=>{
          const isLeft=opts.fixedSide==='left',other=isLeft?r.female:r.male;
          const scores=isLeft?[r.maleTotal,r.femaleTotal]:[r.femaleTotal,r.maleTotal];
          return `<button type="button" data-match-option="${index}">
            <span class="a5-option-face">${portrait({...other,look:{...other.look}},{mode:'avatar',decorative:true})}</span>
            <span><strong>${esc(other.name)} · ${esc(other.age)} 岁</strong><small>${esc(other.job)} · ${status(r)}</small>
            <small>${r.insightLevel==='fuzzy'?'眼缘有待了解':esc(fixed.name)+' '+scores[0]+' 分 · 对方 '+scores[1]+' 分'}</small></span>
            <b>选中</b></button>`;
        }).join('')}
      </section>`});
    const root=document.querySelector('#modalSheet .a5-match-options');
    root.onclick=event=>{
      const pick=event.target.closest('[data-match-option]');
      if(!pick||!root.isConnected||!current()){if(pick&&root.isConnected)ui.closeModal();return;}
      const response=e.selectMatchPreview(rows[Number(pick.dataset.matchOption)],opts);
      root.onclick=null;
      ui.closeModal();
      ui.renderAll();
      ui.toast(response.code==='storage'?'存档失败，已保留原来的组合。':response.msg,response.ok?'jade':'warn');
    };
  }
  function bind(pane,pair){
    for(const b of pane.querySelectorAll('[data-match-for]'))b.onclick=()=>suggest(b);
    pane.querySelector('[data-match-next]').onclick=()=>{
      const target=pane.querySelector(pair.canNormalMarry?'#btnNormalMarry':pair.canStartDating?'#btnStartDating':
        pair.canDate?'#dateSpotSelect':'.match-analysis');
      if(!target)return;
      if(target.matches('.match-analysis'))target.tabIndex=-1;
      target.focus({preventScroll:true});target.scrollIntoView({block:'center'});
    };
  }
  window.A5Match={briefing,bindBriefing,board,bind};
})();
