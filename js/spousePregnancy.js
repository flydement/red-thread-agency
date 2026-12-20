'use strict';

(function(){
  const days=270,fee=5000;
  const report=(ok,msg)=>({ok,msg});
  const personLabel=person=>person?.name||'未登记姓名';
  const ageLabel=person=>Number.isFinite(person?.age)?`${person.age} 岁`:'年龄未登记';
  const fundsReason=eng=>{
    const have=eng.state.money;
    return `现金不足：需 ¥${fee.toLocaleString()}，现有 ¥${have.toLocaleString()}，还差 ¥${(fee-have).toLocaleString()}。`;
  };
  const get=(eng,id)=>(eng.state.marriages||[]).find(m=>m?.id===id);
  const motherOf=m=>[m?.male,m?.female].find(p=>p?.gender==='F');
  const fatherOf=m=>[m?.male,m?.female].find(p=>p?.gender==='M');
  const willing=(person,rng)=>{
    if(typeof person.childPlanPreference==='boolean')return person.childPlanPreference;
    const intent=Number.isFinite(person.willingness)?person.willingness:60;
    return rng()<Math.max(.10,Math.min(.92,.48+(intent-60)*.006));
  };
  const detachedPlans=eng=>Array.isArray(eng.state.detachedSpousePregnancies)?eng.state.detachedSpousePregnancies:[];
  const validPlan=p=>Number.isSafeInteger(p?.due)&&p.due>=1&&Boolean(p.motherId&&p.fatherId&&p.motherId!==p.fatherId);
  const detachedFor=(eng,id)=>id?detachedPlans(eng).find(p=>p?.motherId===id&&validPlan(p)):null;
  const activeForMother=(eng,id)=>Boolean(detachedFor(eng,id)||(eng.state.marriages||[]).some(m=>!eng.isMarriageArchived(m)&&m.spousePregnancyPlan?.motherId===id&&validPlan(m.spousePregnancyPlan)));
  const householdHasPlan=(eng,m)=>Boolean(validPlan(m?.spousePregnancyPlan)||[m?.male,m?.female].some(person=>person?.gender==='F'&&detachedFor(eng,person.id)));
  function detachOnDivorce(eng,m,reason='divorce'){
    const plan=m?.spousePregnancyPlan,mother=motherOf(m),father=fatherOf(m);
    if(!plan)return false;
    delete m.spousePregnancyPlan;
    if(!Number.isSafeInteger(plan.due)||!mother||!father||mother.id!==plan.motherId||father.id!==plan.fatherId||
      !(mother.age>=18)||detachedFor(eng,plan.motherId))return false;
    eng.state.detachedSpousePregnancies=[...detachedPlans(eng),{
      ...plan,sourceMarriageId:m.id,detachedReason:reason,
      motherName:plan.motherName||mother.name,fatherName:plan.fatherName||father.name
    }];
    return true;
  }
  function motherDied(eng,id){
    if(detachedFor(eng,id))eng.state.detachedSpousePregnancies=detachedPlans(eng).filter(p=>p?.motherId!==id);
  }
  function archiveLinks(eng,id){
    return (eng.state.childLifeArchive||[]).flatMap(r=>r?.child?.spousePregnancyDetached&&r.parents?.some(p=>p.id===id)?
      [{key:r.key,child:r.child,own:true,care:false,legacyIncluded:false}]:[]);
  }
  function baseline(eng,m,wifeId,{pressured=false}={}){
    const mother=motherOf(m),father=fatherOf(m);
    if(!m||eng.isMarriageArchived(m)||!mother||mother.id!==wifeId)return '仅可在有效婚姻的妻子档案中登记。';
    if(!father||father.id===mother.id)return '当前伴侣组合不符合游戏内夫妻亲生计划条件。';
    if(m.forced&&!pressured)return '关系仍处于受压状态，不能登记自愿怀孕计划。';
    if([mother,father].some(p=>window.N2?.protected(p.id)))return '避孕或绝育保护生效，不能登记新孕期。';
    const life=window.FamilyLife,ageBlockers=[
      !life.canStartPregnancy(mother)?mother:null,!life.canFatherBirth(father)?father:null
    ].filter(Boolean);
    if(ageBlockers.length)
      return `游戏内年龄条件：${life.birthAgeLabel}。当前不符合：${ageBlockers.map(p=>`${personLabel(p)}（${ageLabel(p)}）`).join('、')}。`;
    if(window.FamilyLife.related(eng,mother.id,father.id))return '当前亲缘关系不符合游戏内计划条件。';
    if(mother.isUnmarriedPregnant)return '已有婚前孕期记录，将按原预产期处理。';
    if(window.FamilyLife.pregnancyOccupied(eng,mother.id,mother))
      return `${personLabel(mother)}已有重叠的孕期安排，不能重复登记。`;
    if(window.FamilyLife.reservedChildren(eng,m)>=4)return '家庭子女及进行中的计划已达四位上限，暂不能另开计划。';
    if((m.children||[]).some(child=>child&&eng.getChildAgeMonths(child)<13&&
      (Array.isArray(child.householdParentIds)?child.householdParentIds.includes(mother.id):!child.householdOrigin)))
      return '女方最近 13 个月内已有子女出生，本轮暂不另开计划。';
    return '';
  }
  function status(eng,m,wifeId,{activeOnly=false}={}){
    const detached=detachedFor(eng,wifeId);
    if(detached){
      const mother={id:detached.motherId,name:detached.motherName},father={id:detached.fatherId,name:detached.fatherName};
      return {mother,father,remaining:Math.max(0,detached.due-eng.state.day),due:window.FamilyLife.calendarAt(eng,detached.due),
        active:true,detached:true,detachedReason:detached.detachedReason,sourceMarriageId:detached.sourceMarriageId,pressured:detached.mode==='pressured',fee};
    }
    const mother=motherOf(m),father=fatherOf(m);
    if(!m||eng.isMarriageArchived(m)||!mother||mother.id!==wifeId)return null;
    const plan=m.spousePregnancyPlan;
    if(validPlan(plan)){
      const remaining=Math.max(0,plan.due-eng.state.day);
      return {mother,father,remaining,due:window.FamilyLife.calendarAt(eng,plan.due),active:true,detached:false,sourceMarriageId:m.id,pressured:plan.mode==='pressured',fee};
    }
    if(activeOnly)return null;
    const reason=baseline(eng,m,wifeId),knownRefusals=[mother,father].filter(p=>p?.childPlanPreference===false).map(personLabel);
    const willingnessHint=knownRefusals.length?`${knownRefusals.join('、')}明确未同意，自愿计划暂不能登记。`:'';
    return {mother,father,active:false,reason,willingnessHint,
      paidReason:baseline(eng,m,wifeId,{pressured:true})||(eng.state.money<fee?fundsReason(eng):''),fee};
  }
  function start(eng,mid,wifeId,{paid=false}={},rng=Math.random){
    const m=get(eng,mid),view=status(eng,m,wifeId);
    if(!view)return report(false,'请从有效婚姻的妻子档案登记。');
    if(view.active)return report(false,`${personLabel(view.mother)}已有怀孕计划，不能重复登记。`);
    const reason=paid?view.paidReason:view.reason;
    if(reason)return report(false,reason);
    if(!paid){
      const a=willing(view.mother,rng),b=willing(view.father,rng);
      if(!a||!b){
        const declined=[a?null:view.mother,b?null:view.father].filter(Boolean);
        const explicit=declined.filter(p=>p.childPlanPreference===false).map(personLabel);
        const names=declined.map(personLabel).join('、');
        return report(false,`${names}暂未同意。${explicit.length?`${explicit.join('、')}已明确拒绝。`:''}未登记计划，也未扣费。`);
      }
    }
    m.spousePregnancyPlan={motherId:view.mother.id,fatherId:view.father.id,motherName:view.mother.name,fatherName:view.father.name,
      due:eng.state.day+days,placedOn:eng.state.day,mode:paid?'pressured':'voluntary',paid:paid?fee:0};
    if(paid){eng.state.money-=fee;eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+fee;}
    eng.saveGame();
    return report(true,paid?'已支付 ¥5,000 登记受压怀孕计划，270 天后结算。没有改写双方的意愿。':
      '双方均已同意。夫妻怀孕计划将在 270 天后结算。');
  }
  function riskChance(eng,m,consentIds,rng=Math.random){
    const mother=motherOf(m),father=fatherOf(m);
    if(!mother||!father||!Array.isArray(consentIds)||consentIds.length!==2||
      ![mother.id,father.id].every(id=>consentIds.includes(id)))
      return '未取得双方对生育风险的单独确认，本次不会怀孕。';
    if([mother,father].some(p=>p.childPlanPreference===false))return '有一方不愿生育，本次不会怀孕。';
    const reason=baseline(eng,m,mother.id);
    if(reason)return '未开启孕期：'+reason;
    if(rng()>=(window.N2?.ordinaryPregnancyRisk?.(mother,.20)??.20))return '本次未怀孕。';
    m.spousePregnancyPlan={motherId:mother.id,fatherId:father.id,motherName:mother.name,fatherName:father.name,
      due:eng.state.day+days,placedOn:eng.state.day,mode:'voluntary',paid:0};
    return '已登记孕期，预产期为 270 天后。';
  }
  function cancel(eng,mid,wifeId){
    return status(eng,get(eng,mid),wifeId)?.active?
      report(false,'已经开始孕期，预产期已记录，无法撤回。'):
      report(false,'没有仍在进行的怀孕计划。');
  }
  function makeChild(eng,plan,mother,father,existing=[]){
    const s=eng.state,dob=window.FamilyLife.calendarAt(eng,plan.due),childId='kid_'+(eng.uid++);
    const names=['安安','团团','小川','小棠','沐沐','小禾'];
    const used=new Set(existing.map(child=>child?.nickname));
    return {id:childId,nickname:names.find(name=>!used.has(name))||'小宝',gender:Math.random()<.5?'f':'m',
      birthYear:dob.year,birthMonth:dob.month,birthDay:dob.day,age:0,lastAgedYear:s.year,
      householdOrigin:plan.mode==='pressured'?'夫妻受压计划子女':'夫妻怀孕计划子女',
      spousePregnancyMode:plan.mode==='pressured'?'pressured':'voluntary',spousePregnancyFee:Number(plan.paid)||0,
      householdParentIds:[mother.id,father.id],householdParentLabels:[mother.name,father.name],gifted:false};
  }
  function settleDetached(eng,plan){
    if(!Number.isSafeInteger(plan.due)||!plan.motherId||!plan.fatherId||plan.motherId===plan.fatherId)return;
    const s=eng.state;
    const current=(s.marriages||[]).find(m=>!eng.isMarriageArchived(m)&&[m?.male,m?.female].some(p=>p?.id===plan.motherId));
    const mother=[current?.male,current?.female].find(p=>p?.id===plan.motherId)||eng.findCharacterTarget(plan.motherId)?.char;
    const father=eng.findCharacterTarget(plan.fatherId)?.char;
    if(mother&&!(mother.age>=18))return;
    // The original pregnancy and biological parentage survive the end of the relationship.
    const originalMother={id:plan.motherId,name:plan.motherName||mother?.name||'未登记姓名'};
    const originalFather={id:plan.fatherId,name:plan.fatherName||father?.name||'未登记姓名'};
    const child=makeChild(eng,plan,originalMother,originalFather,current?.children||[]);
    Object.assign(child,{spousePregnancyDetached:true,custodianId:originalMother.id,
      custodianName:mother?.name||originalMother.name,householdCareIds:[]});
    for(const person of [mother,father])if(person)window.FamilyGrowth.syncPerson(eng,person);
    (s.childLifeArchive ||= []).push({key:child.id,child,parents:[originalMother,originalFather],careIds:[],familyId:''});
    if(current&&(current.children||[]).length<4)window.ChildCustody.attach(eng,current,{limit:4});
    for(const person of [mother,father])if(person)window.FamilyGrowth.syncPerson(eng,person);
    s.stats.births=(s.stats.births||0)+1;
    eng.emit('toast',{type:'jade',text:'有一项继续保留的怀孕计划已结算，子女已登记在母亲照护名下。'});
  }
  function settle(eng){
    const s=eng.state;
    let changed=0;
    for(const m of s.marriages||[]){
      const plan=m?.spousePregnancyPlan;
      if(!plan||plan.due>s.day)continue;
      delete m.spousePregnancyPlan;
      changed++;
      const mother=motherOf(m),father=fatherOf(m);
      if(!Number.isSafeInteger(plan.due)||!plan.motherId||!plan.fatherId||plan.motherId===plan.fatherId)continue;
      if(eng.isMarriageArchived(m)||mother?.id!==plan.motherId||father?.id!==plan.fatherId){
        settleDetached(eng,plan);
        continue;
      }
      if(!(mother.age>=18))continue;
      const child=makeChild(eng,plan,{id:mother.id,name:plan.motherName||mother.name},
        {id:father.id,name:plan.fatherName||father.name},m.children||[]);
      window.FamilyGrowth.syncHousehold(m);
      (m.children ||= []).push(child);
      window.FamilyGrowth.syncHousehold(m);
      s.stats.births=(s.stats.births||0)+1;
      eng.emit('toast',{type:'jade',text:'有一户夫妻怀孕计划已结算，孩子已写入家庭档案。'});
    }
    const detached=detachedPlans(eng),ready=detached.filter(plan=>plan?.due<=s.day);
    if(ready.length){
      const consumed=new Set(ready);
      eng.state.detachedSpousePregnancies=detached.filter(plan=>!consumed.has(plan));
      const born=new Set();
      for(const plan of ready)if(!born.has(plan.motherId)){
        settleDetached(eng,plan);
        born.add(plan.motherId);
      }
      changed+=ready.length;
    }
    if(changed)eng.saveGame();
    return changed;
  }
  window.SpousePregnancy={start,riskChance,status,cancel,settle,detachOnDivorce,motherDied,activeForMother,householdHasPlan,archiveLinks};
})();
