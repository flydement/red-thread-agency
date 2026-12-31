'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const mk=(id,gender,job)=>({...e.generateRandomCharacter('market',{forceRandom:true,youngAdult:true,gender}),
     id,name:id,gender,age:29,job,status:'single',privateDailyIntimacyPreference:true});
    e.state.members=[mk('actor','F','失足妇女'),mk('guest','M','教师'),mk('viewer','M','教师')];
    e.state.marriages=[];e.state.friends=[];e.state.dating=[];
    N2.select(GameUI,'actor');
    for(const id of ['actor','guest','viewer'])Object.assign(N2.profile(id),{personalBalance:50000,theatrePerformanceEnabled:true});
    e.state.currentScene='market';e.state.period=1;N2.save();N2Gossip.open(GameUI,N2Town.host().id);
   });
   await p.locator('#m3162MarketStagePerform').click();
   const theatre=p.locator('#m394Theatre'),rules=p.locator('[data-m398-show-rules]');
   await rules.locator('summary').click();
   assert.match(await rules.innerText(),/阴部健康度 −5、整洁度 −20；肛门健康度 −5、整洁度 −20/);
   assert.match(await rules.innerText(),/阴部健康度 −10、整洁度 −20/);
   await p.locator('#m394Perform').click();
   const programs=await p.locator('input[name=program]').all();
   assert.equal(programs.length,12);
   for(const box of programs)await box.check();
   const check=(k,id)=>p.locator('input[name="'+k+'"][value="'+id+'"]').check();
   await check('audience','guest');await check('audience','viewer');await check('interact','guest');
   if(!await p.locator('input[name=confirm]').first().isVisible())await p.locator('#m394ConfirmSummaryText').click();
   for(const id of ['actor','guest','viewer'])await check('confirm',id);
   const read=()=>p.evaluate(()=>['actor','guest','viewer'].map(id=>{
    const h=M3174ProfileHealth.read(GameEngine,id);
    return {balance:N2.balance(id,'personal'),overall:[h.overall,h.overallCleanliness],
      parts:Object.fromEntries(h.parts.map(x=>[x.id,[x.value,x.cleanliness]]))};
   }));
   await p.evaluate(()=>{window.oldSave=N2.save;N2.save=()=>false;});
   await p.locator('#m394Finish').click();
   assert.match(await p.locator('#m394Status').innerText(),/未变动/);
   assert((await read()).every(x=>x.balance===50000&&x.overall[0]===100));
   await p.evaluate(()=>{N2.save=window.oldSave;});
   await p.locator('#m394Finish').click();
   const [actor,guest,viewer]=await read();
   assert.equal(guest.balance,50000-[30,42,36,55,68,48,26,76,135,158,92,218].reduce((a,b)=>a+b));assert.equal(viewer.balance,50000);
   assert.deepEqual(actor.overall,[88,52]);
   // M3.218.8 (c66f20e): only the performer pays wear; the paying interactor keeps full health.
   assert.deepEqual(guest.overall,[100,100]);assert(Object.values(guest.parts).every(x=>x[0]===100&&x[1]===100));
   assert.deepEqual(actor.parts.pelvis,[69,0]);assert.deepEqual(actor.parts.anus,[93,40]);
   assert.deepEqual(actor.parts.chest,[99,80]);assert.deepEqual(actor.parts.upper,[100,100]);
   assert(Object.values(viewer.parts).every(x=>x[0]===100&&x[1]===100));
   assert.match(await theatre.innerText(),/12 场.*互动 12 次/s);
   assert.match(await p.locator('#m3186Settlement').innerText(),/整洁度/);
   assert.deepEqual(errors,[]);await p.close();console.log('PASS market',width,height);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
