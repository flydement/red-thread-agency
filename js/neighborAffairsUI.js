'use strict';

(function(){
  const ui=window.GameUI;
  const states={neighbor:'友邻往来',secret:'秘密关系 · 未曝光',exposed:'关系已公开',ended:'已结案'};
  const colors={neighbor:'jade',secret:'gold',exposed:'red'};
  const filters={all:'全部',neighbor:'往来中',secret:'未曝光',exposed:'已曝光',ended:'已结案'};
  const safe=value=>ui.escapeAttr(value==null?'':value);
  const number=(value,fallback=0)=>Number.isFinite(Number(value))?Math.max(0,Math.floor(Number(value))):fallback;
  const label=p=>`${p.name}（${p.gender==='M'?'男':p.gender==='F'?'女':'性别未登记'}）`;
  const knownPeople=people=>Array.isArray(people)?people.filter(p=>p?.id):[];
  const remembered=new WeakMap();
  const selection=eng=>{
    let byRole=remembered.get(eng.state);
    if(!byRole){byRole=new Map();remembered.set(eng.state,byRole);}
    const role=eng.state.n2?.actorId||'';
    let saved=byRole.get(role);
    if(!saved){saved={actor:role,target:'',search:'',filter:'all',feedback:null};byRole.set(role,saved);}
    return saved;
  };
  const inOtherFamily=(p,actor)=>{
    if(!p?.id||!actor?.id||p.id===actor.id)return false;
    if(p.familyId&&actor.familyId)return p.familyId!==actor.familyId;
    if(p.spouseId)return p.spouseId!==actor.id;
    return !(p.spouseName===actor.name&&actor.spouseName===p.name);
  };
  const threadAction=(thread,action,labelText,person,describe='')=>
    `<button type="button" class="btn-subtle btn-xs" data-neighbor-affair-act="${action}" data-neighbor-affair-id="${safe(thread.id)}"${person?` data-neighbor-affair-person="${safe(person.id)}"`:''}${describe?` aria-describedby="${safe(describe)}" disabled`:''}>${safe(labelText)}</button>`;

  function personTile(person,roster,options={}) {
    const linked=ui.resolveLinkedProfile(person.id); // Never grant private ownership from a ledger tile.
    const live=roster.get(person.id)?.[0];
    const canOpen=Boolean(live&&linked?.person?.id===person.id);
    const portrait=live?window.PortraitEngine.renderPortraitSVG(live,{mode:'avatar',decorative:true}):
      `<span aria-hidden="true">${safe(String(person.name||'档').slice(0,1))}</span>`;
    const role=person.married===false?'当前不在婚':person.spouseName?'配偶：'+person.spouseName:'配偶未登记';
    const body=`<span class="avatar-thumb">${portrait}</span><span class="relationship-identity"><strong>${safe(person.name)}</strong>${options.full?`<span class="item-desc">${safe(label(person))} · ${safe(role)}</span>`:''}</span>`;
    return canOpen?`<button type="button" class="relationship-person relationship-profile-link" data-neighbor-profile="${safe(person.id)}" aria-label="查看${safe(person.name)}的资料">${body}</button>`:
      `<span class="relationship-person">${body}</span>`;
  }

  function pairTiles(people,roster,options={}) {
    return `<div class="relationship-pair">${people.map((person,i)=>(i?'<span class="relationship-arrow" aria-hidden="true">×</span>':'')+
      personTile(person,roster,options)).join('')}</div>`;
  }

  function showProfile(id,profileBack,profileBackLabel='返回友邻台账') {
    const target=ui.resolveLinkedProfile(id);
    if(!target){ui.toast('这位友邻的人物档案目前无法打开。','warn');return false;}
    ui.openCharacterProfileModal(target.person,{...target.openOpts,profileBackLabel,onProfileBack:profileBack});
    return true;
  }

  // The shared dialog supports Escape/backdrop closing. Remove our transient label on
  // replacement and restore the invoking button when the dialog closes by either path.
  let clearDetail=null;
  function labelDetail(sheet,heading,restore) {
    clearDetail?.();
    const popup=document.getElementById('modalOverlay');
    const previous=popup.getAttribute('aria-labelledby');
    popup.setAttribute('aria-labelledby',heading.id);
    const clear=()=>{
      watcher.disconnect();
      if(popup.getAttribute('aria-labelledby')===heading.id){
        if(previous===null)popup.removeAttribute('aria-labelledby');else popup.setAttribute('aria-labelledby',previous);
      }
      if(clearDetail===clear)clearDetail=null;
    };
    const watcher=new MutationObserver(()=>{
      const closed=popup.classList.contains('is-hidden');
      if(closed||!sheet.contains(heading))clear();
      if(closed)restore();
    });
    watcher.observe(popup,{attributes:true,attributeFilter:['class']});
    watcher.observe(sheet,{childList:true});
    clearDetail=clear;
    heading.focus({preventScroll:true});
  }

  function activityPanels(eng,thread,people,opened){
    if(thread.status==='ended'||people.length!==2)return '';
    const [a,b]=people;
    const offers=thread.status==='neighbor'?(window.NeighborActivityCards?.list(eng,a.id,b.id)||[]):[];
    const deep=window.NeighborAffairs.deepOptions(eng,thread.id);
    const safeGate=window.NeighborAffairs.safeOptions(eng,thread.id);
    const roster=deep?window.FamilyLife.roster(eng):null;
    const endFee=window.NeighborAffairs.endCost;
    const disclosure=window.NeighborAffairs.voluntaryExposureOptions(eng,thread.id);
    const panel=(name,title,body)=>`<details class="neighbor-extra-panel" data-neighbor-extra="${name}" ${opened.includes(name)?'open':''}>
      <summary>${title}</summary><div class="neighbor-extra-body">${body}</div></details>`;
    const groups=[['免费卡片',offers.filter(o=>!o.cost)],['付费卡片',offers.filter(o=>o.cost>0)]].filter(([,list])=>list.length);
    return (groups.length?panel('cards','街坊活动卡',groups.map(([heading,list])=>`<h3>${heading}</h3><div class="neighbor-activity-grid">${list.map(o=>
      `<button type="button" class="btn-subtle neighbor-activity-card" data-neighbor-card="${safe(o.id)}" ${o.available?'':'disabled'}>
        <strong>${safe(o.label)}</strong><small>${o.cost?'¥'+number(o.cost).toLocaleString('zh-CN'):'免费'} · 好感 +${number(o.actualGain??o.gain)} · 间隔 ${number(o.cooldownDays)} 天</small>
        <span>${safe(o.description||'')}</span>${o.reason?`<small>${safe(o.reason)}</small>`:''}</button>`).join('')}</div>`).join('')):'')+
      (safeGate?panel('deep','深入交流',`<p class="item-desc"><strong>安全交流</strong>：日常往来只计次数。好感满 ${safeGate.minAffection} 即可，不触发怀孕。</p>
        ${safeGate.reason?`<p class="item-desc" id="neighborSafeReason">${safe(safeGate.reason)}</p>`:''}
        <div class="relationship-actions neighbor-casual-actions">
          <button type="button" class="btn-subtle" id="neighborOrdinaryConfirm">普通交流 · 日常闲聊</button>
          <button type="button" class="btn-subtle" id="neighborSafeConfirm" ${safeGate.reason?'disabled aria-describedby="neighborSafeReason"':''}>安全交流 · 只记次数</button>
        </div>
        <p class="item-desc">普通交流不要求最低好感，也不受受压状态限制。</p>
        ${deep?`<p class="item-desc">${deep.pregnancyReason?'深入交流仍须双方确认。怀孕选项当前不可用，只进行交流，不触发新孕期。':'深入交流须双方自行确认；怀孕选项另须两人都勾选，才进入 '+number(deep.pregnancyChance*100)+'% 的游戏判定；两人都不勾选也可以继续。'}</p>
        ${deep.reason?`<p class="item-desc" id="neighborDeepReason">${safe(deep.reason)}</p>`:''}
        <p class="item-desc">点人物头像，分别以两位当事人的身份选择；仅打开意愿选项不会记录同意。</p>
        ${window.M386ExperienceDetails?.activityMarkup(eng,people)||''}
        <div class="neighbor-consent-people" role="group" aria-label="选择当前操作身份">
          ${people.map((p,i)=>`<button type="button" class="btn-subtle neighbor-consent-person" data-neighbor-consent-person="${i}" aria-expanded="false"
            aria-controls="neighborConsentForm${i}" aria-label="以${safe(p.name)}的身份设置意愿">
            <span class="avatar-thumb">${window.PortraitEngine.renderPortraitSVG(roster.get(p.id)?.[0]||p,{mode:'avatar',decorative:true})}</span>
            <span><strong>${safe(p.name)}</strong><small data-neighbor-consent-state="${i}">尚未同意</small></span>
          </button>`).join('')}
        </div>
        ${deep.pregnancyReason?`<p class="item-desc" id="neighborPregnancyUnavailable"><strong>怀孕选项不可选：</strong>${safe(deep.pregnancyReason)}</p>`:''}
        ${people.map((p,i)=>`<fieldset id="neighborConsentForm${i}" data-neighbor-consent-form hidden>
          <legend>当前操作身份：${safe(p.name)}</legend>
          ${deep.pressureIds.includes(p.id)?`<label class="neighbor-opt"><input type="checkbox" data-neighbor-self-relief value="${safe(p.id)}">我选择本次自主减压 · ¥${number(deep.selfReliefCost).toLocaleString('zh-CN')}</label>
            <p class="item-desc">只有双方完成本次交流才扣费，不替另一位同意。</p>`:''}
          <label class="neighbor-opt"><input type="checkbox" data-neighbor-deep-consent value="${safe(p.id)}" data-allowed="${deep.hardReason?'no':'yes'}" ${deep.hardReason||deep.pressureIds.includes(p.id)?'disabled':''}>我同意本次交流</label>
          <label class="neighbor-opt"><input type="checkbox" data-neighbor-pregnancy-consent value="${safe(p.id)}" data-allowed="${deep.pregnancyReason?'no':'yes'}" ${deep.pregnancyReason?'aria-describedby="neighborPregnancyUnavailable"':''} ${deep.pregnancyReason||deep.pressureIds.includes(p.id)?'disabled':''}>我接受本次怀孕的可能</label>
        </fieldset>`).join('')}
        <p class="item-desc" id="neighborReliefCost" role="status"></p>
        <button type="button" class="btn-primary" id="neighborDeepConfirm" disabled>${deep.pregnancyReason?'确认深入交流（不触发怀孕）':'确认深入交流'}</button>`:(thread.status==='neighbor'?`<p class="item-desc">当前为普通友邻往来，仅提供普通交流与安全交流（只记次数）。好感满 ${safeGate.minAffection} 后点击上方「询问双方意愿」进入秘密关系，即可展开「本次活动分类」选择具体类型并进行深入交流。</p>`:'')}`):'')+
      (disclosure?.people.length?panel('reveal','自主曝光',`<p class="item-desc">以当事人的身份公开本人参与的关系。确认后不可撤回。${disclosure.originalMarriages?`仍有效的 ${number(disclosure.originalMarriages)} 户原婚姻会按曝光规则离婚。`:'没有仍有效的原婚姻需要处理。'} 不会影响之后建立的婚姻。</p>
        <label>由谁公开<select id="neighborRevealActor"><option value="">请选择当事人</option>${disclosure.people.map(p=>`<option value="${safe(p.id)}">${safe(p.name)}</option>`).join('')}</select></label>
        <label class="neighbor-opt"><input type="checkbox" id="neighborRevealAccept">我确认以选定当事人的身份公开这段关系</label>
        <button type="button" class="btn-danger-subtle" id="neighborRevealConfirm" disabled>确认自主曝光</button>`):'')+
      (typeof endFee==='number'&&['secret','exposed'].includes(thread.status)?panel('end','结束往来',`<p class="item-desc">任何一方都可以免费结束。也可以选择付费调解结案；两种方式都保留历史，不改变原家庭。</p>
        <label>以谁的身份结案<select id="neighborEndActor"><option value="">请选择本人身份</option>${people.map(p=>`<option value="${safe(p.id)}">${safe(p.name)}</option>`).join('')}</select></label>
        <div class="relationship-actions">
          <button type="button" class="btn-subtle" data-neighbor-end="free" disabled>免费结束</button>
          <button type="button" class="btn-subtle" data-neighbor-end="paid" disabled>调解结案 · ¥${number(endFee).toLocaleString('zh-CN')}</button>
        </div>
        ${eng.state.money<endFee?`<p class="item-desc">余额不足，仍可免费结束。</p>`:''}`):'');
  }

  function showRelationship(eng,threadId,restore,returnToId='',refreshList=()=>{},openBirth=false,opened=[],feedback='') {
    const api=window.NeighborAffairs,data=api.snapshot(eng);
    const allowed=()=>api.canViewLedgerThread(eng,threadId);
    const thread=data.enabled&&data.threads.find(row=>row.id===threadId);
    if(!thread){ui.toast('这段友邻关系已更新。','warn');restore();return;}
    const roster=window.FamilyLife.roster(eng),people=knownPeople(thread.people);
    const affection=Math.min(100,number(thread.affection)),threshold=number(data.threshold,70);
    const help=thread.status==='neighbor'?affection>=threshold?'已达到协商门槛，双方仍可拒绝。':'达到 '+threshold+' 好感后，才可询问双方意愿。':
      thread.status==='secret'?'仅友邻台账可见，尚未在婚后面板公开。'+(thread.kept?'已选择保密，仍可能被发现。':'仍可能被发现。'):
      thread.status==='exposed'?(thread.selfExposedBy?'当事人已自主公开这段友邻关系。':'双方的友邻关系已公开。'):thread.status==='ended'?'往来已结束，只保留历史记录。':'仅展示台账中的记录。';
    const history=Array.isArray(thread.history)?thread.history.filter(row=>typeof row?.text==='string'&&row.text.trim()).slice(0,5):[];
    const idx='Detail';
    clearDetail?.();
    ui.openModal(`
      <section id="neighborRelationshipDetail">
        <header class="n2-street-head m3137-neighbor-head"><div class="n2-street-top">
          <h2 class="section-heading" id="neighborRelationshipTitle" tabindex="-1">友邻关系详情</h2>
          <button type="button" class="btn-subtle" id="neighborRelationshipBack">返回友邻台账</button>
        </div></header><div class="n2-street-body m3137-neighbor-body">
        <p class="item-desc"><strong>${safe(states[thread.status]||'友邻记录')}</strong> · ${safe(help)}</p>
        ${pairTiles(people,roster,{full:true})}
        <div class="score-bars-grid">${ui.renderBarRow('好感度',affection,100,colors[thread.status]||'jade')}</div>
        <div class="m3137-neighbor-stats">
          ${thread.status!=='ended'||thread.safeCount?`<p class="item-desc" id="neighborSafeCount">安全交流：<b>${number(thread.safeCount)}</b> 次</p>`:''}
          ${thread.status!=='ended'||thread.ordinaryCount?`<p class="item-desc" id="neighborOrdinaryCount">普通交流：<b>${number(thread.ordinaryCount)}</b> 次</p>`:''}
        </div>
        <details class="neighbor-extra-panel m3137-neighbor-history" id="neighborHistoryFold"${opened.includes('history')?' open':''}>
          <summary>最近记录${history.length?` <small>${history.length} 条</small>`:''}</summary>
          <div class="neighbor-extra-body">${history.length?
            `<ol class="relationship-notes item-desc" id="neighborRelationshipHistory">${history.map(row=>`<li>${Number.isInteger(row.day)&&row.day>=0?'第 '+row.day+' 天 · ':''}${safe(row.text)}</li>`).join('')}</ol>`:
            `<p class="item-desc">${safe(thread.note||'暂时没有新的来往记录。')}</p>`}</div></details>
        <div class="m3137-neighbor-controls" aria-label="友邻操作">
          ${thread.status==='ended'?birthPanel(eng,thread,idx,openBirth):`
            <div class="m3137-neighbor-actions">${actionsContent(thread,threshold,idx)}</div>
            ${birthPanel(eng,thread,idx,openBirth)}${activityPanels(eng,thread,people,opened)}`}
        </div>
        <p class="item-desc" role="status" id="neighborActivityFeedback" tabindex="-1" ${feedback?'':'hidden'}>${safe(feedback)}</p>
      </div></section>`,'n2-street-modal m3137-neighbor-modal',{viewKey:'neighbor-detail:'+threadId});
    const sheet=document.getElementById('modalSheet');
    const heading=sheet.querySelector('#neighborRelationshipTitle');
    labelDetail(sheet,heading,restore);
    sheet.querySelector('#neighborRelationshipBack').addEventListener('click',()=>ui.closeModal());
    const activePanels=()=>[
      ...[...sheet.querySelectorAll('details[data-neighbor-extra][open]')].map(d=>d.dataset.neighborExtra),
      ...(sheet.querySelector('#neighborHistoryFold')?.open?['history']:[])
    ];
    const birthOpen=()=>Boolean(sheet.querySelector('details[data-neighbor-affair-birth]')?.open);
    sheet.querySelectorAll('[data-neighbor-profile]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        const id=btn.dataset.neighborProfile;
        const openNow=activePanels(),birthNow=birthOpen();
        showProfile(id,()=>showRelationship(eng,threadId,restore,id,refreshList,birthNow,openNow,feedback),'返回友邻关系');
      });
    });
    sheet.querySelectorAll('[data-neighbor-affair-act]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        btn.disabled=true;
        const showBirth=Boolean(btn.closest('[data-neighbor-affair-birth]'));
        if(!allowed()){ui.closeModal();return;}
        const result=performAction(eng,btn.dataset);
        const S=selection(eng);
        S.feedback=result?.msg||'操作未完成，请检查双方目前的关系状态。';
        ui.toast(S.feedback,result?.ok?'jade':'warn');
        refreshList();
        showRelationship(eng,threadId,restore,'',refreshList,showBirth||birthOpen(),activePanels());
      });
    });
    const performExtra=(action)=>{
      if(!allowed()){ui.closeModal();return;}
      const openNow=activePanels(),birthNow=birthOpen();
      const result=action();
      const msg=result?.msg||'操作未完成，请检查当前关系。';
      selection(eng).feedback=msg;
      refreshList();
      showRelationship(eng,threadId,restore,'',refreshList,birthNow,openNow,msg);
      sheet.querySelector('#neighborActivityFeedback')?.focus({preventScroll:true});
    };
    sheet.querySelectorAll('[data-neighbor-card]').forEach(btn=>btn.addEventListener('click',()=>performExtra(()=>
      window.NeighborActivityCards.act(eng,people[0].id,people[1].id,btn.dataset.neighborCard))));
    const deepConfirm=sheet.querySelector('#neighborDeepConfirm');
    const safeConfirm=sheet.querySelector('#neighborSafeConfirm');
    const consents=[...sheet.querySelectorAll('[data-neighbor-deep-consent]')];
    const pregnancy=[...sheet.querySelectorAll('[data-neighbor-pregnancy-consent]')];
    const relief=[...sheet.querySelectorAll('[data-neighbor-self-relief]')];
    const picked=options=>options.filter(input=>input.checked&&!input.disabled).map(input=>input.value);
    const consentPeople=[...sheet.querySelectorAll('[data-neighbor-consent-person]')];
    const consentForms=[...sheet.querySelectorAll('[data-neighbor-consent-form]')];
    consentPeople.forEach((btn,i)=>btn.addEventListener('click',()=>{
      const expanding=btn.getAttribute('aria-expanded')!=='true';
      consentPeople.forEach((tile,j)=>tile.setAttribute('aria-expanded',String(expanding&&i===j)));
      consentForms.forEach((form,j)=>{form.hidden=!expanding||i!==j;});
      if(expanding&&!consents[i].disabled)consents[i].focus({preventScroll:true});
    }));
    for(const input of [...consents,...pregnancy,...relief])input.addEventListener('change',()=>{
      const selfReliefIds=picked(relief);
      for(const flag of [...consents,...pregnancy]){
        const needsRelief=relief.some(choice=>choice.value===flag.value);
        flag.disabled=flag.dataset.allowed!=='yes'||needsRelief&&!selfReliefIds.includes(flag.value);
        if(flag.disabled)flag.checked=false;
      }
      const count=picked(pregnancy).length;
      const cost=selfReliefIds.length*(window.NeighborAffairs.deepOptions(eng,threadId)?.selfReliefCost||0);
      const funds=cost===0||eng.state.money>=cost;
      const hint=sheet.querySelector('#neighborReliefCost');
      if(hint)hint.textContent=cost?`本次减压费用 ¥${cost.toLocaleString('zh-CN')}${funds?'，完成时扣除。':'，游戏余额不足。'}`:'';
      deepConfirm.disabled=picked(consents).length!==2||count===1||!funds;
      consentPeople.forEach((tile,i)=>{
        const state=tile.querySelector('[data-neighbor-consent-state]');
        state.textContent=consents[i].checked?(pregnancy[i].checked?'已同意交流与怀孕判定':'已同意交流'):'尚未同意';
      });
    });
    safeConfirm?.addEventListener('click',()=>performExtra(()=>window.NeighborAffairs.safeInteract(eng,threadId)));
    sheet.querySelector('#neighborOrdinaryConfirm')?.addEventListener('click',()=>performExtra(()=>window.NeighborAffairs.ordinaryInteract(eng,threadId)));
    window.M386ExperienceDetails?.bindActivity(sheet,()=>{
      for(const box of [...consents,...pregnancy])box.checked=false;
      consents[0]?.dispatchEvent(new Event('change',{bubbles:true}));
    });
    deepConfirm?.addEventListener('click',()=>performExtra(()=>{
      const pregnancyConsentIds=picked(pregnancy);
      return window.M386ExperienceDetails.withActivity(eng,people,sheet,()=>window.NeighborAffairs.deepInteract(eng,threadId,
        {consentIds:picked(consents),selfReliefIds:picked(relief),...(pregnancyConsentIds.length?{pregnancyConsentIds}:{})}));
    }));
    const revealActor=sheet.querySelector('#neighborRevealActor'),revealAccept=sheet.querySelector('#neighborRevealAccept');
    const revealConfirm=sheet.querySelector('#neighborRevealConfirm');
    const syncReveal=()=>{if(revealConfirm)revealConfirm.disabled=!revealActor.value||!revealAccept.checked;};
    revealActor?.addEventListener('change',()=>{revealAccept.checked=false;syncReveal();});
    revealAccept?.addEventListener('change',syncReveal);
    revealConfirm?.addEventListener('click',()=>performExtra(()=>window.NeighborAffairs.voluntaryExpose(eng,threadId,
      revealActor.value,{confirmed:revealAccept.checked})));
    const endActor=sheet.querySelector('#neighborEndActor');
    const endings=[...sheet.querySelectorAll('[data-neighbor-end]')];
    endActor?.addEventListener('change',()=>endings.forEach(btn=>{
      btn.disabled=!endActor.value||btn.dataset.neighborEnd==='paid'&&eng.state.money<window.NeighborAffairs.endCost;
    }));
    endings.forEach(btn=>btn.addEventListener('click',()=>performExtra(()=>window.NeighborAffairs.end(eng,threadId,endActor.value,
      {paid:btn.dataset.neighborEnd==='paid'}))));
    if(returnToId)[...sheet.querySelectorAll('[data-neighbor-profile]')].find(btn=>btn.dataset.neighborProfile===returnToId)?.focus({preventScroll:true});
  }

  function birthPanel(eng,thread,index,open=false) {
    if(thread.status==='neighbor')return '';
    const birth=window.NeighborAffairs.birthOptions(eng,thread.id);
    if(!birth)return '';
    const {mother,father,voluntaryReason,paidReason,active,latest}=birth;
    const freeId='neighborBirthFreeWhy'+index,paidId='neighborBirthPaidWhy'+index;
    const hint=active?'<p class="item-desc">已经登记，不能重复登记。</p>':'<p class="item-desc">自愿方案须双方同意；付费方案独立记录，不改变双方关系意愿。</p>';
    const activeLine=active?(active.status==='born'||active.status==='completed'?'子女已出生':active.status==='canceled'?'原计划已结束':
      `${mother?.name||active.motherName||'登记当事人'} · 怀孕中 · 距预产期 ${number(active.remaining)} 天`):'';
    const priorBirth=latest?.status==='born'&&latest.child?.nickname?'已出生：'+latest.child.nickname:'';
    if(thread.status==='ended')return activeLine||priorBirth?`<p class="county-plan">子女档案 · ${safe(activeLine||priorBirth)}（关系已结案，原记录保留）</p>`:'';

    return `<details class="neighbor-extra-panel neighbor-affair-birth" data-neighbor-affair-birth="${safe(thread.id)}"${open?' open':''}>
      <summary><strong>子女计划</strong>${activeLine||priorBirth?` <span class="county-tag">${safe(activeLine||priorBirth)}</span>`:''}</summary>
      <div class="neighbor-extra-body">
      ${mother&&father?`<p class="item-desc">母亲：${safe(mother.name)} · 父亲：${safe(father.name)}</p>`:''}
      ${hint}
      ${voluntaryReason?`<p class="item-desc" id="${freeId}">免费登记：${safe(voluntaryReason)}</p>`:''}
      ${paidReason?`<p class="item-desc" id="${paidId}">付费登记：${safe(paidReason)}</p>`:''}
      ${mother&&father&&!active?`<div class="relationship-actions neighbor-birth-options">
        ${threadAction(thread,'birth',`${mother.name} 提出免费计划`,mother,voluntaryReason?freeId:'')}
        ${threadAction(thread,'birth',`${father.name} 提出免费请求`,father,voluntaryReason?freeId:'')}
        ${threadAction(thread,'birth-paid',`${mother.name} 提出付费计划 · ¥${number(birth.cost).toLocaleString()}`,mother,paidReason?paidId:'')}
        ${threadAction(thread,'birth-paid',`${father.name} 提出付费请求 · ¥${number(birth.cost).toLocaleString()}`,father,paidReason?paidId:'')}
      </div>`:''}
    </div>
    </details>`;
  }

  function performAction(eng,{neighborAffairAct:act,neighborAffairId:id,neighborAffairPerson:person}) {
    const api=window.NeighborAffairs;
    if(act==='start')return api.start(eng,id);
    if(act==='keep')return api.keepSecret(eng,id);
    if(act==='divorce')return api.askDivorce(eng,id,person);
    return api.planBirth(eng,id,person,{paid:act==='birth-paid'});
  }

  function actionsContent(thread,threshold,index) {
    if(thread.status==='ended')return '';
    const touched=thread.status==='neighbor',affection=Math.min(100,number(thread.affection));
    const startWhy='neighborStartWhy'+index;
    const married=knownPeople(thread.people).filter(p=>p.originalMarried??p.married!==false);
    if(touched)return affection>=threshold?
      `${thread.startReason?`<p class="item-desc" id="${startWhy}">${safe(thread.startReason)}</p>`:''}
      <div class="relationship-actions">${threadAction(thread,'start','询问是否发展秘密关系',null,thread.startReason?startWhy:'')}</div>`:'';
    const reasons=married.map((person,i)=>person.divorceReason?`<p class="item-desc" id="neighborDivorceWhy${index}-${i}">${safe(person.divorceReason)}</p>`:'').join('');
    const actions=`${thread.status==='secret'&&!thread.kept?threadAction(thread,'keep','继续保密'):''}${married.map((person,i)=>
      threadAction(thread,'divorce',`劝 ${person.name} 离婚`,person,person.divorceReason?`neighborDivorceWhy${index}-${i}`:'')).join('')}`;
    return reasons+` ${actions?`<div class="relationship-actions">${actions}</div>`:''}`;
  }

  function card(eng,thread,threshold,index,roster) {
    const people=knownPeople(thread.people),affection=Math.min(100,number(thread.affection));
    return `<article class="dating-card relationship-controls" data-neighbor-affair-thread="${safe(thread.id)}" aria-label="${safe(people.map(p=>p.name).join('与')+'的友邻关系')}">
      <div class="relationship-roster-row">
        <strong class="item-desc">${safe(states[thread.status]||'友邻记录')}</strong>
        <div class="a5-na-card-btns">
          ${thread.status!=='ended'?`<button type="button" class="btn-subtle btn-xs" data-neighbor-quick-deep="${safe(thread.id)}" aria-label="与${safe(people.map(p=>p.name).join('和'))}深入交流">深入交流</button>`:''}
          <button type="button" class="btn-subtle btn-xs" data-neighbor-relationship="${safe(thread.id)}" aria-label="查看${safe(people.map(p=>p.name).join('与'))}的友邻关系">查看关系</button>
        </div>
      </div>
      ${pairTiles(people,roster)}
      <div class="score-bars-grid">${ui.renderBarRow('好感度',affection,100,colors[thread.status]||'jade')}</div>
      ${thread.status==='neighbor'&&affection<threshold?`<p class="item-desc">距离可协商还差 ${threshold-affection} 好感。</p>`:''}
      ${actionsContent(thread,threshold,index)}
      ${birthPanel(eng,thread,index)}
    </article>`;
  }

  ui.renderNeighborAffairs=function(pane,tabs,data){
    const eng=window.GameEngine,api=window.NeighborAffairs,S=selection(eng);
    const people=knownPeople(data?.people),threads=Array.isArray(data?.threads)?data.threads.filter(t=>t?.id):[];
    const threshold=number(data?.threshold,70),roster=data?.enabled?window.FamilyLife.roster(eng):new Map();
    const lockedActor=data?.ledgerActorId||'';
    if(lockedActor)S.actor=lockedActor;
    const active=people.find(p=>p.id===S.actor);
    if(!active){S.actor=lockedActor;S.target='';}
    const currentFilter=Object.hasOwn(filters,S.filter)?S.filter:'all';
    const currentThreads=threads.filter(t=>t.status!=='ended');
    const counts=threads.reduce((result,t)=>{if(Object.hasOwn(filters,t.status)&&t.status!=='all')result[t.status]=(result[t.status]||0)+1;return result;},{all:currentThreads.length});
    const readyThreshold=currentThreads.filter(t=>t.status==='neighbor'&&number(t.affection)>=threshold).length;
    const secretOrExposed=(counts.secret||0)+(counts.exposed||0);
    const canArrange=people.some(p=>(!lockedActor||p.id===lockedActor)&&people.some(other=>inOtherFamily(other,p)));
    const visible=currentFilter==='all'?currentThreads:threads.filter(t=>t.status===currentFilter);
    pane.innerHTML=tabs+`<section id="neighborAffairDesk">
      <div class="ledger-neighbor-head"><h2 class="section-heading">友邻 <span class="relationship-tab-count" id="neighborAffairThreadCount">${visible.length}</span></h2>
        ${data?.enabled&&canArrange?`<button type="button" class="btn-subtle btn-xs ledger-mobile-shortcut" id="neighborAffairArrangeJump" aria-controls="neighborAffairCompose">安排往来 ↓</button>`:''}</div>
      ${data?.enabled?`<p class="item-desc">${lockedActor?'这里仅显示本人参与的友邻来往。':'在不同家庭的已婚成年人之间安排来往。'}好感度达到 ${threshold} 可单独询问双方意愿；秘密关系可能被发现。</p>
      <div class="a5-ledger-kpis" aria-label="友邻往来概览">
        <button type="button" data-neighbor-filter="all"><span>未结案</span><strong>${currentThreads.length} 段</strong></button>
        <button type="button" data-neighbor-filter="neighbor" class="${readyThreshold?'is-hi':''}"><span>已达门槛</span><strong>${readyThreshold} 段</strong></button>
        <button type="button" data-neighbor-filter="secret"><span>秘密/已曝光</span><strong>${secretOrExposed} 段</strong></button>
      </div>
      <div class="relationship-actions neighbor-affair-filters" role="group" aria-label="按友邻状态筛选" style="display:grid;grid-template-columns:repeat(${Object.keys(filters).length},minmax(0,1fr));gap:4px">
        ${Object.entries(filters).map(([key,title])=>`<button type="button" class="${key===currentFilter?'btn-primary':'btn-subtle'} btn-xs"
          data-neighbor-filter="${key}" aria-pressed="${key===currentFilter}" style="min-width:0;min-height:38px;padding-inline:2px;white-space:normal;overflow-wrap:anywhere">${title} ${counts[key]||0}</button>`).join('')}
      </div>
      <p class="county-plan" id="neighborAffairFeedback" role="status" tabindex="-1" ${S.feedback?'':'hidden'}>${safe(S.feedback)}</p>
      <div id="neighborAffairResults">${visible.length?visible.map((thread,index)=>card(eng,thread,threshold,index,roster)).join(''):
        `<p class="item-desc">${currentFilter==='all'?'暂无未结案的友邻往来。':'此状态暂无友邻记录。'}</p>`}</div>
      ${canArrange?`<section class="relationship-controls" id="neighborAffairCompose">
        <h3>安排友邻来往</h3>
        <div class="relationship-filters">
          <label for="neighborAffairActor">由谁发起<select id="neighborAffairActor"${lockedActor?' disabled':''}>${lockedActor?'':'<option value="">请选择已婚人物</option>'}${people.filter(p=>!lockedActor||p.id===lockedActor).map(p=>`<option value="${safe(p.id)}" ${p.id===S.actor?'selected':''}>${safe(label(p))} · 配偶：${safe(p.spouseName||'未登记')}</option>`).join('')}</select></label>
          <label for="neighborAffairSearch">筛选对方<input id="neighborAffairSearch" type="search" maxlength="40" placeholder="姓名或配偶姓名" value="${safe(S.search)}"></label>
          <label for="neighborAffairTarget" style="grid-column:1 / -1;">与谁来往<select id="neighborAffairTarget"></select></label>
        </div>
        <div class="county-choices"><button type="button" class="btn-subtle" id="neighborAutoMatch">自动匹配</button></div>
        <p class="item-desc" id="neighborAutoFeedback" role="status"></p>
        <div id="neighborAffairPairPreview" class="county-plan" hidden></div>
        <div class="relationship-actions neighbor-compose-actions">
          <button type="button" class="btn-subtle" data-neighbor-affair-interact="chat">在街坊聊天</button>
          <button type="button" class="btn-subtle" data-neighbor-affair-interact="help">顺手帮忙</button>
          <button type="button" class="btn-subtle" data-neighbor-affair-interact="tea" aria-describedby="neighborAffairTeaNote">茶馆谈心 · ¥80</button>
          <button type="button" class="btn-subtle" id="neighborDeepJump" aria-describedby="neighborDeepJumpHint" disabled>深入交流</button>
        </div>
        <p class="item-desc" id="neighborAffairTeaNote" role="status"></p>
        <p class="item-desc" id="neighborDeepJumpHint"></p>
      </section>`:`<p class="item-desc">${lockedActor?'本人当前没有符合条件的友邻对象。':'至少需要两个不同家庭的已婚成年人，才可安排来往。'}</p>`}`:
        '<p class="item-desc">请先在县城来信开启成年关系剧情。</p><button type="button" class="btn-subtle" id="neighborAffairGoInbox">去县城来信</button>'}
    </section>`;

    pane.querySelectorAll('[data-msub]').forEach(btn=>btn.addEventListener('click',()=>{
      S.feedback=null;
      this.manageSubTab=btn.dataset.msub;
      this.renderManage();
    }));
    pane.querySelector('#neighborAffairGoInbox')?.addEventListener('click',()=>this.showCountyTab('inbox'));
    if(!data?.enabled)return;
    const desk=pane.querySelector('#neighborAffairDesk'),actor=desk.querySelector('#neighborAffairActor');
    const target=desk.querySelector('#neighborAffairTarget'),search=desk.querySelector('#neighborAffairSearch');
    desk.querySelector('#neighborAffairArrangeJump')?.addEventListener('click',()=>{
      desk.querySelector('#neighborAffairCompose')?.scrollIntoView({block:'start'});
      actor?.focus({preventScroll:true});
    });
    const interactButtons=[...desk.querySelectorAll('[data-neighbor-affair-interact]')];
    const refreshList=()=>this.renderAll();
    const deepJump=desk.querySelector('#neighborDeepJump'),deepHint=desk.querySelector('#neighborDeepJumpHint');
    const selectedThread=()=>S.actor&&S.target?threads.findLast(t=>t.status!=='ended'&&
      t.people?.some(p=>p.id===S.actor)&&t.people.some(p=>p.id===S.target)):null;
    deepJump?.addEventListener('click',()=>{
      const selected=selectedThread();
      if(!selected)return;
      const restore=()=>pane.querySelector('#neighborDeepJump:not(:disabled)')?.focus({preventScroll:true});
      showRelationship(eng,selected.id,restore,'',refreshList,false,['deep']);
    });

    desk.querySelectorAll('[data-neighbor-filter]').forEach(button=>button.addEventListener('click',()=>{
      const next=button.dataset.neighborFilter,chip=button.hasAttribute('aria-pressed');
      if(S.filter===next)return;
      S.filter=next;
      this.renderManage();
      // The KPI strip and the filter chips share data-neighbor-filter; return focus to the same kind of control.
      pane.querySelector('[data-neighbor-filter="'+next+'"]'+(chip?'[aria-pressed]':':not([aria-pressed])'))?.focus({preventScroll:true});
    }));
    const paint=()=>{
      const picked=people.find(p=>p.id===S.actor),needle=S.search.trim().toLocaleLowerCase();
      const choices=picked?people.filter(p=>inOtherFamily(p,picked)&&
        (!needle||[p.name,p.spouseName].some(v=>String(v||'').toLocaleLowerCase().includes(needle)))):[];
      if(target){
        target.replaceChildren(new Option(picked?'请选择其他家庭的人物':'请先选择发起方',''),...choices.map(p=>new Option(
          `${label(p)} · 配偶：${p.spouseName||'未登记'}`,p.id)));
        if(choices.some(p=>p.id===S.target))target.value=S.target;else S.target='';
        target.disabled=!choices.length;
      }
      const canInteract=Boolean(S.actor&&S.target),canPay=eng.state.money>=80;
      const targetPerson=choices.find(p=>p.id===S.target);
      const pair=desk.querySelector('#neighborAffairPairPreview');
      if(pair){
        pair.hidden=!(picked&&targetPerson);
        pair.innerHTML=picked&&targetPerson?pairTiles([picked,targetPerson],roster,{full:true}):'';
      }
      for(const button of interactButtons)button.disabled=!canInteract||button.dataset.neighborAffairInteract==='tea'&&!canPay;
      const thread=selectedThread();
      if(deepJump)deepJump.disabled=!thread;
      if(deepHint){
        deepHint.hidden=Boolean(thread)||!canInteract;
        deepHint.textContent=thread?'':'先通过闲聊或帮忙建立往来，再进入交流面板。';
      }
      const teaNote=desk.querySelector('#neighborAffairTeaNote');
      if(teaNote)teaNote.textContent=!picked?'先选择发起方，再选其他家庭的人物。':
        !choices.length?'没有符合筛选条件的其他家庭人物。':
        !canPay?'现金不足 ¥80；仍可聊天或帮忙。':'茶馆谈心比免费往来更快增加好感度。';
    };
    desk.querySelector('#neighborAutoMatch')?.addEventListener('click',()=>{
      const needle=S.search.trim().toLocaleLowerCase();
      const matching=people.filter(p=>!needle||[p.name,p.spouseName].some(v=>String(v||'').toLocaleLowerCase().includes(needle)));
      const result=api.recommend(eng,S.actor,matching.map(p=>p.id));
      const status=desk.querySelector('#neighborAutoFeedback');
      if(!result){status.textContent='当前没有合适的候选，请换一位发起人或调整筛选。';return;}
      S.actor=actor.value=result.actor;S.target=result.target;
      paint();
      status.textContent='已选好两位不同家庭的成年人。可先查看，再手动开始往来。';
    });
    if(!lockedActor)actor?.addEventListener('change',()=>{S.actor=actor.value;S.target='';paint();});
    target?.addEventListener('change',()=>{S.target=target.value;paint();});
    search?.addEventListener('input',()=>{S.search=search.value;paint();});
    paint();
    desk.addEventListener('click',event=>{
      const button=event.target.closest('[data-neighbor-profile],[data-neighbor-relationship],[data-neighbor-quick-deep]');
      if(!button||!desk.contains(button))return;
      const restore=()=>{if(button.isConnected)button.focus({preventScroll:true});};
      if(button.dataset.neighborRelationship||button.dataset.neighborQuickDeep){
        const isDeep=Boolean(button.dataset.neighborQuickDeep);
        const id=button.dataset.neighborQuickDeep||button.dataset.neighborRelationship;
        const restoreAfterDetail=()=>{
          const opener=[...pane.querySelectorAll(isDeep?'[data-neighbor-quick-deep]':'[data-neighbor-relationship]')].find(el=>(isDeep?el.dataset.neighborQuickDeep:el.dataset.neighborRelationship)===id);
          (opener||pane.querySelector('[data-neighbor-filter][aria-pressed="true"]'))?.focus({preventScroll:true});
        };
        showRelationship(eng,id,restoreAfterDetail,'',refreshList,false,isDeep?['deep']:[]);
      }else{
        const id=button.dataset.neighborProfile;
        showProfile(id,()=>{ui.closeModal();restore();});
      }
    });

    const handle=(button,perform)=>{
      button.disabled=true;
      const details=button.closest('details'),id=details?.dataset.neighborAffairBirth;
      if((eng.state.n2?.actorId||'')!==lockedActor)return;
      const idFromButton=button.dataset.neighborAffairId;
      if(idFromButton&&!api.canViewLedgerThread(eng,idFromButton))return;
      const result=perform();
      S.feedback=result?.msg||'操作未完成，请检查双方目前的关系状态。';
      this.toast(S.feedback,result?.ok?'jade':'warn');
      this.renderAll();
      if(id)pane.querySelectorAll('details[data-neighbor-affair-birth]').forEach(d=>{
        if(d.dataset.neighborAffairBirth===id)d.open=true;
      });
      pane.querySelector('#neighborAffairFeedback')?.focus();
    };
    interactButtons.forEach(button=>button.addEventListener('click',()=>handle(button,()=>
      api.interact(eng,S.actor,S.target,button.dataset.neighborAffairInteract))));
    desk.querySelectorAll('[data-neighbor-affair-act]').forEach(button=>button.addEventListener('click',()=>handle(button,()=>performAction(eng,button.dataset))));
  };
})();
