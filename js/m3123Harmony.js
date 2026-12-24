'use strict';
(()=>{
  const wifeEffect='female_intimacy_difficulty',husbandEffect='male_intimacy_difficulty';
  const activeStates=new Set(['hidden','open','discovered','public']);
  const adult=p=>Boolean(p?.id&&Number.isFinite(p.age)&&p.age>=18&&!p.dead&&!p.deceased&&!p.arrested&&
    !['archived','dead','deceased','arrested','ordained'].includes(p.status));
  const enabled=e=>window.CountyChronicle?.data(e.state)?.adults===true;
  const people=m=>[m?.male,m?.female];
  const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
  const usable=(e,m)=>people(m).every(adult)&&m.male.id!==m.female.id&&!e.isMarriageArchived(m);
  const key=id=>'p:'+id, pairKey=m=>'m:'+m.id;
  const row=(e,m)=>m?.male?.id&&m.id?e.state.m36Experience?.[key(m.male.id)]?.harmony123?.[pairKey(m)]:null;
  function hasBarrier(e,m,roster){
    return people(m).some(p=>{
      if(!adult(p)||p.gender!=='M'&&p.gender!=='F')return false;
      const effect=p.gender==='M'?husbandEffect:wifeEffect;
      return Boolean(e.getUnspokenSecretEntries?.(p,roster)?.some(entry=>entry.effect===effect));
    });
  }
  const value=(e,m)=>Number.isFinite(row(e,m)?.value)?clamp(row(e,m).value):
    Number.isFinite(m?.harmonyInitial123)?clamp(m.harmonyInitial123):m&&hasBarrier(e,m)?0:100;
  const lowStreak=(e,m)=>value(e,m)<50&&Number.isSafeInteger(row(e,m)?.lowDays)?Math.max(0,row(e,m).lowDays):0;
  function store(e,m,patch){
    const state=e.state;
    if(!state.m36Experience||typeof state.m36Experience!=='object'||Array.isArray(state.m36Experience))state.m36Experience={};
    const table=state.m36Experience,old=table[key(m.male.id)]||{};
    table[key(m.male.id)]={...old,harmony123:{...old.harmony123,[pairKey(m)]:{...row(e,m),...patch}}};
  }
  function start(e,m){
    if(!usable(e,m)||Object.hasOwn(m,'harmonyInitial123'))return;
    const roster=window.FamilyLife?.roster?.(e);
    const limited=hasBarrier(e,m,roster);
    m.harmonyInitial123=limited?0:100;
    if(!enabled(e)||limited||m.forced||
      people(m).some(p=>p.countyHouseholdPressure)||window.FamilyLife?.related?.(e,m.male.id,m.female.id))return;
    // A normal new wedding sets the fictional character profile status, not a counted encounter.
    for(const spouse of people(m)){
      for(const copy of new Set([spouse,...(roster?.get(spouse.id)||[])])){
        copy.intimacyStatus='experienced';
        copy.intimacyConfirmed=true;
        copy.sexualHistoryLocked=true;
      }
    }
  }
  function canAuto(e,m,roster,previousDay){
    if(m.forced||window.A5Free?.holdsSpouse(e,m)||hasBarrier(e,m,roster)||row(e,m)?.manualDay===previousDay||
      people(m).some(p=>p.id===e.state.n2?.actorId||
        p.privateDailyIntimacyPreference===false||(window.TodayPressure?.blocked(e,p)??p.countyHouseholdPressure))||
      ['male','female'].some(role=>m.spouseIntimacyPrefs?.[role]==='no')||
      window.FamilyLife?.related?.(e,m.male.id,m.female.id)||
      window.M3PartnerInvites?.spaceUntil?.(m,e.state.day))return false;
    return true;
  }
  function daily(e){
    const day=e.state.day;
    if(!enabled(e)||!Number.isSafeInteger(day)||day<2)return;
    const roster=window.FamilyLife?.roster?.(e);
    for(const m of e.state.marriages||[]){
      if(!usable(e,m)||row(e,m)?.day===day)continue;
      const before=value(e,m), old=row(e,m);
      const low=before<50?Math.min(Number.MAX_SAFE_INTEGER,(old?.day===day-1?lowStreak(e,m):0)+1):0;
      let next=clamp(before-10);
      if(canAuto(e,m,roster,day-1)){
        const d=window.M386ExperienceDetails;
        const a=d?.preference?.(e,m.male.id)||[],b=d?.preference?.(e,m.female.id)||[];
        next=clamp(next+(a.some(k=>b.includes(k))?20:10));
      }
      store(e,m,{value:next,day,lowDays:next>=50?0:low});
    }
  }
  function encounter(e,a,b,quantity=1){
    if(!enabled(e)||!adult(a)||!adult(b)||a.id===b.id||!Number.isSafeInteger(quantity)||quantity<1)return;
    const same=(x,y)=>x===a.id&&y===b.id||x===b.id&&y===a.id;
    for(const m of e.state.marriages||[]){
      if(!usable(e,m))continue;
      if(![a.id,b.id].some(id=>id===m.male.id||id===m.female.id))continue;
      const outside=(m.outsideRelations||[]).some(r=>r&&!r.promoted&&activeStates.has(r.state)&&
        same(m[r.lead==='female'?'female':'male']?.id,r.person?.id));
      const delta=same(m.male.id,m.female.id)?quantity:outside?-10*quantity:0;
      if(!delta)continue;
      const before=value(e,m), next=clamp(before+delta);
      store(e,m,{value:next,manualDay:e.state.day,lowDays:next>=50||before>=50?0:lowStreak(e,m)});
    }
  }
  window.M3123Harmony=Object.freeze({value,hasBarrier,start,daily,encounter,lowStreak});
})();
