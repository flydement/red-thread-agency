const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8766';

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const p=await b.newPage({viewport:{width,height:850},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.children=[];m.male.age=71;m.female.age=48;
    Object.assign(m.male,{childPlanPreference:true,hasKids:false,childrenCount:0,profileChildIds:[],profileChildBase:0,profileChildUnknown:false});
    Object.assign(m.female,{childPlanPreference:true,isUnmarriedPregnant:false,hasKids:false,childrenCount:0,profileChildIds:[],profileChildBase:0,profileChildUnknown:false});
    e.state.money=5000;e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,births:e.state.stats.births,expense:e.state.stats.totalExpense,ids:[m.female.id,m.male.id]};
   });
   const profile=async()=>{
    await p.locator('[data-profile-married="'+f.mid+':female"]').first().click();
    await p.locator('#profileSpousePregnancy > summary').click();
   };
   const action=k=>p.locator('[data-spouse-pregnancy-act="'+k+'"]');
   await profile();
   assert.equal(await action('free').isDisabled(),true);assert.equal(await action('paid').isDisabled(),true);
   assert.match(await p.locator('#profileSpousePregnancyReason').innerText(),/女方 18–48 岁、男方 18–70 岁/);
   await p.locator('#btnCloseProfile').click();
   await p.evaluate(f=>{const m=GameEngine.state.marriages.find(x=>x.id===f.mid);m.male.age=70;m.female.age=49;},f);
   await profile();
   assert.equal(await action('free').isDisabled(),true);assert.equal(await action('paid').isDisabled(),true);
   await p.locator('#btnCloseProfile').click();
   await p.evaluate(f=>{const m=GameEngine.state.marriages.find(x=>x.id===f.mid);m.female.age=48;},f);
   await profile();
   assert.equal(await action('free').isEnabled(),true);assert.equal(await action('paid').isEnabled(),true);
   await action('paid').click();
   assert.match(await p.locator('#profileSpousePregnancyDue').innerText(),/270 天/);
   const born=await p.evaluate(f=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===f.mid);
    m.male.age=71;m.female.age=49;
    e.sandboxAdvanceOneYear();
    return {count:m.children.length,parents:m.children[0]?.householdParentIds,births:e.state.stats.births,expense:e.state.stats.totalExpense,money:e.state.money};
   },f);
   assert.deepEqual(born,{count:1,parents:f.ids,births:f.births+1,expense:f.expense+5000,money:0});
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,'both exact inclusive age cutoffs, disabled paid/free UI, and existing pregnancy continues');
  }
  const p=await b.newPage();await p.goto(url);
  const routes=await p.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle,h=HouseholdRelations,sf=SecretFamily;
   e.enterSandbox('fresh');c.setAdults(e,true);
   const result={};
   function create(){
    e.state.marriages=[];e.state.money=30000;c.sandboxStory(e,'family');
    const m=e.state.marriages[0];Object.assign(m,{children:[],monthsMarried:20,satisfaction:90});
    m.male.age=70;m.female.age=48;m.female.isUnmarriedPregnant=false;
    m.male.childPlanPreference=m.female.childPlanPreference=true;
    return m;
   }
   function check(m,mother,father,action){
    father.age=71;const afterFather=action();
    father.age=70;mother.age=49;const afterMother=action();
    mother.age=48;const onLimit=action();
    return [afterFather,afterMother,onLimit];
   }
   {
    const m=create(),rng=Math.random;
    try{Math.random=()=>0;result.ordinary=check(m,m.female,m.male,()=>Boolean(e.tryCoupleBirth(m)));}
    finally{Math.random=rng;}
   }
   {
    const m=create();
    result.sandbox=check(m,m.female,m.male,()=>e.sandboxTriggerEvent('birth',m.id).ok);
   }
   {
    const m=create(),third=h.inviteOpen(e,m.id,'female','M',{fixture:'all'}).row;
    third.person.childPlanPreference=true;
    result.public=check(m,m.female,third.person,()=>h.planChild(e,m.id,third.id,'birth').ok);
   }
   {
    const m=create(),third=h.inviteOpen(e,m.id,'female','M',{force:true}).row;
    result.pressure=check(m,m.female,third.person,()=>h.planPressureBirth(e,m.id,third.id).ok);
   }
   for(const pressure of [false,true]){
    const m=create(),third=h.sandboxAdd(e,m.id,'female','M','all').row;
    result[pressure?'secretPaid':'secret']=check(m,m.female,third.person,()=>sf.begin(e,third.id,{pressure}).ok);
   }
   return result;
  });
  assert.deepEqual(routes,Object.fromEntries(['ordinary','sandbox','public','pressure','secret','secretPaid'].map(key=>[key,[false,false,true]])));
  console.log('PASS normal and sandbox births, public and hidden plans, free and paid');
  await p.close();
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
