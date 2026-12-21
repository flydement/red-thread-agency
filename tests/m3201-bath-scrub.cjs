'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[390,844],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const a={...e.generateRandomCharacter('park',{forceRandom:true,gender:'F',youngAdult:true}),id:'m3201-test',name:'测试角色',age:30,status:'single',orientation:'hetero',privateDailyIntimacyPreference:true,privateCompanionIntimacyPreference:true,n2HotelPreference:true,countyHouseholdPressure:false};
   Object.assign(e.state,{members:[a],marriages:[],dating:[],friends:[]});
   N2.select(GameUI,a.id);const p=N2.profile(a.id);
   p.personalBalance=500;N2.setEnergy(a.id,80);p.health174={overall:85,cleanliness:{overall:40,parts:{mouth:52,feet:68,hands:25,chest:70,head:30,pelvis:30,anus:30}}};
   N2.save();window.scrubSave=N2.save;
   window.scrubCalls=[];
   window.confirm=message=>(scrubCalls.push(message),window.scrubAnswer);
   window.scrubRoll=(values,answer)=>{window.scrubAnswer=answer;let i=0;Math.random=()=>values[i++]??.99;};
   N2Street.openShop(GameUI,'bathhouse');
  });
  const scrub=page.locator('#m3183BathScrub'),pay=scrub.getByRole('button',{name:'付费清洁'});
  await page.locator('[data-n2-street=bath-master]').click();
  const get=()=>page.evaluate(()=>{
   const e=GameEngine,a=N2.actor(),h=M3174ProfileHealth.read(e,a.id);
   const row=e.state.m36Experience?.['p:'+a.id]?.details386;
   return {wallet:N2.balance(a.id,'personal'),energy:N2.getEnergy(a.id),overall:h.overall,clean:h.overallCleanliness,
      mouth:h.parts.find(p=>p.id==='mouth').cleanliness,hands:h.parts.find(p=>p.id==='hands').cleanliness,
      head:h.parts.find(p=>p.id==='head').cleanliness,acts:Number(row?.acts?.oral||0),worker:Object.hasOwn(e.state.m36Experience||{},'p:bath-attendant-m3186')};
  });
  await scrub.locator('[value=head]').check();
  await page.evaluate(()=>scrubRoll([0],false));await pay.click();
  assert.equal(await page.evaluate(()=>scrubCalls.length),0);
  assert.equal((await get()).head,100);
  await scrub.locator('[value=hands]').check();
  const before=await get();
  await page.evaluate(()=>scrubRoll([.34999,0],false));await pay.click();
  assert.match(await scrub.locator('[role=status]').textContent(),/已拒绝/);
  assert.deepEqual(await get(),before);
  assert.match(await page.evaluate(()=>scrubCalls.at(-1)),/口/);
  await page.evaluate(()=>{N2.save=()=>false;scrubRoll([.34999,0],true);});
  await pay.click();
  assert.match(await scrub.locator('[role=status]').textContent(),/存档未写入/);
  assert.deepEqual(await get(),before);
  await page.evaluate(()=>{N2.save=scrubSave;scrubRoll([.34999,0],true);});
  await pay.click();
  const after=await get();
  assert.equal(after.acts,1);assert.equal(after.mouth,before.mouth);
  assert.equal(after.clean,before.clean);assert.equal(after.hands,100);
  assert.equal(after.wallet,before.wallet-30);assert(after.overall<before.overall&&after.energy<before.energy);
  assert.equal(after.worker,false);
  await scrub.locator('[value=feet]').check();
  const calls=await page.evaluate(()=>scrubCalls.length);
  await page.evaluate(()=>scrubRoll([.35],false));await pay.click();
  assert.equal(await page.evaluate(()=>scrubCalls.length),calls);
  assert.equal((await get()).acts,1);
  await scrub.locator('[value=pelvis]').check();
  await scrub.locator('[value=chest]').check();
  const highBefore=await get();
  await page.evaluate(()=>scrubRoll([.79999,.75],false));await pay.click();
  assert.match(await page.evaluate(()=>scrubCalls.at(-1)),/胸/);
  assert.deepEqual(await get(),highBefore);
  const highCalls=await page.evaluate(()=>scrubCalls.length);
  await page.evaluate(()=>scrubRoll([.80],false));await pay.click();
  assert.equal(await page.evaluate(()=>scrubCalls.length),highCalls);
  assert.equal((await get()).wallet,highBefore.wallet-60);
  await scrub.locator('[value=anus]').check();
  await page.evaluate(()=>scrubRoll([.55,.26],false));await pay.click();
  assert.match(await page.evaluate(()=>scrubCalls.at(-1)),/足/);
  assert.equal((await get()).acts,1);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS scrub: fixed pool, no cleanliness cost, threshold, refusal, rollback and one record',width,height);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
