'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9508/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const person=(id,gender,age=30)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),
    id,name:'小馆测试 '+id,gender,age,status:'single',orientation:'hetero',dead:false,deceased:false,arrested:false,
    countyHouseholdPressure:false,privateDailyIntimacyPreference:true,privateCompanionIntimacyPreference:true,n2HotelPreference:true});
   const actor=person('cafe-player','F'),people=Array.from({length:6},(_,i)=>person('cafe-'+i,'M'));
   e.state.members=[actor,...people,person('cafe-minor','M',17),person('cafe-same','F')];
   e.state.marriages=[];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,actor.id);
   Object.assign(N2.profile(actor.id),{personalBalance:300,energy:100,flirt:88,appeal:80,health174:{
    overall:70,parts:{head:0,pelvis:72,mouth:78,chest:76,upper:90,anus:67,hips:66,feet:75,hands:82,belly:81},
    cleanliness:{overall:85,parts:{mouth:70,pelvis:72,head:88,anus:82,hips:83}},conditions:{untouched:true}}});
   N2.save();N2Street.openShop(GameUI,'bathhouse');
  });
  await page.locator('[data-n2-street=bath-cafe]').click();
  const cafe=page.locator('#m3188Cafe');
  assert.equal(await cafe.locator('[data-cafe-care]').count(),6);
  assert.match(await cafe.locator('[data-cafe-care="ice"]').locator('..').innerText(),/口部健康度 78→88/);
  const state=()=>page.evaluate(()=>{
   const a=N2.actor(),h=M3174ProfileHealth.read(GameEngine,a.id),get=k=>h.parts.find(p=>p.id===k);
   const row=GameEngine.state.m36Experience?.['p:'+a.id];
   return {balance:N2.balance(a.id,'personal'),overall:h.overall,hp:[get('head').value,get('mouth').value,get('pelvis').value],
     clean:[get('mouth').cleanliness,get('pelvis').cleanliness,get('head').cleanliness],
     members:GameEngine.state.members.map(p=>p.id),experiences:Number(row?.details386?.sources?.bath_cafe||0)};
  });
  const before=await state();
  await page.evaluate(()=>{window.cafeSave=N2.save;N2.save=()=>false;});
  await cafe.locator('[data-cafe-care=ice]').click();
  assert.match(await cafe.innerText(),/未写入/);
  assert.deepEqual(await state(),before);
  await page.evaluate(()=>{N2.save=window.cafeSave;});
  await cafe.locator('[data-cafe-care=ice]').click();
  let after=await state();
  assert.equal(after.balance,250);assert.deepEqual(after.hp,[0,88,82]);assert.deepEqual(after.clean,[70,72,88]);
  await cafe.locator('[data-cafe-care=milk]').click();
  after=await state();
  assert.equal(after.balance,50);assert.equal(after.overall,75);assert.deepEqual(after.hp,[0,93,87]);
  assert.deepEqual(after.clean,[70,72,88]);
  assert(await cafe.locator('[data-cafe-care=massage]').isDisabled());
  await cafe.locator('[data-cafe-mode=show]').click();
  assert(await page.locator('#m3188CafeDraft').evaluate(el=>el.matches(':modal')));
  await page.keyboard.press('Escape');
  assert(await page.locator('#m3188CafeDraft').isHidden());
  assert.deepEqual(await state(),after);
  await cafe.locator('[data-cafe-mode=show]').click();
  const guests=cafe.locator('[data-cafe-person]');
  const n=await guests.count();assert(n>=1&&n<=5);
  assert.doesNotMatch(await cafe.innerText(),/cafe-minor|cafe-same/);
  const guest=guests.first();
  assert(await guest.locator('img,svg').count()>0);
  await guest.locator('[data-cafe-profile]').click();
  assert(await guest.locator('[id^=m3188Guest]').isVisible());
  await guest.locator('[data-cafe-choice][value=hand]').check();
  await guest.locator('[data-cafe-choice][value=foot]').check();
  assert.match(await cafe.locator('#m3188CafeQuote').innerText(),/收入 ¥60/);
  const finish=cafe.locator('#m3188CafeFinish');
  assert(await finish.isDisabled());
  await guest.locator('[data-cafe-consent]').check();
  await cafe.locator('#m3188CafeSelf').check();
  await page.evaluate(()=>{N2.save=()=>false;});
  await finish.click();
  assert.match(await cafe.locator('#m3188CafeError').innerText(),/未写入/);
  assert.equal((await state()).balance,50);assert.equal((await state()).experiences,0);
  await page.evaluate(()=>{N2.save=window.cafeSave;});
  await finish.click();
  assert.match(await cafe.innerText(),/到账 ¥60/);
  after=await state();assert.equal(after.balance,110);assert.equal(after.experiences,2);
  assert.match(await page.locator('#m3186Settlement').innerText(),/个人钱包[\s\S]*\+¥60/);
  const receipt=page.locator('#m3186Settlement:modal');
  await receipt.getByRole('button',{name:'关闭'}).click();
  await cafe.locator('[data-cafe-mode=massage]').click();
  assert(await page.locator('#m3188CafeDraft').evaluate(el=>el.matches(':modal')));
  assert((await guests.count())>=3&&(await guests.count())<=5);
  assert.equal(await guests.locator('[data-cafe-choice]').count(),0);
  assert.equal(await guests.locator('[data-cafe-random]').count(),await guests.count());
  const randomTotal=await guests.locator('[data-cafe-random]').evaluateAll(nodes=>nodes.flatMap(node=>[...node.textContent.matchAll(/× (\d+)/g)]).reduce((sum,m)=>sum+Number(m[1]),0));
  for(const box of await guests.locator('[data-cafe-consent]').all())await box.check();
  await cafe.locator('#m3188CafeSelf').check();
  assert(await finish.isEnabled());
  await finish.click();
  assert.match(await cafe.innerText(),/不扣钱包/);
  assert(await receipt.isVisible());
  const done=await state();assert.equal(done.balance,110);assert.equal(done.experiences,2+randomTotal);
  assert.deepEqual(done.members,before.members);
  assert(await cafe.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  assert.deepEqual(errors,[]);
  await page.close();console.log('PASS upstairs care, paid interaction, random locked plan, rollback and viewport',width,height);
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
