'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const p=await b.newPage({viewport});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8997',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.GameUI?.world);
   await p.evaluate(()=>{
     const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
     const m=e.state.marriages[0];m.satisfaction=65;m.male.age=m.female.age=31;m.male.trust=m.female.trust=60;
     N2.select(GameUI,m.male.id);N2.profile(m.male.id).personalBalance=1000;N2.save();GameUI.renderAll();
   });
   const open=()=>p.locator('[data-m3-marriage]').click(),close=()=>p.locator('#m3MarriageClose').click();
   const start=p.locator('#m3RepairStart'),step=p.locator('#m3RepairStep'),help=p.locator('#m3RepairHelp');
   const flag=(role,key,value)=>p.evaluate(({role,key,value})=>{
      const m=GameEngine.state.marriages[0],x=role==='pair'?m:m[role];
      if(value!==null)x[key]=value;else delete x[key];N2.save();
   },{role,key,value});
   const stats=()=>p.evaluate(()=>{const m=GameEngine.state.marriages[0];return [m.m3Repair?.step??null,N2.balance(m.male.id,'personal'),N2.getEnergy(m.male.id),m.satisfaction,m.male.trust,m.female.trust];});
   for(const [role,key] of [['male','n2RepairPreference'],['female','n2RepairPreference'],['male','countyHouseholdPressure'],['female','countyHouseholdPressure'],['pair','forced']]){
     await flag(role,key,key==='n2RepairPreference'?false:true);
     await open();assert.ok(await start.isDisabled());assert.equal((await stats())[0],null);
     await close();await flag(role,key,null);
   }
   await open();await start.click();await step.click();
   await p.evaluate(()=>{GameEngine.state.day++;N2.save();});
   await close();await open();
   const before=await stats();
   // Simulate eligibility changing after the dialog was drawn.
   await flag('female','n2RepairPreference',false);await help.click();
   assert.match(await p.locator('#m3MarriageFeedback').innerText(),/不愿修复/);
   assert.deepEqual(await stats(),before);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   await open();assert.ok(await help.isDisabled());assert.deepEqual(await stats(),before);
   await close();await flag('female','n2RepairPreference',null);
   await flag('male','countyHouseholdPressure',true);await open();assert.ok(await help.isDisabled());
   await close();await flag('male','countyHouseholdPressure',null);
   await open();await help.click();
   assert.deepEqual((await stats()).slice(0,3),[2,740,before[2]-3]);
   console.log('PASS M3 repair blocks both parties, refuses stale paid step, no costs, reload preserves progress, resumes after recovery',viewport.width,viewport.height);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
