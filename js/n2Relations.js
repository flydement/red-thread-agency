'use strict';

(()=>{
  const reward=1200;
  const bad=msg=>({ok:false,msg});
  const contains=(pair,id)=>pair?.male?.id===id||pair?.female?.id===id;
  const both=(pair,a,b)=>a!==b&&contains(pair,a)&&contains(pair,b);
  const adult=p=>p?.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&!['dead','deceased','arrested','archived','ordained'].includes(p.status);
  const engine=()=>window.GameEngine, n2=()=>window.N2;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const marriages=e=>(e.state.marriages||[]).filter(m=>m&&!e.isMarriageArchived(m));
  function resolve(id){
    const e=engine(), actor=n2().actor();
    const person=e.findCharacterTarget(id)?.char||n2().people().find(p=>p.id===id);
    if(!adult(actor)||!adult(person)||actor.id===id)return null;
    const friend=(e.state.friends||[]).find(p=>both(p,actor.id,id));
    const dating=(e.state.dating||[]).find(p=>both(p,actor.id,id));
    const family=marriages(e).find(p=>contains(p,id));
    const own=family&&contains(family,actor.id);
    return {e,actor,person,friend,dating,family,own};
  }
  function meets(ctx){return n2().known(ctx.person.id)||ctx.friend||ctx.dating||ctx.own;}
  function busy(e,id){
    return marriages(e).some(p=>contains(p,id)||(p.outsideRelations||[]).some(r=>r.person?.id===id))||
      (e.state.dating||[]).some(p=>contains(p,id))||(e.state.friends||[]).some(p=>contains(p,id));
  }
  function relationship(id,kind,{confirmed=false,rng=Math.random}={}){
    const x=resolve(id);
    if(!x)return bad('未找到可互动的成年人物。');
    const {e,actor,person,friend,dating}=x;
    if(kind==='talk'){
      if(person.n2TalkPreference===false)return bad('对方暂时不想聊天。');
      const out=n2().talk(person);
      if(out?.ok===false)return out;
      if(friend&&Number.isFinite(out?.rapport)){
        const before=Number(friend.familiarity)||0;
        friend.familiarity=Math.min(100,Math.max(before,out.rapport));
        if(friend.familiarity>before)n2().save();
      }
      return {ok:true,...out};
    }
    if(!meets(x)||!confirmed)return bad('先认识对方，并分别确认这次邀请。');
    if(person.n2RelationshipPreference===false||actor.n2RelationshipPreference===false)return bad('有人拒绝推进这段关系。');
    if(kind==='friend'){
      if(busy(e,actor.id)||busy(e,id))return bad('有一方已在其他关系名单中，不能建立重复记录。');
      const rapport=n2().rapport(id);
      if(rapport<25)return bad('个人好感达到 25 后才能建立友谊。');
      return e.addFriendPair(actor.id,id,{familiarity:Math.max(35,rapport),lastNote:'在个人模式中保持来往。'});
    }
    if(window.FamilyLife.related(e,actor.id,id))return bad('存在亲缘限制，不能推进恋爱或结婚。');
    const preference=e.romanticPreferenceReason(actor,person);
    if(preference)return bad(preference);
    if(kind==='dating')return friend?e.promoteFriendToDating(friend.id):bad('请先建立友谊。');
    if(!dating)return bad('此操作需要当前的正式交往记录。');
    if(kind==='date'){
      const charm=Number(n2().profile(actor.id)?.charm)||0;
      if(rng()>=Math.min(.98,.52+charm*.004+(n2().rapport(id)||0)*.0007))
        return bad('对方没能赴约。未从个人钱包扣费。');
      const result=e.dateDatingCouple(dating.id,{personalPayerId:actor.id});
      if(!result.ok)return result;
      const before=dating.affection;
      dating.affection=Math.min(100,before+Math.min(8,Math.floor((Number(n2().profile(actor.id)?.charm)||0)/12)));
      n2().save();
      return {...result,msg:result.msg+(dating.affection>before?` 个人魅力额外增加 ${dating.affection-before} 点感情度。`:'')};
    }
    if(kind==='wedding'){
      if(e.isWeddingConflict?.(actor,person))return bad('两位当前存在婚礼冲突，没有办理婚姻登记。');
      if(!e.getDatingBreakupRisk(dating).canMarry)return bad('感情度需达到 72，或约会两次且感情度达到 65。');
      const result=e.promoteDatingToMarriage(dating.id);
      if(!result.ok)return result;
      n2().credit(reward);
      n2().save();
      return {...result,msg:result.msg+` 个人婚礼礼金 +¥${reward.toLocaleString('zh-CN')}。`};
    }
    return bad('请选择有效的互动。');
  }
  function household(mid,kind,{lead,consentIds=[],rng=Math.random}={}){
    const e=engine(), actor=n2().actor(), m=marriages(e).find(p=>p.id===mid);
    if(!adult(actor)||!m||![m.male,m.female].every(adult))return bad('未找到有效的成年家庭。');
    const spouseIds=[m.male.id,m.female.id];
    const visit=contains(m,actor.id)||spouseIds.some(id=>n2().known(id));
    if(!visit)return bad('请先认识这户家庭的一位成员。');
    if(kind==='visit'){
      if([m.male,m.female].some(p=>p.n2VisitPreference===false))return bad('这户家庭现在不便接待。');
      [m.male,m.female].filter(p=>p.id!==actor.id).forEach(p=>n2().recognize(p));
      n2().personalProgress?.('visit');
      n2().save();
      return {ok:true,msg:'拜访完成，已认识这户家庭的两位成员。'};
    }
    const ids=new Set(consentIds);
    if(m.forced||[m.male,m.female].some(p=>p.countyHouseholdPressure)||!spouseIds.every(id=>ids.has(id)))
      return bad('需要夫妻两人分别同意，不接受受压确认。');
    if(kind==='birth'){
      if(!contains(m,actor.id))return bad('只可向自己的家庭提出子女计划。');
      const profiles=spouseIds.map(id=>n2().profile(id));
      if(profiles.some(p=>p?.sterile||p?.contraceptionUntil>e.state.day))return bad('有一方当前开启了避孕或永久避孕。');
      const mother=[m.male,m.female].find(p=>p.gender==='F');
      return mother?window.SpousePregnancy.start(e,mid,mother.id,{paid:false}):bad('这户家庭不满足当前生育机制。');
    }
    if(kind!=='apply'||contains(m,actor.id)||!ids.has(actor.id)||!['male','female'].includes(lead))return bad('请由本人及这户家庭两位成员分别确认。');
    if(busy(e,actor.id)||actor.countyHouseholdPressure||[actor,m.male,m.female].some(p=>p.openRelationshipPreference===false||p.n2OutsidePreference===false))return bad('有一方明确拒绝、受到压力或申请人已有关系。');
    if(window.FamilyLife.related(e,actor.id,m.male.id)||window.FamilyLife.related(e,actor.id,m.female.id))return bad('存在亲缘限制。');
    const refusal=e.romanticPreferenceReason(actor,m[lead]);
    if(refusal)return bad(refusal);
    const appeal=Math.min(100,Math.max(0,Number(n2().profile(actor.id)?.appeal)||0));
    // Appeal affects only whether the application gets a favourable reception,
    // not anybody's explicit answer or the existing invitation checks.
    if(rng()>=.25+appeal*.006)return bad('家庭暂未接受申请。没有新增关系或扣费。');
    return window.HouseholdRelations.inviteSecret(e,mid,lead,actor.id,'match',rng,{includeSameSex:true});
  }
  function open(ui,person){
    const x=resolve(person?.id);
    if(!x){ui.toast?.('仅可互动当前有效的成年人物。','warn');return;}
    const {actor,friend,dating,family,own}=x, p=x.person;
    const actions=[['talk','聊天']];
    if(meets(x)){
      if(dating)actions.push(['date','安排约会（事务所 ¥60）'],['wedding','自愿结婚']);
      else if(friend)actions.push(['dating','提出正式交往']);
      else if(!family)actions.push(['friend','结为朋友']);
    }
    ui.openModal(`<section id="n2RelationshipPanel"><h2>${esc(p.name)} · 个人来往</h2>
      <p>个人好感：${Math.round(Number(n2().rapport(p.id))||0)}/100</p>
      ${window.RelationshipBackground?.bonus(actor,p)>0?'<p class="item-desc">符合你选择的背景偏好；只影响个人交流加成，不代表对方已同意。</p>':''}
      <p class="item-desc">${dating?`当前感情度 ${dating.affection||0}；达到 72，或至少约会两次且达到 65，可自愿结婚。`:friend?`当前熟悉度 ${friend.familiarity||0}；达到 50 后可提出交往。`:family?'可以拜访已认识成员的家庭。':'个人好感达到 25 后，可提出结为朋友。'}</p>
      <label><input type="checkbox" id="n2RelativeActor"> ${esc(actor.name)} 本人同意本次关系邀请</label>
      <label><input type="checkbox" id="n2RelativeTarget"> ${esc(p.name)} 本人同意本次关系邀请</label>
      <div class="county-choices">${actions.map(([key,label])=>`<button type="button" class="btn-subtle" data-n2-relative="${key}">${label}</button>`).join('')}
      ${family?`<button type="button" id="n2RelativeFamily" class="btn-subtle">${own?'自己的家庭':'拜访家庭'}</button>`:''}</div>
      <p id="n2RelativeFeedback" role="status"></p><button id="n2RelativeClose" type="button" class="btn-primary">关闭</button></section>`);
    const root=document.getElementById('n2RelationshipPanel');
    root.querySelectorAll('[data-n2-relative]').forEach(btn=>btn.onclick=()=>{
      const out=relationship(p.id,btn.dataset.n2Relative,{confirmed:root.querySelector('#n2RelativeActor').checked&&root.querySelector('#n2RelativeTarget').checked});
      if(out.ok){ui.renderAll?.();open(ui,p);}
      const feedback=document.getElementById('n2RelativeFeedback');if(feedback)feedback.textContent=out.msg;
    });
    root.querySelector('#n2RelativeClose').onclick=()=>ui.closeModal();
    const fam=root.querySelector('#n2RelativeFamily');if(fam)fam.onclick=()=>window.N2Relations.family(ui,family);
  }
  function family(ui,m){
    const e=engine(), actor=n2().actor();
    m=marriages(e).find(p=>p.id===m?.id);
    if(!m||!actor)return;
    const own=contains(m,actor.id), people=own?[m.male,m.female]:[m.male,m.female,actor];
    ui.openModal(`<section id="n2FamilyPanel"><h2>${esc(m.male.name)}与${esc(m.female.name)}的家庭</h2>
      <button type="button" id="n2FamilyVisit" class="btn-subtle">拜访并认识家庭</button>
      ${people.map(p=>`<label><input type="checkbox" data-n2-family-consent="${esc(p.id)}"> ${esc(p.name)} 本人同意</label>`).join('')}
      ${own?'<button type="button" id="n2FamilyBirth" class="btn-subtle">提出自愿子女计划</button>':
      `<label>申请与谁建立第三方关系<select id="n2FamilyLead"><option value="male">${esc(m.male.name)}</option><option value="female">${esc(m.female.name)}</option></select></label>
      <p class="item-desc">申请须双方及配偶分别同意；个人外在吸引力只影响申请机会。获接纳后按现有私下第三方登记，仍不等于公开关系。</p>
      <button type="button" id="n2FamilyApply" class="btn-subtle">自愿申请</button>`}
      <p id="n2FamilyFeedback" role="status"></p><button id="n2FamilyClose" type="button" class="btn-primary">关闭</button></section>`);
    const pane=document.getElementById('n2FamilyPanel');
    for(const [selector,kind] of [['#n2FamilyVisit','visit'],['#n2FamilyBirth','birth'],['#n2FamilyApply','apply']]){
      const btn=pane.querySelector(selector);if(!btn)continue;
      btn.onclick=()=>{
        const consentIds=[...pane.querySelectorAll('[data-n2-family-consent]:checked')].map(el=>el.dataset.n2FamilyConsent);
        const out=household(m.id,kind,{lead:pane.querySelector('#n2FamilyLead')?.value,consentIds});
        if(out.ok)ui.renderAll?.();
        pane.querySelector('#n2FamilyFeedback').textContent=out.msg;
        pane.querySelectorAll('[data-n2-family-consent]').forEach(el=>{el.checked=false;});
      };
    }
    pane.querySelector('#n2FamilyClose').onclick=()=>ui.closeModal();
  }
  window.N2Relations={open,family,relationship,household};
})();
