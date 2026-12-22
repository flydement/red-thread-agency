'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errs=[];
  page.on('pageerror',err=>errs.push(err.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,age)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'}),id,age,gender:'F',status:'single',
      orientation:'hetero',privateCompanionIntimacyPreference:true,n2HotelPreference:true,privateDailyIntimacyPreference:true,countyHouseholdPressure:false});
    const a=make('old-town-a',31),other=make('old-town-b',32);
    Object.assign(e.state,{members:[a,other],marriages:[],dating:[],friends:[]});
    N2.select(GameUI,a.id);N2.setEnergy(a.id,65);
    window.openShen=()=>{e.state.currentScene='old_town_lane';GameUI.world.rebuildEntities();N2Gossip.open(GameUI,'npc_shen_antique');};
    const types=new Set();
    for(let day=1;day<=300;day++){e.state.day=day;types.add(M3205OldTownStage.requestType(e,a));}
    if(!types.has('oral')||!types.has('sm')||!types.has('intoxication')||types.size<18)throw Error('incomplete daily draw pool: '+[...types]);
    // A known draw lets the test distinguish a blocked category from one that was never drawn.
    const expected=(e,day)=>M3205OldTownStage.requestType({...e,state:{...e.state,day}},a);
    let first=1;while(expected(e,first)!=='oral')first++;
    e.state.day=first;
    e.state.m36Experience={['p:'+a.id]:{accepted386:['hand']}};
    openShen();N2.save();
  });
  const host=page.locator('#m3205OldTownHost'),panel=page.locator('#m3205OldTownStage'),finish=panel.locator('[data-shen-finish]');
  const get=()=>page.evaluate(()=>{
    const e=GameEngine,id=N2.actor().id,row=e.state.n2.profiles['p:'+id];
    const stats=e.state.m36Experience?.['p:'+id]?.details386;
    return {day:e.state.day,open:M3205OldTownStage.unlocked(),unlockDay:row?.oldTownStageDay3205,
      energy:N2.getEnergy(id),health:M3174ProfileHealth.read(e,id),wallet:N2.balance(id,'personal'),oral:Number(stats?.acts?.oral||0),
      shen: Boolean(e.state.m36Experience?.['p:npc_shen_antique'])};
  });
  assert.match(await host.innerText(),/解锁/);
  await host.click();assert.match(await panel.locator('[data-shen-type]').innerText(),/口交/);
  assert.match(await panel.innerText(),/未开启此项/);assert.equal(await finish.count(),0);
  await panel.locator('[data-shen-back]').click();
  await page.evaluate(()=>{GameEngine.state.m36Experience['p:old-town-a'].accepted386=['oral'];openShen();});
  const before=await get();await host.click();
  assert.match(await panel.locator('[data-shen-type]').innerText(),/口交/);
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await panel.locator('[data-shen-agree]').check();assert(await finish.isDisabled());
  await panel.locator('[data-shen-back]').click();assert.deepEqual(await get(),before);
  await host.click();assert.equal(await panel.locator('input:checked').count(),0);
  await panel.locator('[data-actor-agree]').check();await panel.locator('[data-shen-agree]').check();
  await page.evaluate(()=>{window.shenSave=N2.save;N2.save=()=>false;});
  await finish.click();assert.match(await panel.locator('[data-shen-result]').innerText(),/存档未写入/);assert.deepEqual(await get(),before);
  await page.evaluate(()=>{N2.save=window.shenSave;});
  await finish.click();assert.equal(await host.innerText(),'古城故事汇');
  const receipt=page.locator('#m3186Settlement');
  await receipt.waitFor({state:'visible'});
  assert(await receipt.evaluate(el=>el.matches(':modal')));
  assert.match(await receipt.innerText(),/古城故事汇 · 互动结算[\s\S]*消耗[\s\S]*精力[\s\S]*个人健康度[\s\S]*个人整洁度/);
  await receipt.getByRole('button',{name:'关闭'}).click();
  const unlocked=await get();assert(unlocked.open);assert.equal(unlocked.oral,1);assert(unlocked.energy<before.energy);
  assert.equal(unlocked.wallet,before.wallet);assert(!unlocked.shen);
  for(let i=0;i<2;i++){await host.click();assert.match(await panel.innerText(),/今日已开放/);await panel.locator('[data-shen-back]').click();}
  assert.deepEqual(await get(),unlocked);
  assert.deepEqual(await page.evaluate(()=>{
   N2.select(GameUI,'old-town-b');const other=M3205OldTownStage.unlocked();
   N2.select(GameUI,'old-town-a'); openShen(); const again=M3205OldTownStage.unlocked();
   return [other,again];
  }),[false,true]);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{GameEngine.state.currentScene='old_town_lane';N2Gossip.open(GameUI,'npc_shen_antique');});
  assert.equal(await host.innerText(),'古城故事汇');
  await page.evaluate(()=>{GameEngine.state.day++;N2Gossip.open(GameUI,'npc_shen_antique');});
  assert.match(await host.innerText(),/解锁/);assert.equal((await get()).oral,1);
  await page.evaluate(()=>{
   const e=GameEngine,a=N2.actor();while(M3205OldTownStage.requestType(e,a)!=='oral')e.state.day++;
   N2Gossip.open(GameUI,'npc_shen_antique');
  });
  await host.click();
  await panel.locator('[data-shen-agree]').check();await panel.locator('[data-actor-agree]').check();
  await page.evaluate(()=>GameEngine.state.day++);
  await finish.click();assert.match(await panel.locator('[data-shen-result]').innerText(),/过期/);
  assert.equal((await get()).oral,1);
  const totals=()=>page.evaluate(()=>{
    const e=GameEngine,id=N2.actor().id,s=e.state.m36Experience['p:'+id];
    const bands=M386ExperienceDetails.ageDistribution(e,id).rows;
    return {people:Number(M386ExperienceDetails.peopleCount(e,id)),times:Number(s.actual335),
      shen:Number(bands.find(b=>b.label==='65 岁及以上').count),scrub:Number(bands.find(b=>b.label==='55–64 岁').count)};
  });
  assert.deepEqual(await totals(),{people:1,times:1,shen:1,scrub:0});
  await page.evaluate(()=>{
    const a=N2.actor(),p=N2.profile(a.id);p.personalBalance=500;
    p.health174.cleanliness.parts.hands=25;
    N2Street.openShop(GameUI,'bathhouse');
  });
  await page.locator('[data-n2-street=bath-master]').click();
  const scrub=page.locator('#m3183BathScrub');
  await scrub.locator('[value=hands]').check();
  await page.evaluate(()=>{window.oldRandom=Math.random;Math.random=()=>0;});
  await scrub.getByRole('button',{name:'付费清洁'}).click();
  await page.evaluate(()=>{Math.random=window.oldRandom;});
  const request=page.locator('#m3202ScrubRequest:modal');
  await request.getByRole('button',{name:'同意并继续'}).click();
  await page.locator('#m3202ScrubReceipt:modal').getByRole('button',{name:'完成'}).click();
  assert.deepEqual(await totals(),{people:2,times:2,shen:1,scrub:1});
  await page.evaluate(()=>{
    const e=GameEngine,a=N2.actor();while(M3205OldTownStage.requestType(e,a)!=='oral')e.state.day++;
    e.state.currentScene='old_town_lane';N2Gossip.open(GameUI,'npc_shen_antique');
  });
  await host.click();
  await panel.locator('[data-shen-agree]').check();await panel.locator('[data-actor-agree]').check();
  await finish.click();
  assert.deepEqual(await totals(),{people:2,times:3,shen:1,scrub:1});
  assert.deepEqual(errs,[]);await page.close();
  console.log('PASS Shen old-town entry: two confirmations, rollback, same-day access, per-role and expiration',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
