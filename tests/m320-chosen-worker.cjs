'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.setDefaultTimeout(12000);p.on('pageerror',err=>errors.push(err.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9311',{waitUntil:'domcontentloaded'});
   const [a,b]=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);e.state.day=10;
    e.state.members=[];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    const make=(name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,gender,age:30,status:'single',
      job:'职工',rareOccName:'',countyHouseholdPressure:false,n2HotelPreference:true,privateCompanionIntimacyPreference:true,
      childPlanPreference:true,isUnmarriedPregnant:false});
    const [a,b]=[make('秘密职业','F'),make('另一成年同伴','M')];e.state.members=[a,b];N2.select(GameUI,a.id);N2.recognize(b);
    Object.assign(N2.profile(a.id),{personalBalance:20000,flirt:99,energy:100});N2.save();
    return [a.id,b.id];
   });
   const preset=p.locator('[data-secret-preset]').filter({hasText:'天选小姐之人'});
   const stats=()=>p.evaluate(id=>[N2.effectiveStat(id,'flirt'),N2.adultFee(id,500),N2.adultRevenue(id,1000),
     N2.energyCost(id,11,{bodyActivity:'intimacy'}).cost,N2.energyCost(id,11,{bodyActivity:'work'}).cost],a);
   await p.evaluate(()=>N2.openUnspokenSecrets(GameUI));await preset.click();
   assert.deepEqual(await stats(),[99,500,1000,11,11]);
   assert.equal(await p.evaluate(()=>N2.setCareer('失足妇女').ok),true);
   assert.deepEqual(await stats(),[199,250,2000,6,11]);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   assert.deepEqual(await stats(),[199,250,2000,6,11]);
   const btn=name=>p.locator('[data-n2-street='+name+']');
   const money=()=>p.evaluate(id=>N2.balance(id,'personal'),a);
   const energy=()=>p.evaluate(id=>N2.getEnergy(id),a);
   await p.evaluate(()=>N2Street.hotel(GameUI));
   const before=await money();
   await p.locator('#n2HotelGuest').selectOption(b);await btn('continue').click();
   assert.match(await p.locator('.n2-cost-summary').innerText(),/本次应付[\s\S]*¥60/);
   assert.equal(await p.locator('#n2HotelEnergyPreview').innerText(),'5');
   await p.locator('#n2HotelActorAgree').check();assert(await btn('checkin').isDisabled());
   await p.locator('#n2HotelGuestAgree_0').check();await btn('checkin').click();
   assert.equal(await money(),before-60+2000);assert.equal(await energy(),95);
   // A5 adult desk (9c0e354, js/a5AdultDesk.js:155): hotel check-in and the contest cannot share a day.
   await p.evaluate(()=>{GameEngine.state.day++;N2.save();});
   await p.evaluate(()=>N2Street.hotel(GameUI));await btn('contest').click();await btn('contestReview').click();
   assert.match(await p.locator('.n2-cost-summary').innerText(),/本次应付[\s\S]*¥250/);
   await p.locator('[data-m38-agree]').check();
   await p.evaluate(()=>{const original=Math.random;Math.random=()=>{Math.random=original;return .9999;};});
   await btn('contestPay').click();
   assert.equal(await money(),before-60+2000-250);
   const xp=await p.evaluate(id=>M3Experience.quote(N2.lookup(id)).toString(),a);assert.equal(xp,'4800');
   await p.evaluate(()=>N2Street.openShop(GameUI,'pawn'));
   const pawnMoney=await money();await btn('pawnBeauty').click();
   assert.equal(await money(),pawnMoney+2000+4800);assert.equal(await energy(),90);
   const risk=await p.evaluate(([a,b])=>{
    const A=N2.lookup(a),B=N2.lookup(b);
    N2.profile(a).sterile=false;N2.profile(a).contraceptionUntil=0;
    const failed=N2.hotelPregnancy(A,B,[a,b],()=>.011);
    const success=N2.hotelPregnancy(A,B,[a,b],()=>.009);
    return [failed.ok,success.ok,N2.ordinaryPregnancyRisk(A,.25),N2.ordinaryPregnancyRisk(B,.25)];
   },[a,b]);assert.deepEqual(risk,[false,true,.01,.25]);
   await p.evaluate(id=>{
    const A=N2.lookup(id);A.isUnmarriedPregnant=false;A.pregnancyDueDay=null;N2.profile(id).sterile=true;N2Street.openShop(GameUI,'pawn');
   },a);
   await btn('pawnFeast').click();assert.equal(await energy(),0);
   const after=await p.evaluate(id=>{
    N2.setEnergy(id,100);return N2.setCareer('自由职业').ok;
   },a);
   assert.equal(after,true);assert.deepEqual(await stats(),[99,500,1000,11,11]);
   assert.deepEqual(errors,[]);
   console.log('PASS M3.20 occupation gate/reload, price and revenue, uncapped flirt, rate, and fixed zero',width,height);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
