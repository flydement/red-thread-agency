const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8763';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,paid,fromMother,exposeEarly] of [[320,false,true,false],[390,true,false,true],[844,false,false,true],[1280,true,true,false]]){
   const p=await browser.newPage({viewport:{width,height:width===844?390:844}});
   const errors=[];p.on('pageerror',er=>errors.push(er.message));
   await p.goto(url);
   const result=await p.evaluate(({paid,fromMother,exposeEarly})=>{
    const e=GameEngine,c=CountyChronicle,sf=SecretFamily,life=FamilyLife;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');c.sandboxStory(e,'family');
    const s=e.state,motherHome=s.marriages[1],fatherHome=s.marriages[0];
    const mother=motherHome.female,father=fatherHome.male,unrelated=fatherHome.female;
    s.money=10000;motherHome.children=[];fatherHome.children=[];
    const setup=(p,name,age)=>Object.assign(p,{name,age,childPlanPreference:!paid,isUnmarriedPregnant:false,
      hasKids:false,childrenCount:0,profileChildIds:[],profileChildBase:0,profileChildUnknown:false});
    setup(mother,'原母亲',35);setup(father,'原父亲',36);
    const entry={id:'neighbor_fixture',status:'secret',participantIds:[father.id,mother.id]};
    const args=[{person:father,marriage:fatherHome},{person:mother,marriage:motherHome}];
    const proposer=fromMother?mother.id:father.id,initialBirths=s.stats.births,initialExpense=s.stats.totalExpense;
    const check=(ok,why)=>{if(!ok)throw Error(why);};
    check(!sf.beginNeighbor(e,{...entry,participantIds:entry.participantIds.slice().reverse()},args,proposer,{paid}).ok,'mismatched participants');
    check(!sf.beginNeighbor(e,entry,args,unrelated.id,{paid}).ok,'wrong proposer');
    mother.age=49;father.age=71;
    check(/原母亲（49 岁）/.test(sf.neighborBirthOptions(e,entry,args).paidReason),'age limit unavailable');
    mother.age=35;father.age=36;
    mother.isUnmarriedPregnant=true;
    check(/重叠/.test(sf.neighborBirthOptions(e,entry,args).paidReason),'mother exclusivity unavailable');
    mother.isUnmarriedPregnant=false;
    motherHome.children=[{id:'kid_old_1'},{id:'kid_old_2'},{id:'kid_old_3'},{id:'kid_old_4'}];
    check(/四位/.test(sf.neighborBirthOptions(e,entry,args).paidReason),'capacity unavailable');
    motherHome.children=[];
    s.money=9999;
    check(/还差 ¥1/.test(sf.neighborBirthOptions(e,entry,args).paidReason),'shortfall unavailable');
    s.money=10000;
    if(paid)check(/原母亲.*明确不同意/.test(sf.neighborBirthOptions(e,entry,args).voluntaryReason),'refusal unavailable');
    const maternalSlots=life.reservedChildren(e,motherHome),otherSlots=life.reservedChildren(e,fatherHome);
    const plan=sf.beginNeighbor(e,entry,args,proposer,{paid});
    check(plan.ok,plan.msg);
    check(plan.plan.proposerId===proposer,'wrong proposer recorded');
    check(mother.childPlanPreference===!paid&&father.childPlanPreference===!paid,'rewrote refusal');
    check(s.money===(paid?0:10000),'charged incorrect amount');
    const dueDay=s.day+270,dob=life.calendarAt(e,dueDay);
    check(sf.neighborBirthOptions(e,entry,args).active?.remaining===270&&sf.remaining(e,plan.plan)===9,'wrong countdown');
    check(sf.neighborBirthOptions(e,entry,args.slice().reverse()).active===null,'pair mismatch revealed active pregnancy');
    check(sf.exposeNeighbor(e,entry)===0,'exposed while marked secret');
    check(life.reservedChildren(e,motherHome)===maternalSlots+1&&life.reservedChildren(e,fatherHome)===otherSlots,'incorrect reservation');
    check(!sf.beginNeighbor(e,entry,args,proposer,{paid}).ok,'duplicate plan');
    check(sf.settle(e)===0&&plan.plan.status==='pending','legacy settle canceled neighbor pregnancy');
    let current=motherHome;
    if(exposeEarly){
      check(e.adviseDivorce(motherHome.id).ok,'divorce failed');
      const mom=e.findCharacterTarget(mother.id).char;
      const step=Object.assign(e.generateRandomCharacter('park',{forceRandom:true,gender:'M'}),{age:30,status:'single',isUnmarriedPregnant:false,hasKids:false,childrenCount:0});
      s.members=[mom,step,...s.members.filter(p=>p.id!==mom.id&&p.id!==step.id)];
      const remarried=e.sandboxInstantMarry();check(remarried.ok,remarried.msg);current=remarried.marriage;
      entry.status='exposed';
      check(sf.exposeNeighbor(e,entry)===1,'early exposure missing');
      check(s.stats.births===initialBirths&&sf.exposeNeighbor(e,entry)===0,'early exposure duplicate');
    }
    Object.assign(s,{day:dueDay-1,year:dob.year,month:dob.month,dayOfMonth:dob.day});
    check(sf.settleNeighbors(e)===0,'settled early');
    s.day=dueDay;
    check(sf.settleNeighbors(e)===1&&sf.settleNeighbors(e)===0,'late/duplicate settlement');
    const child=plan.plan.child;
    if(!exposeEarly){
      check(s.stats.births===initialBirths&&!life.view(e,child.id,unrelated.id),'secret exposed early');
      check(!!life.view(e,child.id,mother.id)&&!!life.view(e,child.id,father.id),'biological parent lacks access');
      check(current.children.length===0,'secret child prematurely attached');
      entry.status='exposed';
      check(sf.exposeNeighbor(e,entry)===1&&sf.exposeNeighbor(e,entry)===0,'exposure is not idempotent');
    }
    const profile=life.view(e,child.id);
    check(current.children.filter(c=>c.id===child.id).length===1,'not in current maternal household');
    check(profile.parents.map(x=>x.id).join()===`${mother.id},${father.id}`&&profile.child.custodianId===mother.id,'paternity or custody changed');
    check(child.birthYear===dob.year&&child.birthMonth===dob.month&&child.birthDay===dob.day,'due date shifted');
    check(s.stats.births===initialBirths+1,'public stat differs');
    check(s.stats.totalExpense===initialExpense+(paid?10000:0),'expense differs');
    check(sf.neighborBirthOptions(e,entry,args).latest?.status==='born','latest result not found');
    e.saveGame();
    return {child:child.id,parents:[mother.id,father.id],home:current.id,births:s.stats.births};
   },{paid,fromMother,exposeEarly});
   await p.reload();
   const got=await p.evaluate(result=>{
    const e=GameEngine,r=FamilyLife.view(e,result.child);
    return {child:r.child.id,parents:r.parents.map(x=>x.id),home:r.familyId,births:e.state.stats.births};
   },result);
   assert.deepEqual(got,result);assert.deepEqual(errors,[]);
   console.log('PASS',width,paid?'paid':'free',fromMother?'mother proposer':'father proposer',exposeEarly?'early exposure after remarriage':'hidden then exposure');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
