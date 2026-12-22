'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9511/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender,age=28)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),id,name:id,gender,age,
    job:'教师',orientation:'hetero',status:'single',countyHouseholdPressure:false,privateDailyIntimacyPreference:true,
    privateCompanionIntimacyPreference:true,n2HotelPreference:true});
   const actor=mk('park-actor','F');
   const peers=Array.from({length:14},(_,i)=>mk('park-peer-'+i,'M'));
   e.state.members=[actor,...peers,mk('park-teen','M',17)];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
   N2.select(GameUI,actor.id);e.state.currentScene='park';
   for(const q of [actor,...peers])N2.profile(q.id).personalBalance=0;
   e.state.m36Experience={'p:park-actor':{accepted386:[]}};N2.save();N2Gossip.open(GameUI,N2Town.host().id);
  });
  await p.locator('#m3189ParkTheatreHostPerform').click();
  const theatre=p.locator('#m394Theatre'),perform=p.locator('#m394Perform');
  await perform.click();assert.match(await theatre.innerText(),/接受范围.*露出/);
  await p.evaluate(()=>{
    GameEngine.state.m36Experience['p:park-actor'].accepted386=['exposure'];N2.save();
    M394Theatre.openPark(GameUI,()=>{});
  });
  await perform.click();
  const programs=p.locator('input[name=program]');
  assert.equal(await programs.count(),12);
  for(const box of await programs.all())await box.check();
  await p.locator('#m394RandomAudience').click();
  assert.equal(await p.locator('input[name=audience]:checked').count(),12);
  assert.equal(await p.locator('input[value=park-teen]').count(),0);
  assert.match(await p.locator('#m394Quote').innerText(),/至少一位实际互动者/);
  const boxes=p.locator('input[name=interact]:visible');
  assert.equal(await boxes.count(),5);
  await boxes.nth(0).check();await boxes.nth(1).check();
  const interacted=await p.locator('input[name=interact]:checked').evaluateAll(nodes=>nodes.map(node=>node.value));
  const watchers=await p.locator('input[name=audience]:checked').evaluateAll(nodes=>nodes.map(node=>node.value));
  const pure=watchers.find(id=>!interacted.includes(id));
  assert.match(await p.locator('#m394Quote').innerText(),/2 位互动者.*\+24/);
  assert(await p.locator('#m394Finish').isDisabled());
  if(!await p.locator('input[name=confirm]').first().isVisible())await p.locator('#m394ConfirmSummaryText').click();
  for(const box of await p.locator('input[name=confirm]').all())await box.check();
  await p.evaluate(()=>{window.restoreSave=N2.save;N2.save=()=>false;});
  await p.locator('#m394Finish').click();assert.match(await p.locator('#m394Status').innerText(),/未变动/);
  const read=()=>p.evaluate(({interacted,pure})=>{
    const e=GameEngine,h=M3174ProfileHealth,a=N2.actor(),info=id=>e.state.m36Experience?.['p:'+id]||{};
    const type=(id,k)=>Number(info(id).details386?.acts?.[k]||0),parts=id=>Object.fromEntries(
      h.read(e,id).parts.map(o=>[o.id,[o.value,o.cleanliness]]));
    return {receipt:e.state.m394Theatre?.receipt??null,stage:Number(M393PerformanceStats.personalSummary(e,a.id).totals.shows),
      cast:[a.id,...interacted,pure].map(id=>({wallet:N2.balance(id,'personal'),parts:parts(id),
        e:type(id,'exposure'),v:type(id,'vaginal'),o:type(id,'oral'),r:type(id,'anal'),d:type(id,'dog'),
        extra:['fist','foot','chest','props'].map(k=>type(id,k)),source:Number(info(id).details386?.sources?.park_stage||0)}))};
  },{interacted,pure});
  let stats=await read();
  assert.equal(stats.stage,0);assert(stats.cast.every(x=>x.parts.upper[0]===100));assert(stats.cast.every(x=>x.e===0&&x.v===0));
  await p.evaluate(()=>{N2.save=window.restoreSave;});
  await p.locator('#m394Finish').click();
  stats=await read();
  assert.equal(stats.stage,12);assert.equal(stats.receipt.uniqueInteractors,2);assert.equal(stats.receipt.audience,120);
  assert.equal(stats.receipt.parkExposure,24);assert.deepEqual(stats.receipt.parkBreakdown,{vaginal:4,oral:6,anal:2,dog:2,fist:2,foot:2,chest:2,props:2});
  assert(stats.cast.every(x=>x.wallet===0));
  const [actor,a,guestB,watch]=stats.cast;
  assert.deepEqual([actor.e,actor.v,actor.o,actor.r,actor.d,actor.source],[24,4,6,2,2,22]);
  assert.deepEqual([a.e,a.v,a.o,a.r,a.d,a.source],[0,2,3,1,1,11]);
  assert.deepEqual([guestB.e,guestB.v,guestB.o,guestB.r,guestB.d,guestB.source],[0,2,3,1,1,11]);
  assert.deepEqual([watch.e,watch.v,watch.o,watch.r,watch.source],[0,0,0,0,0]);
  assert.deepEqual(actor.parts.upper,[92,52]);assert.deepEqual(actor.parts.pelvis,[86,40]);
  assert.deepEqual(actor.extra,[2,2,2,2]);assert.deepEqual(a.extra,[1,1,1,1]);assert.deepEqual(watch.extra,[0,0,0,0]);
  for(const k of ['head','hands','mouth'])assert.deepEqual(actor.parts[k],[94,64],k);
  for(const k of ['feet','belly','chest'])assert.deepEqual(actor.parts[k],[96,76],k);
  for(const k of ['hips','anus'])assert.deepEqual(actor.parts[k],[96,76],k);
  assert.deepEqual(a.parts.anus,[100,100]);assert.deepEqual(watch.parts.anus,[100,100]);
  assert.match(await p.locator('#m3186Settlement').innerText(),/露出[\s\S]*\+24 次/);
  assert(await theatre.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS all twelve park shows, cap 12, per-interactor stats, no fee, rollback',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
