'use strict';

// A secret child is stored separately from the household and the public birth statistics.
(function(){
  const pressurePrice=10000;
  const records=eng=>Array.isArray(eng.state.secretFamilyRecords)?eng.state.secretFamilyRecords:[];
  const month=eng=>(eng.state.year||1)*12+(eng.state.month||1);
  const adult=person=>Number.isFinite(person?.age)&&person.age>=18;
  const enabled=eng=>window.HouseholdRelations.adults(eng);
  const getCase=(eng,id)=>window.HouseholdRelations.deskCases(eng).find(c=>c.id===id);
  const isNeighborBirth=r=>r?.kind==='neighbor_birth';
  const isCompanionBirth=r=>r?.kind==='private_companion_birth';
  const isDatedBirth=r=>isNeighborBirth(r)||isCompanionBirth(r);
  const scheduled=r=>r?.status==='pending'&&(!isDatedBirth(r)||Number.isSafeInteger(r.dueDay)&&r.dueDay>=1);
  const pending=(eng,id)=>records(eng).find(r=>!isDatedBirth(r)&&r.rowId===id&&r.status==='pending');
  function getParents(c){
    const people=[c?.owner,c?.row.person];
    if(!people.every(adult)||people[0].id===people[1].id)return null;
    const mother=people.find(window.FamilyLife.canStartPregnancy);
    const father=people.find(window.FamilyLife.canFatherBirth);
    return mother&&father?{mother,father}:null;
  }
  const personLabel=person=>person?.name||'未登记姓名';
  const ageLabel=person=>Number.isFinite(person?.age)?`${person.age} 岁`:'年龄未登记';
  function ageReason(c){
    const life=window.FamilyLife,people=[c.owner,c.row.person];
    const blockers=people.filter(p=>!(p?.gender==='F'?life.canStartPregnancy(p):life.canFatherBirth(p)));
    const detail=(blockers.length?blockers:people).map(p=>`${personLabel(p)}（${ageLabel(p)}）`).join('、');
    return `亲生子女计划须为${life.birthAgeLabel}。当前不符合：${detail}。`;
  }
  function consentReason(c){
    const votes=[[c.owner,c.row.consent?.lead],[c.row.person,c.row.consent?.third]];
    const declined=votes.filter(([p,v])=>v===false||p?.childPlanPreference===false).map(([p])=>personLabel(p));
    const waiting=votes.filter(([p,v])=>v==null&&p?.childPlanPreference!==false).map(([p])=>personLabel(p));
    const details=[];
    if(declined.length)details.push(`${declined.join('、')}明确未同意`);
    if(waiting.length)details.push(`${waiting.join('、')}尚未确认意愿`);
    if(c.row.coerced&&!declined.includes(personLabel(c.row.person)))details.push(`${personLabel(c.row.person)}仍在受压关系中`);
    return '两位当事人都明确自愿后才能登记。'+(details.length?details.join('；')+'。':'');
  }
  const fundsReason=(eng,cost)=>{
    const have=eng.state.money;
    return `现金不足：需 ¥${cost.toLocaleString()}，现有 ¥${have.toLocaleString()}，还差 ¥${(cost-have).toLocaleString()}。`;
  };
  function reason(eng,c,pressure=false){
    if(!c||c.row.state!=='hidden')return '这段关系已不在未公开名单中。';
    if(!pressure&&(c.row.coerced||c.row.consent?.lead!==true||c.row.consent?.third!==true||
       [c.owner,c.row.person].some(p=>p.childPlanPreference===false)))return consentReason(c);
    if(window.FamilyLife.related(eng,c.owner.id,c.row.person.id))return '这组不能登记亲生子女计划。';
    const parents=getParents(c);
    if(!parents)return ageReason(c);
    if(pending(eng,c.id))return '这段关系已有未完成的子女计划，不能重复登记。';
    if(window.FamilyLife.pregnancyOccupied(eng,parents.mother.id,parents.mother))
      return `${personLabel(parents.mother)}已有重叠的孕期安排，不能重复登记。`;
    const reserved=c.family?window.FamilyLife.reservedChildren(eng,c.family):
      records(eng).filter(r=>r.rowId===c.id&&!r.copiedTo&&['pending','born'].includes(r.status)).length;
    if(reserved>=4)return '子女及进行中的计划已达游戏上限（四位），暂不能另开计划。';
    if(pressure&&eng.state.money<pressurePrice)return fundsReason(eng,pressurePrice);
    return '';
  }
  function begin(eng,id,{pressure=false,proposerId}={}){
    const c=getCase(eng,id),err=reason(eng,c,pressure);
    if(err)return {ok:false,msg:err};
    const {mother,father}=getParents(c);
    const proposer=proposerId==null?(pressure?c.owner:mother):[mother,father].find(p=>p.id===proposerId);
    if(!proposer)return {ok:false,msg:'只能由该关系的当事人提出。'};
    const plan={id:'private_child_'+(eng.uid++),rowId:id,familyId:c.family?.id||null,
      parentIds:[mother.id,father.id],parentNames:[mother.name,father.name],due:month(eng)+9,
      proposerId:proposer.id,proposerName:proposer.name,status:'pending',exposed:false,
      mode:pressure?'pressure':'voluntary',support:pressure?pressurePrice:0};
    if(pressure){
      eng.state.money-=pressurePrice;
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+pressurePrice;
    }
    eng.state.secretFamilyRecords=[...records(eng),plan];
    eng.saveGame();
    return {ok:true,msg:pressure?'已扣除 ¥10,000 并登记秘密受压剧情计划，9 个月后结算。未公开，也不改变任何同意状态。':
      `已记录由 ${proposer.name} 提出的自愿秘密子女计划，9 个月后结算。未通知配偶，也不会自动曝光。`};
  }
  const hasHiddenPending=(eng,id)=>Boolean(pending(eng,id)&&!pending(eng,id).exposed);
  const hasPrivate=(eng,id)=>records(eng).some(r=>r.rowId===id&&!r.exposed&&['pending','born'].includes(r.status));
  function cancelForRow(eng,id){
    for(const r of records(eng))if(!isDatedBirth(r)&&r.rowId===id&&r.status==='pending')r.status='canceled';
  }
  function cancelPressureForRow(eng,id){
    const r=pending(eng,id);
    if(!r||r.mode!=='pressure')return false;
    r.status='canceled';
    return true;
  }
  function cancel(eng,id){
    const r=pending(eng,id);
    if(!enabled(eng)||!r||!getCase(eng,id))return {ok:false,msg:'目前没有可撤回的子女计划。'};
    r.status='canceled';
    eng.saveGame();
    return {ok:true,msg:'已撤回未完成的子女计划，关系状态不变。'+(r.support?'已支付的游戏费用保留在私人账目。':'')};
  }
  function publish(eng,r,family){
    if(r.status!=='born'||!r.child||r.publicCounted)return;
    r.publicCounted=true;
    eng.state.stats.births=(eng.state.stats.births||0)+1;
    if(family&&!eng.isMarriageArchived(family)){
      if(!(family.children||[]).some(child=>child.id===r.child.id)){
        window.FamilyGrowth.syncHousehold(family);
        (family.children||=[]).push({...r.child,householdOrigin:'亲生子女',
          householdParentIds:r.parentIds.slice(),householdParentLabels:r.parentNames.slice(),
          householdCareIds:r.parentIds.slice(),householdCareStatus:'已转为普通子女记录，照护另行协商'});
      }
      r.copiedTo=family.id;
      window.FamilyGrowth.syncHousehold(family);
    }
  }
  function expose(eng,id,family){
    for(const r of records(eng)){
      if(isDatedBirth(r)||r.rowId!==id||r.exposed||r.status==='canceled')continue;
      r.exposed=true;
      r.familyId=family?.id||null;
      publish(eng,r,family);
    }
  }
  function settle(eng){
    if(!enabled(eng))return 0;
    let changed=0;
    for(const r of records(eng)){
      if(isDatedBirth(r)||r.status!=='pending'||r.due>month(eng))continue;
      const c=getCase(eng,r.rowId);
      const refused=!r.monasticDetached&&r.mode!=='pressure'&&((!r.exposed&&!r.detachedByPersonalExit&&(c?.row.coerced||c?.row.consent?.third!==true||c?.row.consent?.lead!==true))||
        r.parentIds.some(id=>[c?.owner,c?.row.person,eng.findCharacterTarget(id)?.char]
          .some(person=>person?.id===id&&person.childPlanPreference===false)));
      if((!r.exposed&&!c&&!r.monasticDetached&&!r.detachedByPersonalExit)||refused){
        r.status='canceled';changed++;continue;
      }
      const family=r.exposed?(eng.state.marriages||[]).find(m=>m.id===r.familyId):null;
      const girl=Math.random()>=.5;
      const names=girl?['小禾','桃桃','小雨','糖糖']:['小林','石头','小宇','豆豆'];
      const used=new Set(records(eng).filter(x=>x.rowId===r.rowId).map(x=>x.child?.nickname));
      r.child={id:'kid_'+(eng.uid++),nickname:names.find(n=>!used.has(n))||names[0],gender:girl?'f':'m',age:0,
        birthYear:Math.floor((r.due-1)/12),birthMonth:(r.due-1)%12+1,lastAgedYear:eng.state.year};
      r.status='born';changed++;
      if(r.exposed)publish(eng,r,family);
    }
    if(changed)eng.saveGame();
    return changed;
  }
  function view(eng,id){
    const c=getCase(eng,id);
    if(!c)return null;
    const items=records(eng).filter(r=>r.rowId===id&&r.status!=='canceled');
    if(c.row.state!=='hidden'&&!items.length)return null;
    return {err:reason(eng,c),pressureReason:reason(eng,c,true),parents:getParents(c),items};
  }
  const forPerson=(eng,id)=>enabled(eng)?records(eng).filter(r=>r.parentIds?.includes(id)&&!r.exposed&&['pending','born'].includes(r.status)):[];
  const publicLinks=(eng,id)=>records(eng).filter(r=>r.exposed&&r.child&&r.status==='born'&&r.parentIds?.includes(id))
    .map(r=>({key:r.child.id,child:r.child,own:true,care:false,legacyIncluded:false}));
  const remaining=(eng,r)=>Number.isSafeInteger(r?.dueDay)?Math.max(0,Math.ceil((r.dueDay-eng.state.day)/30)):
    Math.max(0,r.due-month(eng));
  function sandboxFinish(eng,id){
    const r=pending(eng,id);
    if(!eng.canUseSandboxTools()||!r||!enabled(eng))return {ok:false,msg:'请先登记一项秘密子女计划。'};
    r.due=month(eng);
    settle(eng);
    return {ok:r.status==='born',msg:r.status==='born'?'测试计划已结算。':'计划当前不能完成。'};
  }
  const neighborPlans=(eng,id)=>records(eng).filter(r=>isNeighborBirth(r)&&r.neighborId===id&&r.status!=='canceled');
  const validNeighborEntry=entry=>typeof entry?.id==='string'&&entry.id.trim()&&
    ['secret','exposed'].includes(entry.status)&&Array.isArray(entry.participantIds)&&entry.participantIds.length===2&&
    entry.participantIds.every(id=>typeof id==='string'&&id.trim())&&entry.participantIds[0]!==entry.participantIds[1];
  const sameNeighborPair=(r,entry)=>Array.isArray(r.neighborParticipantIds)?
    entry.participantIds.every((id,i)=>r.neighborParticipantIds[i]===id):entry.participantIds.every(id=>r.parentIds?.includes(id));
  const currentHousehold=(eng,id)=>(eng.state.marriages||[]).find(m=>
    !eng.isMarriageArchived(m)&&[m?.male,m?.female].some(p=>p?.id===id));
  const currentPerson=(eng,id)=>{
    const m=currentHousehold(eng,id);
    return [m?.male,m?.female].find(p=>p?.id===id)||eng.findCharacterTarget(id)?.char||null;
  };
  function neighborBirthOptions(eng,entry,people){
    const life=window.FamilyLife;
    const participants=Array.isArray(people)?people.map(p=>p?.person):[];
    if(!enabled(eng)||!validNeighborEntry(entry)||participants.length!==2||
      participants.some((p,i)=>p?.id!==entry.participantIds[i])){
      const reason='找不到已登记的友邻关系或两位当事人。';
      return {mother:null,father:null,active:null,latest:null,voluntaryReason:reason,paidReason:reason,cost:pressurePrice};
    }
    const mother=participants.find(p=>p?.gender==='F')||null;
    const father=participants.find(p=>p?.gender==='M')||null;
    const entries=neighborPlans(eng,entry.id).filter(r=>sameNeighborPair(r,entry));
    const current=entries.find(scheduled);
    const active=current?{
      remaining:Math.max(0,current.dueDay-eng.state.day),status:'pending',dueDay:current.dueDay,
      due:life.calendarAt(eng,current.dueDay),exposed:current.exposed
    }:null;
    const latest=entries.length?entries[entries.length-1]:null;
    let blocked='';
    if([mother,father].some(p=>p?.id&&window.N2?.protected(p.id,eng.state)))
      blocked='有一方的避孕或绝育保护仍生效，不能登记新孕期。';
    else if(!mother||!father||!life.canStartPregnancy(mother)||!life.canFatherBirth(father))
      blocked=ageReason({owner:participants[0],row:{person:participants[1]}});
    else if(life.related(eng,mother.id,father.id))blocked='这组有不得登记亲生子女计划的亲缘关系。';
    else if(active)blocked='这段友邻关系已有未完成的怀孕计划，不能重复登记。';
    else if(life.pregnancyOccupied(eng,mother.id,mother))
      blocked=`${personLabel(mother)}已有重叠的孕期安排，不能重复登记。`;
    else{
      const household=currentHousehold(eng,mother.id);
      const occupied=household?life.reservedChildren(eng,household):
        entries.filter(r=>r.status==='born'||scheduled(r)).length;
      if(occupied>=4)blocked='母亲所在家庭的子女及进行中的计划已达四位上限。';
    }
    const refused=participants.filter(p=>p?.childPlanPreference===false).map(personLabel);
    const voluntaryReason=blocked||(refused.length?`${refused.join('、')}明确不同意，不能登记自愿怀孕计划。`:'');
    const paidReason=blocked||(eng.state.money<pressurePrice?fundsReason(eng,pressurePrice):'');
    return {mother,father,active,latest,voluntaryReason,paidReason,cost:pressurePrice};
  }
  function neighborWilling(person){
    if(typeof person.childPlanPreference==='boolean')return person.childPlanPreference;
    const intent=Number.isFinite(person.willingness)?person.willingness:60;
    return Math.random()<Math.max(.10,Math.min(.92,.48+(intent-60)*.006));
  }
  function registerNeighbor(eng,entry,people,proposerId,{paid=false,confirmedIds=null}={}){
    const opts=neighborBirthOptions(eng,entry,people),{mother,father}=opts;
    const issue=paid?opts.paidReason:opts.voluntaryReason;
    if(issue)return {ok:false,msg:issue};
    const proposer=[mother,father].find(p=>p.id===proposerId);
    if(!proposer)return {ok:false,msg:'只能由两位友邻当事人之一提出。'};
    const explicit=Array.isArray(confirmedIds)&&confirmedIds.length===2&&
      new Set(confirmedIds).size===2&&[mother.id,father.id].every(id=>confirmedIds.includes(id));
    if(confirmedIds!==null&&!explicit)return {ok:false,msg:'怀孕计划需要两位当事人分别确认。'};
    if(!paid&&!explicit){
      const declined=[mother,father].filter(p=>!neighborWilling(p)).map(personLabel);
      if(declined.length)return {ok:false,msg:`${declined.join('、')}暂未同意，未登记计划，也未扣费。`};
    }
    const r={id:'private_child_'+(eng.uid++),kind:'neighbor_birth',neighborId:entry.id,
      familyId:currentHousehold(eng,mother.id)?.id||null,neighborParticipantIds:entry.participantIds.slice(),
      parentIds:[mother.id,father.id],parentNames:[mother.name,father.name],
      proposerId,proposerName:proposer.name,status:'pending',exposed:entry.status==='exposed',
      dueDay:eng.state.day+270,mode:paid?'pressure':'voluntary',support:paid?pressurePrice:0};
    if(paid){
      eng.state.money-=pressurePrice;
      eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+pressurePrice;
    }
    eng.state.secretFamilyRecords=[...records(eng),r];
    if(!explicit)eng.saveGame();
    return {ok:true,plan:r,msg:(paid?'已支付 ¥10,000 登记受压怀孕计划，不改写本人意愿。':'两位当事人均已同意，已登记友邻怀孕计划。')+
      '预产期为 270 天后；关系曝光或离婚不会改期。'};
  }
  function beginNeighbor(eng,entry,people,proposerId,{paid=false}={}){
    return registerNeighbor(eng,entry,people,proposerId,{paid});
  }
  // Exact, separate pregnancy confirmations from the current scene. The caller
  // saves this together with the completed scene, never as a partial action.
  function beginConsensualNeighbor(eng,entry,people,confirmedIds){
    return registerNeighbor(eng,entry,people,entry?.participantIds?.[0],{confirmedIds:confirmedIds??[]});
  }
  function syncNeighborParents(eng,r){
    for(const id of r.parentIds){
      const person=currentPerson(eng,id);
      if(person)window.FamilyGrowth.syncPerson(eng,person);
    }
  }
  function publishNeighbor(eng,r){
    if(r.status!=='born'||!r.child||r.publicCounted)return false;
    const s=eng.state;
    const parents=r.parentIds.map((id,i)=>({id,name:r.parentNames[i]||'未登记姓名'}));
    const household=currentHousehold(eng,parents[0].id);
    Object.assign(r.child,{householdOrigin:r.mode==='pressure'?'友邻受压计划子女':'友邻亲生子女',
      householdParentIds:r.parentIds.slice(),householdParentLabels:r.parentNames.slice(),householdCareIds:[],
      custodianId:parents[0].id,custodianName:currentPerson(eng,parents[0].id)?.name||parents[0].name});
    if(!Array.isArray(s.childLifeArchive))s.childLifeArchive=[];
    if(!s.childLifeArchive.some(row=>row?.key===r.child.id)){
      s.childLifeArchive.push({key:r.child.id,child:r.child,parents,careIds:[],familyId:''});
    }
    if(household){
      window.ChildCustody.attach(eng,household);
      if((household.children||[]).some(child=>child?.id===r.child.id))r.copiedTo=household.id;
    }
    r.familyId=household?.id||null;
    r.publicCounted=true;
    s.stats.births=(s.stats.births||0)+1;
    syncNeighborParents(eng,r);
    return true;
  }
  function exposeNeighbor(eng,entry){
    if(!validNeighborEntry(entry)||entry.status!=='exposed')return 0;
    let changed=0;
    for(const r of neighborPlans(eng,entry?.id)){
      if(r.exposed||!sameNeighborPair(r,entry))continue;
      if(r.status==='born')syncNeighborParents(eng,r);
      r.exposed=true;
      publishNeighbor(eng,r);
      changed++;
    }
    if(changed)eng.saveGame();
    return changed;
  }
  function companionBirthOptions(eng,pairId,people){
    const life=window.FamilyLife;
    if(!enabled(eng)||!Array.isArray(people)||people.length!==2||!people.every(adult)||
      people[0].id===people[1].id||typeof pairId!=='string'||!pairId)
      return {reason:'找不到两位有效的成年当事人。'};
    if(!(eng.state.privateCompanionThreads||[]).some(t=>t?.id===pairId&&!t.monasticClosed&&!t.endedDay&&
      t.participantIds?.length===2&&people.every(p=>t.participantIds.includes(p.id))))
      return {reason:'找不到这两位当事人的有效私密台账。'};
    const recordsForPair=records(eng).filter(r=>isCompanionBirth(r)&&r.companionId===pairId&&
      people.every(p=>r.parentIds?.includes(p.id)));
    const active=recordsForPair.find(scheduled);
    const mother=people.find(p=>p.gender==='F'),father=people.find(p=>p.gender==='M');
    let reason='';
    if(!mother||!father||!life.canStartPregnancy(mother)||!life.canFatherBirth(father))
      reason='游戏内亲生子女计划须为'+life.birthAgeLabel+'。';
    else if(life.related(eng,mother.id,father.id))reason='存在亲缘限制，不能登记。';
    else if(people.some(p=>p.childPlanPreference===false))reason='有当事人明确不同意生育，不能登记。';
    else if(active||life.pregnancyOccupied(eng,mother.id,mother))reason='已有孕期安排，不能重复登记。';
    else{
      const household=currentHousehold(eng,mother.id);
      if((household?life.reservedChildren(eng,household):recordsForPair.filter(r=>r.status==='born').length)>=4)
        reason='子女及进行中的计划已达四位上限。';
    }
    return {reason,mother,father,active:active?{remaining:Math.max(0,active.dueDay-eng.state.day)}:null};
  }
  function beginCompanion(eng,pairId,people,confirmedIds){
    const {reason,mother,father}=companionBirthOptions(eng,pairId,people);
    if(reason)return {ok:false,msg:reason};
    if(!Array.isArray(confirmedIds)||confirmedIds.length!==2||![mother.id,father.id].every(id=>confirmedIds.includes(id)))
      return {ok:false,msg:'两位当事人须分别明确同意生育。'};
    eng.state.secretFamilyRecords=[...records(eng),{
      id:'private_child_'+(eng.uid++),kind:'private_companion_birth',companionId:pairId,
      familyId:currentHousehold(eng,mother.id)?.id||null,parentIds:[mother.id,father.id],
      parentNames:[mother.name,father.name],proposerId:confirmedIds[0],status:'pending',exposed:false,
      dueDay:eng.state.day+270,mode:'voluntary',support:0
    }];
    return {ok:true,msg:'已登记孕期，预产期为 270 天后。记录仅在当事人可见的秘密子女档案中。'};
  }
  function settleNeighbors(eng){
    let changed=0;
    for(const r of records(eng)){
      if(!isDatedBirth(r)||!scheduled(r)||r.dueDay>eng.state.day)continue;
      if(isNeighborBirth(r)&&r.exposed)syncNeighborParents(eng,r);
      const date=window.FamilyLife.calendarAt(eng,r.dueDay),girl=Math.random()>=.5;
      const names=girl?['小禾','桃桃','小雨','糖糖']:['小林','石头','小宇','豆豆'];
      const prior=isNeighborBirth(r)?neighborPlans(eng,r.neighborId):records(eng).filter(x=>isCompanionBirth(x)&&x.companionId===r.companionId);
      const used=new Set(prior.map(x=>x.child?.nickname));
      r.child={id:'kid_'+(eng.uid++),nickname:names.find(n=>!used.has(n))||names[0],gender:girl?'f':'m',age:0,
        birthYear:date.year,birthMonth:date.month,birthDay:date.day,lastAgedYear:eng.state.year};
      r.status='born';
      if(isNeighborBirth(r)&&r.exposed)publishNeighbor(eng,r);
      changed++;
    }
    if(changed)eng.saveGame();
    return changed;
  }
  window.SecretFamily={scheduled,begin,cancel,cancelForRow,cancelPressureForRow,hasPrivate,hasHiddenPending,expose,settle,view,forPerson,publicLinks,remaining,sandboxFinish,neighborBirthOptions,beginNeighbor,beginConsensualNeighbor,companionBirthOptions,beginCompanion,exposeNeighbor,settleNeighbors};
})();
