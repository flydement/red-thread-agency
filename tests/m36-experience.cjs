'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9312',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    e.state.members=[];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    const make=(name,gender)=>({ ...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}), name, age:32, status:'single',
      job:'职工', rareOccName:'', countyHouseholdPressure:false, n2HotelPreference:true, privateCompanionIntimacyPreference:true });
    const a=make('启信人','F'), b=make('客居人','M');e.state.members=[a,b];e.state.day=10;
    N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=20000;N2.profile(b.id).personalBalance=20000;N2.save();
    return [a.id,b.id];
   });
   const [a,b]=ids;
   const levels=await page.evaluate(()=>{
    const xp=M3Experience,p={job:'职工'},worker={job:'失足妇女'};
    return {
     every:xp.levels.every(([at],i)=>xp.rank(at).level===i+1),
     bounds:[xp.rank(0).title,xp.rank(5000).title,xp.rank('1234567890123456789012345').count.toString()],
     fees:[99,100,150,4999,5000,5099,5100,5200].map(v=>Number(xp.amount(v,p))),
     worker:Number(xp.amount(5200,worker))
    };
   });
   assert.deepEqual(levels,{every:true,bounds:['新茶待焙','阴香皇茶','1234567890123456789012345'],
     fees:[0,1200,1300,2300,2500,2500,2550,2600],worker:5200});
   const own=()=>page.evaluate(()=>N2.openOwnProfile(GameUI));
   const inbox=()=>page.evaluate(()=>N2Life.open(GameUI,'inbox'));
   const read=()=>page.evaluate(ids=>({
     counts:ids.map(id=>Number(M3Experience.count(GameEngine,id))),
     balance:ids.map(id=>N2.balance(id,'personal')),
     agency:GameEngine.state.money,
     hotel:ids.map(id=>N2.profile(id).hotelCount)
   }),ids);
   const rank=()=>page.locator('#m36Experience summary').first();
   await own();assert.match(await rank().innerText(),/0 点.*新茶待焙/);
   await page.locator('#n2OwnGoSettings').click();
   assert.equal(await page.locator('#m36ReceiveHotel').isChecked(),false);
   await page.locator('#m36ReceiveHotel').check();
   await inbox();assert.equal(await page.locator('[data-m36-hotel-go]').count(),0);
   await page.evaluate(([a,b])=>{
    const e=GameEngine,pa=N2.lookup(a),pb=N2.lookup(b);
    e.state.m36Experience['p:'+a].count='4999';
    e.state.m36Experience['p:'+b]={count:'5199'};
    pb.job='失足妇女';N2.save();
    PrivateHistory.recordMany(e,[pa,pa,{id:'minor',age:17}],{count:false});
   },ids);
   await page.reload({waitUntil:'domcontentloaded'});
   await inbox();assert.match(await page.locator('.m36HotelMail').innerText(),/客居人（陌生人）/);
   assert(await page.locator('.m36HotelMail').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   const before=await read();
   await page.locator('[data-m36-hotel-go]').click();
   assert.match(await page.locator('#n2StreetTitle').innerText(),/确认入住（2 人）/);
   const submit=page.locator('[data-n2-street=checkin]');
   assert(await submit.isDisabled());
   await page.locator('#n2HotelActorAgree').check();assert(await submit.isDisabled());
   await page.locator('[data-n2-street=cancel]').click();assert.deepEqual(await read(),before);
   await page.locator('[data-m36-hotel-go]').click();
   await page.locator('#n2HotelActorAgree').check();await page.locator('#n2HotelGuestAgree_0').check();
   await submit.click();
   assert.match(await page.locator('#m36HotelExperience').innerText(),/启信人.*2,500.*客居人.*5,200/);
   assert.deepEqual(await read(),{counts:[5000,5200],balance:[before.balance[0]-120+2500,before.balance[1]+5200],
     agency:before.agency, hotel:[1,1]});
   await inbox();assert.equal(await page.locator('[data-m36-hotel-go]').count(),0);
   await page.reload({waitUntil:'domcontentloaded'});
   await inbox();assert.equal(await page.locator('[data-m36-hotel-go]').count(),0);
   await page.evaluate(()=>{GameEngine.state.day++;N2.save();});
   await inbox();await page.locator('[data-m36-hotel-decline]').click();assert.match(await page.locator('#n2LifeFeedback').innerText(),/已谢绝/);
   const prePawn=await read();
   await page.evaluate(()=>{N2.setEnergy(N2.actor().id,100);N2Street.openShop(GameUI,'pawn');});
   await page.locator('[data-n2-street=pawnLabor]').click();assert.deepEqual((await read()).counts,[5000,5200]);
   await page.locator('[data-n2-street=pawnBeauty]').click();
   assert.match(await page.locator('#n2StreetFeedback').innerText(),/经验酬金.*2,500/);
   const postPawn=await read();assert.deepEqual(postPawn.counts,[5001,5200]);assert.equal(postPawn.balance[0]-prePawn.balance[0],4000);
   await own();await page.locator('#n2OwnGoSettings').click();await page.locator('#m36ReceiveHotel').uncheck();
   await page.evaluate(()=>{GameEngine.state.day++;N2.save();});await inbox();
   assert.equal(await page.locator('[data-m36-hotel-go]').count(),0);
   await page.evaluate(id=>{N2.select(GameUI,id);N2Life.open(GameUI,'inbox');},b);
   assert.equal(await page.locator('[data-m36-hotel-go]').count(),0);
   await page.evaluate(([a,b])=>{
    const e=GameEngine;e.state.day++;e.state.period=0;
    for(let i=0;i<6;i++)e.state.members.push({...e.generateRandomCharacter('park',{gender:'M',forceRandom:true,youngAdult:true}),
      age:31,name:'新街坊'+i,status:'single',countyHouseholdPressure:false,n2HotelPreference:true,privateCompanionIntimacyPreference:true});
    N2.select(GameUI,a);M3Experience.setMail(true);
    e.state.m36Experience['p:'+b]={...e.state.m36Experience['p:'+b],mail:true};N2.save();
   },ids);
   const letters=page.locator('.m36HotelMail'),rejects=page.locator('[data-m36-hotel-decline]');
   const more=()=>page.evaluate(()=>M3Experience.offers().map(r=>[r.from,r.day,r.period]));
   const period=p=>page.evaluate(p=>{GameEngine.state.period=p;N2.save();},p);
   await inbox();assert.equal(await letters.count(),2);
   const initial=await more();assert.equal(new Set(initial.map(x=>x[0])).size,2);
   await rejects.first().click();assert.equal(await letters.count(),1);
   await page.reload({waitUntil:'domcontentloaded'});await inbox();assert.deepEqual(await more(),[initial[1]]);
   await page.evaluate(([a,b])=>{N2.select(GameUI,b);N2Life.open(GameUI,'inbox');},ids);
   assert.equal(await letters.count(),2);
   await page.evaluate(id=>{N2.select(GameUI,id);M3Experience.setMail(false);M3Experience.setMail(true);},a);
   await inbox();assert.equal(await letters.count(),1);await rejects.first().click();assert.equal(await letters.count(),0);
   await inbox();assert.equal(await letters.count(),0);
   await period(1);await inbox();assert.equal(await letters.count(),2);
   const afternoon=await more();assert(afternoon.every(r=>r[2]===1));
   await period(2);await inbox();assert.equal(await letters.count(),4);
   const evening=await more();assert.deepEqual(evening.slice(2),afternoon);
   assert.equal(await page.evaluate(id=>M3Experience.unread(id),a),4);
   await page.evaluate(()=>{GameEngine.state.day++;GameEngine.state.period=0;N2.save();});
   await inbox();assert.equal(await letters.count(),2);
   assert((await more()).every(r=>r[1]===initial[0][1]+1&&r[2]===0));
   assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height,'24 tiers, persisted opt-in, stranger consent, payouts, dedup, pawn');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
