'use strict';

/* Adult, opt-in family story state. A household card is not a change in legal marital status. */
(function () {
  const LIMIT=3;
  const cap=(v,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v));
  const isAdult=p=>Boolean(p&&Number.isFinite(p.age)&&p.age>=18);
  const grown=p=>isAdult(p)&&(window.PrivateHistory?.grown?window.PrivateHistory.grown(p):true);
  const roles=new Set(['male','female']);
  const states={hidden:'未公开',discovered:'已发现 · 待协商',open:'三方自愿开放',pressured:'迫于压力维持 · 非自愿'};
  const list=m=>Array.isArray(m?.outsideRelations)?m.outsideRelations:[];
  const adults=eng=>window.CountyChronicle.data(eng.state).adults===true;
  const valid=(eng,m)=>Boolean(m && !eng.isMarriageArchived(m) && isAdult(m.male)&&isAdult(m.female)&&m.male.id!==m.female.id);
  function harmonyChanceBonus(eng,m){
    if(!adults(eng)||!valid(eng,m)||m.forced)return 0;
    const days=Number(window.M3123Harmony?.lowStreak?.(eng,m));
    return Number.isSafeInteger(days)&&days>=7?Math.min(15,5+days-7)/100:0;
  }
  const harmonyCanSeek=p=>grown(p)&&p.secretInvitationPreference!==false&&!p.countyHouseholdPressure&&
    !p.dead&&!p.deceased&&!p.arrested&&!['dead','deceased','arrested','archived','ordained'].includes(p.status);
  const partnerKey=role=>role==='male'?'female':'male';
  const getMarriage=(eng,id)=>(eng.state.marriages||[]).find(m=>m?.id===id);
  const canSee=caseRow=>caseRow?.state!=='hidden'&&Boolean(states[caseRow?.state]);
  const openModes=Object.freeze({auto:'按规则',yes:'同意开放',no:'不接受',trial:'本人同意收取 ¥10,000，试行 30 天'});
  const trialCost=10000,trialDays=30;
  const openMode=person=>Object.hasOwn(openModes,person?.openRelationshipMode)?person.openRelationshipMode:
    person?.openRelationshipPreference===true?'yes':person?.openRelationshipPreference===false?'no':'auto';
  const openPeople=(m,row)=>({lead:m?.[row?.lead],partner:m?.[partnerKey(row?.lead)],third:row?.person});
  function openTrialTerms(eng,m,row){
    const people=Object.entries(openPeople(m,row)).filter(([,p])=>openMode(p)==='trial'&&p?.id);
    return {cost:people.length*trialCost,days:trialDays,people:people.map(([role,p])=>({role,id:p.id,name:p.name})),
      remaining:row?.openTrial?Math.max(0,row.openTrial.until-eng.state.day):null};
  }
  function clearOpenTrial(row){
    delete row.openTrial;
  }
  function settleOpenTrials(eng){
    let changed=0;
    for(const m of eng.state.marriages||[])for(const row of list(m)){
      if(!row?.openTrial||row.openTrial.until>eng.state.day)continue;
      const trial=row.openTrial;
      delete row.openTrial;
      if(row.state!=='open')continue;
      row.state='discovered';row.reviewOn=null;
      for(const role of trial.roles||[])if(['lead','partner','third'].includes(role)&&row.consent?.[role]!==false)
        row.consent={...row.consent,[role]:null};
      if(row.desk)row.desk.plan=null;
      (row.decisions||=[]).push({day:eng.state.day,act:'open_trial_expired'});
      changed++;
    }
    return changed;
  }
  function setOpenMode(eng,personId,mode,opts={}){
    const target=eng.findCharacterTarget(personId,opts),person=target?.char;
    if(!adults(eng)||!grown(person)||person.id!==personId||!Object.hasOwn(openModes,mode)||
      (target.isMarried&&eng.isMarriageArchived(target.marriage))||
      (window.TodayPressure&&!window.TodayPressure.available(eng,person)))
      return {ok:false,msg:'请在当前成年人物自己的资料里设置意愿。'};
    const old=openMode(person);
    if(old===mode)return {ok:true,msg:'本人意愿未变，未扣费。'};
    const copies=new Set([person,...(window.FamilyLife.roster?.(eng).get(personId)||[])]);
    for(const p of copies){
      p.openRelationshipMode=mode;
      if(mode==='auto')delete p.openRelationshipPreference;
      else p.openRelationshipPreference=mode!=='no';
    }
    for(const m of eng.state.marriages||[])for(const row of getVisible(eng,m)){
      const entry=Object.entries(openPeople(m,row)).find(([,p])=>p?.id===personId);
      if(!entry)continue;
      const [role]=entry;
      if(role==='third'&&row.coerced&&mode!=='no')continue;
      if(mode==='no'&&row.state==='open'){
        row.state='discovered';row.pendingNewPartner=false;row.reviewOn=null;clearOpenTrial(row);
      }
      if(row.state!=='open'){
        row.consent={...row.consent,[role]:mode==='auto'?null:mode!=='no'};
        if(row.desk)row.desk.plan=null;
      }
    }
    eng.saveGame();
    return {ok:true,msg:'已记录本人意愿：'+openModes[mode]+'。未扣费，不替任何人同意。'};
  }
  const canOpen=(m,row)=>Boolean(!m.forced&&!row.pendingNewPartner&&!row.coerced&&Object.values(openPeople(m,row)).every(p=>openMode(p)!=='no')&&row.consent?.lead===true&&row.consent?.partner===true&&row.consent?.third===true);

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
    return (eng.state.marriages||[]).filter(m=>!window.MarriageReconciliation?.pending(eng,m)).flatMap(m=>getVisible(eng,m)
      .filter(row=>!row.pendingNewPartner&&(row.state==='discovered'||(row.state==='pressured'&&Number.isFinite(row.reviewOn)&&eng.state.day>=row.reviewOn&&row.reviewAcknowledgedOn!==row.reviewOn)))
      .map(row=>({marriage:m,row})));
  }

  function acknowledgeReview(eng,mid,rid){
    const m=getMarriage(eng,mid),row=getVisible(eng,m).find(r=>r.id===rid);
    if(!row||row.pendingNewPartner||row.state!=='pressured'||!Number.isFinite(row.reviewOn)||
      eng.state.day<row.reviewOn||row.reviewAcknowledgedOn===row.reviewOn)
      return {ok:false,msg:'这封来信已处理，或尚未到复盘日。'};
    row.reviewAcknowledgedOn=row.reviewOn;
    (row.decisions ||= []).push({day:eng.state.day,act:'ack_review'});
    eng.saveGame();
    return {ok:true,msg:'已标记本次来信为已处理。未扣费，也不改变三方意愿或后续复盘。'};
  }

  function registerOutside(eng,m,lead,gender,mode,rng=Math.random,selectedPerson=null) {
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!['M','F'].includes(gender))return {ok:false,msg:'需要有效的成年夫妻，且已开启成人剧情。'};
    if(list(m).length>=LIMIT)return {ok:false,msg:'这户已有 3 段在场第三方关系，须先结束一段。'};
    const key=partnerKey(lead);
    if(mode==='natural'&&!selectedPerson&&window.A5Residents?.room(eng)<=0)return {ok:false,msg:window.A5Residents.FULL};
    const person=selectedPerson||eng.generateRandomCharacter('park',{forceRandom:true,gender});
    if(!selectedPerson){
      person.age=Math.max(person.age||0,22);
      person.orientation=person.gender===m[lead].gender?'same_sex':'hetero';
      // Newly generated adults must not keep a youth portrait.
      if(person.look?.templateId?.includes('_teen_')){
        person.look=null;
        window.PortraitEngine.resolveLook(person);
      }
    }
    if(mode==='natural'&&(!harmonyCanSeek(m[lead])||!harmonyCanSeek(person)))return {ok:false,msg:'有一方不愿或不能建立这段关系。'};
    person.status='household_other';
    const trustOf=p=>Number.isFinite(p.trust)?p.trust:58;
    const willingness={
      lead:true,
      partner:!m.forced&&m[key].openRelationshipPreference!==false&&openMode(m[key])!=='no'&&
        rng()<cap(.16+(trustOf(m[key])-55)*.006+((m.satisfaction||55)-55)*.005+(mode==='natural'?harmonyChanceBonus(eng,m):0),.07,.56),
      third:rng()<cap(.78+(mode==='natural'?harmonyChanceBonus(eng,m):0),.08,.92)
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
    const accepts=window.RelationshipOrientation.accepts;
    let pool;
    if(mode==='force'){
      const genders=includeSameSex===true?['M','F']:[issuer.gender==='M'?'F':'M'];
      pool=genders.flatMap(gender=>publicForceCandidates(eng,m.id,lead,gender));
    }else{
      const currentIds=new Set(eng.state.marriages.flatMap(p=>[p.male?.id,p.female?.id,...list(p).map(r=>r.person?.id)]));
      for(const d of eng.state.dating||[]){currentIds.add(d.male?.id);currentIds.add(d.female?.id);}
      pool=eng.state.members.filter(p=>isAdult(p)&&p.status==='single'&&!p.needsParentConfirm&&
        !currentIds.has(p.id)&&p.id!==issuer.id&&p.id!==spouse.id&&!window.FamilyLife.related(eng,p.id,issuer.id)&&
        accepts(p,issuer)&&accepts(issuer,p));
    }
    return pool
      .map(person=>{
        const theirs=eng.evaluateOneSide(person,issuer).total;
        const ours=eng.evaluateOneSide(issuer,person).total;
        const score=Math.round((theirs*2+ours)/3);
        const traitBonus=person.mainTrait==='flirtatious'?.28:0;
        const crossBonus=eng.crossMarriageAffinity?.(person,issuer) ? .18 : 0;
        const base=cap(.20+(score-45)*.01+((person.willingness||55)-55)*.003+traitBonus+crossBonus,traitBonus?.55:.08,(traitBonus||crossBonus)?.90:.78);
        const willingness=mode==='force'?base:cap(base+harmonyChanceBonus(eng,m),0,.92);
        return {person,score,base:willingness};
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
    const genders=mode==='force'&&includeSameSex===true?[opposite,issuer.gender,issuer.gender]:
      mode!=='force'&&issuer.orientation==='bisexual'?[opposite,issuer.gender,opposite]:Array(3).fill(same?issuer.gender:opposite);
    const ids=[];
    for(let i=0;i<genders.length;i++){
      const ch=eng.generateRandomCharacter(['ktv','dock_billiards','nightclub'][i],{forceRandom:true,gender:genders[i]});
      if(!isAdult(ch))continue;
      // Give the new characters suitable preferences; never edit any existing member.
      if(mode!=='force')ch.orientation=ch.gender===issuer.gender?'same_sex':'hetero';
      Object.assign(ch,{status:'single',greeted:true,needsParentConfirm:false,paidRegFee:0,source:'社区推荐 · 成年单身'});
      eng.state.members.unshift(ch);
      ids.push(ch.id);
    }
    if(!ids.length)return {ok:false,msg:'这次没有符合条件的成年会员。'};
    eng.saveGame();
    return {ok:true,ids,msg:'社区推荐了 '+ids.length+' 位成年单身会员，已加入候选。'};
  }

  function moveTargetOutOfRoster(st,person) {
    st.members=st.members.filter(ch=>ch?.id!==person.id);
    if(Array.isArray(st.walkIns))st.walkIns=st.walkIns.filter(ch=>ch?.id!==person.id);
    for(const [scene,people] of Object.entries(st.sceneCandidates||{}))
      if(Array.isArray(people))st.sceneCandidates[scene]=people.filter(ch=>ch?.id!==person.id);
    st.friends=(st.friends||[]).filter(f=>f.male?.id!==person.id&&f.female?.id!==person.id);
    for(const bond of Object.keys(st.pairBonds||{}))if(bond.split('|').includes(person.id))delete st.pairBonds[bond];
    if(st.selectedMaleId===person.id)st.selectedMaleId=st.members.find(ch=>ch.gender==='M')?.id||null;
    if(st.selectedFemaleId===person.id)st.selectedFemaleId=st.members.find(ch=>ch.gender==='F')?.id||null;
  }

  function inviteSecret(eng,mid,lead,personId,mode='match',rng=Math.random,{includeSameSex=false}={}) {
    const m=getMarriage(eng,mid);
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!Object.hasOwn(secretModes,mode))return {ok:false,msg:'仅限开启成年剧情的在婚家庭。'};
    if(list(m).length>=LIMIT)return {ok:false,msg:'这户家庭没有更多邀请名额。'};
    const target=secretCandidates(eng,m,lead,mode,{includeSameSex}).find(c=>c.person.id===personId);
    if(!target)return {ok:false,msg:'这位会员已不在可邀请名单中，请重新选择。'};
    const forced=mode==='force',terms=secretModes[mode];
    if(forced&&eng.state.money<terms.cost)return {ok:false,msg:'现金不足 ¥'+terms.cost+'，尚未发起强扭。'};
    if(!forced&&(target.person.secretInvitationPreference===false||rng()>=cap(target.base+terms.edge+(window.RelationshipBackground?.chance(target.person,m[lead])||0),.08,.92))){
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
    moveTargetOutOfRoster(st,person);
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
      clearOpenTrial(row);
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
    const owner=m[lead],spouse=m[partnerKey(lead)];
    const afterSplit=owner?.gender==='F'&&spouse?.isForeign===true?{...owner,favorsCrossBorderMarriage:true}:owner;
    return list(m).filter(r=>r?.lead===lead&&r.id&&Object.hasOwn(states,r.state)&&
      !eng.friendFormalConflict?.(r.person?.id)&&
      !eng.romanticPreferenceReason?.(afterSplit,r.person)&&
      !r.coerced&&r.consent?.lead!==false&&r.consent?.third===true&&isAdult(r.person)&&
      !window.FamilyLife.related(eng,m[lead]?.id,r.person.id))
      .sort((a,b)=>(a.startDay||0)-(b.startDay||0))[0]||null;
  }

  function prepareSecretSplit(eng,m,exposedRowId,promotion=null) {
    migrateLegacyBirths(eng);
    if(!adults(eng))return null;
    const rows=list(m);
    const exposed=rows.find(r=>r.id===exposedRowId&&isExposure(r))||
      rows.find(r=>r.id===m.deskAgreementId&&isExposure(r))||
      [...rows].reverse().filter(isExposure).sort((a,b)=>b.revealedOn-a.revealedOn)[0];
    const requested=promotion&&rows.find(r=>r===promotion.row&&r.person?.id===promotion.person?.id&&roles.has(r.lead));
    if(!exposed&&!requested)return null;
    const first=requested||firstDatingCandidate(eng,m,exposed.lead);
    // The selected person's current roster record is authoritative; never copy the
    // older third-party profile over it when recording this incident.
    const record=row=>recordExposure(eng,m,row===requested?{...row,person:promotion.person}:row);
    if(exposed)record(exposed);
    // An earlier secret becomes public only when it takes the dating slot.
    if(first?.state==='hidden'){
      record(first);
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
    return {rows,lead:requested?.lead||exposed.lead,first,promotion:requested?promotion:null};
  }

  function finishSecretSplit(eng,split,returned) {
    const {rows,lead,first,promotion}=split;
    for(const row of rows){
      if(row===first)continue;
      const owner=returned[row.lead==='male'?0:1];
      owner.privateContinuations=[...continuations(owner),row];
    }
    if(!first)return null;
    const from=returned[lead==='male'?0:1],to=promotion?.person||first.person;
    if(promotion){
      first.promoted=true;
      return startOutsideDating(eng,from,to,first,promotion.note,promotion);
    }
    return startOutsideDating(eng,from,to,first,'原婚姻结束后，经双方已有的交往意愿，开始公开交往。');
  }

  function startOutsideDating(eng,from,to,relationship,note,{affection=62,source}={}) {
    from.status='dating';to.status='dating';
    const st=eng.state;
    st.members=st.members.filter(ch=>ch.id!==from.id&&ch.id!==to.id);
    if([from.id,to.id].includes(st.selectedMaleId))st.selectedMaleId=st.members.find(ch=>ch.gender==='M')?.id||null;
    if([from.id,to.id].includes(st.selectedFemaleId))st.selectedFemaleId=st.members.find(ch=>ch.gender==='F')?.id||null;
    const dating={id:'date_'+(eng.uid++),male:from.gender==='F'&&to.gender==='M'?to:from,
      female:from.gender==='F'&&to.gender==='M'?from:to,affection,compatibility:relationship.matchScore||60,dates:0,
      daysDating:0,weeksDating:0,lastChatDay:-1,lastDateDay:-1,startedDate:eng.getDateString(),
      lastEventNote:note,unrevealedSecrets:[],...(source?{source}:{})};
    st.dating.unshift(dating);
    st.stats.datingStarted=(st.stats.datingStarted||0)+1;
    return dating;
  }

  function reveal(eng,m,row,rng=Math.random,{applyImpact=true,exposeFamily=true}={}) {
    if(!adults(eng)||!valid(eng,m)||row?.state!=='hidden'||!list(m).includes(row)||!isAdult(row.person))return {ok:false,msg:'目前没有可曝光的关系。'};
    row.state='discovered';row.revealedOn=eng.state.day;
    if(exposeFamily)window.SecretFamily.expose(eng,row.id,m);
    if(row.pendingNewPartner)row.pendingNewPartner=false;
    const partner=m[partnerKey(row.lead)],preference=window.A5Pact?.free(eng,m)?'easy':window.RelationshipDisclosure?.mode(partner);
    const previouslyTold=window.RelationshipDisclosure?.seen(eng,'outside',row.id,m.id,m[row.lead]?.id);
    if(applyImpact&&!previouslyTold&&preference!=='easy'){
      m.satisfaction=cap((m.satisfaction||0)-8);
      m.compatibility=cap((m.compatibility||0)-5,5);
    }
    if(row.privateInvite){
      // A spouse who was unaware has not refused an open arrangement.
      row.consent={...row.consent,partner:null};
      recordExposure(eng,m,row);
      const baseRisk=cap(.84+(55-(m.satisfaction||55))*.004+(list(m).length-1)*.025,.76,.96);
      const risk=cap(baseRisk*(row.coerced?pressureSupportRisk(eng,row,'hidden'):1)-
        (row.coerced?0:harmonyChanceBonus(eng,m)),0,.96);
      if(applyImpact&&!previouslyTold&&preference!=='easy'&&(preference==='strict'||rng()<risk)){
        if(window.MarriageReconciliation?.request(eng,m,partner,{kind:'outside',exposedRowId:row.id}))
          return {ok:true,pending:true,msg:'关系已曝光，夫妻等待处理县城来信。'};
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

  function radioExpose(eng,id){
    const c=deskCases(eng).find(x=>x.id===id&&x.row.state==='hidden');
    if(!c)return {ok:false,msg:'这段关系已经没有待公开的消息。'};
    const {owner,row,family}=c;
    if(family){
      const out=reveal(eng,family,row,()=>1,{applyImpact:false,exposeFamily:false});
      if(!out.ok)return out;
      if(!row.privateInvite)recordExposure(eng,family,row);
    }else{
      row.state='discovered';row.revealedOn=eng.state.day;
      recordExposure(eng,{[row.lead]:owner},row);
    }
    return {ok:true};
  }

  function release(eng,row,reason) {
    const person=row?.person;
    if(!isAdult(person)||!person.id||eng.friendFormalConflict?.(person.id))return;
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
    migrateLegacyBirths(eng);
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
  const openReviewable=row=>row?.state==='discovered'||row?.state==='pressured'&&!row.pendingNewPartner||row?.state==='open'&&row.pendingNewPartner;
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
    const people=openPeople(m,row),refused=key=>row.consent?.[key]===false||openMode(people[key])==='no';
    const missing=Object.keys(names).filter(key=>row.consent?.[key]!==true||refused(key));
    if(missing.length)return '尚未同意：'+missing.map(key=>names[key]+(refused(key)?'（已拒绝）':'（待确认）')).join('、')+'。';
    const trial=openTrialTerms(eng,m,row);
    return trial.cost>eng.state.money?'试行经费不足，需 ¥'+trial.cost.toLocaleString()+'。':'';
  }
  function reconfirmOpen(eng,mid,rid,role,rng=Math.random) {
    const m=getMarriage(eng,mid),row=getVisible(eng,m).find(x=>x.id===rid);
    if(!openReviewable(row)||m.forced)return {ok:false,msg:'当前关系不能登记自愿开放。'};
    if((Number(row.contactPausedUntil)||0)>eng.state.day)return {ok:false,msg:'冷静期内不重新询问。'};
    const people={lead:m[row.lead],partner:m[partnerKey(row.lead)],third:row.person};
    if(!Object.hasOwn(people,role))return {ok:false,msg:'请选择一位当事人。'};
    if(role==='third'&&row.coerced)return {ok:false,msg:'先在台账取得第三者自愿继续的答复。'};
    const person=people[role];
    if(row.state==='pressured'&&row.consent?.[role]===false&&person.openRelationshipPreference!==true)
      return {ok:false,msg:person.name+'已明确拒绝；只有本人表达新的自愿意愿后才能改记。'};
    const c={row};
    const yes=deskWilling(c,person,rng,role==='partner'?.27:(.58+(role==='third'&&eng.crossMarriageAffinity?.(person,m[row.lead]) ? .18 : 0)+(role==='third'?(window.RelationshipBackground?.chance(person,m[row.lead])||0):0)),'openRelationshipPreference');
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
    if(!getVisible(eng,m).includes(row)||!openReviewable(row)||row.state==='pressured')return null;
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
      if(window.A5Pact?.free(eng,m))return {ok:false,msg:'两人约定了各玩各的，不能拿婚外情当离婚理由。停下约定后才能这样办理。'};
      const res=eng.adviseDivorce(m.id,{exposedRowId:row.id});
      return res.ok&&!res.privateSplit?{...res,msg:'夫妻已离异并回到牵线池；第三方也不再占用这户家庭。'}:res;
    }
    if(act==='open'){
      const reason=openReason(eng,m,row);
      if(reason)return {ok:false,msg:reason};
      const trial=openTrialTerms(eng,m,row);
      row.pendingNewPartner=false;
      if(trial.cost){
        eng.state.money-=trial.cost;
        eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+trial.cost;
        row.openTrial={until:eng.state.day+trial.days,roles:trial.people.map(p=>p.role)};
        for(const {role} of trial.people){
          const person=openPeople(m,row)[role];
          person.openTrialReceived=(Number(person.openTrialReceived)||0)+trialCost;
        }
        (row.decisions ||= []).push({day:eng.state.day,act:'open_trial',amount:trial.cost});
      }
      if(row.state==='discovered'||row.state==='pressured'){
        consequences(eng,m,row,'open');
        delete row.supportUntil;delete row.supportTier;delete row.reviewAcknowledgedOn;
      }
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
      open:row.openTrial?`已按三方自愿登记试行，并支付约定经费。试行至第 ${row.openTrial.until} 天，到期重新确认，不自动续费。`:
        '第三方已与夫妻并排显示；这是三方自愿的开放安排，不改变法定夫妻记录。',
      pressure:'第三方留在家庭中；配偶处于压力下，信任、满意与契合下降，之后可能自动分开。',
      end:'已结束第三方关系。对方从家庭卡片移除，作为独立会员重新登记。'
    }[act];
    return {ok:true,msg};
  }

  function publicForceCandidates(eng,mid,lead,gender) {
    const s=eng.state,m=getMarriage(eng,mid);
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!['M','F'].includes(gender)||list(m).length>=LIMIT)return [];
    const occupied=new Set([m.male.id,m.female.id]);
    const addPerson=p=>{
      if(p?.id)occupied.add(p.id);
      for(const row of continuations(p))if(row?.person?.id)occupied.add(row.person.id);
    };
    for(const pair of [...(s.marriages||[]),...(s.dating||[]),...(s.friends||[])]){
      if(!pair)continue;
      addPerson(pair.male);addPerson(pair.female);
      for(const row of list(pair))addPerson(row?.person);
    }
    const counts=new Map();
    for(const p of s.members||[]){
      if(!p?.id)continue;
      counts.set(p.id,(counts.get(p.id)||0)+1);
      if(continuations(p).length)addPerson(p);
    }
    return (s.members||[]).filter(p=>isAdult(p)&&typeof p.id==='string'&&counts.get(p.id)===1&&p.gender===gender&&
      p.status==='single'&&!p.needsParentConfirm&&!occupied.has(p.id)&&
      !window.FamilyLife.related(eng,p.id,m.male.id)&&!window.FamilyLife.related(eng,p.id,m.female.id));
  }

  function inviteOpen(eng,mid,lead,gender,opts={}) {
    const m=getMarriage(eng,mid);
    if(!adults(eng)||!valid(eng,m)||!roles.has(lead)||!['M','F'].includes(gender))return {ok:false,msg:'请进入已开启成人剧情的成年家庭。'};
    if(list(m).length>=LIMIT)return {ok:false,msg:getVisible(eng,m).length>=LIMIT?'夫妻两人加三位第三方，最多五人。':'目前没有可用的邀请名额。'};
    if(opts.force===true){
      const cost=secretModes.force.cost;
      let chosen=null;
      if(opts.personId!=null){
        chosen=publicForceCandidates(eng,mid,lead,gender).find(person=>person.id===opts.personId);
        if(!chosen)return {ok:false,msg:'这位会员已不符合邀请条件，请重新选择；未扣费。'};
      }
      if(eng.state.money<cost)return {ok:false,msg:'现金不足 ¥'+cost+'，未发出公开强制邀请。'};
      const res=registerOutside(eng,m,lead,gender,'all',Math.random,chosen);
      if(!res.ok)return res;
      const row=res.row;
      Object.assign(row,{publicInvite:true,coerced:true,revealedOn:eng.state.day,consent:{lead:true,partner:false,third:false}});
      consequences(eng,m,row,'pressure');
      row.person.trust=cap((Number(row.person.trust)||0)-12);
      row.decisions.push({day:eng.state.day,act:'public_force',...(chosen?{source:'member'}:{})});
      if(chosen)moveTargetOutOfRoster(eng.state,chosen);
      eng.state.money-=cost;
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+cost;
      eng.saveGame();
      return {ok:true,row,msg:'已支出 ¥'+cost+' 公开强制邀请'+(chosen?' · '+row.person.name:'')+'。家庭卡显示受压关系，不算三方自愿。'};
    }
    if(m[lead].orientationChosen===true&&!window.RelationshipOrientation.acceptsGender(m[lead],gender))return {ok:false,msg:'受邀者性别不在发起人的个人意愿范围内。'};
    if(m.forced||list(m).some(row=>row?.state==='pressured'))return {ok:false,msg:'先处理现有的勉强关系，不能把压力当作同意。'};
    // Sandbox can supply a prepared test response. Formal play always keeps independent stances.
    const test=eng.canUseSandboxTools()&&['all','partner_no','third_no'].includes(opts.fixture)?opts.fixture:null;
    const rng=Math.random;
    const willing = (person,offset=0) => {
      if(openMode(person)==='no')return false;
      if (typeof person.openRelationshipPreference==='boolean')return person.openRelationshipPreference;
      const trust=Number.isFinite(person.trust)?person.trust:55;
      return rng()<cap(.34+(trust-55)*.005+((m.compatibility||55)-55)*.007+offset+harmonyChanceBonus(eng,m),.08,.88);
    };
    const leadOK=test&&openMode(m[lead])==='auto'?true:willing(m[lead],.22);
    const partnerOK=test&&openMode(m[partnerKey(lead)])==='auto'?test!=='partner_no':willing(m[partnerKey(lead)]);
    const guestOK=test?test!=='third_no':rng()<cap(.75+harmonyChanceBonus(eng,m),.08,.88);
    if(!(leadOK&&partnerOK&&guestOK)){
      const refused=!leadOK?m[lead].name:(!partnerOK?m[partnerKey(lead)].name:'受邀者');
      eng.saveGame();return {ok:false,msg:refused+'没有同意。没有新增关系，也没有改为开放。'};
    }
    const res=registerOutside(eng,m,lead,gender,'all',rng);
    if(!res.ok)return res;
    const conditional=openTrialTerms(eng,m,res.row);
    res.row.state=conditional.cost?'discovered':'open';
    res.row.publicInvite=true;
    res.row.revealedOn=eng.state.day;
    (res.row.decisions ||= []).push({day:eng.state.day,act:'public_invite'});
    // Accepted invitations occupy a household slot but are not repeatable satisfaction bonuses.
    eng.saveGame();
    return {ok:true,row:res.row,msg:conditional.cost?'已生成自愿限期试行提案，请在家庭关系协商确认费用。未扣费。':
      '三人都同意；受邀者已公开加入家庭面板，不需要先走曝光剧情。'};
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
      if(!valid(eng,m)||window.MarriageReconciliation?.pending(eng,m))continue;
      const entries=list(m);
      // No bias by sex/gender/orientation: willingness and ongoing strain drive the story.
      const review=entries.find(x=>!x?.pendingNewPartner&&x?.state==='pressured'&&x.reviewOn<=day);
      if(review&&window.A5Pact?.free(eng,m))review.reviewOn=day+7;
      else if(review){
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
          if(result.ok)revealed++;
          if(result.divorced||result.pending)break;
        }
      }
      if(!getMarriage(eng,m.id)||window.MarriageReconciliation?.pending(eng,m))continue;
      if(entries.length<LIMIT && (m.monthsMarried||0)>=1 && day>=(m.outsideNextDay||0)){
        const stable=list(m).some(x=>x?.state==='open');
        const strain=cap(.035+(60-(m.satisfaction||0))*.0022+(m.compatibility<50?.045:0),.012,.19);
        const available=[...roles].filter(role=>harmonyCanSeek(m[role]));
        if(!stable&&!m.forced&&available.length&&rng()<cap(strain+harmonyChanceBonus(eng,m),.012,.34)){
          const role=available[Math.min(available.length-1,Math.floor(rng()*available.length))];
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
  function birthCandidates(m,row) {
    const people=[m?.[row?.lead],row?.person];
    return {mother:people.find(ch=>ch?.gender==='F'),father:people.find(ch=>ch?.gender==='M')};
  }
  function birthPair(m,row) {
    const pair=birthCandidates(m,row);
    return window.FamilyLife.canStartPregnancy(pair.mother)&&window.FamilyLife.canFatherBirth(pair.father)?pair:null;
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
  const birthKinds=new Set(['birth','paid_birth','pressure_birth']);
  const openBirthCost=5000, birthDays=270;
  const allBirths=eng=>Array.isArray(eng.state.householdPregnancies)?eng.state.householdPregnancies:[];
  function addBirth(eng,record){
    if(!Array.isArray(eng.state.householdPregnancies))eng.state.householdPregnancies=[];
    eng.state.householdPregnancies.push(record);
  }
  const legacyBirth=m=>birthKinds.has(m?.familyChildPlan?.kind)?m.familyChildPlan:null;
  const asDueDay=(eng,month)=>Math.max(1,eng.state.day+(month-monthKey(eng.state))*30-((eng.state.dayOfMonth||1)-1));
  function migrateLegacyBirths(eng) {
    for(const m of eng.state.marriages||[]){
      const q=legacyBirth(m);
      if(!q)continue;
      const [motherId,fatherId]=q.parentIds||[];
      const [motherName,fatherName]=q.parentLabels||[];
      if(motherId&&fatherId&&motherId!==fatherId&&Number.isFinite(q.due)){
        addBirth(eng,{id:'legacy-preg:'+m.id+':'+q.outsideId,
          familyId:m.id,outsideId:q.outsideId,dueDay:asDueDay(eng,q.due),kind:q.kind,motherId,fatherId,
          motherName,fatherName,careIds:q.careIds||[],support:q.support||0,proposerName:q.proposerName||''});
      }
      delete m.familyChildPlan;
    }
  }
  function homeForBirth(eng,q,index=null) {
    if(!q?.motherId)return null;
    const marriages=eng.state.marriages||[];
    const original=index?index.byId.get(q.familyId):getMarriage(eng,q.familyId);
    if(original&&!eng.isMarriageArchived(original)){
      const row=list(original).find(r=>r?.id===q.outsideId&&r.state!=='hidden');
      if(row&&[original.male?.id,original.female?.id,row.person?.id].includes(q.motherId))return original;
    }
    return index?(index.bySpouse.get(q.motherId)||null):
      marriages.find(m=>!eng.isMarriageArchived(m)&&[m.male?.id,m.female?.id].includes(q.motherId))||null;
  }
  function pendingBirthCount(eng,m) {
    if(!m)return 0;
    return Number(Boolean(m.familyChildPlan))+allBirths(eng).filter(q=>homeForBirth(eng,q)===m).length;
  }
  function hasActiveBirthForMother(eng,id) {
    return Boolean(id&&(allBirths(eng).some(q=>q?.motherId===id)||
      (eng.state.marriages||[]).some(m=>legacyBirth(m)?.parentIds?.[0]===id)));
  }
  const hasChildPlan=m=>Boolean(m?.familyChildPlan);
  const modeFor=q=>q.kind==='paid_birth'?'paid_birth':q.kind==='pressure_birth'?'pressure_birth':'birth';
  const birthInfo=(eng,q)=>({...q,kind:modeFor(q),remaining:Math.max(0,q.dueDay-eng.state.day),dueDate:window.FamilyLife.calendarAt(eng,q.dueDay)});
  // One transient index per rendered wall, rather than a city-wide search per household and plan.
  function pregnancyHouseholdSnapshot(eng) {
    const byFamily=new Map(),byId=new Map(),bySpouse=new Map();
    const add=(id,entry)=>{
      if(!id)return;
      if(!byFamily.has(id))byFamily.set(id,[]);
      byFamily.get(id).push(birthInfo(eng,entry));
    };
    for(const m of eng.state.marriages||[])if(m&&!eng.isMarriageArchived(m)){
      byId.set(m.id,m);
      for(const person of [m.male,m.female])if(person?.id&&!bySpouse.has(person.id))bySpouse.set(person.id,m);
    }
    for(const q of allBirths(eng))add(homeForBirth(eng,q,{byId,bySpouse})?.id,q);
    for(const r of eng.state.secretFamilyRecords||[])if(r?.status==='pending'&&r.exposed){
      const [motherId,fatherId]=r.parentIds||[],[motherName,fatherName]=r.parentNames||[];
      const familyId=r.kind==='neighbor_birth'?bySpouse.get(motherId)?.id:r.familyId;
      const dueDay=Number.isSafeInteger(r.dueDay)?r.dueDay:Number.isFinite(r.due)?asDueDay(eng,r.due):null;
      if(motherId&&byId.has(familyId)&&dueDay!=null)add(familyId,{motherId,fatherId,motherName,fatherName,dueDay,kind:r.mode==='pressure'?'pressure_birth':'birth'});
    }
    for(const rows of byFamily.values())rows.sort((a,b)=>a.dueDay-b.dueDay);
    return byFamily;
  }
  function pregnanciesInHousehold(eng,m) {
    return m?(pregnancyHouseholdSnapshot(eng).get(m.id)||[]):[];
  }
  function pregnanciesForPerson(eng,id) {
    if(!id)return [];
    const births=allBirths(eng).filter(q=>q?.motherId===id).map(q=>birthInfo(eng,q));
    for(const r of eng.state.secretFamilyRecords||[])if(r?.status==='pending'&&r.parentIds?.[0]===id&&(r.exposed||adults(eng))){
      const [motherId,fatherId]=r.parentIds,[motherName,fatherName]=r.parentNames||[];
      const dueDay=Number.isSafeInteger(r.dueDay)?r.dueDay:Number.isFinite(r.due)?asDueDay(eng,r.due):null;
      if(dueDay!=null)births.push(birthInfo(eng,{motherId,fatherId,motherName,fatherName,dueDay,
        kind:r.mode==='pressure'?'pressure_birth':'birth',private:!r.exposed}));
    }
    return births.sort((a,b)=>a.dueDay-b.dueDay);
  }
  const sameCaseBirth=(eng,m,row)=>allBirths(eng).find(q=>q?.familyId===m?.id&&q?.outsideId===row?.id);
  const relationshipOpen=(eng,m,row)=>getVisible(eng,m).includes(row)&&row.state==='open'&&canOpen(m,row);
  const isFemaleThirdActor=row=>{
    const a=window.N2?.actor?.();
    return Boolean(a&&a.gender==='F'&&Number(a.age)>=18&&row?.person?.id===a.id);
  };
  const moneyReason=(eng,fee)=>{
    const cash=Number(eng.state.money)||0;
    return cash>=fee?'':`现金不足：需要 ¥${fee.toLocaleString()}，当前 ¥${cash.toLocaleString()}，还差 ¥${(fee-cash).toLocaleString()}。`;
  };
  const fullReason=(eng,m)=>{
    const slots=window.FamilyLife.reservedChildren(eng,m);
    return slots>=4?`子女名额已占 ${slots}/4（含已出生和在办安排），不能新增。`:'';
  };
  function ageReason(m,row) {
    const life=window.FamilyLife,{mother,father}=birthCandidates(m,row);
    if(!mother||!father)return '这组当事人不符合游戏内亲生组合，可考虑共同照护。';
    const report=(person,eligible)=>eligible?'':`${person.name}（${Number.isFinite(person.age)?person.age+' 岁':'年龄未登记'}）`;
    const names=[report(mother,life.canStartPregnancy(mother)),report(father,life.canFatherBirth(father))].filter(Boolean);
    return `年龄条件未满足：${names.join('、')}。游戏内要求${life.birthAgeLabel}；可考虑共同照护。`;
  }
  function birthBlock(eng,m,row,pair) {
    if(!pair)return ageReason(m,row);
    if(window.FamilyLife.related(eng,pair.mother.id,pair.father.id))return '这两位当事人的亲缘关系不允许亲生计划；亲生资料不会被改写。';
    if(pair.mother.isUnmarriedPregnant||window.FamilyLife.pregnancyOccupied(eng,pair.mother.id,pair.mother)){
      const current=allBirths(eng).find(q=>q?.motherId===pair.mother.id);
      const remaining=current?birthInfo(eng,current).remaining:null;
      return `${pair.mother.name}已有孕期记录${remaining!=null?'（距预产期 '+remaining+' 天）':''}，不能为同一位母亲重复登记；其他符合条件的母亲可另登记。`;
    }
    return fullReason(eng,m);
  }
  function childPlanOptions(eng,m,row) {
    const ownOpen=Boolean(row&&relationshipOpen(eng,m,row));
    const pair=ownOpen?birthPair(m,row):null;
    const active=sameCaseBirth(eng,m,row);
    const outstanding=row&&m?[['lead',m[row.lead]],['partner',m[partnerKey(row.lead)]],['third',row.person]]
      .filter(([role,p])=>p?.id&&row.consent?.[role]!==true)
      .map(([role,p])=>p.name+(row.consent?.[role]===false?'（未同意）':'（待确认）')):[];
    const relationshipReason=row?.pendingNewPartner?'再婚后的新配偶尚未确认；请先征询并登记三方意愿。':
      m?.forced?'原婚姻仍记为受压，不能按三方自愿开放登记。':
      row?.coerced?'这段关系仍记为受压；可先到台账确认第三者本人意愿。':
      outstanding.length?`还需确认：${outstanding.join('、')}。请先在本案登记三方意愿。`:
      '这段关系尚未完成三方自愿开放登记；请先在本案确认三方意愿。';
    const base=!ownOpen?relationshipReason:
      m[row.lead].gender===row.person.gender?'发起方和第三者是同性组合，可登记共同照护。':birthBlock(eng,m,row,pair);
    const refused=ownOpen?[m.male,m.female,row.person].filter(person=>person.childPlanPreference===false).map(person=>person.name):[];
    const birthReason=base||(refused.length?`${refused.join('、')}尚未同意生育计划；免费登记需要三方同意。`:'');
    const paidBirthReason=base||(isFemaleThirdActor(row)?'':moneyReason(eng,openBirthCost));
    const careReason=!ownOpen?relationshipReason:hasChildPlan(m)?
      `这户已有共同照护安排（还需 ${Math.max(0,m.familyChildPlan.due-monthKey(eng.state))} 个月），结算后再登记。`:fullReason(eng,m);
    return {pair,birthReason,careReason,paidBirthReason,paidBirthCost:openBirthCost,activeBirth:active?birthInfo(eng,active):null};
  }
  function registerBirth(eng,m,row,pair,kind,proposer,fee=0) {
    const {mother,father}=pair;
    const femaleRecipient=['pressure_birth','paid_birth'].includes(kind)&&isFemaleThirdActor(row);
    const resolvedMother=femaleRecipient?row.person:mother;
    if(!isAdult(resolvedMother))return {ok:false,msg:'受压怀孕计划仅限年满 18 岁的成年女性角色。'};
    const record={id:'preg_'+(eng.uid++),familyId:m.id,outsideId:row.id,dueDay:eng.state.day+birthDays,kind,
      motherId:resolvedMother.id,fatherId:father.id,motherName:resolvedMother.name,fatherName:father.name,proposerId:proposer?.id||null,
      careIds:[m.male.id,m.female.id,row.person.id],proposerName:proposer?.name||''};
    if(fee){
      if(femaleRecipient){
        const prof=window.N2?.profile?.(row.person.id);
        if(prof&&typeof prof==='object'){
          prof.personalBalance=(Number.isFinite(Number(prof.personalBalance))?Number(prof.personalBalance):0)+fee;
        }
        record.support=fee;
        record.recipientPaid=true;
        row.person.pressureBirthSupport=(Number(row.person.pressureBirthSupport)||0)+fee;
        (row.decisions||=[]).push({day:eng.state.day,act:kind,support:fee,received:true});
      }else{
        eng.state.money-=fee;
        eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+fee;
        record.fee=fee;
        if(kind==='pressure_birth'){
          record.support=fee;
          row.person.pressureBirthSupport=(Number(row.person.pressureBirthSupport)||0)+fee;
        }
        (row.decisions||=[]).push({day:eng.state.day,act:kind,support:fee});
      }
    }
    addBirth(eng,record);
    eng.saveGame();
    return {ok:true,plan:birthInfo(eng,record),recipientPaid:femaleRecipient,msg:femaleRecipient?
      `已登记受压怀孕计划并向本人发放 +¥${fee.toLocaleString()} 补偿（不扣主角费用）；${resolvedMother.name}怀孕中，9 个月（270 天）后结算。`:
      kind==='pressure_birth'?
      `已支付 ¥${fee.toLocaleString()} 抚恤金并登记受压生育计划；${resolvedMother.name}怀孕中，9 个月（270 天）后结算。不改变关系意愿。`:
      kind==='paid_birth'?`已支付 ¥${fee.toLocaleString()} 登记受压怀孕计划；${resolvedMother.name}怀孕中，270 天后结算。不改变开放关系及本人意愿。`:
      `已记录亲生子女计划；${resolvedMother.name}怀孕中，9 个月（270 天）后结算。`};
  }
  function planChild(eng,mid,rid,kind,{proposerId}={}) {
    if(!['birth','paid_birth','care'].includes(kind))return {ok:false,msg:'请选择亲生计划或共同照护已有孩子。'};
    const m=getMarriage(eng,mid),row=list(m).find(r=>r?.id===rid),eligibility=childPlanOptions(eng,m,row);
    const reason=kind==='birth'?eligibility.birthReason:kind==='paid_birth'?eligibility.paidBirthReason:eligibility.careReason;
    if(reason)return {ok:false,msg:reason};
    const proposer=proposerId==null?m[row.lead]:[m[row.lead],row.person].find(person=>person.id===proposerId);
    if(!proposer)return {ok:false,msg:'只有该关系的当事人可以提出子女计划。'};
    if(kind!=='care')return registerBirth(eng,m,row,eligibility.pair,kind,proposer,kind==='paid_birth'?openBirthCost:0);
    m.familyChildPlan={kind,outsideId:row.id,proposerId:proposer.id,proposerName:proposer.name,due:monthKey(eng.state)+1,
      careIds:[m.male.id,m.female.id,row.person.id],parentIds:[],parentLabels:[]};
    eng.saveGame();
    return {ok:true,msg:'已记录共同照护计划，下月将孩子纳入家庭。'};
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
    const recipientMode=isFemaleThirdActor(row);
    const reason=birthBlock(eng,m,row,birthPair(m,row))||(recipientMode?'':moneyReason(eng,pressureBirthCost));
    return {reason,cost:pressureBirthCost,recipientMode};
  }
  function planPressureBirth(eng,mid,rid) {
    const m=getMarriage(eng,mid),row=getVisible(eng,m).find(r=>r.id===rid);
    const info=pressureBirthStatus(eng,m,row);
    if(!info||info.reason)return {ok:false,msg:info?.reason||'没有这段可登记的公开受压关系。'};
    return registerBirth(eng,m,row,birthPair(m,row),'pressure_birth',m[row.lead],info.cost);
  }

  function birthLinks(eng,id){
    return (eng.state.childLifeArchive||[]).filter(r=>r?.child?.publicRelationshipPregnancy&&r.parents?.some(p=>p.id===id))
      .map(r=>({key:r.key,child:r.child,own:true,care:false,legacyIncluded:false}));
  }
  function settleVisibleBirth(eng,q) {
    if(!q?.motherId||!q.fatherId||q.motherId===q.fatherId||!Number.isSafeInteger(q.dueDay))return null;
    const s=eng.state,home=homeForBirth(eng,q);
    const row=list(home).find(x=>x?.id===q.outsideId&&x.state!=='hidden');
    const family=home&&(home.children||[]).length<4?home:null;
    const people=[home?.male,home?.female,row?.person].filter(Boolean);
    const subject=id=>people.find(p=>p.id===id)||eng.findCharacterTarget(id)?.char||
      (s.marriages||[]).flatMap(m=>list(m).map(r=>r?.person)).find(p=>p?.id===id);
    const mother=subject(q.motherId),father=subject(q.fatherId);
    const parents=[{id:q.motherId,name:q.motherName||mother?.name||'未登记姓名'},{id:q.fatherId,name:q.fatherName||father?.name||'未登记姓名'}];
    const careIds=family&&row?[family.male.id,family.female.id,row.person.id]:[];
    const dob=window.FamilyLife.calendarAt(eng,q.dueDay);
    const used=new Set((family?.children||[]).map(ch=>ch?.nickname));
    const boy=Math.random()<.5;
    const names=boy?['小松','小桥','小禾','小川','阿岩']:['小棠','小满','小禾','小汐','阿枝'];
    const child={id:'kid_'+(eng.uid++),nickname:names.find(n=>!used.has(n))||'小新',gender:boy?'m':'f',age:0,
      birthYear:dob.year,birthMonth:dob.month,birthDay:dob.day,lastAgedYear:s.year,gifted:false,
      householdOrigin:q.kind==='birth'?'多关系家庭亲生子女':'受压生育计划子女',publicRelationshipPregnancy:true,
      householdParentIds:parents.map(p=>p.id),householdParentLabels:parents.map(p=>p.name),householdCareIds:careIds,
      householdCareStatus:row&&family?'三位成年人共同照护':'由母亲照护',
      ...(q.support?{householdBirthSupport:q.support}:{}),...(q.kind==='paid_birth'?{householdBirthFee:q.fee}:{}),
      ...(!row||!family?{custodianId:q.motherId,custodianName:parents[0].name}:{})};
    if(family)window.FamilyGrowth.syncHousehold(family);
    for(const p of [mother,father])if(p)window.FamilyGrowth.syncPerson(eng,p);
    (s.childLifeArchive ||= []).push({key:child.id,child,parents,careIds,familyId:family?.id||''});
    if(family){
      (family.children ||= []).push(child);
      window.FamilyGrowth.syncHousehold(family);
    }
    for(const p of [mother,father])if(p)window.FamilyGrowth.syncPerson(eng,p);
    s.stats.births=(s.stats.births||0)+1;
    if(adults(eng))eng.emit('toast',{type:'jade',text:'一项多关系家庭怀孕计划已结算，子女档案已登记。'});
    return {ok:true,msg:'已将孩子登记至子女档案。',child};
  }
  function settleBirths(eng,onlyFamily=null) {
    if(onlyFamily&&legacyBirth(onlyFamily))migrateLegacyBirths(eng);
    const pending=allBirths(eng),due=pending.filter(q=>q?.dueDay<=eng.state.day&&(!onlyFamily||homeForBirth(eng,q)===onlyFamily));
    if(!due.length)return [];
    const processed=new Set(due);
    eng.state.householdPregnancies=pending.filter(q=>!processed.has(q));
    const results=due.sort((a,b)=>a.dueDay-b.dueDay).map(q=>settleVisibleBirth(eng,q)).filter(Boolean);
    eng.saveGame();
    return results;
  }
  function finishChildPlan(eng,m) {
    if(!m)return null;
    const born=settleBirths(eng,m)[0]||null;
    const q=m.familyChildPlan;
    if(!q||monthKey(eng.state)<q.due)return born;
    delete m.familyChildPlan;
    const row=list(m).find(r=>r?.id===q.outsideId);
    if(q.kind!=='care'||!row||!relationshipOpen(eng,m,row)||(m.children||[]).length>=4){
      eng.saveGame();return born||{ok:false,msg:'照护计划的家庭条件已变化，本次不新增子女。'};
    }
    const s=eng.state,boy=Math.random()<.5;
    const names=boy?['小松','小桥','小禾','小川','阿岩']:['小棠','小满','小禾','小汐','阿枝'];
    const used=new Set((m.children||[]).map(ch=>ch?.nickname));
    const child={id:'kid_'+(eng.uid++),nickname:names.find(n=>!used.has(n))||'小新',gender:boy?'m':'f',age:5,birthYear:s.year-5,birthMonth:s.month,
      lastAgedYear:s.year,householdOrigin:'家庭接回共同照护',householdParentIds:[],householdParentLabels:[],
      householdCareIds:[m.male.id,m.female.id,row.person.id],householdCareStatus:'三位成年人共同照护'};
    window.FamilyGrowth.syncHousehold(m);
    (m.children ||= []).push(child);
    window.FamilyGrowth.syncHousehold(m);
    if(adults(eng))eng.emit('toast',{type:'jade',text:'共同照护计划已完成，可在家庭面板查看。'});
    eng.saveGame();
    return born||{ok:true,msg:'已将孩子纳入家庭档案。',child};
  }
  function sandboxFinishChild(eng,mid) {
    if(!eng.canUseSandboxTools())return {ok:false,msg:'立即完成只在沙盒工具可用。'};
    migrateLegacyBirths(eng);
    const m=getMarriage(eng,mid);
    if(!m)return {ok:false,msg:'未找到可测试的家庭。'};
    if(m.familyChildPlan){m.familyChildPlan.due=monthKey(eng.state);return finishChildPlan(eng,m);}
    const q=allBirths(eng).filter(r=>homeForBirth(eng,r)===m).sort((a,b)=>a.dueDay-b.dueDay)[0];
    if(q){q.dueDay=eng.state.day;return settleBirths(eng,m)[0]||{ok:false,msg:'没有可完成的计划。'};}
    const secret=list(m).find(row=>window.SecretFamily.view(eng,row.id)?.items.some(r=>r.status==='pending'));
    return secret?window.SecretFamily.sandboxFinish(eng,secret.id):{ok:false,msg:'先登记一项照护或秘密子女计划。'};
  }
  function childPlanRemaining(eng,m) {
    if(!m)return null;
    const care=m.familyChildPlan?Math.max(0,m.familyChildPlan.due-monthKey(eng.state)):null;
    const births=allBirths(eng).filter(q=>homeForBirth(eng,q)===m).map(q=>Math.ceil(Math.max(0,q.dueDay-eng.state.day)/30));
    return births.length?Math.min(...births,...(care==null?[]:[care])):care;
  }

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

  function deskArchive(eng,actorId=''){
    const rows=adults(eng)&&Array.isArray(eng.state.relationshipDeskArchive)?eng.state.relationshipDeskArchive:[];
    // Older summaries only have names: don't infer private ownership from a matching name.
    return actorId?rows.filter(row=>row?.ownerId===actorId||row?.thirdId===actorId):rows;
  }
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
      id:c.id,ownerId:c.owner.id,thirdId:c.row.person.id,owner:c.owner.name,third:c.row.person.name,partner:c.partner?.name||'',reason,
      date:eng.getDateString(),interactionCount:Math.max(0,Math.floor(Number(c.row.interactionCount)||0)),notes:deskNotes(c).slice(0,4)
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
  const deskCanDate=(eng,c)=>!eng.romanticPreferenceReason?.(c.owner,c.row.person)&&!window.FamilyLife.related(eng,c.owner.id,c.row.person.id)&&!c.family&&c.owner.status==='single'&&(eng.state.members||[]).includes(c.owner)&&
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

  function endByParticipant(eng,id,actorId,{confirmed=false}={}){
    const actor=window.N2?.actor?.();
    if(confirmed!==true||!isAdult(actor)||actor.id!==actorId)
      return {ok:false,msg:'请以当事人本人身份确认结束。'};
    const c=profileOutsideCases(eng,actorId).find(x=>x.id===id);
    if(!c)return {ok:false,msg:'这段关系已结束，或不属于你。'};
    const third=c.row.person;
    if(!c.row.coerced&&c.row.consent?.lead===true&&c.row.consent?.third===true)
      for(const plan of eng.state.secretFamilyRecords||[])if(plan?.rowId===c.id&&plan.status==='pending'&&
        plan.mode!=='pressure'&&plan.parentIds?.length===2&&plan.parentIds.includes(c.owner.id)&&plan.parentIds.includes(third.id))
        plan.detachedByPersonalExit=true;
    detachDeskCase(eng,c,false);
    if(!window.FamilyLife.roster(eng).get(third.id)?.length&&!deskCases(eng).some(x=>x.row.person.id===third.id))
      release(eng,c.row,'当事人结束往来后重新登记');
    keepDeskArchive(eng,c,'当事人主动结束往来');
    return {ok:true,removed:true,msg:'已结束这段第三者往来。未公开私事；原有个人记录及已自主确认的子女计划保留。'};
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
        if(openTrialTerms(eng,family,row).cost)return {ok:false,msg:'有当事人只同意付费试行，请在家庭关系协商查看并确认费用。'};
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
  window.HouseholdRelations={LIMIT,states,adults,harmonyChanceBonus,getVisible,getHidden,getAlerts,radioExpose,acknowledgeReview,openModes,openMode,openTrialTerms,setOpenMode,settleOpenTrials,canOpen,openReason,reconfirmOpen,registerVoluntaryOpen,pressureOpenStatus,payPressureOpen,allowPressure,resolve,inviteOpen,publicForceCandidates,secretModes,secretCandidates,secretRecruitReason,recruitSecretCandidates,inviteSecret,secretHistory,historyConcern,deskCases,profileOutsideCases,deskArchive,deskPeers,deskStatus,deskChoices,deskNotes,deskAction,endByParticipant,paidDeskStatus,pressureCoordinationStatus,extraInteractions,interactionReason,remainingPause,voluntaryStatus,continuations,attachContinuations,carryOverCandidates,privateInvites,portraitTarget,closeContinuation,prepareSecretSplit,finishSecretSplit,normalizeMarriage,weekly,endMarriage,sandboxAdd,sandboxReveal,sandboxReview,fixtures,characters,careCases,familyActivities,familyActivityReason,runFamilyActivity,birthAvailable,hasChildPlan,pendingBirthCount,hasActiveBirthForMother,pregnanciesInHousehold,pregnancyHouseholdSnapshot,pregnanciesForPerson,migrateLegacyBirths,settleBirths,birthLinks,childPlanOptions,planChild,pressureBirthStatus,planPressureBirth,pressureSupportTiers,pressureSupportStatus,payPressureSupport,finishChildPlan,sandboxFinishChild,childPlanRemaining};
})();
