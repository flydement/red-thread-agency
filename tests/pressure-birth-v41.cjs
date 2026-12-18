const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const p=await b.newPage({viewport:{width,height:850},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
     const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
     e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
     const m=e.state.marriages[0];e.state.money=9000;m.male.age=36;m.female.age=31;
     const r=h.inviteOpen(e,m.id,'male','F',{force:true});
     if(!r.ok)throw Error(r.msg);
     r.row.person.age=29;r.row.person.isUnmarriedPregnant=false;r.row.person.familyBirthPreference=false;
     e.state.money=2999;e.saveGame();GameUI.setTab('marriages');
     return {mid:m.id,row:r.row.id,children:m.children.length};
   });
   const clickOutside=async()=>p.locator(`#pane-marriages [data-outside-id="${f.row}"]`).click();
   await clickOutside();
   const birth=p.locator('#pressureBirthButton'),support=p.locator('#familySupportButton');
   assert.equal(await birth.isDisabled(),true);
   assert.match(await p.locator('#pressureBirthReason').innerText(),/3,000/);
   await p.locator('#outsideCaseClose').click();
   await p.evaluate(()=>{GameEngine.state.money=5500;});
   await clickOutside();
   await support.click();
   assert.match(await p.locator('#outsideChildResult').innerText(),/维系费.*不会改为自愿/);
   assert.equal(await support.isDisabled(),true);
   await birth.click();
   assert.match(await p.locator('#outsideChildResult').innerText(),/3,000.*9 个月/);
   assert.equal(await birth.isDisabled(),true);
   assert.equal(await p.locator('#familyActivityChoice').count(),0);
   assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await p.reload();await p.locator('[data-tab="marriages"]').click();await clickOutside();
   assert.equal(await birth.isDisabled(),true);
   assert.equal(await support.isDisabled(),true);
   assert.deepEqual(await p.evaluate(({mid,row})=>{
     const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===mid),r=m.outsideRelations.find(x=>x.id===row);
     const publicState={status:r.state,consent:r.consent.third,received:r.person.pressureBirthSupport,maintenance:r.person.pressureSupportReceived};
     const cash=e.state.money,remaining=h.childPlanRemaining(e,m),completed=h.sandboxFinishChild(e,mid);
     return {cash,remaining,ok:completed.ok,support:completed.child.householdBirthSupport,children:m.children.length,...publicState};
   },f),{cash:1900,remaining:9,ok:true,support:3000,children:f.children+1,status:'pressured',consent:false,received:3000,maintenance:600});
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,'funds, separate charges, no refusal/consent change, persistent plan and child support record');
  }
  const p=await b.newPage();
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
  assert.deepEqual(await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);e.state.money=9000;
    function create(){
      c.sandboxStory(e,'family');const m=e.state.marriages[0];
      const r=h.inviteOpen(e,m.id,'male','F',{force:true}).row;
      m.satisfaction=0;return {m,r};
    }
    const funded=create(), unfunded=create();
    const paid=h.payPressureSupport(e,funded.m.id,funded.r.id);
    e.state.day+=7;
    h.weekly(e,()=>.50);
    const exists=id=>e.state.marriages.some(m=>m.id===id);
    return {paid:paid.ok,funded:exists(funded.m.id),unfunded:exists(unfunded.m.id),consent:funded.r.consent.third};
  }),{paid:true,funded:true,unfunded:false,consent:false});
  console.log('PASS same random draw: funded risk falls, unfunded household splits; consent unchanged');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
