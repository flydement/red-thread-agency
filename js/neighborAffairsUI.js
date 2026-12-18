'use strict';

(function(){
  const ui=window.GameUI;
  const states={neighbor:'友邻往来',secret:'秘密关系 · 未曝光',exposed:'关系已公开'};
  const colors={neighbor:'jade',secret:'gold',exposed:'red'};
  const safe=value=>ui.escapeAttr(value==null?'':value);
  const number=(value,fallback=0)=>Number.isFinite(Number(value))?Math.max(0,Math.floor(Number(value))):fallback;
  const label=p=>`${p.name}（${p.gender==='M'?'男':p.gender==='F'?'女':'性别未登记'}）`;
  const knownPeople=people=>Array.isArray(people)?people.filter(p=>p?.id):[];
  const remembered=new WeakMap();
  const selection=eng=>{
    let saved=remembered.get(eng.state);
    if(!saved){saved={actor:'',target:'',search:'',feedback:null};remembered.set(eng.state,saved);}
    return saved;
  };
  const inOtherFamily=(p,actor)=>{
    if(!p?.id||!actor?.id||p.id===actor.id)return false;
    if(p.familyId&&actor.familyId)return p.familyId!==actor.familyId;
    if(p.spouseId)return p.spouseId!==actor.id;
    return !(p.spouseName===actor.name&&actor.spouseName===p.name);
  };
  const threadAction=(thread,action,labelText,person,describe='')=>
    `<button type="button" class="btn-subtle" data-neighbor-affair-act="${action}" data-neighbor-affair-id="${safe(thread.id)}"${person?` data-neighbor-affair-person="${safe(person.id)}"`:''}${describe?` aria-describedby="${safe(describe)}" disabled`:''}>${safe(labelText)}</button>`;

  function birthPanel(eng,thread,index) {
    if(thread.status==='neighbor')return '';
    const birth=window.NeighborAffairs.birthOptions(eng,thread.id);
    if(!birth)return '';
    const {mother,father,voluntaryReason,paidReason,active,latest}=birth;
    const freeId='neighborBirthFreeWhy'+index,paidId='neighborBirthPaidWhy'+index;
    const hint=active?'<p class="item-desc">已经登记，不能重复登记。</p>':'<p class="item-desc">自愿方案须双方同意；付费方案独立记录，不改变双方关系意愿。</p>';
    const activeLine=active?(active.status==='born'||active.status==='completed'?'子女已出生':active.status==='canceled'?'原计划已结束':
      `${mother?.name||active.motherName||'登记当事人'} · 怀孕中 · 距预产期 ${number(active.remaining)} 天`):'';
    const priorBirth=latest?.status==='born'&&latest.child?.nickname?'已出生：'+latest.child.nickname:'';
    return `<details class="family-child-controls county-plan neighbor-affair-birth" data-neighbor-affair-birth="${safe(thread.id)}">
      <summary>子女计划${activeLine||priorBirth?' · '+safe(activeLine||priorBirth):''}</summary>
      ${mother&&father?`<p class="item-desc">母亲：${safe(mother.name)} · 父亲：${safe(father.name)}</p>`:''}
      ${hint}
      ${voluntaryReason?`<p class="item-desc" id="${freeId}">免费登记：${safe(voluntaryReason)}</p>`:''}
      ${paidReason?`<p class="item-desc" id="${paidId}">付费登记：${safe(paidReason)}</p>`:''}
      ${mother&&father&&!active?`<div class="relationship-actions">
        ${threadAction(thread,'birth',`${mother.name} 提出免费计划`,mother,voluntaryReason?freeId:'')}
        ${threadAction(thread,'birth',`${father.name} 提出免费请求`,father,voluntaryReason?freeId:'')}
        ${threadAction(thread,'birth-paid',`${mother.name} 提出付费计划 · ¥${number(birth.cost).toLocaleString()}`,mother,paidReason?paidId:'')}
        ${threadAction(thread,'birth-paid',`${father.name} 提出付费请求 · ¥${number(birth.cost).toLocaleString()}`,father,paidReason?paidId:'')}
      </div>`:''}
    </details>`;
  }

  function card(eng,thread,threshold,index) {
    const people=knownPeople(thread.people),affection=Math.min(100,number(thread.affection));
    const reached=thread.status==='neighbor'&&affection>=threshold;
    const startWhy='neighborStartWhy'+index;
    const married=people.filter(p=>p.originalMarried??p.married!==false);
    return `<article class="dating-card relationship-controls" data-neighbor-affair-thread="${safe(thread.id)}">
      <div class="dating-card-head">
        <div class="item-main">
          <p class="item-title">${people.map(p=>safe(label(p))).join(' × ')}</p>
          <p class="item-desc">${safe(states[thread.status]||'友邻记录')}</p>
        </div>
      </div>
      <div class="score-bars-grid">${ui.renderBarRow('好感度',affection,100,colors[thread.status]||'jade')}</div>
      <p class="item-desc">${people.map(p=>safe(p.name)+(` · ${p.married===false?'已结束婚姻':p.spouseName?'配偶：'+safe(p.spouseName):'配偶未登记'}`)).join(' ／ ')}</p>
      ${thread.note?`<p class="item-desc">${safe(thread.note)}</p>`:''}
      ${thread.status==='neighbor'?`<p class="item-desc">${reached?'已达到协商门槛，双方仍可拒绝。':'好感度达到 '+threshold+' 后，可询问双方是否发展秘密关系。'}</p>
        ${reached&&thread.startReason?`<p class="item-desc" id="${startWhy}">${safe(thread.startReason)}</p>`:''}
        ${reached?`<div class="relationship-actions">${threadAction(thread,'start','询问是否发展秘密关系',null,thread.startReason?startWhy:'')}</div>`:''}`:
        `${thread.status==='secret'&&thread.kept?'<p class="item-desc">已选择继续保密，仍可能被发现。</p>':''}
        ${married.map((person,i)=>person.divorceReason?`<p class="item-desc" id="neighborDivorceWhy${index}-${i}">${safe(person.divorceReason)}</p>`:'').join('')}
        <div class="relationship-actions">
          ${thread.status==='secret'&&!thread.kept?threadAction(thread,'keep','继续保密'):''}
          ${married.map((person,i)=>threadAction(thread,'divorce',`劝 ${person.name} 离婚`,person,person.divorceReason?`neighborDivorceWhy${index}-${i}`:'')).join('')}
        </div>`}
      ${birthPanel(eng,thread,index)}
    </article>`;
  }

  ui.renderNeighborAffairs=function(pane,tabs,data){
    const eng=window.GameEngine,api=window.NeighborAffairs,S=selection(eng);
    const people=knownPeople(data?.people),threads=Array.isArray(data?.threads)?data.threads.filter(t=>t?.id):[];
    const threshold=number(data?.threshold,70);
    const active=people.find(p=>p.id===S.actor);
    if(!active){S.actor='';S.target='';}
    pane.innerHTML=tabs+`<section id="neighborAffairDesk">
      <h2 class="section-heading">友邻 <span class="relationship-tab-count" id="neighborAffairThreadCount">${threads.length}</span></h2>
      ${data?.enabled?`<p class="item-desc">在不同家庭的已婚成年人之间安排来往。好感度达到 ${threshold} 可单独询问双方意愿；秘密关系可能被发现。</p>
      <p class="county-plan" id="neighborAffairFeedback" role="status" tabindex="-1" ${S.feedback?'':'hidden'}>${safe(S.feedback)}</p>
      ${people.some(p=>people.some(other=>inOtherFamily(other,p)))?`<section class="relationship-controls">
        <h3>安排友邻来往</h3>
        <div class="relationship-filters">
          <label for="neighborAffairActor">由谁发起<select id="neighborAffairActor"><option value="">请选择已婚人物</option>${people.map(p=>`<option value="${safe(p.id)}" ${p.id===S.actor?'selected':''}>${safe(label(p))} · 配偶：${safe(p.spouseName||'未登记')}</option>`).join('')}</select></label>
          <label for="neighborAffairSearch">筛选对方<input id="neighborAffairSearch" type="search" maxlength="40" placeholder="姓名或配偶姓名" value="${safe(S.search)}"></label>
          <label for="neighborAffairTarget" style="grid-column:1 / -1;">与谁来往<select id="neighborAffairTarget"></select></label>
        </div>
        <div class="relationship-actions">
          <button type="button" class="btn-subtle" data-neighbor-affair-interact="chat">在街坊聊天</button>
          <button type="button" class="btn-subtle" data-neighbor-affair-interact="help">顺手帮忙</button>
          <button type="button" class="btn-subtle" data-neighbor-affair-interact="tea" aria-describedby="neighborAffairTeaNote">茶馆谈心 · ¥80</button>
        </div>
        <p class="item-desc" id="neighborAffairTeaNote" role="status"></p>
      </section>`:'<p class="item-desc">至少需要两个不同家庭的已婚成年人，才可安排来往。</p>'}
      ${threads.length?threads.map((thread,index)=>card(eng,thread,threshold,index)).join(''):'<p class="item-desc">暂无友邻往来。</p>'}`:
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
    const interactButtons=[...desk.querySelectorAll('[data-neighbor-affair-interact]')];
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
      for(const button of interactButtons)button.disabled=!canInteract||button.dataset.neighborAffairInteract==='tea'&&!canPay;
      const teaNote=desk.querySelector('#neighborAffairTeaNote');
      if(teaNote)teaNote.textContent=!picked?'先选择发起方，再选其他家庭的人物。':
        !choices.length?'没有符合筛选条件的其他家庭人物。':
        !canPay?'现金不足 ¥80；仍可聊天或帮忙。':'茶馆谈心比免费往来更快增加好感度。';
    };
    actor?.addEventListener('change',()=>{S.actor=actor.value;S.target='';paint();});
    target?.addEventListener('change',()=>{S.target=target.value;paint();});
    search?.addEventListener('input',()=>{S.search=search.value;paint();});
    paint();

    const handle=(button,perform)=>{
      button.disabled=true;
      const details=button.closest('details'),id=details?.dataset.neighborAffairBirth;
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
    desk.querySelectorAll('[data-neighbor-affair-act]').forEach(button=>button.addEventListener('click',()=>handle(button,()=>{
      const {neighborAffairAct:act,neighborAffairId:id,neighborAffairPerson:person}=button.dataset;
      if(act==='start')return api.start(eng,id);
      if(act==='keep')return api.keepSecret(eng,id);
      if(act==='divorce')return api.askDivorce(eng,id,person);
      return api.planBirth(eng,id,person,{paid:act==='birth-paid'});
    })));
  };
})();
