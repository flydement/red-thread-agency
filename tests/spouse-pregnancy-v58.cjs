const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8778';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,paid] of [[320,true],[390,false],[844,true],[1280,false]]){
   const p=await b.newPage({viewport:{width,height:width===844?390:844},hasTouch:width<900});
   const errors=[];p.on('pageerror',err=>errors.push(err.message));
   await p.goto(url);
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const s=e.state,m=s.marriages[0],{male,female}=m;
    m.children=[];m.satisfaction=90;
    for(const person of [male,female]){
     Object.assign(person,{hasKids:false,childrenCount:0,profileChildIds:[],profileChildBase:0,profileChildUnknown:false});
    }
    Object.assign(male,{age:30,name:'计划丈夫',willingness:60});
    Object.assign(female,{age:29,name:'计划妻子',willingness:60,isUnmarriedPregnant:false});
    s.money=4999;
    e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,mother:female.id,father:male.id,expense:s.stats.totalExpense,births:s.stats.births,start:s.day};
   });
   // Profile folds now remember their open state when the profile is re-rendered, so only open it when closed.
   const expand=async()=>{const fold=p.locator('#profileSpousePregnancy');if(!await fold.evaluate(el=>el.open))await fold.locator(':scope > summary').click();};
   const profile=async()=>{
    await p.locator('[data-profile-married="'+f.mid+':female"]').first().click();
    await expand();
   };
   const btn=a=>p.locator('[data-spouse-pregnancy-act="'+a+'"]');
   const note=p.locator('#profileSpousePregnancyFeedback');
   const openProfile=()=>p.evaluate(id=>{const m=GameEngine.state.marriages.find(m=>m.id===id);GameUI.openCharacterProfileModal(m.female,{isMarried:true,marriageId:id,role:'female'});},f.mid);
   await profile();
   assert.equal(await btn('paid').isDisabled(),true);
   assert.equal(await btn('free').isDisabled(),false);
   await p.evaluate(mid=>{
    const e=GameEngine,s=e.state,m=s.marriages.find(m=>m.id===mid);
    s.money=5000;m.male.childPlanPreference=false;m.female.childPlanPreference=true;
   },f.mid);
   await openProfile();await expand();
   await btn('free').click();
   assert.match(await note.innerText(),/计划丈夫.*暂未同意.*未扣费/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),5000);
   if(!paid)await p.evaluate(mid=>{
    const m=GameEngine.state.marriages.find(m=>m.id===mid);
    m.male.childPlanPreference=true;
   },f.mid);
   await btn(paid?'paid':'free').click();
   assert.match(await note.innerText(),paid?/¥5,000.*受压怀孕计划.*270 天/:/均已同意.*270 天/);
   assert.match(await p.locator('#profileSpousePregnancyDue').innerText(),/270 天/);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(await p.evaluate(f=>{
    const e=GameEngine,m=e.state.marriages.find(m=>m.id===f.mid);
    const attempt=SpousePregnancy.start(e,m.id,f.mother,{paid:true});
    return {duplicates:attempt.ok,due:m.spousePregnancyPlan.due,money:e.state.money,expense:e.state.stats.totalExpense,
      m:m.spousePregnancyPlan.mode,fatherPreference:m.male.childPlanPreference};
   },f),{duplicates:false,due:f.start+270,money:paid?0:5000,expense:f.expense+(paid?5000:0),m:paid?'pressured':'voluntary',fatherPreference:!paid});
   await p.reload();await p.locator('[data-tab="marriages"]').click();await profile();
   assert.match(await p.locator('#profileSpousePregnancyDue').innerText(),/270 天/);
   const result=await p.evaluate(({f,paid})=>{
    const e=GameEngine,s=e.state,m=s.marriages.find(x=>x.id===f.mid),due=m.spousePregnancyPlan.due;
    if(paid)e.sandboxAdvanceOneYear();
    else {
      const prev=FamilyLife.calendarAt(e,due-1);
      Object.assign(s,{day:due-1,year:prev.year,month:prev.month,dayOfMonth:prev.day});
      if(SpousePregnancy.settle(e)!==0)throw Error('born early');
      e.settleNewDay();
    }
    SpousePregnancy.settle(e);
    const child=m.children[0];
    return {births:s.stats.births,parents:child.householdParentIds,unknown:!!child.fatherUnknown,
      count:m.children.length,pending:!!m.spousePregnancyPlan,mode:child.spousePregnancyMode,fee:child.spousePregnancyFee,fatherPreference:m.male.childPlanPreference,
      wife:FamilyGrowth.profileChildren(e,m.female).count,father:FamilyGrowth.profileChildren(e,m.male).count};
   },{f,paid});
   assert.deepEqual(result,{births:f.births+1,parents:[f.mother,f.father],unknown:false,count:1,pending:false,mode:paid?'pressured':'voluntary',fee:paid?5000:0,fatherPreference:!paid,wife:1,father:1});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,paid?'paid plus sandbox year':'free plus normal day','decline, exact fees, persistence, settlement, no duplicates');
   await p.close();
  }
  const p=await b.newPage();await p.goto(url);
  const limits=await p.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle;
   e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
   const m=e.state.marriages[0],w=m.female,d=m.male;
   m.children=[];w.childPlanPreference=d.childPlanPreference=true;
   const go=()=>SpousePregnancy.start(e,m.id,w.id);
   w.isUnmarriedPregnant=true;const existing=go().ok;w.isUnmarriedPregnant=false;
   w.age=49;const over=go().ok;w.age=28;d.age=30;
   m.forced=true;const forced=go().ok;
   e.state.money=5000;w.childPlanPreference=false;
   const forcedPaid=SpousePregnancy.start(e,m.id,w.id,{paid:true}).ok;
   const deniedStill=w.childPlanPreference===false;
   const canceled=SpousePregnancy.cancel(e,m.id,w.id).ok;
   const again=go().ok,divorced=e.adviseDivorce(m.id).ok,active=!!m.spousePregnancyPlan;
   const detached=SpousePregnancy.status(e,null,w.id)?.detached;
   e.sandboxAdvanceOneYear();
   const born=e.state.childLifeArchive.filter(r=>r.child.spousePregnancyDetached).length;
   return {existing,over,forced,forcedPaid,deniedStill,canceled,again,divorced,active,detached,born,children:m.children.length};
  });
  assert.deepEqual(limits,{existing:false,over:false,forced:false,forcedPaid:true,deniedStill:true,canceled:false,again:false,divorced:true,active:false,detached:true,born:1,children:0});
  console.log('PASS premarital pregnancy, age limits, distinct paid pressure, no cancellation and continuity after divorce');
  await p.close();
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
