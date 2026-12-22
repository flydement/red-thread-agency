'use strict';

(function () {
  const ui=window.GameUI;
  const safe=value=>ui.escapeAttr(String(value??''));
  const planText={
    open:'三方同意公开为自愿开放关系',
    split:'协议离婚，第一位符合条件的第三方转为交往',
    dating:'双方自愿转为正式交往'
  };
  const caseState=(c,h)=>!c.family?'离婚后保留 · '+h.deskStatus(c):h.deskStatus(c)+(c.row.pendingNewPartner&&c.row.state!=='hidden'?' · 新配偶待确认':'');
  const pair=c=>`<div class="relationship-pair">
    ${ui.renderRelationshipPerson(c.owner,'发起方',{id:c.id,role:'owner'})}
    <span class="relationship-arrow" aria-hidden="true">↔</span>
    ${ui.renderRelationshipPerson(c.row.person,`${c.owner.name}的第三者`,{id:c.id,role:'third'})}
  </div>`;
  const ledgerActorId=eng=>eng.state.n2?.actorId||'';
  const ledgerRows=(eng,h,id=ledgerActorId(eng))=>id?h.profileOutsideCases(eng,id):h.deskCases(eng);
  const ledgerCase=(eng,h,id)=>ledgerRows(eng,h).find(c=>c.id===id);
  function familyRoster(eng,h,c,lookupChild=null){
    const actorId=ledgerActorId(eng);
    // Personal view only displays the selected case, not the rest of the household's cases.
    if(actorId)return null;
    lookupChild ||= window.FamilyLife.publicLookup(eng);
    if(!c.family)return null;
    const m=c.family,adults=[],seen=new Set();
    const take=(person,label,id,role)=>{
      if(!person?.id||seen.has(person.id))return;
      seen.add(person.id);adults.push({person,label,id,role});
    };
    take(c.owner,'夫妻 · 发起方',c.id,'owner');
    take(c.partner,'夫妻 · 现任配偶',c.id,'partner');
    const links=h.getVisible(eng,m);
    const add=row=>take(row.person,`${m[row.lead].name}的第三者 · ${h.deskStatus({row})}${row.pendingNewPartner?' · 新配偶待确认':''}`,row.id,'third');
    add(c.row);
    for(const row of links)if(row.id!==c.id)add(row);
    const children=(m.children||[]).flatMap((child,i)=>{
      if(!child)return [];
      const key=String(child.id||m.id+':child:'+i),entry=lookupChild(key);
      if(!entry)return [];
      return [{key,child,entry}];
    });
    return {adults,children};
  }
  const ageLabel=person=>[
    person.gender==='M'?'男':person.gender==='F'?'女':'',
    Number.isFinite(person.age)?person.age+' 岁':''
  ].filter(Boolean).join(' · ');
  function rosterSummary(eng,h,c,lookupChild){
    const roster=familyRoster(eng,h,c,lookupChild);
    if(!roster)return '';
    // Group summaries should never mention a third party hidden in an individual relation.
    const names=roster.adults.filter(x=>x.id!==c.id||x.role!=='third'||c.row.state!=='hidden')
      .map(x=>x.person.name);
    const children=roster.children.map(({child})=>child.nickname||'未取乳名');
    return `<p class="item-desc office-family-summary" data-office-family-summary>家庭成员：${safe(names.join('、'))}${children.length?' · 子女：'+safe(children.join('、')):''}</p>`;
  }
  function rosterCards(eng,h,c){
    const roster=familyRoster(eng,h,c);
    if(!roster)return pair(c);
    return `<section class="county-plan office-family-roster" aria-labelledby="officeFamilyRosterTitle">
      <h3 id="officeFamilyRosterTitle">家庭成员 · ${roster.adults.length} 位成人${roster.children.length?' · '+roster.children.length+' 位子女':''}</h3>
      <div class="office-family-grid">
        ${roster.adults.map(({person,label,id,role})=>ui.renderRelationshipPerson(person,label,{id,role,detail:ageLabel(person)})).join('')}
      </div>
      ${roster.children.length?`<div class="office-family-kids">
        ${roster.children.map(({key,child})=>`<button type="button" class="btn-subtle" data-office-family-child="${safe(key)}">
          <strong>${safe(child.nickname||'未取乳名')}</strong><span>子女 · ${safe(eng.formatChildAge(window.FamilyLife.age(eng,child)))}${child.fatherUnknown?' · 父亲未知':''}</span>
        </button>`).join('')}
      </div>`:''}
    </section>`;
  }
  const member=(c,actor)=>actor&&(c.owner.id===actor.id||c.row.person.id===actor.id);
  function canOpenPersonal(c,actor,available){
    const n=window.N2,actions=window.N2Relations;
    if(!c.family||!n||!actions?.openThirdPartyPanel)return false;
    const a=c.owner,b=c.row.person;
    if(actor&&!member(c,actor)||!n.playable(a)||!n.playable(b))return false;
    if(available)return available.has(a.id)&&available.has(b.id);
    return Boolean(n.lookup(a.id)&&n.lookup(b.id)&&actions.getThirdPartyRelation(a.id,b.id)?.row.id===c.id);
  }
  function openPersonal(ui,id,{returnCase}={}){
    const e=window.GameEngine,h=window.HouseholdRelations,n=window.N2;
    const c=ledgerCase(e,h,id),actor=n?.actor?.();
    if(!c||!canOpenPersonal(c,actor))return ui.toast('当前身份不能在这段关系里进行个人互动。','warn');
    const back=()=>{
      if(returnCase&&ledgerCase(e,h,id))return returnCase();
      ui.closeModal();
      [...document.querySelectorAll('[data-m342-office-play]')].find(el=>el.dataset.m342OfficePlay===id)?.focus({preventScroll:true});
    };
    const show=who=>window.N2Relations.openThirdPartyPanel(ui,
      who.id===c.owner.id?c.row.person.id:c.owner.id,id,{onBack:back});
    if(actor)return show(actor);
    ui.openModal(`<section id="m342ThirdRole" class="n2-street-panel m341-action-panel">
      <header class="n2-street-top"><h2 class="section-heading">以谁的身份互动？</h2>
        <button class="btn-subtle" type="button" id="m342ThirdRoleBack">返回</button></header>
      <p class="item-desc">红娘仍可做事务所协商。以下选项会明确切换成当事人，收支不走事务所。</p>
      <div class="m342-ledger-actions">${[c.owner,c.row.person].map(p=>`<button type="button" class="btn-subtle" data-m342-office-role="${safe(p.id)}">以 ${safe(p.name)} 的身份互动</button>`).join('')}</div></section>`,'n2-street-modal m341-action-sheet');
    const modal=document.getElementById('m342ThirdRole');
    document.getElementById('modalSheet').scrollTop=0;
    modal.querySelector('#m342ThirdRoleBack').onclick=back;
    modal.querySelectorAll('[data-m342-office-role]').forEach(btn=>btn.onclick=()=>{
      if(!modal.isConnected||n.actor()||!canOpenPersonal(c,null))return;
      n.select(ui,btn.dataset.m342OfficeRole);
      const who=n.actor();
      if(who?.id!==btn.dataset.m342OfficeRole)return;
      ui.manageSubTab='outside';ui.setTab('manage');show(who);
    });
  }
  const menu=(name,action,id)=>`<button type="button" class="btn-subtle" data-office-act="${action}" ${id?'id="'+id+'"':''}>${name}</button>`;

  function bindProfiles(root, fromCase='', feedback='', selection={}){
    root.querySelectorAll('[data-office-profile]').forEach(btn=>btn.addEventListener('click',()=>{
      const eng=window.GameEngine,h=window.HouseholdRelations,id=btn.dataset.officeProfile,role=btn.dataset.officeRole;
      const c=ledgerCase(eng,h,id);
      if(!c)return ui.toast('这段关系已结束或不可见。','warn');
      const third=role==='third';
      const person=third?c.row.person:role==='partner'?c.partner:c.owner;
      if(!person)return;
      let opts={};
      if(third){
        opts={outsideStyle:{desk:true,rowId:id}};
      }else if(c.family){
        opts={isMarried:true,marriageId:c.family.id,role:c.family.male?.id===person.id?'male':'female'};
      }else{
        const d=(eng.state.dating||[]).find(x=>x.male?.id===person.id||x.female?.id===person.id);
        if(d)opts={isDating:true,datingId:d.id,role:d.male.id===person.id?'male':'female'};
      }
      const picked=typeof selection==='function'?selection():selection;
      ui.openCharacterProfileModal(person,{...opts,
        profileBackLabel:fromCase?'返回关系详情':'返回第三者台账',
        onProfileBack:()=>{
          if(fromCase&&ledgerCase(eng,h,fromCase))ui.openRelationshipCase(fromCase,feedback,picked);
          else ui.closeModal();
          const scope=document.querySelector(fromCase?'#modalSheet':'#officeResults');
          [...(scope?.querySelectorAll('[data-office-profile]')||[])].find(el=>el.dataset.officeProfile===id&&el.dataset.officeRole===role)?.focus({preventScroll:true});
        }
      });
    }));
  }

  ui.renderRelationshipDesk=function(pane,tabs){
    const eng=window.GameEngine,h=window.HouseholdRelations;
    const enabled=h.adults(eng);
    const actorId=ledgerActorId(eng),actor=window.N2?.actor?.();
    const filters=this.relationshipDeskFilters||=new WeakMap();
    let scopes=filters.get(eng.state);
    if(!scopes){scopes=new Map();filters.set(eng.state,scopes);}
    if(!scopes.has(actorId))scopes.set(actorId,{group:actorId?'owner':'family',scope:'all',query:''});
    const filter=scopes.get(actorId);
    const rows=ledgerRows(eng,h,actorId),archive=h.deskArchive(eng,actorId);
    const available=new Set(enabled?(window.N2?.people?.()||[]).map(p=>p.id):[]);
    const invitations=enabled?(eng.state.marriages||[]).flatMap(m=>{
      if(!actorId&&h.secretRecruitReason(eng,m,'male'))return [];
      return ['male','female'].filter(role=>!actorId||m?.[role]?.id===actorId&&!h.secretRecruitReason(eng,m,role)).map(role=>({m,role}));
    }):[];
    const tabsOnly=()=>pane.querySelectorAll('[data-msub]').forEach(btn=>btn.addEventListener('click',()=>{
      this.manageSubTab=btn.dataset.msub;
      this.renderManage();
      pane.querySelector('[data-msub].is-active')?.focus();
    }));
    pane.innerHTML=tabs+`
      <section class="county-panel relationship-desk" id="relationshipDesk">
        <header class="m342-ledger-head"><div class="county-title"><h2 class="section-heading">第三者关系台账</h2>
          ${enabled?`<span class="county-tag">${actorId?'个人 · '+safe(actor?.name||'当前人物'):'红娘 · 事务所'}</span>`:''}</div>
          ${enabled?`<div class="m342-ledger-metrics"><span><strong>${rows.length}</strong> 在册</span>
            <span><strong>${archive.length}</strong> 已处理</span></div>`:''}</header>
        ${enabled?`
          <p class="item-desc m342-ledger-intro">${actorId?'这里只显示本人参与的关系及已处理记录。':'「当事人互动」使用个人身份；「查看与处理」保留事务所协商。秘密关系仍不对外公开。'}</p>
          <details class="county-plan m342-detail" id="m342AutoMatchTools"><summary>邀请与自动匹配</summary><div class="m342-ledger-actions">
            <label for="officeAutoFamily">邀请方
              <select id="officeAutoFamily">${invitations.length?invitations.map(({m,role},i)=>
                `<option value="${i}">${safe(m[role].name)} · 配偶 ${safe(m[role==='male'?'female':'male'].name)}</option>`).join(''):
                '<option value="">暂无有邀请名额的家庭</option>'}</select></label>
            <button type="button" class="btn-subtle" id="officeAutoMatch" ${invitations.length?'':'disabled'}>自动匹配</button>
          </div></details>
          <div class="relationship-filters m3138-ledger-filters">
            <label class="m3138-ledger-search">搜索当事人<input id="officeSearch" type="search" maxlength="40" placeholder="按姓名搜索" autocomplete="off"></label>
            <label>查看方式<select id="officeGroup">
              <option value="family">按家庭</option><option value="owner">按发起方</option><option value="third">按第三者</option>
            </select></label>
            <label>关系状态<select id="officeScope">
              <option value="all">${actorId?'本人在册':'所有在册'}</option><option value="hidden">未公开</option><option value="visible">已公开或待协商</option>
              <option value="voluntary">待确认意愿</option><option value="continued">离婚后保留</option><option value="done">本台账已处理</option>
            </select></label>
          </div>
          <p class="relationship-count-banner" id="officeCount" role="status"></p>
          <div id="officeResults"></div>`:
        `<div class="empty-state-box"><p>成年剧情关闭时，不显示私下关系。</p>
          <button type="button" class="btn-subtle" id="officeGoInbox">去县城来信设置</button></div>`}
      </section>`;
    tabsOnly();
    pane.querySelector('#officeGoInbox')?.addEventListener('click',()=>this.showCountyTab('inbox'));
    if(!enabled)return;
    pane.querySelector('#officeAutoMatch')?.addEventListener('click',()=>{
      if(ledgerActorId(eng)!==actorId)return;
      const pick=invitations[Number(pane.querySelector('#officeAutoFamily').value)];
      if(pick)this.openSecretInvite(pick.m.id,pick.role,true);
    });
    const scope=pane.querySelector('#officeScope'), group=pane.querySelector('#officeGroup'), query=pane.querySelector('#officeSearch');
    scope.value=filter.scope;
    group.value=filter.group;
    query.value=filter.query;
    const dest=pane.querySelector('#officeResults'), count=pane.querySelector('#officeCount');
    const pending=rows.filter(c=>h.voluntaryStatus(eng,c)).length;
    const draw=()=>{
      const needle=filter.query.trim().toLocaleLowerCase();
      const contains=(...names)=>!needle||names.some(n=>String(n||'').toLocaleLowerCase().includes(needle));
      if(filter.scope==='done'){
        const found=archive.filter(x=>contains(x.owner,x.third,x.partner));
        count.textContent=`当前显示 ${found.length} 段／共 ${archive.length} 段已处理关系`;
        dest.innerHTML=found.length?`<div class="relationship-cards">${found.map(x=>`
          <article class="county-plan relationship-case"><strong>${safe(x.owner)} ↔ ${safe(x.third)}</strong>
          <p class="item-desc">${safe(x.date)} · ${safe(x.reason)} · 已记录的个人经历不受影响</p></article>`).join('')}</div>`:
          '<div class="empty-state-box">没有符合条件的处理记录。</div>';
        return;
      }
      const filtered=rows.filter(c=>contains(c.owner.name,c.partner?.name,c.row.person.name)&&
        (filter.scope==='all'||filter.scope==='hidden'&&c.row.state==='hidden'||
         filter.scope==='visible'&&c.row.state!=='hidden'||filter.scope==='voluntary'&&h.voluntaryStatus(eng,c)||filter.scope==='continued'&&!c.family));
      const people=new Set(filtered.map(c=>c.row.person.id)).size;
      count.textContent=`当前显示 ${filtered.length} 段／共 ${rows.length} 段在册关系 · ${people} 位第三者${pending?' · '+pending+' 段待确认意愿':''}`;
      if(!filtered.length){
        dest.innerHTML=`<div class="empty-state-box">${rows.length?'没有符合筛选条件的关系。':'暂无在册关系。到婚后面板发起第三方邀请。'}</div>`;return;
      }
      const groups=new Map();
      for(const c of filtered){
        const key=filter.group==='third'?'third:'+c.row.person.id:filter.group==='owner'||!c.family?'owner:'+c.owner.id:'family:'+c.family.id;
        const name=filter.group==='third'?c.row.person.name:filter.group==='owner'?c.owner.name:
          c.family?c.family.male.name+'／'+c.family.female.name:c.owner.name+' · 离婚后保留';
        if(!groups.has(key))groups.set(key,{name,cases:[]});
        groups.get(key).cases.push(c);
      }
      const lookupChild=window.FamilyLife.publicLookup(eng);
      dest.innerHTML=[...groups.values()].map(g=>`
        <section class="relationship-group"><h3>${safe(g.name)} <span class="item-desc">· ${g.cases.length} 段</span></h3>
          ${filter.group==='family'?rosterSummary(eng,h,g.cases[0],lookupChild):''}
          <div class="relationship-cards">${g.cases.map(c=>`
            <article class="county-plan relationship-case">
              <div class="m342-case-top"><span class="county-tag ${c.row.state==='hidden'?'m342-secret-tag':''}">${safe(caseState(c,h))}</span>
                <span class="item-desc">互动 ${window.N2Relations?.thirdPartyInteractionCountFor(eng,c.owner.id,c.row.person.id)||0} 次</span></div>
              ${pair(c)}
              ${filter.group==='family'?'':rosterSummary(eng,h,c,lookupChild)}
              ${c.partner?`<p class="item-desc">现任配偶：${safe(c.partner.name)}</p>`:''}
              ${h.deskNotes(c)[0]?`<p class="item-desc relationship-last">${safe(h.deskNotes(c)[0].text)}</p>`:''}
              <div class="m342-ledger-actions m3138-case-buttons">
                ${canOpenPersonal(c,actor,available)?`<button type="button" class="btn-jade" data-m342-office-play="${safe(c.id)}">当事人互动</button>`:''}
                <button type="button" class="btn-subtle" data-office-case="${safe(c.id)}">查看与处理</button>
              </div>
            </article>`).join('')}</div>
        </section>`).join('');
      bindProfiles(dest,false);
      dest.querySelectorAll('[data-m342-office-play]').forEach(btn=>btn.addEventListener('click',()=>openPersonal(this,btn.dataset.m342OfficePlay)));
      dest.querySelectorAll('[data-office-case]').forEach(btn=>btn.addEventListener('click',()=>this.openRelationshipCase(btn.dataset.officeCase)));
    };
    scope.addEventListener('change',()=>{filter.scope=scope.value;draw();});
    group.addEventListener('change',()=>{filter.group=group.value;draw();});
    query.addEventListener('input',()=>{filter.query=query.value;draw();});
    draw();
  };

  ui.openRelationshipCase=function(id,feedback='',selection={}){
    const eng=window.GameEngine,h=window.HouseholdRelations,c=ledgerCase(eng,h,id),actorId=ledgerActorId(eng);
    if(!c){this.toast('这段关系已结束或不可见。','warn');return;}
    const {row,partner}=c,third=row.person, peers=h.deskPeers(eng,c).filter(other=>!actorId||other.owner.id===actorId||other.row.person.id===actorId);
    const stateAtOpen=eng.state;
    const freshScope=()=>eng.state===stateAtOpen&&actorId===ledgerActorId(eng)&&Boolean(ledgerCase(eng,h,id));
    const currentActor=window.N2?.actor?.();
    const canEnd=Boolean(actorId&&currentActor?.id===actorId&&member(c,currentActor));
    const support=h.pressureSupportStatus(eng,c.family,row);
    const voluntary=h.voluntaryStatus(eng,c),pause=h.remainingPause(eng,c);
    const sf=window.SecretFamily,childView=sf.view(eng,id);
    const childPending=childView?.items.some(r=>r.status==='pending');
    const paidButton=(action,label,reason)=>`<button type="button" class="btn-subtle" data-office-act="paid_${action}" data-desk-paid="${action}" data-paid-label="${label}" aria-describedby="${reason}">${label}</button>`;
    const plan=row.desk?.plan?.day===eng.state.day&&row.desk.plan.state===row.state?row.desk.plan:null;
    this.openModal(`
      <section id="m3138OfficeCase" class="m341-action-panel m342-office-case-panel">
      <header class="n2-street-top"><h2 class="section-heading">私下协商 · ${safe(third.name)}</h2>
        <button type="button" class="btn-subtle" id="officeClose">返回台账</button></header>
      <div class="m3138-case-body"><section class="m3138-case-overview">
        ${rosterCards(eng,h,c)}
        <p class="m3138-case-status"><span class="county-tag">${safe(caseState(c,h))}</span>
          <span>${safe(third.name)}是${safe(c.owner.name)}的第三者</span></p>
        ${partner?`<p class="item-desc">原配：${safe(partner.name)} · ${row.state==='hidden'?'尚未知情，不可选择谈话。':row.pendingNewPartner?'再婚保留关系，当前配偶未确认。':'已知情，可分别询问。'}</p>`:''}
        <div class="m3138-case-buttons">
          ${canOpenPersonal(c,currentActor)?'<button type="button" class="btn-jade" id="m342OfficeCasePlay">当事人互动</button>':''}
          ${canEnd?'<button type="button" class="btn-danger-subtle" id="officeEndRelationship">结束关系</button>':''}
          ${c.family&&row.state==='open'&&!row.pendingNewPartner?'<button type="button" class="btn-subtle" id="officeFamilyOptions">子女计划与三人活动</button>':''}
        </div>
      </section>
      ${feedback?`<p class="county-plan" id="officeFeedback" role="status" tabindex="-1">${safe(feedback)}</p>`:''}
      ${childView?`<section class="relationship-controls" id="officePrivateChildren">
        <h3>${row.state==='hidden'?'秘密子女与自愿计划':'此前登记的子女计划'}</h3>
        ${row.state==='hidden'?'<p class="item-desc">自愿与受压剧情分开登记。曝光前仅计入两位亲生父母的秘密子女记录。</p>':''}
        ${childView.parents?`<p class="item-desc">母亲：${safe(childView.parents.mother.name)} · 父亲：${safe(childView.parents.father.name)}</p>`:''}
        ${childView.items.map(r=>`<p class="county-plan">${r.status==='pending'?'计划进行中 · 还需 '+sf.remaining(eng,r)+' 个月':safe(r.child?.nickname||'子女')+(r.exposed?' · 普通子女':' · 秘密子女')}${r.proposerName?' · 提出方：'+safe(r.proposerName):''}${r.support?' · 受压剧情 · 已付 ¥'+r.support.toLocaleString():''}</p>`).join('')}
        ${row.state==='hidden'?`<div class="relationship-actions">
          <button type="button" class="btn-subtle" id="officePrivatePlan" ${childView.err?'disabled aria-describedby="officePrivatePlanReason"':''}>由女方提出自愿计划（9 个月）</button>
          <button type="button" class="btn-danger-subtle" id="officePressurePrivatePlan" ${childView.pressureReason?'disabled aria-describedby="officePressurePrivatePlanReason"':''}>付 ¥10,000 登记受压计划</button>
        </div>
          ${childView.err?`<p class="item-desc" id="officePrivatePlanReason">${safe(childView.err)}</p>`:''}
          ${childView.pressureReason?`<p class="item-desc" id="officePressurePrivatePlanReason">${safe(childView.pressureReason)}</p>`:'<p class="item-desc">仅扣游戏资金，不改变任何当事人的同意状态。</p>'}`:''}
        ${childPending?'<button type="button" class="btn-subtle" id="officeCancelPrivatePlan">撤回计划</button>':''}
        ${childPending&&eng.canUseSandboxTools()?'<button type="button" class="btn-subtle" id="officeSandboxPrivateBirth">沙盒：立即结算</button>':''}
      </section>`:''}
      <section class="relationship-controls">
        <h3>单独对话</h3><p class="item-desc">当天可继续沟通，熟悉度有上限。</p>
        <div class="relationship-filters">
          <label>和谁谈<select id="officePerson">${h.deskChoices(c).map(([role,p])=>`<option value="${role}">${safe(ui.personOptionLabel(p))}</option>`).join('')}</select></label>
          <label>主题<select id="officeTone"><option value="listen">先听对方怎么想</option><option value="boundaries">聊清楚边界与责任</option></select></label>
        </div>
        <div class="relationship-actions">
          ${menu('单独谈话','talk','officeTalk')}
          ${paidButton('talk','付费深谈','officeTalkPaidInfo')}
        </div>
        <p class="item-desc" id="officeTalkPaidInfo" aria-live="polite"></p>
      </section>
      ${voluntary?`<section class="relationship-controls">
        <h3>本人意愿</h3>
        <p class="item-desc" id="officeVoluntaryHelp">可免费询问，也可请调解员协助，提高达成共识的机会。只有本人同意继续，才转为自愿并收取协调费；不替原配同意，也不会公开秘密关系。</p>
        <div class="relationship-actions">
          <button type="button" class="btn-subtle" id="officeVoluntary" data-office-act="voluntary" ${voluntary.reason?'disabled aria-describedby="officeVoluntaryReason"':''}>询问是否自愿继续</button>
          <button type="button" class="btn-primary" id="officePaidVoluntary" data-office-act="paid_voluntary" aria-describedby="officeVoluntaryHelp${voluntary.paidReason?' officePaidVoluntaryReason':''}" ${voluntary.paidReason?'disabled':''}>付费协调 · ¥${voluntary.cost.toLocaleString()}</button>
        </div>
        ${voluntary.reason?`<p class="item-desc" id="officeVoluntaryReason">${safe(voluntary.reason)}</p>`:''}
        ${voluntary.paidReason?`<p class="item-desc" id="officePaidVoluntaryReason">${safe(voluntary.paidReason)}</p>`:''}
      </section>`:row.wasCoerced?'<p class="item-desc" id="officeVoluntaryState">本人已自主同意继续，起初受压的记录保留。</p>':''}
      ${support?this.renderPressureSupport(support,'office'):''}
      <section class="relationship-controls">
        <h3>更多互动</h3>
        ${pause?`<p class="item-desc">冷静期还剩 ${pause} 天，暂不推进关系。</p>`:''}
        <label>选择事项<select id="officeInteraction">${Object.entries(h.extraInteractions).map(([id,option])=>`<option value="${id}">${safe(option.label)}</option>`).join('')}</select></label>
        <p class="item-desc" id="officeInteractionHint" aria-live="polite"></p>
        <div class="relationship-actions">
          ${menu('发起这项互动','extra','officeExtra')}
          ${paidButton('extra','付费安排','officeExtraPaidInfo')}
        </div>
        <p class="item-desc" id="officeExtraPaidInfo" aria-live="polite"></p>
      </section>
      <section class="relationship-controls">
        <h3>关系走向</h3>
        <p class="item-desc" id="officeRelationPaidInfo">付费协商提高接受概率，不替本人同意。获得同意才收费；转正方案仍需另行确认。</p>
        <div class="relationship-actions">
          ${row.pendingNewPartner&&row.state!=='hidden'?menu('征询新配偶','new_partner','officeNewPartner')+paidButton('new_partner','付费征询','officeRelationPaidReason'):''}
          ${menu('劝其放弃','exit','officeExit')+paidButton('exit','付费劝退','officeRelationPaidReason')}
          ${row.state==='hidden'?menu('劝其摊牌','disclose','officeDisclose')+paidButton('disclose','付费摊牌协商','officeRelationPaidReason'):''}
          ${row.state!=='hidden'&&row.state!=='open'?menu('争取转正','proposal','officeProposal')+paidButton('proposal','付费协商转正','officeRelationPaidReason'):''}
        </div>
        <p class="item-desc" id="officeRelationPaidReason"></p>
        ${plan?`<p class="county-plan" id="officePlan">${safe(planText[plan.kind])}，待你确认。</p>
          ${menu('确认执行协商结果','apply','officeApply')}`:''}
      </section>
      <section class="relationship-controls">
        <h3>维系第三者间关系</h3>
        <p class="item-desc">协调联系时间和边界。两人都愿意才建立约定，不通知原配。</p>
        ${peers.length?`<label class="relationship-peer">协调对象<select id="officePeer">${peers.map(peer=>
          `<option value="${safe(peer.id)}">${safe(ui.personOptionLabel(peer.row.person))} · 所属 ${safe(peer.owner.name)} · 自愿协调 ${Number(row.desk?.peers?.[peer.id]?.score)||0}/100${row.desk?.peers?.[peer.id]?.pressureScore?' · 受压 '+Number(row.desk.peers[peer.id].pressureScore)+'/100':''}</option>`).join('')}</select></label>
          <div class="relationship-actions">
            ${menu('协调两人','maintain','officeMaintain')}
            ${paidButton('maintain','付费协调两人','officePeerPaidInfo')}
            <button type="button" class="btn-danger-subtle" id="officeMaintainPressure" data-office-act="maintain_pressure" aria-describedby="officeMaintainPressureReason">强制协调 · ¥5,000</button>
          </div>
          <p class="item-desc" id="officePeerPaidInfo" aria-live="polite"></p>
          <p class="item-desc" id="officeMaintainPressureReason" aria-live="polite"></p>`:'<p class="item-desc">同一发起方或家庭里目前没有第二位可协调的第三方。</p>'}
      </section>
      ${h.deskNotes(c).length?`<details class="sb-section"><summary>最近谈话纪要</summary><ul class="relationship-notes">${h.deskNotes(c).map(x=>`<li>${safe(x.date)} · ${safe(x.text)}</li>`).join('')}</ul></details>`:''}
      </div></section>`,'n2-street-modal m341-action-sheet m342-third-modal m3138-case-modal',{viewKey:'outside-case:'+id});
    for(const [id,value] of [['officePerson',selection.person],['officeTone',selection.tone],['officePeer',selection.peer],['officeInteraction',selection.interaction]]){
      const el=document.getElementById(id);
      if(el&&[...el.options].some(o=>o.value===value))el.value=value;
    }
    for(const [button,method,settings] of [['officePrivatePlan','begin'],['officePressurePrivatePlan','begin',{pressure:true}],['officeCancelPrivatePlan','cancel'],['officeSandboxPrivateBirth','sandboxFinish']]){
      document.getElementById(button)?.addEventListener('click',()=>{
        if(!freshScope())return;
        const result=sf[method](eng,id,settings);
        if(result.ok){this.renderAll();this.openRelationshipCase(id,result.msg,selection);}
        else this.toast(result.msg,'warn');
      });
    }
    const peerField=document.getElementById('officePeer'),forcedCoord=document.getElementById('officeMaintainPressure');
    if(peerField&&forcedCoord){
      const paintCoordination=()=>{
        const info=h.pressureCoordinationStatus(eng,c,peerField.value);
        forcedCoord.disabled=Boolean(info.reason);
        document.getElementById('officeMaintainPressureReason').textContent=info.reason||
          `受压协调 ${info.prior}/100；不影响自愿协调度，不改变意愿或公开状态。`;
      };
      peerField.addEventListener('change',paintCoordination);paintCoordination();
    }
    const interaction=document.getElementById('officeInteraction'),extra=document.getElementById('officeExtra');
    const paintExtra=()=>{
      const reason=h.interactionReason(eng,c,interaction.value);
      document.getElementById('officeInteractionHint').textContent=h.extraInteractions[interaction.value].desc+
        (reason?' '+reason:' 可重复发起。');
      extra.disabled=Boolean(reason);
    };
    interaction.addEventListener('change',paintExtra);
    paintExtra();
    const paintPaid=()=>{
      const opts={person:document.getElementById('officePerson')?.value,peer:peerField?.value,interaction:interaction.value};
      const notes={talk:'比普通谈话增加更多熟悉度；满格不收费。',extra:'提高成功率，获得同意才收费。',maintain:'两位都同意才收费；不改变意愿或公开状态。'};
      const reasonKeys={talk:'officeTalkPaidInfo',extra:'officeExtraPaidInfo',maintain:'officePeerPaidInfo'};
      const relationshipReasons=[];
      document.querySelectorAll('[data-desk-paid]').forEach(button=>{
        const k=button.dataset.deskPaid,info=h.paidDeskStatus(eng,c,k,opts);
        const label=button.dataset.paidLabel;
        button.disabled=!info||Boolean(info.reason);
        button.textContent=info?`${label} · ¥${info.cost.toLocaleString()}`:label;
        if(reasonKeys[k])document.getElementById(reasonKeys[k]).textContent=info?.reason||notes[k];
        else if(info?.reason)relationshipReasons.push(`${label}：${info.reason}`);
      });
      document.getElementById('officeRelationPaidReason').textContent=relationshipReasons.join(' ');
    };
    for(const select of [document.getElementById('officePerson'),interaction,peerField])select?.addEventListener('change',paintPaid);
    paintPaid();
    this.bindPressureSupport('office',eng,c.family,row,msg=>{
      this.renderAll();this.openRelationshipCase(id,msg,selection);
      document.getElementById('officeFeedback')?.focus();
    });
    document.getElementById('officeFamilyOptions')?.addEventListener('click',()=>this.openOutsideCase(c.family.id,id));
    const sheet=document.getElementById('modalSheet');
    const currentSelection=()=>({person:document.getElementById('officePerson')?.value,tone:document.getElementById('officeTone')?.value,
      peer:document.getElementById('officePeer')?.value,interaction:interaction.value});
    bindProfiles(sheet,id,feedback,currentSelection);
    sheet.querySelector('#officeEndRelationship')?.addEventListener('click',event=>{
      const trigger=event.currentTarget;
      if(!freshScope()||!canEnd||sheet.querySelector('#officeEndDialog'))return;
      const other=actorId===c.owner.id?third:c.owner;
      const dialog=document.createElement('dialog');
      dialog.id='officeEndDialog';dialog.className='m344-purchase-dialog';
      dialog.setAttribute('aria-labelledby','officeEndTitle');
      dialog.innerHTML=`<h3 id="officeEndTitle">确认结束关系？</h3>
        <p>只结束与 <strong>${safe(other.name)}</strong> 的这段关系，不收费，不公开私事。既有记录和已自主确认的子女计划保留。</p>
        <p class="item-desc" role="status"></p>
        <div class="m3138-case-buttons"><button type="button" class="btn-subtle" id="officeEndCancel">取消</button>
          <button type="button" class="btn-danger-subtle" id="officeEndConfirm">确认结束</button></div>`;
      sheet.append(dialog);
      const cancel=dialog.querySelector('#officeEndCancel'),confirm=dialog.querySelector('#officeEndConfirm');
      const dismiss=()=>{dialog.close();dialog.remove();if(trigger.isConnected)trigger.focus({preventScroll:true});};
      cancel.onclick=dismiss;
      dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
      dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
      confirm.onclick=()=>{
        if(!dialog.open||!freshScope()||!trigger.isConnected)return dismiss();
        confirm.disabled=true;
        const out=h.endByParticipant(eng,id,actorId,{confirmed:true});
        if(!out.ok){dialog.querySelector('[role=status]').textContent=out.msg;confirm.disabled=false;return;}
        dismiss();this.closeModal();this.renderAll();this.toast(out.msg,'jade');
      };
      dialog.showModal();cancel.focus({preventScroll:true});
    });
    sheet.querySelector('#m342OfficeCasePlay')?.addEventListener('click',()=>{
      const prev=currentSelection();
      openPersonal(this,id,{returnCase:()=>this.openRelationshipCase(id,feedback,prev)});
    });
    sheet.querySelectorAll('[data-office-family-child]').forEach(btn=>btn.addEventListener('click',()=>{
      const state=currentSelection(),key=btn.dataset.officeFamilyChild;
      const roster=familyRoster(eng,h,ledgerCase(eng,h,id)||{});
      const info=roster?.children.find(r=>r.key===key);
      if(!info)return this.toast('这份家庭子女资料已更新。','warn');
      const viewer=[c.owner,c.partner].find(p=>p?.id&&(info.entry.parents.some(x=>x.id===p.id)||info.entry.careIds.includes(p.id)));
      this.openChildLife(key,viewer?.id||null,()=>{
        this.openRelationshipCase(id,feedback,state);
        [...sheet.querySelectorAll('[data-office-family-child]')].find(el=>el.dataset.officeFamilyChild===key)?.focus({preventScroll:true});
      });
    }));
    document.getElementById('officeClose').addEventListener('click',()=>this.closeModal());
    document.querySelectorAll('[data-office-act]').forEach(btn=>btn.addEventListener('click',async()=>{
      if(!freshScope())return;
      const action=btn.dataset.officeAct;
      const selection={person:document.getElementById('officePerson')?.value,tone:document.getElementById('officeTone')?.value,peer:document.getElementById('officePeer')?.value,interaction:interaction.value};
      if(action==='apply'&&plan?.kind==='split'&&window.ChildCustody.choices(eng,c.family).length){
        this.openAdviseDivorceModal(c.family.id,{onCancel:()=>this.openRelationshipCase(id,feedback,selection),
          onConfirm:custody=>h.deskAction(eng,id,action,{...selection,custody})});
        return;
      }
      if(action==='apply'&&(!await this.confirmDialog({title:'关系变更确认',message:'确认执行已经协商好的关系变更？',tone:'warn'})||!btn.isConnected||!freshScope()))return;
      const result=h.deskAction(eng,id,action,selection);
      this.toast(result.msg,result.ok&&result.success!==false?'jade':'warn');
      if(result.removed){
        this.closeModal();
        this.renderAll();
      }else if(result.ok){
        this.renderAll();
        this.openRelationshipCase(id,result.msg,selection);
        if(action.startsWith('paid_')){
          document.getElementById('officeFeedback')?.focus();
        }else document.querySelector(`[data-office-act="${action}"]`)?.focus({preventScroll:true});
      }
    }));
  };
})();
