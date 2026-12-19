'use strict';
(()=>{
  const E=()=>window.GameEngine,N=()=>window.N2;
  const choices=Object.freeze({
    boundaries:{label:'边界与期待',desc:'各说一件希望对方理解的事。双方完成后各加 3 点信任，不记亲密次数。'},
    closeness:{label:'自愿亲密',desc:'双方本人确认后以淡出呈现，只记私密档案；不判定怀孕、不扣款。'}
  });
  const outcomes=Object.freeze({done:'已完成',declined:'已谢绝',withdrawn:'已撤回',expired:'已过期'});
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
    const waiting=Boolean(entry?.status==='waiting'&&day<=entry.day+1);
    const common=pair.forced||[a,b].some(p=>p.countyHouseholdPressure)?'有一方处于压力中，本次不能安排伴侣互动。':
      window.FamilyLife.related(e,a.id,b.id)?'亲缘关系不能安排此类邀约。':'';
    const talk=common||([a,b].some(p=>p.privateDailyTalkPreference===false||p.n2TalkPreference===false)?'有一方目前不愿谈心。':'');
    const intimacy=common||([a,b].some(p=>paused(p)||p.privateDailyIntimacyPreference===false)||
      (married&&['male','female'].some(role=>pair.spouseIntimacyPrefs?.[role]==='no'))?'有一方暂停了亲密或明确不同意。':
      (pair.m34LastIntimacyDay===day||pair.spouseIntimacyLastAuto===day||
        (pair.privateDaily?.day===day&&pair.privateDaily.intimacyRecorded))?'今天已记录亲密，不再通过邀约重复记录。':'');
    return {e,own,other,pair,married:Boolean(married),day,entry,waiting,paused:paused(own),reasons:{boundaries:talk,closeness:intimacy},
      history:(Array.isArray(pair.m34InviteHistory)?pair.m34InviteHistory:[]).filter(r=>valid(r)&&Object.hasOwn(outcomes,r.status)).slice(0,5)};
  }
  function closeEntry(c,status){
    c.entry.status=status;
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
      pair.m34PartnerInvite={kind,from:own.id,to:other.id,day,status:'waiting'};
      N().save();return {ok:true,msg:'已寄给现任伴侣，明天结束前可在个人来信答复。未扣费、未记次。'};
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
    if(action!=='accept')return fail('无法识别此操作。');
    const block=c.reasons[entry.kind];
    if(block)return fail(block);
    if(entry.kind==='closeness'){
      if(!window.PrivateHistory.record(c.e,pair))return fail('当前不能登记，未增加次数。');
      if(c.married)window.SpouseIntimacy.credit(c.e,pair);
      pair.m34LastIntimacyDay=day;
    }else{
      for(const p of [own,other])p.trust=score(score(p.trust)+3);
    }
    closeEntry(c,'done');N().save();
    return {ok:true,msg:entry.kind==='boundaries'?'双方都说完各自的期待。信任各 +3，不记亲密次数。':
      '双方分别确认。亲密经历已记录'+(c.married?'，夫妻恩爱次数 +1':'')+'。未扣费、不判定怀孕、不计私密伴侣台账。'};
  }
  const unread=id=>{const c=view();return c?.own.id===id&&c.waiting&&c.entry.to===id?1:0;};
  function open(ui,feedback=''){
    const c=view();
    if(!c)return ui.toast('开启成人剧情后，可由现任成年伴侣本人发起和答复。','warn');
    const {entry,waiting,reasons,own,other,history}=c,esc=ui.escapeAttr,sent=entry?.from===own.id;
    ui.openModal(`<section id="m34PartnerInvite" class="n2-street-panel">
      <header class="n2-street-top"><h2 class="section-heading">伴侣私密邀约</h2><button type="button" class="btn-subtle" id="m34InviteClose">关闭</button></header>
      <p class="item-desc">${esc(own.name)} ↔ ${esc(other.name)} · 仅当前伴侣双方可见</p>
      <p id="m34InviteFeedback" role="status">${esc(feedback)}</p>
      ${waiting?`<article class="county-plan"><h3>${choices[entry.kind].label} · ${sent?'已寄出':'待本人答复'}</h3><p>第 ${entry.day+1} 天结束前答复。拒绝或撤回不扣关系数值。</p>
        <p>${choices[entry.kind].desc}</p>${reasons[entry.kind]?'<p>'+reasons[entry.kind]+'</p>':''}
        <div class="county-choices">${sent?'<button type="button" class="btn-subtle" data-m34-act="withdraw">撤回邀约</button>':
          `<button type="button" class="btn-primary" data-m34-act="accept" ${reasons[entry.kind]?'disabled':''}>本人同意并完成</button><button type="button" class="btn-subtle" data-m34-act="decline">本人谢绝</button>`}</div></article>`:
        `${entry?.status==='waiting'?'<p>上一封邀约已到期，未发生互动。</p>':''}
        ${Object.entries(choices).map(([id,x])=>`<article class="county-plan"><h3>${x.label}</h3><p>${x.desc}</p>${reasons[id]?'<p>'+reasons[id]+'</p>':''}
        <button type="button" class="btn-subtle" data-m34-act="send" data-m34-kind="${id}" ${reasons[id]||entry?.day===c.day?'disabled':''}>寄出邀约</button></article>`).join('')}
        ${entry?.day===c.day?'<p class="item-desc">同一对伴侣每天最多寄出一封，明天可以再约。</p>':''}`}
      <article class="county-plan"><h3>本人意愿</h3><p>只影响这对伴侣的「自愿亲密」邀约；不影响普通谈心。恢复接收也不代表同意下一次。</p>
        <button class="btn-subtle" type="button" data-m34-act="${c.paused?'resume':'pause'}">${c.paused?'恢复接收':'暂停亲密邀约'}</button></article>
      ${history.length?`<details class="county-plan"><summary>双方的最近邀约 · ${history.length} 条</summary><ul>${history.map(r=>`<li>第 ${r.day} 天 · ${choices[r.kind].label} · ${outcomes[r.status]}</li>`).join('')}</ul></details>`:''}
    </section>`,'n2-street-modal');
    const el=document.getElementById('m34PartnerInvite');
    el.querySelector('#m34InviteClose').onclick=()=>ui.closeModal();
    el.querySelectorAll('[data-m34-act]').forEach(b=>b.onclick=()=>{
      if(!el.isConnected||N().actor()?.id!==own.id)return;
      const res=act(b.dataset.m34Act,b.dataset.m34Kind);
      if(res.ok){ui.renderAll();open(ui,res.msg);}
      else el.querySelector('#m34InviteFeedback').textContent=res.msg;
    });
  }
  window.M3PartnerInvites={open,view,act,unread};
})();
