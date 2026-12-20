'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(10000);page.on('pageerror',err=>errors.push(err.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9316',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
     const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
     const staff=Array.from({length:6},(_,i)=>({...e.generateRandomCharacter('park',{gender:i%2?'F':'M',forceRandom:true,youngAdult:true}),
       name:'参赛人'+i,age:30,status:'single',privateCompanionIntimacyPreference:true,n2HotelPreference:true,countyHouseholdPressure:false,isUnmarriedPregnant:false}));
     e.state.members=staff;e.state.friends=[];e.state.dating=[];e.state.marriages=[];
     N2.select(GameUI,staff[0].id);for(const person of staff.slice(1))N2.gainRapport(person.id,30);
     N2.profile(staff[0].id).personalBalance=1700;N2.save();
     return staff.map(p=>p.id);
   });
   const button=id=>page.locator('[data-n2-street='+id+']');
   const read=()=>page.evaluate(ids=>({
     balance:ids.map(id=>N2.balance(id,'personal')),office:GameEngine.state.money,
     stats:ids.map(id=>M3Experience.contestStats(GameEngine,id)),
     xp:ids.map(id=>Number(M3Experience.count(GameEngine,id))),
     total:ids.map(id=>Number(M3Experience.summary(GameEngine,id).total)),
     hotels:ids.map(id=>N2.profile(id).hotelCount),preg:ids.map(id=>Boolean(N2.lookup(id).isUnmarriedPregnant))
   }),ids);
   const open=()=>page.evaluate(()=>N2Street.openShop(GameUI,'hotel'));
   const before=await read();
   await open();await button('contest').click();
   assert.match(await page.locator('#n2StreetPanel').innerText(),/第 1 位 · 主角：\s*参赛人0/);
   assert.equal(await page.locator('select[id^=m38ContestGuest]').count(),4);
   await button('contestReview').click();assert.match(await page.locator('#n2StreetPanel').innerText(),/模式：单独参加/);
   assert.equal(await page.locator('[data-m38-agree]').count(),1);
   assert(await button('contestPay').isDisabled());
   await button('contestEdit').click();assert.deepEqual(await read(),before);
   await page.locator('#m38ContestGuest0').selectOption(ids[1]);
   await page.locator('#m38ContestGuest1').selectOption(ids[1]);
   await button('contestReview').click();assert.match(await page.locator('#n2StreetFeedback').innerText(),/不同/);
   for(let i=0;i<4;i++)await page.locator('#m38ContestGuest'+i).selectOption(ids[i+1]);
   await button('contestReview').click();
   assert.equal(await page.locator('[data-m38-agree]').count(),5);
   for(let i=0;i<4;i++)await page.locator('[data-m38-agree="'+i+'"]').check();
   assert(await button('contestPay').isDisabled());
   assert.deepEqual(await read(),before);
   await button('contestEdit').click();await button('contestReview').click();
   assert.equal(await page.locator('[data-m38-agree]:checked').count(),0);
   for(let i=0;i<5;i++)await page.locator('[data-m38-agree="'+i+'"]').check();
   // A live refusal after opening the confirmation must also block the transaction.
   await page.evaluate(id=>{N2.lookup(id).n2HotelPreference=false;},ids[4]);
   await button('contestPay').click();
   assert.match(await page.locator('#n2StreetFeedback').innerText(),/暂不可参加/);
   assert.deepEqual(await read(),before);
   // Replacing the invalid guest requires fresh confirmations.
   await page.locator('#m38ContestGuest3').selectOption(ids[5]);await button('contestReview').click();
   for(let i=0;i<5;i++)await page.locator('[data-m38-agree="'+i+'"]').check();
   const draw=(value)=>page.evaluate(value=>{const original=Math.random;Math.random=()=>{Math.random=original;return value;};},value);
   await draw(.41);await button('contestPay').click();
   assert.match(await page.locator('#n2StreetPanel').innerText(),/每位总次数 \+42、百人大赛场次 \+1/);
   const after=await read(), group=[42,42,42,42,0,42];
   assert.deepEqual(after,{...before,balance:[1200,...before.balance.slice(1)],xp:group,total:group,
     stats:group.map(v=>({contests:v?1:0,play:v}))});
   await page.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await read(),after);
   await page.evaluate(()=>N2.openOwnProfile(GameUI));
   await page.locator('#profilePersonalDetails > summary').click();
   assert.match(await page.locator('[data-profile-activity-group=yihongyuan]').innerText(),/百人大赛次数\s*1 次[\s\S]*爱玩次数\s*42 次/);
   // An actor with no known people must still be able to sign up alone.
   await page.evaluate(([owner,id])=>{
     for(const p of N2.people())if(p.id!==id)delete GameEngine.state.n2.rapport[JSON.stringify([p.id,id].sort())];
     N2.select(GameUI,id);N2.profile(id).personalBalance=1100;
     N2Street.openShop(GameUI,'hotel');
   },[ids[0],ids[5]]);
   await button('contest').click();
   assert.match(await page.locator('#n2StreetPanel').innerText(),/仍可单独参加/);
   await button('contestReview').click();
   assert.equal(await page.locator('[data-m38-agree]').count(),1);
   await page.locator('[data-m38-agree="0"]').check();await draw(.9999);await button('contestPay').click();
   assert.match(await page.locator('#n2StreetPanel').innerText(),/参赛人5：每位总次数 \+100/);
   const solo=await read();
   assert.deepEqual(solo.xp,[42,42,42,42,0,142]);
   assert.deepEqual(solo.total,solo.xp);
   assert.deepEqual(solo.stats[5],{contests:2,play:142});
   assert.equal(solo.balance[5],600);assert.deepEqual(solo.hotels,before.hotels);
   await page.evaluate(([a,b])=>{N2.select(GameUI,a);N2.profile(a).personalBalance=499;N2Street.openShop(GameUI,'hotel');},ids);
   await button('contest').click();await page.locator('#m38ContestGuest0').selectOption(ids[1]);
   await button('contestReview').click();
   await page.locator('[data-m38-agree="0"]').check();await page.locator('[data-m38-agree="1"]').check();
   assert(await button('contestPay').isDisabled());assert.match(await page.locator('#m38ContestNotice').innerText(),/余额不足/);
   assert(await page.locator('#n2StreetPanel').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   assert.equal(await page.evaluate(()=>M3Experience.recordContest(GameEngine,N2.actor(),[N2.actor()],()=>0)),1);
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS',width,height,'solo and max 5, consent, stale refusal, price, counts, save, no room/pregnancy side effects');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
