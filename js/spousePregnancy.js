'use strict';

(function(){
  const days=270,fee=5000;
  const report=(ok,msg)=>({ok,msg});
  const get=(eng,id)=>(eng.state.marriages||[]).find(m=>m?.id===id);
  const motherOf=m=>[m?.male,m?.female].find(p=>p?.gender==='F');
  const fatherOf=m=>[m?.male,m?.female].find(p=>p?.gender==='M');
  const willing=(person,rng)=>{
    if(typeof person.childPlanPreference==='boolean')return person.childPlanPreference;
    const intent=Number.isFinite(person.willingness)?person.willingness:60;
    return rng()<Math.max(.10,Math.min(.92,.48+(intent-60)*.006));
  };
  const activeForMother=(eng,id)=>(eng.state.marriages||[]).some(m=>!eng.isMarriageArchived(m)&&m.spousePregnancyPlan?.motherId===id);
  function baseline(eng,m,wifeId,{starting=true,pressured=false}={}){
    const mother=motherOf(m),father=fatherOf(m);
    if(!m||eng.isMarriageArchived(m)||!mother||mother.id!==wifeId)return '仅可在有效婚姻的妻子档案中登记。';
    if(!father||father.id===mother.id)return '当前伴侣组合不符合游戏内夫妻亲生计划条件。';
    if(m.forced&&!pressured)return '关系仍处于受压状态，不能登记自愿怀孕计划。';
    if(!(mother.age>=18&&father.age>=18)||starting&&(!window.FamilyLife.canStartPregnancy(mother)||!window.FamilyLife.canFatherBirth(father)))
      return `游戏内年龄条件：${window.FamilyLife.birthAgeLabel}。`;
    if(window.FamilyLife.related(eng,mother.id,father.id))return '当前亲缘关系不符合游戏内计划条件。';
    if(mother.isUnmarriedPregnant)return '已有婚前孕期记录，将按原预产期处理。';
    if((m.children||[]).length>=4)return '家庭子女数已达上限。';
    if(m.familyChildPlan||(eng.state.secretFamilyRecords||[]).some(r=>r?.status==='pending'&&r.parentIds?.includes(mother.id)))
      return '当前已有相关子女安排，不能同时登记。';
    if(starting&&(m.children||[]).some(child=>eng.getChildAgeMonths(child)<13))
      return '最近 13 个月内已有子女出生，本轮暂不另开计划。';
    return '';
  }
  function status(eng,m,wifeId){
    const mother=motherOf(m),father=fatherOf(m);
    if(!m||eng.isMarriageArchived(m)||!mother||mother.id!==wifeId)return null;
    const plan=m.spousePregnancyPlan;
    if(plan){
      const remaining=Math.max(0,plan.due-eng.state.day);
      return {mother,father,remaining,due:window.FamilyLife.calendarAt(eng,plan.due),active:true,pressured:plan.mode==='pressured',fee};
    }
    const reason=baseline(eng,m,wifeId);
    return {mother,father,active:false,reason,paidReason:baseline(eng,m,wifeId,{pressured:true})||(eng.state.money<fee?'现金不足 ¥5,000。':''),fee};
  }
  function start(eng,mid,wifeId,{paid=false}={},rng=Math.random){
    const m=get(eng,mid),view=status(eng,m,wifeId);
    if(!view)return report(false,'请从有效婚姻的妻子档案登记。');
    if(view.active)return report(false,'已有怀孕计划，不能重复登记。');
    const reason=paid?view.paidReason:view.reason;
    if(reason)return report(false,reason);
    if(!paid){
      const a=willing(view.mother,rng),b=willing(view.father,rng);
      if(!a||!b){
        const names=[a?null:view.mother.name,b?null:view.father.name].filter(Boolean).join('、');
        return report(false,`${names}暂未同意。未登记计划，也未扣费。`);
      }
    }
    m.spousePregnancyPlan={motherId:view.mother.id,fatherId:view.father.id,
      due:eng.state.day+days,placedOn:eng.state.day,mode:paid?'pressured':'voluntary',paid:paid?fee:0};
    if(paid){eng.state.money-=fee;eng.state.stats.totalExpense=(eng.state.stats.totalExpense||0)+fee;}
    eng.saveGame();
    return report(true,paid?'已支付 ¥5,000 登记受压怀孕计划，270 天后结算。没有改写双方的意愿。':
      '双方均已同意。夫妻怀孕计划将在 270 天后结算。');
  }
  function cancel(eng,mid,wifeId){
    const m=get(eng,mid);
    if(!m?.spousePregnancyPlan||m.spousePregnancyPlan.motherId!==wifeId)return report(false,'没有可撤回的夫妻怀孕计划。');
    delete m.spousePregnancyPlan;
    eng.saveGame();
    return report(true,'已取消计划，不会新增子女；如已支付费用，不予退还。');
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
      if(!Number.isSafeInteger(plan.due)||baseline(eng,m,plan.motherId,{starting:false,pressured:plan.mode==='pressured'})||father?.id!==plan.fatherId||
        (plan.mode!=='pressured'&&(mother?.childPlanPreference===false||father?.childPlanPreference===false)))continue;
      const dob=window.FamilyLife.calendarAt(eng,plan.due),childId='kid_'+(eng.uid++);
      const names=['安安','团团','小川','小棠','沐沐','小禾'];
      const used=new Set((m.children||[]).map(child=>child?.nickname));
      const child={id:childId,nickname:names.find(name=>!used.has(name))||'小宝',gender:Math.random()<.5?'f':'m',
        birthYear:dob.year,birthMonth:dob.month,birthDay:dob.day,age:0,lastAgedYear:s.year,
        householdOrigin:plan.mode==='pressured'?'夫妻受压计划子女':'夫妻怀孕计划子女',
        spousePregnancyMode:plan.mode==='pressured'?'pressured':'voluntary',spousePregnancyFee:Number(plan.paid)||0,
        householdParentIds:[mother.id,father.id],
        householdParentLabels:[mother.name,father.name],gifted:false};
      window.FamilyGrowth.syncHousehold(m);
      (m.children ||= []).push(child);
      window.FamilyGrowth.syncHousehold(m);
      s.stats.births=(s.stats.births||0)+1;
      eng.emit('toast',{type:'jade',text:'有一户夫妻怀孕计划已结算，孩子已写入家庭档案。'});
    }
    if(changed)eng.saveGame();
    return changed;
  }
  window.SpousePregnancy={start,status,cancel,settle,activeForMother};
})();
