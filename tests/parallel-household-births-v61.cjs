const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8771';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  const f=await p.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle,h=HouseholdRelations,sp=SpousePregnancy;
   e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
   const m=e.state.marriages[0],s=e.state;
   m.children=[{id:'kid_v61_older',nickname:'已有孩子',age:5,gender:'f',lastAgedYear:s.year}];
   m.male.age=40;m.female.age=36;m.female.isUnmarriedPregnant=false;
   for(const whom of [m.male,m.female])whom.childPlanPreference=true;
   s.money=20000;
   const make=name=>{
    const r=h.inviteOpen(e,m.id,'male','F',{fixture:'all'}).row;
    if(!r)throw Error('missing relationship');
    Object.assign(r.person,{age:30,name,isUnmarriedPregnant:false,childPlanPreference:true,hasKids:false,childrenCount:0});
    return r;
   };
   const first=make('第一位母亲'),second=make('第二位母亲'),third=make('第三位候补');
   const wife=sp.start(e,m.id,m.female.id);
   if(!wife.ok)throw Error(wife.msg);
   const a=h.planChild(e,m.id,first.id,'birth',{proposerId:first.person.id});
   if(!a.ok)throw Error(a.msg);
   const jump=day=>{const date=FamilyLife.calendarAt(e,day);Object.assign(s,{day,year:date.year,month:date.month,dayOfMonth:date.day});};
   jump(s.day+10);
   second.person.childPlanPreference=false;
   if(h.planChild(e,m.id,second.id,'birth').ok)throw Error('refusal overridden by free route');
   const b=h.planChild(e,m.id,second.id,'paid_birth');
   if(!b.ok)throw Error(b.msg);
   if(h.planChild(e,m.id,first.id,'paid_birth').ok)throw Error('same mother registered twice');
   const cap=h.planChild(e,m.id,third.id,'birth');
   if(cap.ok||!cap.msg.includes('4/4'))throw Error('no cap or wrong reason');
   if(FamilyLife.reservedChildren(e,m)!==4)throw Error('reserved count');
   if(second.state!=='open'||!second.consent.third||second.person.childPlanPreference!==false)throw Error(' paid changed consent');
   e.saveGame();
   return {mid:m.id,mother:m.female.id,father:m.male.id,first:first.person.id,second:second.person.id,secondCase:second.id,
    earlier:a.plan.dueDay,later:b.plan.dueDay,births:s.stats.births,cash:s.money};
  });
  assert.equal(f.cash,15000);assert.equal(f.later-f.earlier,10);
  await p.reload();
  const after=await p.evaluate(f=>{
   const e=GameEngine,h=HouseholdRelations,sp=SpousePregnancy,s=e.state,m=s.marriages.find(m=>m.id===f.mid);
   if(h.pregnanciesInHousehold(e,m).length!==2||!sp.status(e,m,f.mother)?.active)throw Error('save lost plans');
   const jump=day=>{const date=FamilyLife.calendarAt(e,day);Object.assign(s,{day,year:date.year,month:date.month,dayOfMonth:date.day});};
   jump(f.earlier);
   sp.settle(e);h.settleBirths(e);
   if(s.stats.births!==f.births+2||h.pregnanciesInHousehold(e,m).map(r=>r.motherId).join()!==f.second)throw Error('early, late, or duplicate births');
   if(!h.resolve(e,m.id,f.secondCase,'end').ok)throw Error('could not end adult relationship');
   if(h.pregnanciesForPerson(e,f.second).length!==1)throw Error('pregnancy lost when relationship ended');
   jump(f.later);h.settleBirths(e);h.settleBirths(e);
   const archive=s.childLifeArchive.find(r=>r.parents.some(p=>p.id===f.second));
   const mom=e.findCharacterTarget(f.second)?.char;
   return {births:s.stats.births,familyChildren:m.children.length,parents:archive.parents.map(x=>x.id),
     custodian:archive.child.custodianId,mode:archive.child.householdBirthFee,motherCount:FamilyGrowth.profileChildren(e,mom).count,remaining:h.pregnanciesForPerson(e,f.second).length};
  },f);
  assert.deepEqual(after,{births:f.births+3,familyChildren:3,parents:[f.second,f.father],custodian:f.second,mode:5000,motherCount:1,remaining:0});
  const migration=await p.evaluate(()=>{
   const e=GameEngine,h=HouseholdRelations,c=CountyChronicle,s=e.state;s.marriages=[];c.sandboxStory(e,'family');
   const m=s.marriages[0],row=h.inviteOpen(e,m.id,'male','F',{fixture:'all'}).row;
   m.familyChildPlan={kind:'pressure_birth',due:s.year*12+s.month+3,outsideId:row.id,
    parentIds:[row.person.id,m.male.id],parentLabels:[row.person.name,m.male.name],support:3000};
   const dueDay=s.day+90-(s.dayOfMonth-1);
   e.saveGame();return {mid:m.id,midMother:row.person.id,dueDay};
  });
  await p.reload();
  const legacy=await p.evaluate(f=>{
   const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(m=>m.id===f.mid);
   const plans=h.pregnanciesInHousehold(e,m);
   return {old:!!m.familyChildPlan,plans:plans.map(p=>[p.motherId,p.dueDay,p.kind])};
  },migration);
  assert.deepEqual(legacy,{old:false,plans:[[migration.midMother,migration.dueDay,'pressure_birth']]});
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('PASS 3 concurrent pregnancies, one per mother, paid refusal bypass without consent change, distinct dates, cap, custody and legacy saves');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
