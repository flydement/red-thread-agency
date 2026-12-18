const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const p=await b.newPage({viewport:{width,height:850},hasTouch:width<900});
   const errors=[],dialogs=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{dialogs.push(d.message());return d.dismiss()});
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
     const e=GameEngine,c=CountyChronicle;
     e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
     const m=e.state.marriages[0];m.male.openRelationshipPreference=true;m.female.openRelationshipPreference=false;
     e.state.money=799;GameUI.setTab('marriages');
     return {id:m.id,satisfaction:m.satisfaction};
   });
   await p.locator(`[data-outside-invite="${f.id}"]`).click();
   await p.locator('#outsideInviteLead').selectOption('male');
   await p.locator('#outsideInviteGender').selectOption('M');
   assert.match(await p.locator('#outsideInviteForce').innerText(),/800/);
   await p.locator('#outsideInviteSend').click();
   await p.locator('#outsideInviteForce').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.money),799);
   assert.equal(await p.locator('.outside-avatar').count(),0);
   await p.evaluate(()=>{GameEngine.state.money=2000;});
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#outsideInviteForce').click();
   assert.deepEqual(dialogs,[]);
   assert.equal(await p.locator('.outside-avatar').count(),1);
   assert.match(await p.locator('.outside-avatar').innerText(),/受压维持/);
   const saved=await p.evaluate(({id})=>{
     const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===id),r=h.getVisible(e,m)[0];
     return {money:e.state.money,state:r.state,coerced:r.coerced,pub:r.publicInvite,gender:r.person.gender,thirdConsent:r.consent.third,spouseConsent:r.consent.partner,review:r.reviewOn-e.state.day,sat:m.satisfaction};
   },f);
   assert.deepEqual(saved,{money:1200,state:'pressured',coerced:true,pub:true,gender:'M',thirdConsent:false,spouseConsent:false,review:7,sat:Math.max(0,f.satisfaction-12)});
   await p.reload();
   await p.locator('[data-tab="marriages"]').click();
   await p.locator('.outside-avatar').click();
   assert.equal(await p.locator('[data-family-activity]').count(),0);
   assert.equal(await p.locator('[data-outside-child]').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'voluntary refusal, one-click public forced invitation, fee, separate consent, reload and no family activity');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
