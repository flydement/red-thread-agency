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
   const mk=(id,gender,job)=>({...e.generateRandomCharacter('nightclub',{forceRandom:true,youngAdult:true,gender}),
    id,name:id,gender,age:29,job,status:'single',privateDailyIntimacyPreference:true});
   e.state.members=[mk('actor','F','失足妇女'),mk('guest','M','教师'),mk('viewer','M','教师')];
   e.state.marriages=[];e.state.friends=[];e.state.dating=[];
   N2.select(GameUI,'actor');
   for(const id of ['actor','guest','viewer'])Object.assign(N2.profile(id),{personalBalance:50000,theatrePerformanceEnabled:true});
   e.state.currentScene='nightclub';e.state.period=2;N2.save();N2Gossip.open(GameUI,N2Town.host().id);
  });
  await p.locator('#m394TheatreHostPerform').click();
  const theatre=p.locator('#m394Theatre');
  const rules=p.locator('[data-m398-show-rules]');
  await rules.locator('summary').click();
  assert.match(await rules.innerText(),/阴部健康度 −10、整洁度 −12/);
  await p.locator('#m394Perform').click();
  const programs=p.locator('input[name=program]');
  assert.equal(await programs.count(),12);
  for(const box of await programs.all())await box.check();
  const check=(k,id)=>p.locator('input[name="'+k+'"][value="'+id+'"]').check();
  await check('audience','guest');await check('audience','viewer');await check('interact','guest');
  if(!await p.locator('input[name=confirm]').first().isVisible())await p.locator('#m394ConfirmSummaryText').click();
  for(const id of ['actor','guest','viewer'])await check('confirm',id);
  const read=()=>p.evaluate(()=>['actor','guest','viewer'].map(id=>{
    const h=M3174ProfileHealth.read(GameEngine,id);
    return {overall:[h.overall,h.overallCleanliness],parts:Object.fromEntries(h.parts.map(x=>[x.id,[x.value,x.cleanliness]]))};
  }));
  await p.evaluate(()=>{window.realSave=N2.save;N2.save=()=>false;});
  await p.locator('#m394Finish').click();
  assert.match(await p.locator('#m394Status').innerText(),/未变动/);
  assert((await read()).every(o=>o.overall[0]===100&&o.parts.pelvis[0]===100));
  await p.evaluate(()=>{N2.save=window.realSave;});
  await p.locator('#m394Finish').click();
  const [actor,guest,viewer]=await read();
  // M3.218.8 (c66f20e): only the performer pays health/cleanliness wear; interactors keep full values.
  assert.deepEqual(guest.overall,[100,100]);assert(Object.values(guest.parts).every(x=>x[0]===100&&x[1]===100));
  assert.deepEqual(actor.overall,[88,52]);assert.deepEqual(viewer.overall,[100,100]);
  assert.deepEqual(actor.parts,{head:[99,88],mouth:[95,88],hands:[100,100],feet:[100,100],chest:[99,88],
   upper:[98,76],hips:[95,100],belly:[97,100],pelvis:[76,16],anus:[99,88]});
  assert(Object.values(viewer.parts).every(x=>x[0]===100&&x[1]===100));
  assert.match(await theatre.innerText(),/12 场.*互动 12 次/s);
  const settlement=await p.locator('#m3186Settlement').innerText();
  assert.match(settlement,/健康度/);assert.match(settlement,/整洁度/);
  assert.match(settlement,/\nSM\n\+1 次/); // M3.218.3 (983f5ec) dropped the「记录」suffix from per-category rows
  const backroom=await p.evaluate(()=>{
   const e=GameEngine;
   const run=(venue,scene,programs)=>{
    e.state.currentScene=scene;
    return M394Theatre.finish({stamp:{venue,day:e.state.day,id:'actor',serial:e.state.m394Theatre.serial},
     mode:'perform',programs,audience:['guest','viewer'],interact:['guest','viewer'],confirmed:['actor','guest','viewer']});
   };
   const market=run('market','market',['market_radish']);if(!market.ok)throw new Error(market.message);
   const keys=['anal_milk','anal_ham','anal_dog_prop','anal_tap','anal_extreme','anal_internal','anal_gold',
     'anal_inspection','anal_chili','anal_vibration','anal_tongue','anal_faceoff'];
   const read=(id,k)=>Number(e.state.m36Experience?.['p:'+id]?.details386?.acts?.[k]||0);
   const save=N2.save;
   N2.save=()=>false;
   try{
    if(run('backroom','shop',keys).ok||read('actor','dog')||read('actor','anal'))throw new Error('rollback');
   }finally{N2.save=save;}
   const result=run('backroom','shop',keys);if(!result.ok)throw new Error(result.message);
   return ['actor','guest','viewer'].map(id=>['dog','anal','sm','vaginal'].map(k=>read(id,k)));
  });
  assert.deepEqual(backroom,[[1,1,1,1],[0,0,0,0],[0,0,0,0]]);
  const updated=(await read())[0];
  assert.deepEqual(updated.parts.upper,[98,76]);assert.deepEqual(updated.parts.pelvis,[75,0]);
  assert.deepEqual(updated.parts.anus,[87,0]);assert.deepEqual(updated.parts.hips,[90,40]);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
