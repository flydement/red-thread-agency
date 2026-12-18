const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8760';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,mode] of [[320,'remarryFirst'],[390,'birthFirst'],[844,'automatic'],[1280,'noDivorce']]){
   const p=await b.newPage({viewport:{width,height:width===844?390:844}});
   const errors=[];p.on('pageerror',err=>errors.push(err.message));await p.goto(url);
   const f=await p.evaluate(mode=>{
    const e=GameEngine,c=CountyChronicle;e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const s=e.state,m=s.marriages[0],w=m.female,d=m.male,service=SpousePregnancy;
    m.children=[];m.satisfaction=90;
    for(const person of [w,d])Object.assign(person,{hasKids:false,childrenCount:0,profileChildIds:[],profileChildBase:0,profileChildUnknown:false});
    Object.assign(w,{name:'原母亲',age:48,isUnmarriedPregnant:false,childPlanPreference:true});
    Object.assign(d,{name:'原父亲',age:70,childPlanPreference:true});
    const r=service.start(e,m.id,w.id);if(!r.ok)throw Error(r.msg);
    if(service.cancel(e,m.id,w.id).ok)throw Error('in-progress cancellation');
    const due=m.spousePregnancyPlan.due,dob=FamilyLife.calendarAt(e,due),births=s.stats.births;
    if(mode==='automatic'){
      s.marriages=s.marriages.filter(f=>f!==m);
      e.handleDivorceReturn(m);
    }else if(mode!=='noDivorce')e.adviseDivorce(m.id);
    const current=()=>e.findCharacterTarget(w.id)?.char;
    // Previous consent and an ordinary birthday cannot retroactively cancel pregnancy.
    current().childPlanPreference=false;current().age=49;
    e.findCharacterTarget(d.id).char.childPlanPreference=false;
    let mid=null,stepId=null;
    if(mode==='remarryFirst'){
      const wife=current(),stepspouse=Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender:'M'}),{
        name:'后来伴侣',age:38,status:'single',isUnmarriedPregnant:false,hasKids:false,childrenCount:0,childPlanPreference:true});
      s.members.unshift(stepspouse);s.members=[wife,stepspouse,...s.members.filter(x=>x.id!==wife.id&&x.id!==stepspouse.id)];
      const married=e.sandboxInstantMarry();if(!married.ok)throw Error(married.msg);
      mid=married.marriage.id;stepId=stepspouse.id;
      if(service.start(e,mid,w.id,{paid:true}).ok)throw Error('duplicate after remarriage');
    }
    const view=service.status(e,mid? s.marriages.find(x=>x.id===mid):mode==='noDivorce'?m:null,w.id);
    if(!view.active||view.remaining!==270||view.father.id!==d.id||view.detached!==(mode!=='noDivorce'))
      throw Error('plan continuity failed');
    e.saveGame();return {original:m.id,mother:w.id,father:d.id,mid,stepId,due,dob,births};
   },mode);
   await p.reload();
   if(mode==='birthFirst'){
    await p.locator('[data-tab="dossiers"]').click();
    await p.locator('#pane-dossiers [data-profile-id="'+f.mother+'"]').click();
    const panel=p.locator('#profileSpousePregnancy');
    assert.equal(await panel.evaluate(el=>el.open),false);
    assert.match(await panel.locator('summary').innerText(),/270 天/);
    await panel.locator('summary').click();
    assert.match(await panel.innerText(),/离婚后继续.*原母亲、原父亲.*无法撤销|离婚后继续.*原母亲、原父亲.*不能撤销/s);
    await p.locator('#btnCloseProfile').click();
   }
   const result=await p.evaluate(({f,mode})=>{
    const e=GameEngine,s=e.state,h=SpousePregnancy;
    const active=s.marriages.find(x=>x.id===(f.mid||f.original));
    const before=h.status(e,active,f.mother);
    if(!before?.active||before.father.id!==f.father||before.remaining!==270||h.cancel(e,active?.id,f.mother).ok)throw Error('reload lost plan or allowed withdrawal');
    s.day=f.due-1;
    // Put the game safely on the day before the expected date with the original calendar.
    const n=((f.dob.year-1)*360+(f.dob.month-1)*30+f.dob.day-1)-1;
    Object.assign(s,{year:Math.floor(n/360)+1,month:Math.floor(n%360/30)+1,dayOfMonth:n%30+1});
    if(h.settle(e)!==0)throw Error('born early');
    e.settleNewDay();
    if(h.settle(e)!==0)throw Error('duplicate settlement');
    let home=s.marriages.find(x=>x.id===(f.mid||f.original));
    const archived=(s.childLifeArchive||[]).filter(r=>r.child.spousePregnancyDetached);
    const child=mode==='noDivorce'?home?.children[0]:archived[0]?.child;
    if(!child)throw Error('child missing on due date');
    if(mode==='birthFirst'){
      const wife=e.findCharacterTarget(f.mother).char;
      const later=Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender:'M'}),{
        age:38,status:'single',isUnmarriedPregnant:false,hasKids:false,childrenCount:0});
      s.members=[wife,later,...s.members.filter(x=>x.id!==wife.id&&x.id!==later.id)];
      const remarried=e.sandboxInstantMarry();if(!remarried.ok)throw Error(remarried.msg);
      home=remarried.marriage;
    }
    const actual=FamilyLife.view(e,child.id,f.mother);
    const father=e.findCharacterTarget(f.father)?.char;
    const w=e.findCharacterTarget(f.mother)?.char;
    e.saveGame();
    return {births:s.stats.births,child:child.id,home:home?.id||null,homeCount:(home?.children||[]).filter(x=>x.id===child.id).length,
      ids:actual.parents.map(x=>x.id),names:actual.parents.map(x=>x.name),motherCount:FamilyGrowth.profileChildren(e,w).count,
      fatherCount:FamilyGrowth.profileChildren(e,father).count,detachedCount:archived.length,custodian:child.custodianId||null,
      bioDate:{year:child.birthYear,month:child.birthMonth,day:child.birthDay},stepBio:f.stepId?child.householdParentIds.includes(f.stepId):false};
   },{f,mode});
   assert.deepEqual(result.ids,[f.mother,f.father]);
   assert.deepEqual(result.names,['原母亲','原父亲']);
   assert.deepEqual(result.bioDate,f.dob);
   assert.equal(result.births,f.births+1);assert.equal(result.motherCount,1);assert.equal(result.fatherCount,1);
   assert.equal(result.detachedCount,mode==='noDivorce'?0:1);
   assert.equal(result.custodian,mode==='noDivorce'?null:f.mother);
   assert.equal(result.homeCount,mode==='automatic'?0:1);
   assert.equal(result.stepBio,false);
   await p.reload();
   const persisted=await p.evaluate(({result,f})=>{
    const e=GameEngine,h=FamilyLife.view(e,result.child,f.mother);
    return {ids:h?.parents.map(x=>x.id),homeId:h?.familyId??null,births:e.state.stats.births,status:SpousePregnancy.activeForMother(e,f.mother)};
   },{result,f});
   assert.deepEqual(persisted,{ids:[f.mother,f.father],homeId:result.home||'',births:f.births+1,status:false});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,mode,'original deadline/parents, irreversibility, household care, no duplicates, reload');
   await p.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
