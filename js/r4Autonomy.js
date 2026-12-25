'use strict';
// Sandbox only. Rotate candidates without consuming the legacy random stream.
(() => {
  function plan(engine) {
    const scheduler=window.R4Scheduler, cfg=scheduler.getConfig(engine);
    if (!engine.isSandbox() || !cfg.enabled) return;
    const s=engine.state, day=s.day, period=s.period;
    if ((day-(cfg.lastEnabledDay??1)) % cfg.intervalDays !== 0) return;
    // The saved log is also the once-a-day guard, so reloading or re-planning never repeats an activity.
    const today=()=>(Array.isArray(s.r4AutonomySummary)?s.r4AutonomySummary:[]).filter(r=>r.day===day);
    const doneCats=new Set(today().map(r=>r.category));
    const on=category=>cfg.categories[category]&&!doneCats.has(category);
    const did=(category,id)=>today().some(r=>r.category===category&&(r.personId===id||r.knownToIds?.includes(id)));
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
    function queue(category,people,summary,valid,apply,hidden=true,alsoKnown=[]){
      const ids=people.map(p=>p.id);
      scheduler.enqueueAutonomyTask(engine,{
        category,personId:ids[0],knownToIds:[...ids,...alsoKnown],hidden,summary,
        commit(){
          if (ids.some(id=>did(category,id))||!people.every(available)||!valid()) return {ok:false};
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
    if(period===1 && on('marry')){
      const ready=d=>free(d)&&s.dating.includes(d)&&engine.getDatingBreakupRisk(d).canMarry&&!engine.isWeddingConflict(d.male,d.female)&&
        !engine.romanticPreferenceReason(d.male,d.female)&&!FamilyLife.related(engine,d.male.id,d.female.id);
      for(const d of some(s.dating,2,ready))queue('marry',[d.male,d.female],names(d)+'自行登记结婚了。',()=>ready(d),
        ()=>engine.promoteDatingToMarriage(d.id,{autonomous:true}).ok,false);
      const growing=d=>free(d)&&s.dating.includes(d)&&!engine.getDatingBreakupRisk(d).canMarry&&d.affection<100;
      for(const d of some(s.dating,3,growing))queue('marry',[d.male,d.female],names(d)+'约会了，感情度 +3。',()=>growing(d),
        ()=>{d.affection=Math.min(100,d.affection+3);d.lastDateDay=day;});
    }
    if(period===2 && on('loving')){
      const close=m=>home(m)&&s.marriages.includes(m)&&window.SpouseIntimacy.auto(engine,m,{check:true});
      for(const m of some(s.marriages,3,close))queue('loving',[m.male,m.female],names(m)+'度过了恩爱的夜晚，双方恩爱次数各 +1。',
        ()=>close(m),()=>window.SpouseIntimacy.auto(engine,m));
    }
    if(period===0 && on('children')){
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
    if(period===0 && on('work')){
      const staff=[...new Map([...(s.members||[]),...(s.marriages||[]).filter(home).flatMap(m=>[m.male,m.female])].map(p=>[p.id,p])).values()];
      const works=p=>available(p)&&p.age<65&&p.job&&!/学生|复读|待业|无业|退休/.test(p.job);
      for(const p of some(staff,3,works)){
        // Pay reaches people who already have a wallet; nobody gets a new profile for this.
        const wage=s.n2?.profiles?.['p:'+p.id]?90+(day+p.name.length)%7*10:0;
        queue('work',[p],p.name+'上了一天班（'+p.job+'）'+(wage?'，工钱 ¥'+wage+' 进了个人钱包。':'。'),()=>works(p),()=>{
          if(wage&&!window.N2.credit(wage,p.id,{source:'personal',ledger:'work'}))return false;
          p.r4WorkDays=(Number(p.r4WorkDays)||0)+1;p.r4LastWorkDay=day;
        });
      }
    }
    if(period===1 && on('invite')){
      const spots=[['park','公园散步'],['teahouse','茶馆小聚'],['book','书店读书会']],[place,spot]=spots[day%spots.length];
      // The player only ever receives a letter; nothing happens unless they accept it.
      let writer;
      const life=window.N2Life,me=window.N2?.actor?.();
      if(me&&life?.mayReceive){
        const asks=p=>available(p)&&life.mayReceive(p.id,place,day+1);
        const friend=some(window.N2.people(),1,asks)[0];
        writer=friend?.id;
        if(friend)queue('invite',[friend],friend.name+'来信，约'+me.name+'明天去'+spot+'。',()=>asks(friend),()=>life.receive(friend.id,place,day+1).ok,true,[me.id]);
      }
      const go=row=>row&&!row.archived&&!row.pendingConfirmation&&s.friends.includes(row)&&row.male?.id!==row.female?.id&&
        [row.male,row.female].every(p=>available(p)&&p.id!==writer&&!did('social',p.id)&&p.n2OutingPreference!==false)&&Number.isFinite(row.familiarity)&&row.familiarity<100;
      const row=some(s.friends,1,go)[0];
      if(row){
        const [from,to]=day%2?[row.male,row.female]:[row.female,row.male];
        queue('invite',[from,to],from.name+'约'+to.name+'去'+spot+'，两人熟悉度 +2。',()=>go(row),()=>{row.familiarity=Math.min(100,row.familiarity+2);});
      }
    }
    // One candidate per activity below. These never accept invitations, spend money, or form a pair.
    if(period===0 && on('daily')){
      const p=choose(s.members,x=>single(x)&&Number.isFinite(x.patience)&&x.patience<100);
      if(p)queue('daily',[p],p.name+' 安排了休息，耐心 +1。',
        ()=>s.members.includes(p)&&single(p)&&p.patience<100,()=>p.patience++);
    }
    if(period===0 && on('career')){
      const p=choose(s.members,x=>single(x)&&x.job&&x.age<65&&(day%7===0||window.A5Study?.fast(engine,x.id,x)));
      if(p)queue('career',[p],p.name+' 完成了一次职业进修。',
        ()=>s.members.includes(p)&&single(p),()=>{
          p.r4TrainingDays=(Number(p.r4TrainingDays)||0)+(window.A5Study?.fast(engine,p.id,p)?10:1);
          p.r4LastTrainingDay=day;
        });
    }
    if(period===1 && on('relocation') && s.dayOfMonth===1){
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
    if(period===1 && on('social'))
      contact('social',s.friends,'familiarity','联系了彼此，熟悉度 +1。');
    if(period===2 && on('romanceFamily')){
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
