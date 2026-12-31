'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9016',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine; e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];
    Object.assign(m,{forced:false,satisfaction:75,compatibility:80});
    for(const x of [m.male,m.female])Object.assign(x,{age:32,countyHouseholdPressure:false,
      intimacyConfirmed:true,intimacyStatus:'experienced',privateDailyIntimacyPreference:undefined});
    e.saveGame();GameUI.renderAll();GameUI.setTab('marriages');
    return {mid:m.id,a:m.male.id,b:m.female.id};
   });
   const read=()=>p.evaluate(({mid,a,b})=>{
    const e=GameEngine,m=e.state.marriages.find(r=>r.id===mid);
    return [m.spouseIntimacyCount||0,SpouseIntimacy.countFor(e,a),SpouseIntimacy.countFor(e,b),e.state.privateCompanionThreads?.length||0];
   },seed);
   const section=p.locator('#profileDailyPartner');
   const start=async()=>{
    await p.locator(`.married-avatar-wrap[data-profile-married="${seed.mid}:male"]`).click();
    await p.locator('#profilePrivateHistory summary').click();
    await section.locator('#profileDailyConfirm').check();await section.locator('[data-profile-daily-topic=checkin]').click();
   };
   const confirm=id=>section.locator(`[data-profile-daily-person="${id}"]`).click();
   await start();
   assert.deepEqual(await read(),[0,0,0,0]);
   await confirm(seed.a);assert.deepEqual(await read(),[0,0,0,0]);
   await confirm(seed.b);assert.deepEqual(await read(),[1,1,1,0]);
   // M3.75 (ef52ebd): repeats the same day are allowed with fresh consent, so the confirm buttons stay.
   assert.match(await section.innerText(),/今日已从这里完成 1 次亲密互动/);
   assert.equal(await section.locator('[data-profile-daily-person]').count(),2);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#btnCloseProfile').click();
   await p.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await read(),[1,1,1,0]);
   await p.evaluate(({mid,a,b})=>{
    const e=GameEngine;
    // M3.75 (ef52ebd): one more consent the same day is accepted but only counts once both sides confirm again.
    PrivatePartnerDaily.decide(e,a,b,true);
    e.settleNewDay();GameUI.renderAll();GameUI.setTab('marriages');
    function assertBrowser(v,msg){if(!v)throw Error(msg);}
   },seed);
   assert.deepEqual(await read(),[1,1,1,0],'one-sided consent does not count');
   await start();await confirm(seed.b);await confirm(seed.a);
   assert.deepEqual(await read(),[2,2,2,0]);
   await p.locator('#profileActivityStats > summary').click(); // counts moved to 次数统计 (6a3d41d)
   assert.match(await p.locator('[data-profile-activity-stat=spouse-intimacy]').innerText(),/2 次/);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,height,'spouse privacy counts on both approvals only, no duplicate or ledger count, persists');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
