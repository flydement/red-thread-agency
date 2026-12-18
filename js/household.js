'use strict';

/* Adult, opt-in family story state. A household card is not a change in legal marital status. */
(function () {
  const LIMIT=3;
  const cap=(v,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v));
  const isAdult=p=>Boolean(p&&Number.isFinite(p.age)&&p.age>=18);
  const roles=new Set(['male','female']);
  const states={hidden:'未公开',discovered:'已发现 · 待协商',open:'三方自愿开放',pressured:'迫于压力维持 · 非自愿'};
  const list=m=>Array.isArray(m?.outsideRelations)?m.outsideRelations:[];
  const adults=eng=>window.CountyChronicle.data(eng.state).adults===true;
  const valid=(eng,m)=>Boolean(m && !eng.isMarriageArchived(m) && isAdult(m.male)&&isAdult(m.female)&&m.male.id!==m.female.id);
  const partnerKey=role=>role==='male'?'female':'male';
  const getMarriage=(eng,id)=>(eng.state.marriages||[]).find(m=>m?.id===id);
  const canSee=caseRow=>caseRow?.state!=='hidden'&&Boolean(states[caseRow?.state]);
  const canOpen=(m,row)=>Boolean(!m.forced&&!row.pendingNewPartner&&!row.coerced&&row.consent?.lead===true&&row.consent?.partner===true&&row.consent?.third===true);

  function getVisible(eng,m) {
    if(!adults(eng)||!valid(eng,m))return [];
    return list(m).filter(row=>row?.id&&roles.has(row.lead)&&isAdult(row.person)&&canSee(row)).slice(0,LIMIT);
  }
  function getHidden(eng,m) {
    if(!adults(eng)||!valid(eng,m))return [];
    return list(m).filter(row=>row?.id&&roles.has(row.lead)&&isAdult(row.person)&&row.state==='hidden').slice(0,LIMIT);
  }
  function getAlerts(eng) {
    if(!adults(eng))return [];
    return (eng.state.marriages||[]).flatMap(m=>getVisible(eng,m)
      .filter(row=>!row.pendingNewPartner&&(row.state==='discovered'||(row.state==='pressured'&&eng.state.day>=(row.reviewOn||Infinity))))
      .map(row=>({marriage:m,row})));
  }

  function registerOutside(eng,m,lead,gender,mode,rng=Math.random) {
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!['M','F'].includes(gender))return {ok:false,msg:'需要有效的成年夫妻，且已开启成人剧情。'};
    if(list(m).length>=LIMIT)return {ok:false,msg:'这户已有 3 段在场第三方关系，须先结束一段。'};
    const key=partnerKey(lead);
    const person=eng.generateRandomCharacter('park',{forceRandom:true,gender});
    person.age=Math.max(person.age||0,22);
    person.status='household_other';
    person.orientation=person.gender===m[lead].gender?'same_sex':'hetero';
    // When the generator picked a youth template, rebuild the current adult visual.
    if(person.look?.templateId?.includes('_teen_')){
      person.look=null;
      window.PortraitEngine.resolveLook(person);
    }
    const trustOf=p=>Number.isFinite(p.trust)?p.trust:58;
    const willingness={
      lead:true,
      partner:!m.forced&&rng()<cap(.16+(trustOf(m[key])-55)*.006+((m.satisfaction||55)-55)*.005,.07,.56),
      third:rng()<.78
    };
    if(mode==='all') Object.assign(willingness,{partner:true,third:true});
    if(mode==='partner_no') Object.assign(willingness,{partner:false,third:true});
    if(mode==='third_no') Object.assign(willingness,{partner:true,third:false});
    const row={id:'outside_'+(eng.uid++),lead,person,state:'hidden',consent:willingness,startDay:eng.state.day,decisions:[]};
    m.outsideRelations=[...list(m),row];
    m.outsideNextDay=eng.state.day+7;
    return {ok:true,msg:'已加入一段尚未曝光的测试关系。',row};
  }

  const secretModes={
    match:{label:'匹配引荐',fee:600,edge:.14},
    direct:{label:'直接邀请',fee:1000,edge:0},
    force:{label:'强扭',cost:800}
  };
  const secretHistory=person=>Array.isArray(person?.relationshipHistory)?person.relationshipHistory.filter(x=>x?.kind==='unfaithful'||x?.kind==='third'):[];

  function historyConcern(viewer,target) {
    const history=secretHistory(target);
    if(!isAdult(viewer)||!isAdult(target)||!history.length)return null;
    // Stable per pair. Re-opening the matchboard never re-rolls the reaction.
    const key=String(viewer.id)+'|'+String(target.id);
    let hash=2166136261;
    for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619);
    const unfaithful=history.some(entry=>entry.kind==='unfaithful');
    const strict=viewer.preferNoEx||['honest','traditional','mama'].includes(viewer.mainTrait);
    const chance=(unfaithful?.48:.34)+(strict?.21:0)+Math.min(.12,(history.length-1)*.04);
    return (hash>>>0)/4294967296<chance?{penalty:unfaithful?22:16,reason:unfaithful?'介意对方有过不忠记录':'介意对方曾是第三者'}:null;
  }

  function secretCandidates(eng,m,lead,mode='match',{includeSameSex=false}={}) {
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead))return [];
    const issuer=m[lead], spouse=m[partnerKey(lead)];
    const accepts=(p,q)=>(p.orientation==='same_sex')===(p.gender===q.gender);
    const currentIds=new Set(eng.state.marriages.flatMap(p=>[p.male?.id,p.female?.id,...list(p).map(r=>r.person?.id)]));
    for(const d of eng.state.dating||[]){currentIds.add(d.male?.id);currentIds.add(d.female?.id);}
    return eng.state.members.filter(p=>isAdult(p)&&p.status==='single'&&!p.needsParentConfirm&&
      !currentIds.has(p.id)&&p.id!==issuer.id&&p.id!==spouse.id&&!window.FamilyLife.related(eng,p.id,issuer.id)&&(mode==='force'?(includeSameSex===true||p.gender!==issuer.gender):(accepts(p,issuer)&&accepts(issuer,p))))
      .map(person=>{
        const theirs=eng.evaluateOneSide(person,issuer).total;
        const ours=eng.evaluateOneSide(issuer,person).total;
        const score=Math.round((theirs*2+ours)/3);
        const traitBonus=person.mainTrait==='flirtatious'?.28:0;
        const base=cap(.20+(score-45)*.01+((person.willingness||55)-55)*.003+traitBonus,traitBonus?.55:.08,traitBonus?.88:.78);
        return {person,score,base};
      }).sort((a,b)=>b.score-a.score||a.person.id.localeCompare(b.person.id));
  }

  function secretRecruitReason(eng,m,lead) {
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead))return '仅限已开启成年剧情的在婚家庭。';
    if(list(m).length>=LIMIT)return '这户家庭已有 3 段关系，没有更多邀请名额。';
    return '';
  }
  function recruitSecretCandidates(eng,mid,lead,mode='match',{includeSameSex=false}={}) {
    const m=getMarriage(eng,mid),reason=secretRecruitReason(eng,m,lead);
    if(reason)return {ok:false,msg:reason};
    if(!Object.hasOwn(secretModes,mode))return {ok:false,msg:'请选择有效的邀请模式。'};
    const issuer=m[lead],opposite=issuer.gender==='M'?'F':'M';
    const same=mode!=='force'&&issuer.orientation==='same_sex';
    const genders=mode==='force'&&includeSameSex===true?[opposite,issuer.gender,issuer.gender]:Array(3).fill(same?issuer.gender:opposite);
    const ids=[];
    for(let i=0;i<genders.length;i++){
      const ch=eng.generateRandomCharacter(['ktv','dock_billiards','nightclub'][i],{forceRandom:true,gender:genders[i]});
      if(!isAdult(ch))continue;
      // Give the new characters suitable preferences; never edit any existing member.
      if(mode!=='force')ch.orientation=same?'same_sex':'hetero';
      Object.assign(ch,{status:'single',greeted:true,needsParentConfirm:false,paidRegFee:0,source:'社区推荐 · 成年单身'});
      eng.state.members.unshift(ch);
      ids.push(ch.id);
    }
    if(!ids.length)return {ok:false,msg:'这次没有符合条件的成年会员。'};
    eng.saveGame();
    return {ok:true,ids,msg:'社区推荐了 '+ids.length+' 位成年单身会员，已加入候选。'};
  }

  function inviteSecret(eng,mid,lead,personId,mode='match',rng=Math.random,{includeSameSex=false}={}) {
    const m=getMarriage(eng,mid);
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!Object.hasOwn(secretModes,mode))return {ok:false,msg:'仅限开启成年剧情的在婚家庭。'};
    if(list(m).length>=LIMIT)return {ok:false,msg:'这户家庭没有更多邀请名额。'};
    const target=secretCandidates(eng,m,lead,mode,{includeSameSex}).find(c=>c.person.id===personId);
    if(!target)return {ok:false,msg:'这位会员已不在可邀请名单中，请重新选择。'};
    const forced=mode==='force',terms=secretModes[mode];
    if(forced&&eng.state.money<terms.cost)return {ok:false,msg:'现金不足 ¥'+terms.cost+'，尚未发起强扭。'};
    if(!forced&&(target.person.secretInvitationPreference===false||rng()>=cap(target.base+terms.edge,.08,.92))){
      eng.saveGame();
      return {ok:false,msg:'对方拒绝了邀请，未建立关系，也没有收入。'};
    }
    const person=target.person;
    const row={id:'outside_'+(eng.uid++),lead,person,state:'hidden',privateInvite:true,inviteMode:mode,
      matchScore:target.score,coerced:forced,consent:{lead:true,partner:false,third:!forced},startDay:eng.state.day,decisions:[]};
    m.outsideRelations=[...list(m),row];
    m.outsideNextDay=eng.state.day+7;
    person.status='household_other';
    const st=eng.state;
    st.members=st.members.filter(ch=>ch.id!==person.id);
    st.friends=(st.friends||[]).filter(f=>f.male?.id!==person.id&&f.female?.id!==person.id);
    for(const bond of Object.keys(st.pairBonds||{}))if(bond.split('|').includes(person.id))delete st.pairBonds[bond];
    if(st.selectedMaleId===person.id)st.selectedMaleId=st.members.find(ch=>ch.gender==='M')?.id||null;
    if(st.selectedFemaleId===person.id)st.selectedFemaleId=st.members.find(ch=>ch.gender==='F')?.id||null;
    if(forced){
      st.money-=terms.cost;
      st.stats.totalExpense=(st.stats.totalExpense||0)+terms.cost;
      st.stats.privateForcedInvites=(st.stats.privateForcedInvites||0)+1;
      eng.addEventLog('委托支出','调解操作费用 −¥'+terms.cost.toLocaleString(),'general');
      eng.saveGame();
      return {ok:true,row,fee:0,msg:'已强扭建立受压关系，支出 ¥'+terms.cost.toLocaleString()+'。没有取得对方同意，不会算作自愿交往。'};
    }
    st.money+=terms.fee;
    st.stats.privateInviteIncome=(st.stats.privateInviteIncome||0)+terms.fee;
    eng.addEventLog('委托收入','私人委托服务费 +¥'+terms.fee.toLocaleString(),'general');
    eng.saveGame();
    return {ok:true,row,fee:terms.fee,msg:'对方已同意。关系尚未公开，事务所收到 ¥'+terms.fee.toLocaleString()+'。'};
  }

  function recordExposure(eng,m,row) {
    const lead=m[row.lead];
    function append(person,kind,other) {
      const history=secretHistory(person);
      if(history.some(x=>x.id===row.id&&x.kind===kind))return;
      person.relationshipHistory=[...history,{id:row.id,kind,otherId:other.id,otherName:other.name,
        coerced:kind==='third'&&(row.coerced===true||row.wasCoerced===true),day:eng.state.day,date:eng.getDateString()}];
    }
    append(lead,'unfaithful',row.person);
    append(row.person,'third',lead);
  }

  const continuations=person=>Array.isArray(person?.privateContinuations)?person.privateContinuations:[];

  function carryOverCandidates(m) {
    if(!isAdult(m?.male)||!isAdult(m?.female)||m.male.id===m.female.id)return [];
    const people=new Set([m.male.id,m.female.id,...list(m).map(r=>r.person?.id)]);
    const ids=new Set(list(m).map(r=>r.id));
    const available=[...roles].flatMap(lead=>continuations(m[lead]).map(row=>({lead,row})))
      .sort((a,b)=>(a.row?.startDay||0)-(b.row?.startDay||0));
    return available.filter(({row})=>{
      if(!row?.id||!isAdult(row.person)||!row.person.id||!Object.hasOwn(states,row.state)||
         people.has(row.person.id)||ids.has(row.id))return false;
      people.add(row.person.id);ids.add(row.id);
      return true;
    });
  }

  function attachContinuations(m) {
    const candidates=carryOverCandidates(m).slice(0,Math.max(0,LIMIT-list(m).length));
    if(!candidates.length)return;
    for(const {row,lead} of candidates){
      m[lead].privateContinuations=continuations(m[lead]).filter(r=>r.id!==row.id);
      if(row.revealedOn!=null)row.previousRevealedOn=row.revealedOn;
      delete row.revealedOn;
      delete row.deskDisclosed;
      row.lead=lead;
      row.carriedIntoMarriage=m.id;
      row.pendingNewPartner=true;
      row.consent={...row.consent,partner:null};
      if(row.desk)delete row.desk.plan;
      m.outsideRelations=[...list(m),row];
    }
    clearPressure(m);
  }

  function privateInvites(eng,mid,lead) {
    const m=getMarriage(eng,mid);
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead))return [];
    return list(m).filter(row=>row.privateInvite&&row.state==='hidden'&&row.lead===lead);
  }

  function portraitTarget(eng,scope) {
    if(!adults(eng)||!scope?.rowId)return null;
    if(scope.desk===true)return deskCases(eng).find(c=>c.id===scope.rowId)?.row.person||null;
    if(scope.ownerId){
      const owner=eng.findCharacterTarget(scope.ownerId)?.char;
      return continuations(owner).find(r=>r.id===scope.rowId)?.person||null;
    }
    const m=getMarriage(eng,scope.mid);
    return [...getVisible(eng,m),...privateInvites(eng,scope.mid,scope.lead)].find(r=>r.id===scope.rowId)?.person||null;
  }
  function closeContinuation(eng,person,id) {
    if(!adults(eng))return {ok:false,msg:'请先开启成年关系剧情。'};
    const row=continuations(person).find(r=>r.id===id);
    if(!row)return {ok:false,msg:'没有找到这段关系。'};
    person.privateContinuations=continuations(person).filter(r=>r!==row);
    window.SecretFamily.cancelForRow(eng,row.id);
    release(eng,row,'结束原关系后重新登记');
    eng.saveGame();
    return {ok:true,msg:'已结束联系，对方回到会员池；个人经历仍保留。'};
  }

  // Public invitations also carry a publication date, but are not discoveries.
  const isExposure=row=>Boolean(row?.id&&roles.has(row.lead)&&isAdult(row.person)&&
    row.revealedOn!=null&&row.state!=='hidden'&&!row.publicInvite);

  function firstDatingCandidate(eng,m,lead) {
    // Stable sort keeps insertion order for relationships established on the same day.
    return list(m).filter(r=>r?.lead===lead&&r.id&&Object.hasOwn(states,r.state)&&
      !r.coerced&&r.consent?.lead!==false&&r.consent?.third===true&&isAdult(r.person)&&
      !window.FamilyLife.related(eng,m[lead]?.id,r.person.id))
      .sort((a,b)=>(a.startDay||0)-(b.startDay||0))[0]||null;
  }

  function prepareSecretSplit(eng,m,exposedRowId) {
    if(!adults(eng))return null;
    const rows=list(m);
    const exposed=rows.find(r=>r.id===exposedRowId&&isExposure(r))||
      rows.find(r=>r.id===m.deskAgreementId&&isExposure(r))||
      [...rows].reverse().filter(isExposure).sort((a,b)=>b.revealedOn-a.revealedOn)[0];
    if(!exposed)return null;
    const first=firstDatingCandidate(eng,m,exposed.lead);
    recordExposure(eng,m,exposed);
    // An earlier secret becomes public only when it takes the dating slot.
    if(first?.state==='hidden'){
      recordExposure(eng,m,first);
      window.SecretFamily.expose(eng,first.id,m);
    }
    window.FamilyLife.rememberHousehold(eng,m);
    window.FamilyGrowth.syncHousehold(m);
    for(const row of rows)careAfterLeaving(m,row);
    if((m.children||[]).some(child=>child?.householdOrigin)){
      (m.countyRelationship ||= {}).carePlan='原家庭结构已改变；维持孩子日常，再重新协商照护。';
    }
    m.outsideRelations=[];
    clearPressure(m);
    return {rows,lead:exposed.lead,first};
  }

  function finishSecretSplit(eng,split,returned) {
    const {rows,lead,first}=split;
    for(const row of rows){
      if(row===first)continue;
      const owner=returned[row.lead==='male'?0:1];
      owner.privateContinuations=[...continuations(owner),row];
    }
    if(!first)return null;
    const from=returned[lead==='male'?0:1],to=first.person;
    return startOutsideDating(eng,from,to,first,'原婚姻结束后，经双方已有的交往意愿，开始公开交往。');
  }

  function startOutsideDating(eng,from,to,relationship,note) {
    from.status='dating';to.status='dating';
    const st=eng.state;
    st.members=st.members.filter(ch=>ch.id!==from.id&&ch.id!==to.id);
    if([from.id,to.id].includes(st.selectedMaleId))st.selectedMaleId=st.members.find(ch=>ch.gender==='M')?.id||null;
    if([from.id,to.id].includes(st.selectedFemaleId))st.selectedFemaleId=st.members.find(ch=>ch.gender==='F')?.id||null;
    const dating={id:'date_'+(eng.uid++),male:from.gender==='F'&&to.gender==='M'?to:from,
      female:from.gender==='F'&&to.gender==='M'?from:to,affection:62,compatibility:relationship.matchScore||60,dates:0,
      daysDating:0,weeksDating:0,lastChatDay:-1,lastDateDay:-1,startedDate:eng.getDateString(),
      lastEventNote:note,unrevealedSecrets:[]};
    st.dating.unshift(dating);
    st.stats.datingStarted=(st.stats.datingStarted||0)+1;
    return dating;
  }

  function reveal(eng,m,row,rng=Math.random) {
    if(!adults(eng)||!valid(eng,m)||row?.state!=='hidden'||!list(m).includes(row)||!isAdult(row.person))return {ok:false,msg:'目前没有可曝光的关系。'};
    row.state='discovered';row.revealedOn=eng.state.day;
    window.SecretFamily.expose(eng,row.id,m);
    if(row.pendingNewPartner)row.pendingNewPartner=false;
    m.satisfaction=cap((m.satisfaction||0)-8);
    m.compatibility=cap((m.compatibility||0)-5,5);
    if(row.privateInvite){
      // A spouse who was unaware has not refused an open arrangement.
      row.consent={...row.consent,partner:null};
      recordExposure(eng,m,row);
      const baseRisk=cap(.84+(55-(m.satisfaction||55))*.004+(list(m).length-1)*.025,.76,.96);
      const risk=baseRisk*(row.coerced?pressureSupportRisk(eng,row,'hidden'):1);
      if(rng()<risk){
        const done=eng.adviseDivorce(m.id,{exposedRowId:row.id});
        if(done.ok){
          const history=window.CountyChronicle.data(eng.state).history;
          history.unshift({day:eng.state.day,title:'私下关系曝光 · 离婚',note:done.msg,adult:true});
          if(history.length>25)history.length=25;
          eng.emit('toast',{type:'warn',text:'一段私下关系曝光并导致离婚，可到县城来信查看。'});
          eng.saveGame();
          return {...done,divorced:true};
        }
      }
    }
    return {ok:true,msg:'新出现一件待协商的家庭关系，可到「县城来信」或家庭面板处理。'};
  }

  function release(eng,row,reason) {
    const person=row?.person;
    if(!isAdult(person)||!person.id)return;
    const members=eng.state.members||[];
    if(members.some(c=>c?.id===person.id))return;
    const ch={...person,status:'single',source:reason};
    members.push(ch);
  }
  function careAfterLeaving(m,row) {
    if(m.familyChildPlan?.outsideId===row.id) delete m.familyChildPlan;
    for(const child of m.children||[]){
      if(!Array.isArray(child?.householdCareIds)||!child.householdCareIds.includes(row.person.id)) continue;
      child.householdCareIds=child.householdCareIds.filter(id=>id!==row.person.id);
      child.householdCareStatus='成年人离开同住，照护待重新协商';
    }
  }

  function endMarriage(eng,m) {
    delete m.spousePregnancyPlan;
    window.FamilyLife.rememberHousehold(eng,m);
    window.FamilyGrowth.syncHousehold(m);
    const rows=list(m);
    for(const row of rows) {
      careAfterLeaving(m,row);
      if(row.carriedIntoMarriage===m.id||window.SecretFamily.hasPrivate(eng,row.id)){
        const owner=m[row.lead];
        if(owner&&!continuations(owner).some(r=>r.id===row.id))owner.privateContinuations=[...continuations(owner),row];
      }else release(eng,row,'原关系已结束，独立登记');
    }
    if((m.children||[]).some(child=>child?.householdOrigin)) {
      (m.countyRelationship ||= {}).carePlan='原家庭结构已改变；先维持孩子日常，再重新协商照护。';
    }
    m.outsideRelations=[];
    clearPressure(m);
  }

  function consequences(eng,m,row,act) {
    const old=Number(m.satisfaction)||0, co=Number(m.compatibility)||0;
    const partner=m[partnerKey(row.lead)], before=Number(partner.trust)||0;
    if(act==='open'){
      row.state='open';
      row.reviewOn=null;
      m.satisfaction=cap(old+4);m.compatibility=cap(co+3,5);
      partner.trust=cap(before+3);
    }else if(act==='pressure'){
      row.state='pressured';row.reviewOn=eng.state.day+7;
      m.satisfaction=cap(old-12);m.compatibility=cap(co-8,5);
      partner.trust=cap(before-15);
      partner.countyHouseholdPressure=true;
    }else{
      m.satisfaction=cap(old+4);m.compatibility=cap(co+2,5);
      partner.trust=cap(before+3);
    }
    delete m.countyHouseholdIgnored;
  }
  function clearPressure(m) {
    for(const role of roles){
      if(m[role] && !list(m).some(r=>!r?.pendingNewPartner&&r?.state==='pressured'&&partnerKey(r.lead)===role)) delete m[role].countyHouseholdPressure;
    }
  }

  const pressureOpenPrice=100000;
  const openReviewable=row=>row?.state==='discovered'||row?.state==='open'&&row.pendingNewPartner;
  function openEligibility(eng,m,row) {
    if(!getVisible(eng,m).includes(row)||!openReviewable(row))return '须为已公开、待协商的关系。';
    if(m.forced)return '受压婚姻不能登记为三方自愿开放。';
    const pause=Math.max(0,(Number(row.contactPausedUntil)||0)-eng.state.day);
    if(pause)return `已约定冷静期，还需 ${pause} 天。`;
    if(row.coerced)return '第三者尚未自愿继续，请先到台账询问本人意愿。';
    return '';
  }
  function openReason(eng,m,row) {
    const blocked=openEligibility(eng,m,row);
    if(blocked)return blocked;
    const names={lead:'发起方',partner:row.pendingNewPartner?'新配偶':'配偶',third:'第三者'};
    const missing=Object.keys(names).filter(key=>row.consent?.[key]!==true);
    return missing.length?'尚未同意：'+missing.map(key=>names[key]+(row.consent?.[key]===false?'（已拒绝）':'（待确认）')).join('、')+'。':'';
  }
  function reconfirmOpen(eng,mid,rid,role,rng=Math.random) {
    const m=getMarriage(eng,mid),row=getVisible(eng,m).find(x=>x.id===rid);
    if(!openReviewable(row)||m.forced)return {ok:false,msg:'当前关系不能登记自愿开放。'};
    if((Number(row.contactPausedUntil)||0)>eng.state.day)return {ok:false,msg:'冷静期内不重新询问。'};
    const people={lead:m[row.lead],partner:m[partnerKey(row.lead)],third:row.person};
    if(!Object.hasOwn(people,role))return {ok:false,msg:'请选择一位当事人。'};
    if(role==='third'&&row.coerced)return {ok:false,msg:'先在台账取得第三者自愿继续的答复。'};
    const person=people[role];
    const c={row};
    const yes=deskWilling(c,person,rng,role==='partner'?.27:.58,'openRelationshipPreference');
    row.consent={...row.consent,[role]:yes};
    if(row.desk)row.desk.plan=null;
    (row.decisions||=[]).push({day:eng.state.day,act:'ask_open',role,yes});
    eng.saveGame();
    return {ok:true,msg:`${person.name}${yes?'同意自愿开放。':'没有同意自愿开放。'}`};
  }
  function registerVoluntaryOpen(eng,mid,rid,rng=Math.random) {
    const m=getMarriage(eng,mid),row=getVisible(eng,m).find(x=>x.id===rid);
    const blocked=openEligibility(eng,m,row);
    if(blocked)return {ok:false,msg:blocked};
    for(const role of ['lead','partner','third']){
      // Confirm only unanswered votes; a recorded refusal is never rerolled here.
      if(row.consent?.[role]==null)reconfirmOpen(eng,mid,rid,role,rng);
    }
    return resolve(eng,mid,rid,'open');
  }
  function pressureOpenStatus(eng,m,row) {
    if(!getVisible(eng,m).includes(row)||!openReviewable(row))return null;
    const reason=m.forced?'这段婚姻本身仍受压，不能走这个选项。':
      (Number(row.contactPausedUntil)||0)>eng.state.day?'冷静期内不可办理。':
      row.coerced||row.consent?.lead!==true||row.consent?.third!==true?'仅配偶未同意时可用；发起方和第三者必须自愿。':
      row.consent?.partner===true&&!row.pendingNewPartner?'配偶已同意，可免费登记自愿开放。':
      row.consent?.partner!==false?'先确认配偶的答复。':
      eng.state.money<pressureOpenPrice?'现金不足 ¥100,000。':'';
    return {cost:pressureOpenPrice,reason};
  }
  function payPressureOpen(eng,mid,rid) {
    const m=getMarriage(eng,mid),row=getVisible(eng,m).find(x=>x.id===rid);
    const info=pressureOpenStatus(eng,m,row);
    if(!info||info.reason)return {ok:false,msg:info?.reason||'当前关系不适用受压开放。'};
    eng.state.money-=info.cost;
    eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+info.cost;
    row.pendingNewPartner=false;
    if(!pressureSupportActive(eng,row))delete row.supportTier;
    row.supportUntil=Math.max(Number(row.supportUntil)||0,eng.state.day+30);
    if(row.desk)row.desk.plan=null;
    consequences(eng,m,row,'pressure');
    (row.decisions||=[]).push({day:eng.state.day,act:'paid_pressure_open',amount:info.cost});
    eng.saveGame();
    return {ok:true,msg:'已支出 ¥100,000 登记受压开放。配偶仍未同意，维系效果持续 30 天，不能保证关系继续。'};
  }

  function resolve(eng,mid,rid,act) {
    const m=getMarriage(eng,mid);
    const row=getVisible(eng,m).find(x=>x.id===rid);
    if(!row)return {ok:false,msg:'这段关系尚未公开、已结束，或成人剧情已关闭。'};
    if(act==='divorce'){
      const res=eng.adviseDivorce(m.id,{exposedRowId:row.id});
      return res.ok&&!res.privateSplit?{...res,msg:'夫妻已离异并回到牵线池；第三方也不再占用这户家庭。'}:res;
    }
    if(act==='open'){
      const reason=openReason(eng,m,row);
      if(reason)return {ok:false,msg:reason};
      row.pendingNewPartner=false;
      if(row.state==='discovered')consequences(eng,m,row,'open');
      if(row.desk)row.desk.plan=null;
    }else if(act==='pressure'){
      if(row.pendingNewPartner||row.state!=='discovered'||row.consent?.third!==true||canOpen(m,row))return {ok:false,msg:'这个情形不能选择维持在压力下的同住。'};
      consequences(eng,m,row,'pressure');
    }else if(act==='end'){
      window.FamilyGrowth.syncHousehold(m);
      m.outsideRelations=list(m).filter(x=>x!==row);
      window.SecretFamily.cancelForRow(eng,row.id);
      careAfterLeaving(m,row);
      release(eng,row,'家庭关系已结束，独立登记');
      consequences(eng,m,row,'end');
      attachContinuations(m);
    }else return {ok:false,msg:'没有这个处理选项。'};
    clearPressure(m);
    (row.decisions ||= []).push({day:eng.state.day,act});
    eng.saveGame();
    const msg={
      open:'第三方已与夫妻并排显示；这是三方自愿的开放安排，不改变法定夫妻记录。',
      pressure:'第三方留在家庭中；配偶处于压力下，信任、满意与契合下降，之后可能自动分开。',
      end:'已结束第三方关系。对方从家庭卡片移除，作为独立会员重新登记。'
    }[act];
    return {ok:true,msg};
  }

  function inviteOpen(eng,mid,lead,gender,opts={}) {
    const m=getMarriage(eng,mid);
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!['M','F'].includes(gender))return {ok:false,msg:'请进入已开启成人剧情的成年家庭。'};
    if(list(m).length>=LIMIT)return {ok:false,msg:getVisible(eng,m).length>=LIMIT?'夫妻两人加三位第三方，最多五人。':'目前没有可用的邀请名额。'};
    if(opts.force===true){
      const cost=secretModes.force.cost;
      if(eng.state.money<cost)return {ok:false,msg:'现金不足 ¥'+cost+'，未发出公开强制邀请。'};
      const res=registerOutside(eng,m,lead,gender,'all');
      if(!res.ok)return res;
      const row=res.row;
      Object.assign(row,{publicInvite:true,coerced:true,revealedOn:eng.state.day,consent:{lead:true,partner:false,third:false}});
      consequences(eng,m,row,'pressure');
      row.person.trust=cap((Number(row.person.trust)||0)-12);
      row.decisions.push({day:eng.state.day,act:'public_force'});
      eng.state.money-=cost;
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+cost;
      eng.saveGame();
      return {ok:true,row,msg:'已支出 ¥'+cost+' 公开强制邀请。家庭卡显示受压关系，不算三方自愿。'};
    }
    if(m.forced||list(m).some(row=>row?.state==='pressured'))return {ok:false,msg:'先处理现有的勉强关系，不能把压力当作同意。'};
    // Sandbox can supply a prepared test response. Formal play always keeps independent stances.
    const test=eng.canUseSandboxTools()&&['all','partner_no','third_no'].includes(opts.fixture)?opts.fixture:null;
    const rng=Math.random;
    const willing = (person,offset=0) => {
      if (typeof person.openRelationshipPreference==='boolean')return person.openRelationshipPreference;
      const trust=Number.isFinite(person.trust)?person.trust:55;
      return rng()<cap(.34+(trust-55)*.005+((m.compatibility||55)-55)*.007+offset,.08,.88);
    };
    const leadOK=test?true:willing(m[lead],.22);
    const partnerOK=test?test!=='partner_no':willing(m[partnerKey(lead)]);
    const guestOK=test?test!=='third_no':rng()<.75;
    if(!(leadOK&&partnerOK&&guestOK)){
      const refused=!leadOK?m[lead].name:(!partnerOK?m[partnerKey(lead)].name:'受邀者');
      eng.saveGame();return {ok:false,msg:refused+'没有同意。没有新增关系，也没有改为开放。'};
    }
    const res=registerOutside(eng,m,lead,gender,'all',rng);
    if(!res.ok)return res;
    res.row.state='open';
    res.row.publicInvite=true;
    res.row.revealedOn=eng.state.day;
    (res.row.decisions ||= []).push({day:eng.state.day,act:'public_invite'});
    // Accepted invitations occupy a household slot but are not repeatable satisfaction bonuses.
    eng.saveGame();
    return {ok:true,row:res.row,msg:'三人都同意；受邀者已公开加入家庭面板，不需要先走曝光剧情。'};
  }

  function normalizeMarriage(m) {
    if(!m)return;
    const used=new Set();
    m.outsideRelations=list(m).filter(row=>{
      if(!row?.id||!roles.has(row.lead)||!Object.hasOwn(states,row.state)||!isAdult(row.person)||!row.person.id||
        row.person.id===m.male?.id||row.person.id===m.female?.id||used.has(row.person.id))return false;
      used.add(row.person.id);
      return true;
    }).slice(0,LIMIT);
    clearPressure(m);
  }

  function weekly(eng,rng=Math.random) {
    if(!adults(eng))return 0;
    const day=eng.state.day;
    let revealed=0;
    for(const m of [...(eng.state.marriages||[])]){
      if(!valid(eng,m))continue;
      const entries=list(m);
      // No bias by sex/gender/orientation: willingness and ongoing strain drive the story.
      const review=entries.find(x=>!x?.pendingNewPartner&&x?.state==='pressured'&&x.reviewOn<=day);
      if(review){
        const baseRisk=cap(.23+(55-(m.satisfaction||0))*.009,.12,.65);
        const risk=baseRisk*pressureSupportRisk(eng,review,'public');
        if(rng()<risk){
          const done=eng.adviseDivorce(m.id);
          if(done.ok){
            const history=window.CountyChronicle.data(eng.state).history;
            history.unshift({day,title:'长期受压 · 协议离婚',note:'受压维持的家庭关系最终结束，当事人重新登记。',adult:true});
            if(history.length>25)history.length=25;
            eng.emit('toast',{type:'warn',text:'一户持续受压的家庭已协议离婚，后续可在县城来信查看。'});
            eng.saveGame();
          }
          continue;
        }
        m.satisfaction=cap((m.satisfaction||0)-5);m.compatibility=cap((m.compatibility||0)-3,5);
        review.reviewOn=day+7;
      }
      for(const row of entries){
        if(!(row?.state==='hidden' && day>row.startDay && isAdult(row.person)))continue;
        const risk=cap((row.privateInvite?.26:.19)+(day-row.startDay)*.01+(m.compatibility<50?.09:0)+(row.privateInvite?(entries.length-1)*.04:0)+(row.coerced?.12:0),.18,.72);
        // Give the nine-month plan room to play out, without guaranteeing secrecy.
        const exposureRisk=window.SecretFamily.hasHiddenPending(eng,row.id)?risk*.10:risk;
        if(rng()<exposureRisk){
          const result=reveal(eng,m,row,rng);
          if(result.divorced)break;
          if(result.ok)revealed++;
        }
      }
      if(!getMarriage(eng,m.id))continue;
      if(entries.length<LIMIT && (m.monthsMarried||0)>=1 && day>=(m.outsideNextDay||0)){
        const stable=list(m).some(x=>x?.state==='open');
        const strain=cap(.035+(60-(m.satisfaction||0))*.0022+(m.compatibility<50?.045:0),.012,.19);
        if(!stable && rng()<strain){
          const role=rng()<.5?'male':'female';
          const spouse=m[role], gender=spouse.orientation==='same_sex' ? spouse.gender : (spouse.gender==='M'?'F':'M');
          registerOutside(eng,m,role,gender,'natural',rng);
        }
      }
    }
    if(revealed)eng.emit('toast',{type:'info',text:'县城来信有新的家庭协商。'});
    return revealed;
  }
  function sandboxAdd(eng,mid,lead,gender,mode) {
    if(!eng.canUseSandboxTools())return {ok:false,msg:'第三方关系测试仅限沙盒工具。'};
    const m=getMarriage(eng,mid);
    const result=registerOutside(eng,m,lead,gender,mode);
    if(result.ok) eng.saveGame();
    return result;
  }
  function sandboxReveal(eng,mid) {
    if(!eng.canUseSandboxTools())return {ok:false,msg:'曝光测试仅限沙盒工具。'};
    const m=getMarriage(eng,mid);
    const row=list(m).find(x=>x?.state==='hidden');
    const r=reveal(eng,m,row);
    if(r.ok)eng.saveGame();
    return r;
  }
  function sandboxReview(eng,mid,split=false) {
    if(!eng.canUseSandboxTools()||!adults(eng))return {ok:false,msg:'只可在沙盒工具演练复盘。'};
    const m=getMarriage(eng,mid);
    const row=getVisible(eng,m).find(x=>x.state==='pressured');
    if(!row)return {ok:false,msg:'没有处于压力下的在场关系。'};
    if(split)return resolve(eng,mid,row.id,'divorce');
    row.reviewOn=eng.state.day;
    m.satisfaction=cap((m.satisfaction||0)-5);
    m.compatibility=cap((m.compatibility||0)-3,5);
    eng.saveGame();
    return {ok:true,msg:'已模拟压力延续，当前家庭面板可重新处理。'};
  }
  const monthKey=s=>(s.year||1)*12+(s.month||1);
  function birthPair(m,row) {
    const people=[m?.[row?.lead],row?.person].filter(isAdult);
    const mother=people.find(ch=>ch.gender==='F'),father=people.find(ch=>ch.gender==='M');
    return window.FamilyLife.canStartPregnancy(mother)&&window.FamilyLife.canFatherBirth(father) ? {mother,father} : null;
  }
  function careCases(eng,m) {
    const visible=getVisible(eng,m);
    if(visible.some(row=>row.state==='pressured'))return [];
    return visible.filter(row=>row.state==='open'&&canOpen(m,row));
  }
  const familyActivities={
    outing:{label:'三人行 · 一起出游',cost:120,satisfaction:6,trust:4},
    talk:{label:'三方谈心 · 协商边界',cost:0,satisfaction:3,trust:6},
    cooking:{label:'一起做饭 · 三人家宴',cost:60,satisfaction:5,trust:5},
    stroll:{label:'河堤散步 · 放松聊天',cost:0,satisfaction:4,trust:3},
    film:{label:'看场电影 · 周末约会',cost:90,satisfaction:6,trust:3},
    craft:{label:'手工小课 · 完成共同作品',cost:100,satisfaction:5,trust:6},
    chores:{label:'家庭分工 · 排好家务',cost:0,satisfaction:2,trust:7},
    photo:{label:'拍张合照 · 留下纪念',cost:150,satisfaction:7,trust:4}
  };
  function familyActivityReason(eng,m,row,kind) {
    const a=Object.hasOwn(familyActivities,kind)?familyActivities[kind]:null;
    if(!a||!row||!careCases(eng,m).some(r=>r.id===row.id))return '只有三方自愿，且家中没有受压关系时，才能安排三人活动。';
    if(a.cost>0&&eng.state.money<a.cost)return '现金不足 ¥'+a.cost+'。';
    return '';
  }
  function runFamilyActivity(eng,mid,rid,kind) {
    const m=getMarriage(eng,mid), row=list(m).find(x=>x?.id===rid), reason=familyActivityReason(eng,m,row,kind);
    if(reason)return {ok:false,msg:reason};
    const a=familyActivities[kind];
    if(a.cost){
      eng.state.money-=a.cost;
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+a.cost;
    }
    m.satisfaction=cap((Number(m.satisfaction)||0)+a.satisfaction);
    for(const p of [m.male,m.female,row.person])p.trust=cap((Number(p.trust)||0)+a.trust);
    row.lastFamilyActivity={kind,label:a.label,date:eng.getDateString()};
    eng.saveGame();
    return {ok:true,msg:'已完成「'+a.label+'」：家庭满意度 +'+a.satisfaction+'，三人信任各 +'+a.trust+'（上限 100）。'};
  }
  const birthAvailable=(m,row)=>Boolean(birthPair(m,row));
  const hasChildPlan=m=>Boolean(m?.familyChildPlan);
  function childPlanOptions(eng,m,row) {
    let reason='';
    if(!row||!careCases(eng,m).some(r=>r.id===row.id)){
      reason='须为三方自愿开放，且家里没有其他受压关系，才能登记子女计划。';
    }else if(window.SpousePregnancy.householdHasPlan(eng,m)){
      reason='家庭正在执行夫妻怀孕计划，暂不能另开子女安排。';
    }else if(hasChildPlan(m)){
      reason='本家已有一项未完成的子女计划，剩余 '+childPlanRemaining(eng,m)+' 个月。';
    }else if((m.children||[]).length>=4){
      reason='本家现有子女已达游戏上限四位。';
    }
    const pair=reason?null:birthPair(m,row);
    const birthReason=reason||(pair?window.SpousePregnancy.activeForMother(eng,pair.mother.id)?
      '当前有重叠的子女安排，暂不能登记。':[m.male,m.female,row.person].some(person=>person.childPlanPreference===false)?
      '有人尚未同意生子计划，不能登记。':'':m[row.lead].gender===row.person.gender?
      '发起方和第三者是同性组合，可登记共同照护。':
      `不符合游戏内亲生计划的年龄条件（${window.FamilyLife.birthAgeLabel}），可登记共同照护。`);
    return {pair,birthReason,careReason:reason};
  }
  function planChild(eng,mid,rid,kind,{proposerId}={}) {
    if(!['birth','care'].includes(kind))return {ok:false,msg:'请选择亲生计划或共同照护已有孩子。'};
    const m=getMarriage(eng,mid),row=list(m).find(r=>r?.id===rid),eligibility=childPlanOptions(eng,m,row);
    const reason=kind==='birth'?eligibility.birthReason:eligibility.careReason;
    if(reason)return {ok:false,msg:reason};
    const pair=kind==='birth'?eligibility.pair:null;
    const proposer=proposerId==null?m[row.lead]:[m[row.lead],row.person].find(person=>person.id===proposerId);
    if(!proposer)return {ok:false,msg:'只有该关系的当事人可以提出子女计划。'};
    const careIds=[m.male.id,m.female.id,row.person.id];
    m.familyChildPlan={kind,outsideId:row.id,proposerId:proposer.id,proposerName:proposer.name,due:monthKey(eng.state)+(kind==='birth'?9:1),careIds,
      parentIds:pair?[pair.mother.id,pair.father.id]:[],
      parentLabels:pair?[pair.mother.name,pair.father.name]:[]};
    eng.saveGame();
    return {ok:true,msg:kind==='birth'?'已记录亲生子女计划，9 个月后结算。':'已记录共同照护计划，下月将孩子纳入家庭。'};
  }
  const pressureSupportTiers=Object.freeze({
    basic:Object.freeze({label:'短期关照',cost:600,days:7,public:40,hidden:22}),
    followup:Object.freeze({label:'双周回访',cost:1500,days:14,public:50,hidden:30}),
    monthly:Object.freeze({label:'月度支持',cost:3200,days:30,public:60,hidden:40}),
    extended:Object.freeze({label:'两月支持',cost:6200,days:60,public:65,hidden:45})
  });
  const getPressureTier=id=>Object.hasOwn(pressureSupportTiers,id)?pressureSupportTiers[id]:null;
  const pressureSupportActive=(eng,row)=>Number.isFinite(row?.supportUntil)&&row.supportUntil>=eng.state.day;
  const pressureSupportRisk=(eng,row,kind)=>pressureSupportActive(eng,row)?
    1-(getPressureTier(row.supportTier)||pressureSupportTiers.basic)[kind]/100:1;
  function pressureSupportStatus(eng,m,row,tierId='basic') {
    if(!adults(eng)||!valid(eng,m)||!list(m).includes(row)||!isAdult(row?.person)||row.pendingNewPartner&&row.state!=='hidden'||
      !(row.state==='pressured'||row.state==='hidden'&&row.coerced===true))return null;
    const tier=getPressureTier(tierId);
    if(!tier)return null;
    const active=pressureSupportActive(eng,row),hidden=row.state==='hidden';
    const activeTier=active?(getPressureTier(row.supportTier)||pressureSupportTiers.basic):null;
    const reason=active?`当前「${activeTier.label}」生效至第 ${row.supportUntil} 天，到期后可续办。`:
      eng.state.money<tier.cost?`现金不足 ¥${tier.cost.toLocaleString()}。`:'';
    return {active,activeTier,reason,hidden,label:tier.label,cost:tier.cost,days:tier.days,hiddenReduction:tier.hidden,publicReduction:tier.public};
  }
  function payPressureSupport(eng,mid,rid,tierId='basic') {
    const m=getMarriage(eng,mid),row=list(m).find(r=>r?.id===rid),info=pressureSupportStatus(eng,m,row,tierId);
    if(!getPressureTier(tierId))return {ok:false,msg:'请选择有效的维系档位。'};
    if(!info||info.reason)return {ok:false,msg:info?.reason||'只可为仍在进行的受压关系支付维系费。'};
    eng.state.money-=info.cost;
    eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+info.cost;
    row.supportTier=tierId;
    row.supportUntil=(Number(eng.state.day)||0)+info.days;
    row.person.pressureSupportReceived=(Number(row.person.pressureSupportReceived)||0)+info.cost;
    (row.decisions||=[]).push({day:eng.state.day,act:'pressure_support',amount:info.cost,tier:tierId,until:row.supportUntil});
    eng.saveGame();
    const risk=info.hidden?'曝光后离婚':'复盘破裂',reduction=info.hidden?info.hiddenReduction:info.publicReduction;
    return {ok:true,msg:`已支付 ¥${info.cost.toLocaleString()} 维系费（${info.label}，${info.days} 天），${risk}风险相对降低 ${reduction}%，但不会改为自愿。`};
  }
  const pressureBirthCost=3000;
  function pressureBirthStatus(eng,m,row) {
    if(!row||row.pendingNewPartner||!(row.state==='pressured'||row.state==='discovered'&&row.coerced)||!getVisible(eng,m).includes(row))return null;
    let reason='';
    if(window.SpousePregnancy.householdHasPlan(eng,m)||window.SpousePregnancy.activeForMother(eng,birthPair(m,row)?.mother.id))
      reason='当前有重叠的子女安排，暂不能登记。';
    else if(hasChildPlan(m))reason='本家已有一项进行中的子女计划，剩余 '+childPlanRemaining(eng,m)+' 个月。';
    else if((m.children||[]).length>=4)reason='本家现有子女已达游戏上限四位。';
    else if(!birthPair(m,row))reason=`须为符合游戏内年龄条件的两位当事人（${window.FamilyLife.birthAgeLabel}）。`;
    else if(eng.state.money<pressureBirthCost)reason='现金不足，需支付 ¥'+pressureBirthCost.toLocaleString()+' 抚恤金。';
    return {reason,cost:pressureBirthCost};
  }
  function planPressureBirth(eng,mid,rid) {
    const m=getMarriage(eng,mid),row=getVisible(eng,m).find(r=>r.id===rid);
    const info=pressureBirthStatus(eng,m,row);
    if(!info||info.reason)return {ok:false,msg:info?.reason||'没有这段可登记的公开受压关系。'};
    const pair=birthPair(m,row);
    eng.state.money-=info.cost;
    eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+info.cost;
    row.person.pressureBirthSupport=(Number(row.person.pressureBirthSupport)||0)+info.cost;
    (row.decisions||=[]).push({day:eng.state.day,act:'pressure_birth',support:info.cost});
    m.familyChildPlan={kind:'pressure_birth',outsideId:row.id,due:monthKey(eng.state)+9,
      parentIds:[pair.mother.id,pair.father.id],parentLabels:[pair.mother.name,pair.father.name],support:info.cost};
    eng.saveGame();
    return {ok:true,msg:'已支付 ¥'+info.cost.toLocaleString()+' 抚恤金并登记游戏内强制生育计划，9 个月后结算。关系仍按原状态记录，不视为同意。'};
  }

  function finishChildPlan(eng,m) {
    const q=m?.familyChildPlan;
    if(!q||monthKey(eng.state)<q.due)return null;
    delete m.familyChildPlan;
    const row=list(m).find(r=>r?.id===q.outsideId),pressured=q.kind==='pressure_birth';
    const eligible=pressured?row&&getVisible(eng,m).includes(row):
      row?.state==='open'&&canOpen(m,row)&&!list(m).some(x=>x?.state==='pressured')&&
      (q.kind!=='birth'||![m.male,m.female,row.person].some(person=>person.childPlanPreference===false));
    if(!eligible||!valid(eng,m)||(m.children||[]).length>=4||!['birth','care','pressure_birth'].includes(q.kind))return {ok:false,msg:'照护计划的家庭条件已变化，本次不新增子女。'};
    const s=eng.state;
    const didBirth=q.kind==='birth'||pressured;
    const boy=Math.random()<.5;
    const used=new Set((m.children||[]).map(ch=>ch.nickname));
    const wardrobe=boy?['小松','小桥','小禾','小川','阿岩']:['小棠','小满','小禾','小汐','阿枝'];
    const nickname=wardrobe.find(n=>!used.has(n))||'小新';
    const careIds=[m.male.id,m.female.id,row.person.id];
    const child={
      id:'kid_'+(eng.uid++),nickname,gender:boy?'m':'f',
      age:didBirth?0:5,birthYear:didBirth?s.year:s.year-5,birthMonth:s.month,lastAgedYear:s.year,
      householdOrigin:pressured?'受压生育计划子女':didBirth?'多关系家庭亲生子女':'家庭接回共同照护',
      householdParentIds:didBirth?(q.parentIds||[]).slice(0,2):[],
      householdParentLabels:didBirth?(q.parentLabels||[]).slice(0,2):[],
      householdCareIds:careIds,householdCareStatus:pressured?'抚恤金已登记，照护安排待确认':'三位成年人共同照护',
      ...(pressured?{householdBirthSupport:q.support}: {})
    };
    window.FamilyGrowth.syncHousehold(m);
    (m.children ||= []).push(child);
    window.FamilyGrowth.syncHousehold(m);
    if(didBirth)s.stats.births=(s.stats.births||0)+1;
    if(adults(eng))eng.emit('toast',{type:pressured?'warn':'jade',text:pressured?'受压生育计划已结算，抚恤和子女记录已写进家庭档案。':didBirth?'多关系家庭迎来新成员，照护安排已写进家庭档案。':'共同照护计划已完成，可在家庭面板查看。'});
    eng.saveGame();
    return {ok:true,msg:'已将孩子纳入家庭档案。',child};
  }
  function sandboxFinishChild(eng,mid) {
    if(!eng.canUseSandboxTools())return {ok:false,msg:'立即完成只在沙盒工具可用。'};
    const m=getMarriage(eng,mid);
    if(!m?.familyChildPlan){
      const secret=list(m).find(row=>window.SecretFamily.view(eng,row.id)?.items.some(r=>r.status==='pending'));
      return secret?window.SecretFamily.sandboxFinish(eng,secret.id):{ok:false,msg:'先登记一项照护或秘密子女计划。'};
    }
    m.familyChildPlan.due=monthKey(eng.state);
    return finishChildPlan(eng,m);
  }
  function childPlanRemaining(eng,m) { return m?.familyChildPlan ? Math.max(0,m.familyChildPlan.due-monthKey(eng.state)):null; }

  // The management desk is private to the player. The marriage wall and public inbox still filter hidden rows.
  function deskCases(eng) {
    if(!adults(eng))return [];
    const st=eng.state,cases=[],seenRows=new Set(),persons=new Set(),owners=[];
    function add(owner,partner,row,family){
      if(!isAdult(owner)||!isAdult(row?.person)||!row.id||seenRows.has(row.id)||!Object.hasOwn(states,row.state))return;
      cases.push({id:row.id,owner,partner,row,family});
      seenRows.add(row.id);owners.push(row.person);
    }
    for(const m of st.marriages||[]){
      if(!m)continue;
      owners.push(m.male,m.female);
      if(valid(eng,m))for(const r of list(m))if(roles.has(r?.lead))add(m[r.lead],m[partnerKey(r.lead)],r,m);
    }
    for(const d of st.dating||[])if(d)owners.push(d.male,d.female);
    owners.push(...(st.members||[]));
    for(let i=0;i<owners.length;i++){
      const owner=owners[i];
      if(!isAdult(owner)||persons.has(owner.id))continue;
      persons.add(owner.id);
      for(const r of continuations(owner))add(owner,null,r,null);
    }
    return cases;
  }

  function profileOutsideCases(eng,id) {
    return id?deskCases(eng).filter(c=>c.owner.id===id||c.row.person.id===id):[];
  }

  const deskArchive=eng=>adults(eng)&&Array.isArray(eng.state.relationshipDeskArchive)?eng.state.relationshipDeskArchive:[];
  const deskNotes=c=>Array.isArray(c.row.desk?.notes)?c.row.desk.notes:[];
  const deskPeers=(eng,c)=>deskCases(eng).filter(o=>o.id!==c.id&&o.row.person.id!==c.row.person.id&&
    (o.owner.id===c.owner.id||o.family&&o.family===c.family));
  const deskRapport=(c,person)=>Number(c.row.desk?.rapport?.[person?.id])||0;
  function deskStatus(c) {
    if(c.row.state==='hidden')return c.row.coerced?'受压 · 未公开':c.row.wasCoerced?'本人自愿 · 未公开':'未公开';
    if(c.row.wasCoerced&&c.row.state==='discovered')return '本人自愿 · 开放关系待协商';
    return states[c.row.state];
  }
  const office=(c,eng)=>{
    const v=c.row.desk||={};
    v.rapport ||= {};
    v.peers ||= {};
    return v;
  };
  function deskChoices(c) {
    return [['third',c.row.person],['owner',c.owner],...(c.partner&&c.row.state!=='hidden'&&!c.row.pendingNewPartner?[['partner',c.partner]]:[])];
  }
  function deskNote(eng,c,text,success=true) {
    const d=office(c,eng);
    d.notes=[{day:eng.state.day,date:eng.getDateString(),text,success},...deskNotes(c)].slice(0,8);
    eng.saveGame();
    return {ok:true,success,msg:text};
  }
  function keepDeskArchive(eng,c,reason) {
    eng.state.relationshipDeskArchive=[{
      id:c.id,owner:c.owner.name,third:c.row.person.name,partner:c.partner?.name||'',reason,
      date:eng.getDateString(),notes:deskNotes(c).slice(0,4)
    },...deskArchive(eng).filter(x=>x.id!==c.id)].slice(0,40);
    eng.saveGame();
  }
  function detachDeskCase(eng,c,cancelPlan=true) {
    if(cancelPlan)window.SecretFamily.cancelForRow(eng,c.id);
    if(c.family){
      window.FamilyGrowth.syncHousehold(c.family);
      c.family.outsideRelations=list(c.family).filter(r=>r!==c.row);
      careAfterLeaving(c.family,c.row);
      if(c.row.state!=='hidden')consequences(eng,c.family,c.row,'end');
      attachContinuations(c.family);
      clearPressure(c.family);
    }else c.owner.privateContinuations=continuations(c.owner).filter(r=>r!==c.row);
  }
  function deskWilling(c,person,rng,base,explicit) {
    if(typeof person?.[explicit]==='boolean')return person[explicit];
    return rng()<cap(base+((person?.trust||55)-55)*.006+deskRapport(c,person)*.017,.10,.92);
  }
  function firstDeskCandidate(eng,c) {
    return c.family?firstDatingCandidate(eng,c.family,c.row.lead):c.row;
  }
  const deskCanDate=(eng,c)=>!window.FamilyLife.related(eng,c.owner.id,c.row.person.id)&&!c.family&&c.owner.status==='single'&&(eng.state.members||[]).includes(c.owner)&&
    !(eng.state.marriages||[]).some(m=>m?.male?.id===c.row.person.id||m?.female?.id===c.row.person.id)&&
    !(eng.state.dating||[]).some(d=>d?.male?.id===c.row.person.id||d?.female?.id===c.row.person.id);

  const extraInteractions={
    boundaries:{label:'约定联系边界',desc:'分开确认双方何时、怎样联系；成功后增加一点互信，不改变公开状态。'},
    cooling:{label:'安排七天冷静期',desc:'本人可拒绝。接受后七天内暂停摊牌、转正和自愿询问，仍可退出。',},
    community:{label:'推荐独立社区活动',desc:'让第三者按自己的兴趣参加活动。接受后改善耐心，不改变对任何人的关系或意愿。',}
  };
  const remainingPause=(eng,c)=>Math.max(0,(Number(c?.row.contactPausedUntil)||0)-eng.state.day);
  function interactionReason(eng,c,key){
    if(!Object.hasOwn(extraInteractions,key))return '请选择一项互动。';
    return key==='cooling'&&remainingPause(eng,c)>0?'冷静期已经开始，仍可选择其他互动。':'';
  }

  const voluntaryMediationCost=10000;
  function voluntaryStatus(eng,c) {
    if(c?.row.coerced!==true||c.row.consent?.third===true)return null;
    const pause=remainingPause(eng,c);
    const reason=pause?`冷静期还剩 ${pause} 天，暂不询问。`:'';
    return {reason,cost:voluntaryMediationCost,paidReason:reason||
      (eng.state.money<voluntaryMediationCost?'现金不足 ¥10,000。':'')};
  }

  const pressureCoordinationCost=5000;
  function pressureCoordinationStatus(eng,c,peerId) {
    const peer=deskPeers(eng,c).find(x=>x.id===peerId);
    const prior=peer?Math.max(Number(c.row.desk?.peers?.[peer.id]?.pressureScore)||0,
      Number(peer.row.desk?.peers?.[c.id]?.pressureScore)||0):0;
    const reason=!peer?'请选择同一发起方或家庭的另一段关系。':
      remainingPause(eng,c)||remainingPause(eng,peer)?'有当事人处于已约定的冷静期。':
      prior>=100?'受压协调度已达 100，不再收费。':
      eng.state.money<pressureCoordinationCost?'现金不足 ¥5,000。':'';
    return {peer,prior,cost:pressureCoordinationCost,reason};
  }

  const paidDeskFees=Object.freeze({
    talk:200,new_partner:2200,exit:1800,disclose:3500,proposal:4800,maintain:1400,
    boundaries:800,cooling:600,community:300
  });
  function paidDeskStatus(eng,c,action,opts={}){
    const key=action==='extra'?opts.interaction:action;
    if(!c||!Object.hasOwn(paidDeskFees,key)||action!=='extra'&&['boundaries','cooling','community'].includes(key))return null;
    const {row,family,partner}=c,cost=paidDeskFees[key];
    const pause=remainingPause(eng,c);
    let reason='';
    if(action==='talk'){
      const person=deskChoices(c).find(([id])=>id===opts.person)?.[1];
      if(!person)reason='请选择一位知情的当事人。';
      else if(deskRapport(c,person)>=28)reason='熟悉度已满，不用付费。';
    }
    if(action==='extra')reason=interactionReason(eng,c,key);
    if(action==='maintain'){
      const peer=deskPeers(eng,c).find(x=>x.id===opts.peer);
      if(!peer)reason='请选择可协调的另一段关系。';
      else if(pause||remainingPause(eng,peer))reason='有当事人处于冷静期。';
      else if((Number(row.desk?.peers?.[peer.id]?.score)||0)>=100)reason='自愿协调度已满，不用付费。';
    }
    if(action==='new_partner'&&(!family||!partner||!row.pendingNewPartner||row.state==='hidden'))reason='此关系暂不可向新配偶征询。';
    if(action==='disclose'&&row.state!=='hidden')reason='这段关系已公开。';
    if(action==='proposal'){
      if(row.state==='hidden'||row.state==='open'||row.coerced||row.consent?.third!==true||row.pendingNewPartner||!family&&!deskCanDate(eng,c))
        reason='当前关系不满足转正协商条件。';
      else if(row.desk?.plan?.day===eng.state.day&&row.desk.plan.state===row.state)reason='已有待确认方案，不用重复付费。';
    }
    if(!reason&&pause&&['new_partner','disclose','proposal'].includes(action))reason=`冷静期还有 ${pause} 天，暂不推进此事项。`;
    if(!reason&&eng.state.money<cost)reason=`现金不足 ¥${cost.toLocaleString()}。`;
    return {cost,reason};
  }

  function deskAction(eng,id,action,opts={},rng=Math.random) {
    const c=deskCases(eng).find(x=>x.id===id);
    if(!c)return {ok:false,msg:'未找到可处理的成年关系。'};
    const {row,family,owner,partner}=c;
    const third=row.person, d=office(c,eng);
    const paidAction=typeof action==='string'&&action!=='paid_voluntary'&&action.startsWith('paid_');
    if(paidAction)action=action.slice(5);
    const payment=paidAction?paidDeskStatus(eng,c,action,opts):null;
    if(paidAction&&(!payment||payment.reason))return {ok:false,msg:payment?.reason||'这项处理不支持付费。'};
    const agree=(subject,base,preference,ctx=c)=>deskWilling(ctx,subject,rng,base+(payment ? .22 : 0),preference);
    const finish=text=>{
      if(!payment)return text;
      eng.state.money-=payment.cost;
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+payment.cost;
      (row.decisions||=[]).push({day:eng.state.day,act:'paid_'+action,option:action==='extra'?opts.interaction:undefined,amount:payment.cost});
      return text+` 已付 ¥${payment.cost.toLocaleString()}。`;
    };
    const success=text=>deskNote(eng,c,finish(text));
    if(action==='talk'){
      const p=deskChoices(c).find(([key])=>key===opts.person)?.[1];
      if(!p||!['listen','boundaries'].includes(opts.tone))return {ok:false,msg:'请选择一位知情的当事人和谈话主题。'};
      d.rapport[p.id]=cap(deskRapport(c,p)+(opts.tone==='listen'?(payment?11:6):(payment?9:4)),0,28);
      const boundaries=opts.tone==='boundaries';
      const reply=p===third?
        (row.coerced?'我没同意被拉进来，希望能自己决定是否留下。':row.state==='hidden'?
          (boundaries?'我会考虑自己的底线，不想别人替我决定。':'我想先有人听我说，暂时不打算公开。'):
          (boundaries?'我想先弄清楚各方的底线，再谈留下还是退出。':'我还没理清自己的想法，谢谢你先听我说。')):
        p===owner?(boundaries?'这段关系由我承担责任，不能替对方答应。':'我得先把对方的意愿听清。'):
          (boundaries?'我保留拒绝的权利。':'我需要知道发生了什么。');
      const msg=p.name+'：「'+reply+'」';
      if(payment)return success(msg+'（付费深谈，熟悉度提升）');
      if(deskNotes(c).some(x=>x.day===eng.state.day&&x.text===msg)){
        eng.saveGame();
        return {ok:true,success:true,msg};
      }
      return deskNote(eng,c,msg);
    }
    const pause=remainingPause(eng,c);
    if(pause&&['new_partner','disclose','proposal','apply'].includes(action))
      return {ok:false,msg:`冷静期还有 ${pause} 天，暂不推进此事项。`};
    if(action==='extra'){
      const key=opts.interaction,reason=interactionReason(eng,c,key);
      if(reason)return {ok:false,msg:reason};
      if(key==='boundaries'){
        if(!agree(third,.62,'deskBoundaryPreference')||!agree(owner,.55,'deskBoundaryPreference'))
          return deskNote(eng,c,'至少一人暂未同意联系约定，原状态不变。',false);
        row.contactBoundary={day:eng.state.day,note:'先询问再联系，预留各自不被打扰的时间'};
        for(const person of [owner,third])person.trust=cap((person.trust??55)+3);
        return success('双方约定：先询问再联系，预留不被打扰的时间。未公开私人关系。');
      }
      if(key==='cooling'){
        if(!agree(third,.72,'deskCoolingPreference'))
          return deskNote(eng,c,third.name+'暂不安排冷静期，仍可自行决定是否继续。',false);
        row.contactPausedUntil=eng.state.day+7;
        delete d.plan;
        return success(third.name+'同意暂停推进七天，仍可退出。');
      }
      if(!agree(third,.66,'deskCommunityPreference'))
        return deskNote(eng,c,third.name+'暂不想参加社区活动，关系不变。',false);
      third.patience=cap((third.patience??60)+6);
      return success(third.name+'选择了自己的社区活动，耐心 +6；没有改变关系或公开状态。');
    }
    if(action==='new_partner'){
      if(!family||!partner||!row.pendingNewPartner||row.state==='hidden')
        return {ok:false,msg:'此关系暂不可向新配偶征询。'};
      if(!agree(partner,.26,'openRelationshipPreference')){
        return deskNote(eng,c,partner.name+'未同意接纳这段关系。原有状态不变。',false);
      }
      row.pendingNewPartner=false;
      row.consent={...row.consent,partner:true};
      (row.decisions||=[]).push({day:eng.state.day,act:'new_partner'});
      if(row.state==='pressured')row.reviewOn=eng.state.day+7;
      return success(partner.name+'同意接纳。只登记本人的答复，不替其他当事人改变意愿。');
    }
    if(action==='voluntary'||action==='paid_voluntary'){
      const paid=action==='paid_voluntary',status=voluntaryStatus(eng,c);
      if(!status)return {ok:false,msg:'这段关系不需要重新确认意愿。'};
      const blocked=paid?status.paidReason:status.reason;
      if(blocked)return {ok:false,msg:blocked};
      if(!deskWilling(c,third,rng,paid?.58:.25,'deskVoluntaryPreference')){
        return deskNote(eng,c,third.name+'目前不愿自愿继续。原有状态不变，没有惩罚或额外费用。',false);
      }
      row.wasCoerced=true;
      row.coerced=false;
      row.consent={...row.consent,third:true};
      row.voluntarySince=eng.state.day;
      const decision={day:eng.state.day,act:action};
      if(paid){
        eng.state.money-=status.cost;
        eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+status.cost;
        decision.amount=status.cost;
      }
      (row.decisions||=[]).push(decision);
      if(row.state==='pressured')row.state='discovered';
      delete row.reviewOn;
      delete row.supportUntil;
      delete row.supportTier;
      delete d.plan;
      const canceledPlan=family?.familyChildPlan?.kind==='pressure_birth'&&family.familyChildPlan.outsideId===row.id;
      const canceledPrivate=window.SecretFamily.cancelPressureForRow(eng,row.id);
      if(canceledPlan)delete family.familyChildPlan;
      if(family)clearPressure(family);
      const privacy=row.state==='hidden'?'关系仍未公开，不通知原配。':family?'不会自动登记为开放关系。':'不自动改为正式交往。';
      return deskNote(eng,c,third.name+'已自主同意继续。'+(paid?'已支付 ¥10,000 协调费。':'')+'过往记录及已付费用保留。'+
        (canceledPlan||canceledPrivate?'旧的受压计划已停止。':'')+privacy);
    }
    if(action==='exit'){
      const willing=agree(third,row.coerced?.81:.48,'deskExitPreference');
      if(!willing)return deskNote(eng,c,third.name+'暂不愿结束联系。可以先单独谈谈，再听听对方的想法。',false);
      detachDeskCase(eng,c);
      const activeElsewhere=deskCases(eng).some(x=>x.row.person.id===third.id);
      if(!activeElsewhere)release(eng,row,'经事务所协商结束联系');
      const msg=finish(third.name+'同意退出本段关系。已有的个人经历仍保留。');
      if(payment)deskNote(eng,c,msg);
      keepDeskArchive(eng,c,'同意退出');
      return {ok:true,success:true,removed:true,msg};
    }
    if(action==='disclose'){
      if(row.state!=='hidden')return {ok:false,msg:'这段关系已公开，不用重复摊牌。'};
      if(!agree(third,.57,'deskDisclosePreference')||
         (!row.coerced&&!agree(owner,.54,'deskDisclosePreference'))){
        return deskNote(eng,c,'有人暂时不愿摊牌。没有通知伴侣，也不会写入曝光经历。',false);
      }
      if(family){
        const reported=reveal(eng,family,row,()=>1);
        if(!reported.ok)return reported;
        if(!row.privateInvite)recordExposure(eng,family,row);
        row.deskDisclosed=true;
      }else{
        row.state='discovered';row.revealedOn=eng.state.day;row.deskDisclosed=true;
        window.SecretFamily.expose(eng,row.id,null);
        if(row.privateInvite)recordExposure(eng,{[row.lead]:owner},row);
      }
      return success(family?'两位当事人已亲自说明，原配已知情。下一步要另行协商，不等于同意或转正。':'当事人同意公开说明；可另行协商是否进入正式交往。');
    }
    if(action==='maintain_pressure'){
      const info=pressureCoordinationStatus(eng,c,opts.peer);
      if(info.reason)return {ok:false,msg:info.reason};
      const peer=info.peer,f=office(peer,eng),pressureScore=cap(info.prior+18,0,100);
      eng.state.money-=info.cost;
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+info.cost;
      d.peers[peer.id]={...d.peers[peer.id],pressureScore,pressureDay:eng.state.day};
      f.peers[id]={...f.peers[id],pressureScore,pressureDay:eng.state.day};
      f.notes=[{day:eng.state.day,date:eng.getDateString(),text:'已记录付费受压协调，不视为双方同意。',success:true},...deskNotes(peer)].slice(0,8);
      return deskNote(eng,c,`已付 ¥${info.cost.toLocaleString()}。受压协调度 ${pressureScore}/100，自愿协调度、本人意愿和公开状态均不变。`);
    }
    if(action==='maintain'){
      const peer=deskPeers(eng,c).find(x=>x.id===opts.peer);
      if(!peer)return {ok:false,msg:'请选择同一发起方或家庭里的另一位第三方。'};
      const f=office(peer,eng);
      const accepted=agree(third,.65,'deskMediationPreference')&&agree(peer.row.person,.65,'deskMediationPreference',peer);
      if(!accepted)return deskNote(eng,c,'有一方不愿参与，未建立协调约定，也未对外公开。',false);
      const score=cap((d.peers[peer.id]?.score||0)+18,0,100);
      d.peers[peer.id]={...d.peers[peer.id],score,day:eng.state.day};
      f.peers[id]={...f.peers[id],score,day:eng.state.day};
      d.rapport[third.id]=cap(deskRapport(c,third)+3,0,28);
      f.rapport[peer.row.person.id]=cap(deskRapport(peer,peer.row.person)+3,0,28);
      f.notes=[{day:eng.state.day,date:eng.getDateString(),text:'已与 '+third.name+' 约定边界和联络节奏。',success:true},...deskNotes(peer)].slice(0,8);
      return success(third.name+'和'+peer.row.person.name+'同意分开安排联系时间、先问边界。保持原有公开状态；协调度 '+score+'/100。');
    }
    if(action==='proposal'){
      if(row.state==='hidden')return {ok:false,msg:'请先取得当事人意愿并劝其摊牌。'};
      if(family&&row.pendingNewPartner)return {ok:false,msg:'请先单独征询新配偶的意愿。'};
      if(row.state==='open')return {ok:false,msg:'三方已登记自愿开放，不用重复转正。'};
      if(row.coerced||row.consent?.third!==true)return {ok:false,msg:'尚无第三方自愿交往的意愿，不能把受压关系转正。'};
      if(!family&&!deskCanDate(eng,c))return {ok:false,msg:'仍有其他正式关系；不能替代现有伴侣。'};
      const a=agree(owner,.72,'deskCommitPreference'), b=agree(third,.72,'deskCommitPreference');
      d.plan=null;
      if(!a||!b)return deskNote(eng,c,'有人不想继续公开交往。当前关系未变。',false);
      if(!family){
        d.plan={kind:'dating',day:eng.state.day,state:row.state};
        return success('两位愿意建立正式交往。可以确认承接。');
      }
      const canDiscussOpen=row.state==='discovered'&&!family.forced&&agree(partner,.26,'openRelationshipPreference');
      if(canDiscussOpen){
        d.plan={kind:'open',day:eng.state.day,state:row.state};
        return success('三方都愿意尝试公开的开放关系。确认后才登记，不改变婚姻。');
      }
      const first=firstDeskCandidate(eng,c);
      if(first!==row)return deskNote(eng,c,'原配不接受开放；离婚后依加入先后承接，须先和最早愿意交往的第三方协商。',false);
      const acceptSplit=agree(partner,.35+(60-(family.satisfaction||60))*.009,'deskDivorcePreference');
      if(!acceptSplit)return deskNote(eng,c,'原配不接受开放，也未同意协议分开。未改变现有状态。',false);
      d.plan={kind:'split',day:eng.state.day,state:row.state};
      return success('原配同意协议离婚，另外两位愿意交往。确认后才会更改关系并保留其他第三方联系。');
    }
    if(action==='apply'){
      if(!d.plan||d.plan.day!==eng.state.day||d.plan.state!==row.state)return {ok:false,msg:'关系状态已变化，或今天没有仍有效的协商方案。请重新问清意愿。'};
      if(d.plan.kind==='open'&&family&&row.state==='discovered'&&!family.forced&&!row.coerced){
        const prev=row.consent;
        row.consent={lead:true,partner:true,third:true};
        const r=resolve(eng,family.id,row.id,'open');
        if(!r.ok){row.consent=prev;return r;}
        d.plan=null;
        return deskNote(eng,c,'已按三方同意登记为公开开放关系。');
      }
      if(d.plan.kind==='split'&&family&&row.state!=='hidden'&&!row.coerced&&firstDeskCandidate(eng,c)===row){
        const valid=window.ChildCustody.validate(eng,family,opts.custody);
        if(!valid.ok)return valid;
        family.deskAgreementId=row.id;
        d.plan=null;
        const result=eng.adviseDivorce(family.id,{custody:opts.custody});
        delete family.deskAgreementId;
        if(!result.ok)return result;
        keepDeskArchive(eng,c,'协议离婚后转入交往');
        return {...result,success:true,removed:true};
      }
      if(d.plan.kind==='dating'&&row.state!=='hidden'&&!row.coerced&&deskCanDate(eng,c)){
        detachDeskCase(eng,c,false);d.plan=null;
        const dating=startOutsideDating(eng,owner,third,row,'双方在事务所协商后，自愿转为正式交往。');
        keepDeskArchive(eng,c,'转入正式交往');
        return {ok:true,success:true,removed:true,dating,msg:'双方已确立正式交往；其他私下关系不变。'};
      }
      return {ok:false,msg:'条件已经变化，未执行。请重新确认当事人意愿。'};
    }
    return {ok:false,msg:'没有这个处理选项。'};
  }

  function fixtures(eng) {
    if(!eng.canUseSandboxTools())return [];
    return (eng.state.marriages||[]).filter(m=>valid(eng,m)).map(m=>({
      id:m.id,names:`${m.male.name} × ${m.female.name}`,male:m.male.name,female:m.female.name,
      slots:list(m).length, hidden:list(m).filter(row=>row?.state==='hidden').length
    }));
  }
  const characters=m=> list(m).map(r=>r?.person).filter(Boolean);
  const allowPressure=(m,row)=>!row.pendingNewPartner&&row.state==='discovered'&&row.consent?.third===true&&!canOpen(m,row);
  window.HouseholdRelations={LIMIT,states,adults,getVisible,getHidden,getAlerts,canOpen,openReason,reconfirmOpen,registerVoluntaryOpen,pressureOpenStatus,payPressureOpen,allowPressure,resolve,inviteOpen,secretModes,secretCandidates,secretRecruitReason,recruitSecretCandidates,inviteSecret,secretHistory,historyConcern,deskCases,profileOutsideCases,deskArchive,deskPeers,deskStatus,deskChoices,deskNotes,deskAction,paidDeskStatus,pressureCoordinationStatus,extraInteractions,interactionReason,remainingPause,voluntaryStatus,continuations,attachContinuations,carryOverCandidates,privateInvites,portraitTarget,closeContinuation,prepareSecretSplit,finishSecretSplit,normalizeMarriage,weekly,endMarriage,sandboxAdd,sandboxReveal,sandboxReview,fixtures,characters,careCases,familyActivities,familyActivityReason,runFamilyActivity,birthAvailable,hasChildPlan,childPlanOptions,planChild,pressureBirthStatus,planPressureBirth,pressureSupportTiers,pressureSupportStatus,payPressureSupport,finishChildPlan,sandboxFinishChild,childPlanRemaining};
})();
