'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const choices=Object.freeze({
    boundaries:{label:'边界与期待',desc:'各说一件希望对方理解的事。双方完成后各加 3 点信任，不记亲密次数。'},
    reconcile:{label:'信任复谈',desc:'聊聊猜疑、外界传言或误会，把下一次怎样求证说清楚。信任各加 2，契合度加 3，不主动揭露任何私事。'},
    closeness:{label:'自愿亲密',desc:'双方本人确认后以淡出呈现，只记私密档案；不判定怀孕、不扣款。'},
    checkin:{label:'说说那天的感受',desc:'回想彼此舒服和不舒服的地方。完成后双方信任各 +2；夫妻满意度 +3，交往伴侣好感度 +3。'},
    space:{label:'给彼此两天空间',desc:'双方确认后，暂停这对伴侣的亲密邀约到第 3 天恢复。仍可谈心，不扣关系数值。'}
  });
  const outcomes=Object.freeze({done:'已完成',declined:'已谢绝',withdrawn:'已撤回',expired:'已过期',countered:'已改提谈心'});
  const followupKind=kind=>kind==='checkin'||kind==='space';
  const fail=msg=>({ok:false,msg});
  const score=(v,fallback=60)=>Number.isFinite(v)?Math.max(0,Math.min(100,v)):fallback;
  const personOk=p=>p?.age>=18&&N().playable(p);
  function view(){
    const e=E(),me=N().actor();
    if(!personOk(me)||!window.CountyChronicle.data(e.state).adults)return null;
    const match=p=>p&&[p.male,p.female].every(personOk)&&p.male.id!==p.female.id&&[p.male.id,p.female.id].includes(me.id);
    const married=(e.state.marriages||[]).find(p=>match(p)&&!e.isMarriageArchived(p));
    const pair=married||(e.state.dating||[]).find(match);
    if(!pair)return null;
    const [a,b]=[pair.male,pair.female], own=a.id===me.id?a:b, other=a.id===me.id?b:a, day=e.state.day;
    const member=id=>id===a.id||id===b.id;
    const prefs=pair.m34InvitePrefs||{},paused=p=>Object.hasOwn(prefs,p.id)&&prefs[p.id]===false;
    const row=pair.m34PartnerInvite;
    const valid=r=>Boolean(r&&Object.hasOwn(choices,r.kind)&&member(r.from)&&member(r.to)&&r.from!==r.to&&Number.isSafeInteger(r.day)&&r.day>0&&r.day<=day);
    const entry=valid(row)?row:null;
    const sourceDay=pair.m34LastIntimacyDay;
    const followupWindow=Number.isSafeInteger(sourceDay)&&sourceDay>0&&day>sourceDay&&day<=sourceDay+3&&pair.m317FollowupDone!==sourceDay;
    const baseDay=entry?.day??day;
    const deferred=entry?.deferredOn===baseDay||entry?.deferredOn===baseDay+1;
    const normalDeadline=deferred?entry.deferredOn+1:baseDay+1;
    const followupDeadline=followupKind(entry?.kind)&&Number.isSafeInteger(entry?.sourceDay)?entry.sourceDay+3:Infinity;
    const deadline=Math.min(normalDeadline,followupDeadline);
    const canDefer=Boolean(!deferred&&day<followupDeadline);
    const waiting=Boolean(entry?.status==='waiting'&&day<=deadline);
    const notYet=waiting&&deferred&&day<deadline;
    const snapshots=(Array.isArray(pair.m34InviteHistory)?pair.m34InviteHistory:[]).filter(r=>valid(r)&&Object.hasOwn(outcomes,r.status)).slice(0,5);
    const common=pair.forced||[a,b].some(p=>p.countyHouseholdPressure)?'有一方处于压力中，本次不能安排伴侣互动。':
      window.FamilyLife.related(e,a.id,b.id)?'亲缘关系不能安排此类邀约。':'';
    const talk=common||([a,b].some(p=>p.privateDailyTalkPreference===false||p.n2TalkPreference===false)?'有一方目前不愿谈心。':'');
    const spaceDays=Number.isSafeInteger(pair.m317SpaceUntil)?Math.max(0,pair.m317SpaceUntil-day):0;
    const intimacy=common||(spaceDays?'双方约定暂缓亲密邀约，第 '+pair.m317SpaceUntil+' 天恢复。':'')||([a,b].some(p=>paused(p)||p.privateDailyIntimacyPreference===false)||
      (married&&['male','female'].some(role=>pair.spouseIntimacyPrefs?.[role]==='no'))?'有一方暂停了亲密或明确不同意。':
      (pair.m34LastIntimacyDay===day||pair.spouseIntimacyLastAuto===day||
        (pair.privateDaily?.day===day&&pair.privateDaily.intimacyRecorded))?'今天已记录亲密，不再通过邀约重复记录。':'');
    const pairKey=JSON.stringify([a.id,b.id].sort());
    const hasBoundary=pair.m35BoundariesAgreement===pairKey||snapshots.some(r=>r.status==='done'&&r.kind==='boundaries');
    const crisis=married&&window.MarriageReconciliation?.pending(e,pair)?'先处理仍未结束的婚姻危机。':'';
    const reopen=talk||crisis||(score(a.trust)>65&&score(b.trust)>65&&!hasBoundary?'先完成一次边界谈心；信任偏低时也可直接发起复谈。':'');
    const followup=talk||crisis||(!followupWindow?'只有完成自愿亲密后的 3 天内可回访，且每次只能落实一项。':'');
    const staleFollowup=followupKind(entry?.kind)&&entry?.sourceDay!==sourceDay;
    return {e,own,other,pair,pairKey,hasBoundary,married:Boolean(married),day,entry,waiting,deferred,canDefer,deadline,notYet,paused:paused(own),
      sourceDay,followupWindow,staleFollowup,spaceDays,
      reasons:{boundaries:talk,reconcile:reopen,closeness:intimacy,checkin:followup,space:followup},history:snapshots};
  }
  function closeEntry(c,status){
    c.entry.status=status;
    if(c.hasBoundary||(status==='done'&&c.entry.kind==='boundaries'))c.pair.m35BoundariesAgreement=c.pairKey;
    c.pair.m34InviteHistory=[{...c.entry},...c.history].slice(0,5);
  }
  function act(action,kind){
    const c=view();
    if(!c)return fail('须开启成人剧情，并使用现任成年伴侣之一的本人身份。');
    const {pair,entry,day,own,other}=c;
    if(action==='pause'||action==='resume'){
      pair.m34InvitePrefs={...pair.m34InvitePrefs,[own.id]:action==='resume'};
      if(action==='pause'&&c.waiting&&entry.kind==='closeness')closeEntry(c,entry.from===own.id?'withdrawn':'declined');
      N().save();return {ok:true,msg:action==='pause'?'已暂停本人的自愿亲密邀约。未改变其他关系或数值。':'已恢复接收亲密邀约，仍须逐次以本人身份确认。'};
    }
    if(action==='send'){
      if(!Object.hasOwn(choices,kind))return fail('请选择一个有效的邀约主题。');
      if(c.waiting)return fail('已有待答复的邀约。');
      if(entry?.day===day)return fail('今天已经寄过，明天再发新邀约。');
      const block=c.reasons[kind];
      if(block)return fail(block);
      if(entry?.status==='waiting')closeEntry(c,'expired');
      pair.m34PartnerInvite={kind,from:own.id,to:other.id,day,status:'waiting',
        ...(followupKind(kind)?{sourceDay:c.sourceDay}:{})};
      const until=followupKind(kind)?Math.min(day+1,c.sourceDay+3):day+1;
      N().save();return {ok:true,msg:'已寄给现任伴侣，可在第 '+until+' 天结束前从个人来信答复。未扣费、未记次。'};
    }
    if(!c.waiting)return fail('这封邀约已处理或已过期。');
    if(action==='withdraw'){
      if(entry.from!==own.id)return fail('只有发起人能撤回。');
      closeEntry(c,'withdrawn');N().save();return {ok:true,msg:'已撤回，不扣费、不扣关系数值。'};
    }
    if(entry.to!==own.id)return fail('请切换到收件人。不能替对方答复。');
    if(action==='decline'){
      closeEntry(c,'declined');N().save();return {ok:true,msg:'已谢绝，不扣费、不扣关系数值。'};
    }
    if(c.notYet)return fail('已约定明天再答复；现在可以谢绝，不能提前确认。');
    if(action==='defer'){
      if(!c.canDefer)return fail('这封邀约已经延后过，或今天是最后答复日。');
      entry.deferredOn=day;
      N().save();return {ok:true,msg:'已改为明天再答复。暂缓不代表同意，不扣费、不记次。'};
    }
    if(action==='counter'){
      if(entry.kind!=='closeness')return fail('只能把亲密邀约改为另一项非亲密提议。');
      if(!['boundaries','reconcile'].includes(kind))return fail('请选择一种谈心主题。');
      if(c.reasons[kind])return fail(c.reasons[kind]);
      closeEntry(c,'countered');
      pair.m34PartnerInvite={kind,from:own.id,to:other.id,day,status:'waiting',counter:true};
      N().save();return {ok:true,msg:'原邀约已结束，已改提「'+choices[kind].label+'」。等待原发起人用本人身份答复；未扣费、未记次。'};
    }
    if(action!=='accept')return fail('无法识别此操作。');
    const block=c.reasons[entry.kind]||(c.staleFollowup?'这场回访已失效，未改变任何数值。':'');
    if(block)return fail(block);
    if(entry.kind==='closeness'){
      if(!window.PrivateHistory.record(c.e,pair))return fail('当前不能登记，未增加次数。');
      if(c.married)window.SpouseIntimacy.credit(c.e,pair);
      pair.m34LastIntimacyDay=day;
    }else if(followupKind(entry.kind)){
      pair.m317FollowupDone=entry.sourceDay;
      if(entry.kind==='checkin'){
        for(const p of [own,other])p.trust=score(score(p.trust)+2);
        const field=c.married?'satisfaction':'affection';
        pair[field]=score(score(pair[field])+3);
      }else pair.m317SpaceUntil=day+3;
    }else{
      const gain=entry.kind==='reconcile'?2:3;
      for(const p of [own,other])p.trust=score(score(p.trust)+gain);
      if(entry.kind==='reconcile')pair.compatibility=score(score(pair.compatibility)+3);
    }
    closeEntry(c,'done');N().save();
    if(entry.kind==='checkin')return {ok:true,msg:'「下次不舒服，我们就直接说。」两人把感受说开了，信任各最多 +2，'+(c.married?'满意度':'好感度')+'最多 +3。不记亲密次数。'};
    if(entry.kind==='space')return {ok:true,msg:'「过两天我们再约，晚上还是一起吃饭。」亲密邀约将于第 '+pair.m317SpaceUntil+' 天恢复，不影响谈心或关系数值。'};
    return {ok:true,msg:entry.kind==='boundaries'?'两人把各自的底线说清了：亲近之前先问，想安静时也可以直说。信任最多各 +3，不记亲密次数。':
      entry.kind==='reconcile'?'「下次听到传言，我先问你，不替你下结论。」两人重新约好了求证的方式。信任最多各 +2，契合度最多 +3，不记亲密次数。':
      '双方分别确认。亲密经历已记录'+(c.married?'，夫妻恩爱次数 +1':'')+'。未扣费、不判定怀孕、不计私密伴侣台账。'};
  }
  const unread=id=>{const c=view();return c?.own.id===id&&c.waiting&&!c.notYet&&c.entry.to===id?1:0;};
  function open(ui,feedback='',onBack){
    const c=view();
    if(!c)return ui.toast('开启成人剧情后，可由现任成年伴侣本人发起和答复。','warn');
    const {entry,waiting,reasons,own,other,history}=c,esc=ui.escapeAttr,sent=entry?.from===own.id;
    const blocked=entry&&(reasons[entry.kind]||(c.staleFollowup?'这场回访已失效。':''));
    const offer=([id,x])=>`<article class="county-plan"><h3>${x.label}</h3><p>${x.desc}</p>${reasons[id]?'<p>'+reasons[id]+'</p>':''}
      <button type="button" class="btn-subtle" data-m34-act="send" data-m34-kind="${id}" ${reasons[id]||entry?.day===c.day?'disabled':''}>寄出邀约</button></article>`;
    ui.openModal(`<section id="m34PartnerInvite" class="n2-street-panel">
      <header class="n2-street-top"><h2 class="section-heading">伴侣私密邀约</h2><div class="county-choices">${onBack?'<button type="button" class="btn-subtle" id="m317InviteBack">返回来信</button>':''}<button type="button" class="btn-subtle" id="m34InviteClose">关闭</button></div></header>
      <p class="item-desc">${esc(own.name)} ↔ ${esc(other.name)} · 仅当前伴侣双方可见</p>
      <p id="m34InviteFeedback" role="status" tabindex="-1">${esc(feedback)}</p>
      ${waiting?`<article class="county-plan"><h3>${choices[entry.kind].label} · ${sent?'已寄出':'待本人答复'}</h3><p>${entry.counter?'这是替代提议，原亲密邀约已结束。':''}${c.notYet?'明天再答复。':'第 '+c.deadline+' 天结束前答复。'}拒绝或撤回不扣关系数值。</p>
        <p>${choices[entry.kind].desc}</p>${blocked?'<p>'+blocked+'</p>':''}
        <div class="county-choices">${sent?'<button type="button" class="btn-subtle" data-m34-act="withdraw">撤回邀约</button>':
          `<button type="button" class="btn-primary" data-m34-act="accept" ${blocked||c.notYet?'disabled':''}>本人同意并完成</button><button type="button" class="btn-subtle" data-m34-act="decline">本人谢绝</button>
          ${c.canDefer?'<button type="button" class="btn-subtle" data-m34-act="defer">明天再答复</button>':''}
          ${entry.kind==='closeness'&&!c.notYet?`<button type="button" class="btn-subtle" data-m34-act="counter" data-m34-kind="boundaries" ${reasons.boundaries?'disabled':''}>改为聊边界</button>
          <button type="button" class="btn-subtle" data-m34-act="counter" data-m34-kind="reconcile" ${reasons.reconcile?'disabled':''}>改为信任复谈</button>`:''}`}</div></article>`:
        `${entry?.status==='waiting'?'<p>上一封邀约已到期，未发生互动。</p>':''}
        ${c.followupWindow?`<section aria-label="亲密后回访"><h3>亲密后回访 · 第 ${c.sourceDay+3} 天截止</h3><p class="item-desc">这次亲密经历可以落实一项回访。拒绝不扣分，回访不另记亲密次数。</p>
        ${Object.entries(choices).filter(([id])=>followupKind(id)).map(offer).join('')}</section>`:''}
        ${Object.entries(choices).filter(([id])=>!followupKind(id)).map(offer).join('')}
        ${entry?.day===c.day?'<p class="item-desc">同一对伴侣每天最多寄出一封，明天可以再约。</p>':''}`}
      <article class="county-plan"><h3>本人意愿</h3><p>只影响这对伴侣的「自愿亲密」邀约；不影响普通谈心。恢复接收也不代表同意下一次。</p>
        <button class="btn-subtle" type="button" data-m34-act="${c.paused?'resume':'pause'}">${c.paused?'恢复接收':'暂停亲密邀约'}</button></article>
      ${history.length?`<details class="county-plan"><summary>双方的最近邀约 · ${history.length} 条</summary><ul>${history.map(r=>`<li>第 ${r.day} 天 · ${choices[r.kind].label} · ${outcomes[r.status]}</li>`).join('')}</ul></details>`:''}
    </section>`,'n2-street-modal');
    const el=document.getElementById('m34PartnerInvite');
    el.querySelector('#m317InviteBack')?.addEventListener('click',onBack);
    el.querySelector('#m34InviteClose').onclick=()=>ui.closeModal();
    el.querySelectorAll('[data-m34-act]').forEach(b=>b.onclick=()=>{
      if(!el.isConnected||N().actor()?.id!==own.id)return;
      const res=act(b.dataset.m34Act,b.dataset.m34Kind);
      if(res.ok){ui.renderAll();open(ui,res.msg,onBack);document.querySelector('#m34InviteFeedback')?.focus({preventScroll:true});}
      else el.querySelector('#m34InviteFeedback').textContent=res.msg;
    });
  }
  window.M3PartnerInvites={open,view,act,unread};
})();
