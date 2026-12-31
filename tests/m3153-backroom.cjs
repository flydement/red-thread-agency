'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9473/',{waitUntil:'domcontentloaded'});
  const programs=['anal_milk','anal_ham','anal_dog_prop'];
  const extra=['anal_tap','anal_extreme','anal_internal','anal_gold','anal_inspection','anal_chili','anal_vibration','anal_tongue','anal_faceoff'];
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:30,gender,status:'single',
    orientation:'heterosexual',privateDailyIntimacyPreference:true,n2OutingPreference:true,countyHouseholdPressure:false,job:gender==='F'?'脱衣舞女':'职工'});
   const a=mk('guest','M'),b=mk('performer','F');
   e.state.members=[a,b];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=5000;N2.setEnergy(a.id,100);N2.setEnergy(b.id,100);N2.save();
  });
  const read=()=>page.evaluate(()=>({balance:N2.balance('guest','personal'),watch:String(M393PerformanceStats.personalSummary(GameEngine,'guest').totals.watch)}));
  for(const period of [0,1,2]){
   await page.evaluate(period=>{GameEngine.state.currentScene='shop';GameEngine.state.period=period;N2Gossip.open(GameUI,'n2-matchmaker');},period);
   await page.getByRole('button',{name:'只观看 · 后门表演',exact:true}).click();
   assert.match(await page.locator('#m394Theatre h2').innerText(),/后门表演/);
   const rules=page.locator('[data-m398-show-rules]');
   assert.match(await rules.textContent(),/早上、下午和晚上都开放/);
   assert.match(await rules.textContent(),/不涉及真实动物/);
   assert.equal(await rules.locator('dt').count(),12);
   assert.match(await rules.textContent(),/不使用真实辣椒/);
   await page.locator('#m394Watch').click();
   await page.locator('#m394Lead').selectOption('performer');
   assert.deepEqual(await page.locator('#m394WatchPrograms input').evaluateAll(inputs=>inputs.map(i=>i.value)),[...programs,...extra]);
   // R4.36 (07b29fd) pre-checks the programs last used at this venue; start each round from a clean selection.
   if(await page.locator('#m394ProgramsClear').count())await page.locator('#m394ProgramsClear').click();
   for(const key of period===1?[extra[5]]:programs)await page.locator('input[name=program][value="'+key+'"]').check();
   assert(await page.locator('#m394Finish').isDisabled());
   if(period===0){
    const before=await read();
    assert.equal(await page.evaluate(()=>M394Theatre.finish({stamp:{id:'guest',day:GameEngine.state.day,serial:0},mode:'watch',programs:['anal_milk'],confirmed:['guest','performer'],lead:'performer'}).ok),false);
    assert.equal(await page.evaluate(()=>M394Theatre.finish({stamp:{id:'guest',day:GameEngine.state.day,serial:0,venue:'backroom'},mode:'watch',programs:['strip_dance'],confirmed:['guest','performer'],lead:'performer'}).ok),false);
    assert.deepEqual(await read(),before);
    if(!await page.locator('input[name=confirm]').first().isVisible())await page.locator('#m394ConfirmSummaryText').click();
    for(const box of await page.locator('input[name=confirm]').all())await box.check();
    await page.locator('#m394Finish').click();
    assert.deepEqual(await read(),{balance:3500,watch:'3'});
    assert.equal(await page.evaluate(()=>GameEngine.state.m394Theatre.receipt.venue),'backroom');
   }
   if(period===1){
    if(!await page.locator('input[name=confirm]').first().isVisible())await page.locator('#m394ConfirmSummaryText').click();
    for(const box of await page.locator('input[name=confirm]').all())await box.check();
    await page.locator('#m394Finish').click();
    assert.deepEqual(await read(),{balance:3000,watch:'4'});
    assert.match(await page.locator('#m394Theatre').innerText(),/辣椒进肛/);
    assert.equal(await page.evaluate(()=>M393PerformanceStats.personalSummary(GameEngine,'guest').types.some(row=>row.id==='anal_chili'&&row.watch===1n)),true);
   }
   assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await page.locator('#m394Back').click();assert(await page.locator('#m3153BackroomWatch').isVisible());
  }
  const night=await page.evaluate(programs=>{
   const e=GameEngine,D=M386ExperienceDetails,a=N2.actor(),b=N2.lookup('performer');
   e.state.m36Experience={'p:guest':{accepted386:programs},'p:performer':{accepted386:programs.slice(0,1)}};
   const only=(type)=>D.planClub(e,a,[b],{fixedCount:1,types:[type],rng:()=>0});
   const rejected=only(programs[2]).length===0;
   e.state.m36Experience['p:performer'].accepted386=programs;
   const measured=programs.map(key=>only(key).length);
   e.state.m36Experience['p:guest'].accepted386.push('anal');e.state.m36Experience['p:performer'].accepted386.push('anal');
   e.state.currentScene='nightclub';e.state.period=2;
   e.state.n2.profiles['p:guest'].m389Club={day:e.state.day,ticket:1,stage:'offered',peer:b.id,occurrences:1};
   M389Nightclub.open(GameUI,()=>{});
   return {rejected,measured};
  },programs);
  assert(night.rejected);
  assert.deepEqual(night.measured,[0,0,0]);
  const controls=page.locator('#m389Club [data-m398-activity]');
  await controls.locator('summary').click();
  assert.equal(await controls.locator('[value=anal_dog_prop]').count(),0);
  await controls.locator('[value=anal]').check();
  await page.locator('#m389ConfirmFold').evaluate(el=>{el.open=true;}); // M3.218.8 fold
  for(const box of await page.locator('#m389Club [data-m389-clear]').all())await box.check();
  await page.locator('#m389ClubFinish').click();
  assert.match(await page.locator('#m389Club').innerText(),/肛交.*\+1/s);
  assert.deepEqual(await page.evaluate(()=>GameEngine.state.m36Experience['p:guest'].details386.acts),{anal:'1'});
  await page.locator('#m394TheatreOpen').click();
  assert.match(await page.locator('[data-m398-show-rules]').textContent(),/夜店剧场限晚上开放/);
  assert.equal(await page.locator('[data-m398-show-rules] dt').count(),12);
  await page.locator('#m394Watch').click();await page.locator('#m394Lead').selectOption('performer');
  assert.equal(await page.locator('#m394WatchPrograms input').count(),12);
  for(const key of [...programs,...extra])assert.equal(await page.locator('#m394WatchPrograms [value="'+key+'"]').count(),0);
  assert.equal(await page.evaluate(()=>M394Theatre.finish({stamp:{id:'guest',day:GameEngine.state.day,serial:GameEngine.state.m394Theatre.serial,venue:'nightclub'},
    mode:'watch',programs:['anal_milk'],confirmed:['guest','performer'],lead:'performer'}).ok),false);
  assert.equal(await page.evaluate(()=>Object.hasOwn(M386ExperienceDetails.actLabels,'anal_chili')),false);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
