'use strict';

(function(){
  const modes=Object.freeze({
    safe:{label:'安全恩爱',gain:3},
    risk:{label:'冒险恩爱',gain:4},
    special:{label:'特殊恩爱',gain:6}
  });
  const clamp=v=>Math.max(0,Math.min(100,v));
  const score=(v,fallback)=>Number.isFinite(v)?clamp(v):fallback;
  const count=v=>Number.isSafeInteger(v)&&v>0?v:0;
  const idOf=p=>p?.id;
  const alive=(eng,p)=>(window.PrivateHistory.grown||window.PrivateHistory.adult)(p)&&typeof p.id==='string'&&p.id&&!p.dead&&!p.deceased&&!p.arrested&&
    !['dead','deceased','arrested','archived','ordained'].includes(p.status)&&!window.MonasticLife?.isUnavailable?.(eng,p.id);
  const opted=eng=>eng.state.countyV28?.adults===true;
  const active=(eng,m)=>m&&!eng.isMarriageArchived(m);
  const countFor=(eng,id)=>{
    const table=eng.state.spouseIntimacyCounts;
    return table&&Object.hasOwn(table,id)?count(table[id]):0;
  };
  function view(eng,mid,id,candidate){
    const m=candidate||(eng.state.marriages||[]).find(row=>row?.id===mid);
    if(!opted(eng)||!active(eng,m))return null;
    const people=[m.male,m.female],member=people.find(p=>idOf(p)===id);
    if(!member||idOf(m.male)===idOf(m.female)||!people.every(p=>alive(eng,p)))return null;
    const partner=member===m.male?m.female:m.male;
    const satisfaction=score(m.satisfaction,60),compatibility=score(m.compatibility,60);
    const affection=score(m.intimacyAffection,satisfaction);
    const until=window.M3PartnerInvites?.spaceUntil(m,eng.state.day);
    const reason=until?'双方约定的留白期仍在生效，第 '+until+' 天恢复亲密安排。':m.forced?'受压婚姻不能进行这项互动。':
      window.FamilyLife.related(eng,member.id,partner.id)?'存在亲缘限制，不能进行这项互动。':
      people.some(p=>window.TodayPressure?.blocked(eng,p)??p.countyHouseholdPressure)?'有一方仍受外部压力，不能在此登记恩爱。':'';
    const decisions=people.map((p,i)=>{
      const role=i===0?'male':'female';
      const preference=['yes','no'].includes(m.spouseIntimacyPrefs?.[role])?m.spouseIntimacyPrefs[role]:'auto';
      const ready=p.privateDailyIntimacyPreference!==false&&
        (preference==='yes'||(preference==='auto'&&affection>=65&&affection*.6+compatibility*.4>=72));
      return {person:p,preference,ready,blocked:p.privateDailyIntimacyPreference===false};
    });
    const riskPercent=Math.round((window.N2?.ordinaryPregnancyRisk?.(people.find(p=>p.gender==='F'),.20)??.20)*100);
    return {m,member,partner,decisions,reason,satisfaction,compatibility,affection,riskPercent,
      pairCount:count(m.spouseIntimacyCount),canAct:!reason&&decisions.every(d=>d.ready)};
  }
  function prefer(eng,mid,id,value){
    const ctx=view(eng,mid,id);
    if(!ctx||!['auto','yes','no'].includes(value))return {ok:false,msg:'只能登记当前成年人物自己的意愿。'};
    const role=ctx.member===ctx.m.male?'male':'female';
    ctx.m.spouseIntimacyPrefs={...ctx.m.spouseIntimacyPrefs,[role]:value};
    if(!view(eng,mid,id)?.canAct)delete ctx.m.spouseIntimacyProgress;
    eng.saveGame();
    return {ok:true,msg:'已更新本人的意愿。对方的决定不变。'};
  }
  function credit(eng,m){
    m.spouseIntimacyCount=Math.min(Number.MAX_SAFE_INTEGER,count(m.spouseIntimacyCount)+1);
    const existing=eng.state.spouseIntimacyCounts;
    const table=existing&&typeof existing==='object'&&!Array.isArray(existing)?existing:Object.create(null);
    for(const p of [m.male,m.female])Object.defineProperty(table,p.id,{
      value:Math.min(Number.MAX_SAFE_INTEGER,countFor(eng,p.id)+1),enumerable:true,configurable:true,writable:true
    });
    eng.state.spouseIntimacyCounts=table;
  }
  function record(eng,ctx,mode,automatic=false){
    if(!ctx.canAct||!window.PrivateHistory.record(eng,ctx.m,{unprotected:automatic?undefined:mode==='risk',activity:'spouse',automatic}))return null;
    const {m,affection,satisfaction,compatibility}=ctx;
    const satDelta=compatibility<80?-4:2;
    m.intimacyAffection=clamp(affection+modes[mode].gain);
    m.satisfaction=clamp(satisfaction+satDelta);
    credit(eng,m);
    m.m34LastIntimacyDay=eng.state.day;
    if(automatic)m.spouseIntimacyLastAuto=eng.state.day;
    return {gained:m.intimacyAffection-affection,sat:m.satisfaction-satisfaction};
  }
  function act(eng,mid,id,mode,{pregnancyIds=[]}={},rng=Math.random){
    const ctx=view(eng,mid,id);
    if(!ctx||!Object.hasOwn(modes,mode))return {ok:false,msg:'此选项只适用于当前成年夫妻。'};
    if(!ctx.canAct){
      const declined=ctx.decisions.filter(d=>!d.ready).map(d=>d.person.name).join('、');
      return {ok:false,msg:ctx.reason||`${declined}本次未同意，未记次。`};
    }
    const eActorId=window.N2?.actor?.()?.id;
    if(eActorId&&eActorId!==id)return {ok:false,msg:'请用当事人本人身份操作。'};
    if(eActorId&&window.N2?.canSpendEnergy){
      const ec=window.N2.canSpendEnergy(eActorId,'伴侣亲密');
      if(!ec.ok)return {ok:false,msg:ec.msg};
      const cost=window.N2.energyCost?.(eActorId,5,{bodyActivity:'intimacy',intimacyPartners:[ctx.partner]})?.cost;
      if((window.M386ExperienceDetails?.energyItems(eng,eActorId)??1)>1&&Number.isFinite(cost)&&window.N2.getEnergy?.(eActorId)<cost)return {ok:false,msg:'精力不足，所选项目共需 '+cost+' 点。'};
    }
    const {m}=ctx;
    const blocked=window.M386ExperienceDetails?.healthBlock?.(eng,[m.male,m.female],{force:mode==='risk',confirmLow:true});
    if(blocked)return {ok:false,msg:blocked};
    const result=record(eng,ctx,mode);
    if(!result)return {ok:false,msg:'暂时无法登记，未记次。'};
    const pregnancy=mode==='risk'?window.SpousePregnancy.riskChance(eng,m,pregnancyIds,rng):'';
    const eSpent=eActorId&&window.N2?.spendEnergy?window.N2.spendEnergy(eActorId,5,'伴侣亲密',{bodyActivity:'intimacy',intimacyPartners:[ctx.partner]}):null;
    eng.saveGame();
    return {ok:true,msg:`${modes[mode].label}完成：好感度 +${result.gained}，满意度 ${result.sat>=0?'+':''}${result.sat}，恩爱次数 +1。${eSpent?eSpent.note+' ':''}${pregnancy}`};
  }
  // Sandbox autonomy: same wishes, limits and one-per-day rule as the automatic settlement.
  function auto(eng,m,{check=false}={}){
    if(!m||window.A5Free?.holdsSpouse(eng,m)||m.m34LastIntimacyDay===eng.state.day||m.spouseIntimacyLastAuto===eng.state.day||window.M3123Harmony?.hasBarrier(eng,m))return false;
    const ctx=view(eng,m.id,idOf(m.male),m);
    if(!ctx?.canAct||window.M386ExperienceDetails?.healthBlock?.(eng,[m.male,m.female],{automatic:true}))return false;
    return check||Boolean(record(eng,ctx,'safe',true));
  }
  function conflict(eng,mid,id,rng=Math.random){
    const ctx=view(eng,mid,id);
    if(!ctx)return {ok:false,msg:'这项冲突事件只适用于当前成年夫妻。'};
    ctx.m.satisfaction=clamp(ctx.satisfaction-12);
    ctx.m.intimacyAffection=clamp(ctx.affection-8);
    delete ctx.m.spouseIntimacyProgress;
    eng.addEventLog('婚姻边界冲突',`${ctx.member.name}以「夫妻义务」为由向${ctx.partner.name}施压，双方发生争执。`,'crisis');
    if(rng()<.3){
      const out=eng.adviseDivorce(mid);
      if(out.ok)return {ok:true,divorced:true,msg:'边界冲突导致双方立即离婚。没有发生恩爱，未记次。'};
    }
    eng.saveGame();
    return {ok:true,msg:'以「夫妻义务」为由施压，双方发生争执，满意度与好感度下降。没有发生恩爱，未记次。'};
  }
  function settle(eng){
    const day=eng.state.day;
    for(const m of eng.state.marriages||[]){
      if(!m||m.spouseIntimacyLastAuto===day||window.A5Free?.holdsSpouse(eng,m))continue;
      if(window.M3123Harmony?.hasBarrier(eng,m)){delete m.spouseIntimacyProgress;continue;}
      const ctx=opted(eng)&&Number(m.satisfaction)>80?view(eng,m.id,idOf(m.male),m):null;
      if(!ctx?.canAct){
        delete m.spouseIntimacyProgress;
        continue;
      }
      const progress=m.spouseIntimacyProgress;
      if(progress?.day===day)continue;
      const days=progress?.day===day-1?count(progress.days)+1:1;
      m.spouseIntimacyProgress={day,days:days>=3?0:days};
      if(days>=3&&m.m34LastIntimacyDay!==day)record(eng,ctx,'safe',true);
    }
  }
  window.SpouseIntimacy={modes,countFor,credit,view,prefer,act,auto,conflict,settle};
})();
