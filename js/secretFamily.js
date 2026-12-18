'use strict';

// A secret child is stored separately from the household and the public birth statistics.
(function(){
  const pressurePrice=10000;
  const records=eng=>Array.isArray(eng.state.secretFamilyRecords)?eng.state.secretFamilyRecords:[];
  const month=eng=>(eng.state.year||1)*12+(eng.state.month||1);
  const adult=person=>Number.isFinite(person?.age)&&person.age>=18;
  const enabled=eng=>window.HouseholdRelations.adults(eng);
  const getCase=(eng,id)=>window.HouseholdRelations.deskCases(eng).find(c=>c.id===id);
  const pending=(eng,id)=>records(eng).find(r=>r.rowId===id&&r.status==='pending');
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
    for(const r of records(eng))if(r.rowId===id&&r.status==='pending')r.status='canceled';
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
      if(r.rowId!==id||r.exposed||r.status==='canceled')continue;
      r.exposed=true;
      r.familyId=family?.id||null;
      publish(eng,r,family);
    }
  }
  function settle(eng){
    if(!enabled(eng))return 0;
    let changed=0;
    for(const r of records(eng)){
      if(r.status!=='pending'||r.due>month(eng))continue;
      const c=getCase(eng,r.rowId);
      const refused=r.mode!=='pressure'&&((!r.exposed&&(c?.row.coerced||c?.row.consent?.third!==true||c?.row.consent?.lead!==true))||
        r.parentIds.some(id=>[c?.owner,c?.row.person,eng.findCharacterTarget(id)?.char]
          .some(person=>person?.id===id&&person.childPlanPreference===false)));
      if((!r.exposed&&!c)||refused){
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
  const remaining=(eng,r)=>Math.max(0,r.due-month(eng));
  function sandboxFinish(eng,id){
    const r=pending(eng,id);
    if(!eng.canUseSandboxTools()||!r||!enabled(eng))return {ok:false,msg:'请先登记一项秘密子女计划。'};
    r.due=month(eng);
    settle(eng);
    return {ok:r.status==='born',msg:r.status==='born'?'测试计划已结算。':'计划当前不能完成。'};
  }
  window.SecretFamily={begin,cancel,cancelForRow,cancelPressureForRow,hasPrivate,hasHiddenPending,expose,settle,view,forPerson,publicLinks,remaining,sandboxFinish};
})();
