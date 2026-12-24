'use strict';
// Sandbox only. Rotate candidates without consuming the legacy random stream.
(() => {
  function plan(engine) {
    const scheduler=window.R4Scheduler, cfg=scheduler.getConfig(engine);
    if (!engine.isSandbox() || !cfg.enabled) return;
    const s=engine.state, day=s.day, period=s.period;
    if ((day-(cfg.lastEnabledDay??1)) % cfg.intervalDays !== 0) return;
    const available=p=>p?.id && p.age>=18 && !p.dead && !p.deceased && !p.arrested &&
      !p.needsParentConfirm && !p.awaitsPlayerConfirm && !p.pendingConfirmation &&
      ![s.selectedMaleId,s.selectedFemaleId,s.n2?.actorId].includes(p.id) &&
      scheduler.canActFor(engine,p.id) && !window.MonasticLife?.isUnavailable(engine,p.id);
    const single=p=>available(p) && p.status==='single';
    function choose(rows,eligible){
      if (!rows?.length) return;
      for(let i=0;i<rows.length;i++){
        const row=rows[(day+i-1)%rows.length];
        if (eligible(row)) return row;
      }
    }
    function queue(category,people,summary,valid,apply,hidden=true){
      const ids=people.map(p=>p.id);
      scheduler.enqueueAutonomyTask(engine,{
        category,personId:ids[0],knownToIds:ids,hidden,summary,
        commit(){
          if (!people.every(available)||!valid()) return {ok:false};
          return {ok:apply()!==false};
        }
      });
    }
    // Up to `limit` different rows, rotating by day so every couple gets a turn.
    const some=(rows,limit,eligible)=>{
      const found=[],n=rows?.length||0;
      for(let i=0;i<n&&found.length<limit;i++){const row=rows[(day*limit+i)%n];if(eligible(row))found.push(row);}
      return found;
    };
    const free=row=>row&&!row.archived&&!row.pendingConfirmation&&row.male?.id!==row.female?.id&&
      [row.male,row.female].every(p=>available(p)&&!p.countyHouseholdPressure);
    const home=m=>free(m)&&!m.forced&&!engine.isMarriageArchived(m)&&!window.MarriageReconciliation?.pending(engine,m);
    const names=row=>row.male.name+'和'+row.female.name;
    if(period===1 && cfg.categories.marry){
      const ready=d=>free(d)&&s.dating.includes(d)&&engine.getDatingBreakupRisk(d).canMarry&&!engine.isWeddingConflict(d.male,d.female)&&
        !engine.romanticPreferenceReason(d.male,d.female)&&!FamilyLife.related(engine,d.male.id,d.female.id);
      for(const d of some(s.dating,2,ready))queue('marry',[d.male,d.female],names(d)+'自行登记结婚了。',()=>ready(d),
        ()=>engine.promoteDatingToMarriage(d.id,{autonomous:true}).ok,false);
      const growing=d=>free(d)&&s.dating.includes(d)&&!engine.getDatingBreakupRisk(d).canMarry&&d.affection<100;
      for(const d of some(s.dating,3,growing))queue('marry',[d.male,d.female],names(d)+'约会了，感情度 +3。',()=>growing(d),
        ()=>{d.affection=Math.min(100,d.affection+3);d.lastDateDay=day;});
    }
    if(period===2 && cfg.categories.loving){
      const close=m=>home(m)&&s.marriages.includes(m)&&window.SpouseIntimacy.auto(engine,m,{check:true});
      for(const m of some(s.marriages,3,close))queue('loving',[m.male,m.female],names(m)+'度过了恩爱的夜晚，双方恩爱次数各 +1。',
        ()=>close(m),()=>window.SpouseIntimacy.auto(engine,m));
    }
    if(period===0 && cfg.categories.children){
      const wife=m=>[m.male,m.female].find(p=>p.gender==='F');
      const wish=m=>home(m)&&s.marriages.includes(m)&&(m.monthsMarried||0)>=1&&(m.satisfaction??60)>=60&&
        (!m.r4ChildTry||day-m.r4ChildTry>=30)&&FamilyLife.reservedChildren(engine,m)<2&&wife(m)&&
        [m.male,m.female].every(p=>p.childPlanPreference!==false)&&!window.SpousePregnancy.status(engine,m,wife(m).id)?.reason&&
        !window.SpousePregnancy.status(engine,m,wife(m).id)?.active;
      for(const m of some(s.marriages,2,wish)){
        // Own small generator: the couple's wish never consumes the game's random stream.
        let seed=[...String(m.id)+day].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7);
        const rng=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
        queue('children',[wife(m),wife(m)===m.male?m.female:m.male],names(m)+'决定要孩子，已经怀孕，270 天后出生。',()=>wish(m),
          ()=>{m.r4ChildTry=day;return window.SpousePregnancy.start(engine,m.id,wife(m).id,{},rng).ok;},false);
      }
    }
    // One candidate per activity below. These never accept invitations, spend money, or form a pair.
    if(period===0 && cfg.categories.daily){
      const p=choose(s.members,x=>single(x)&&Number.isFinite(x.patience)&&x.patience<100);
      if(p)queue('daily',[p],p.name+' 安排了休息，耐心 +1。',
        ()=>s.members.includes(p)&&single(p)&&p.patience<100,()=>p.patience++);
    }
    if(period===0 && cfg.categories.career && day%7===0){
      const p=choose(s.members,x=>single(x)&&x.job&&x.age<65);
      if(p)queue('career',[p],p.name+' 完成了一次职业进修。',
        ()=>s.members.includes(p)&&single(p),()=>{
          p.r4TrainingDays=(Number(p.r4TrainingDays)||0)+1;
          p.r4LastTrainingDay=day;
        });
    }
    if(period===1 && cfg.categories.relocation && s.dayOfMonth===1){
      const eligible=x=>single(x)&&!x.hasKids&&!x.isUnmarriedPregnant&&x.district;
      const p=choose(s.members,eligible);
      const districts=[...new Set(Object.values(GAME_CONFIG.SCENES).map(x=>x.district).filter(x=>x&&x!==p?.district))];
      if(p&&districts.length){
        const next=districts[day%districts.length];
        const copies=FamilyLife.roster(engine).get(p.id)||[];
        if(copies.every(available))queue('relocation',[p],p.name+' 搬到了'+next+'。',
          ()=>s.members.includes(p)&&eligible(p)&&copies.every(available),()=>{
            for(const person of new Set([p,...copies]))person.district=next;
          });
      }
    }
    function contact(category,rows,field,description){
      const eligible=row=>row&&!row.archived&&!row.pendingConfirmation&&
        (rows!==s.marriages||(!engine.isMarriageArchived(row)&&!window.MarriageReconciliation?.pending(engine,row)))&&
        available(row.male)&&available(row.female)&&row.male.id!==row.female.id&&
        Number.isFinite(row[field])&&row[field]<100;
      const row=choose(rows,eligible);
      if(!row)return false;
      queue(category,[row.male,row.female],row.male.name+'和'+row.female.name+description,
        ()=>rows.includes(row)&&eligible(row),()=>row[field]++);
      return true;
    }
    if(period===1 && cfg.categories.social)
      contact('social',s.friends,'familiarity','联系了彼此，熟悉度 +1。');
    if(period===2 && cfg.categories.romanceFamily){
      const couples=()=>contact('romanceFamily',s.marriages,'satisfaction','商量了家事，满意度 +1。');
      const dates=()=>contact('romanceFamily',s.dating,'affection','聊了近况，感情度 +1。');
      if(day%2)couples()||dates();
      else dates()||couples();
    }
  }
  function getLog(engine, limit = 20) {
    if (!engine?.isSandbox?.()) return [];
    const entries = window.R4Scheduler?.getDailySummary?.(engine,{day:engine.state.day}) || [];
    if (!Array.isArray(entries)) return [];
    const max = Math.max(1, Math.min(100, Number(limit) || 20));
    return entries.slice(-max).reverse().map(item => ({
      day: item?.day ?? null,
      category: item?.category || 'daily',
      summary: String(item?.summary || '')
    }));
  }
  window.R4Autonomy={plan,getLog};
})();
