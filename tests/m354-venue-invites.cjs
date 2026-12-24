'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const seed=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const person=(name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),name,gender,orientation:'hetero',age:29,status:'single',countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,privateDailyIntimacyPreference:true,privateCompanionIntimacyPreference:true});
   const a=person('测试角色甲','M'),b=person('测试同伴乙','F');e.state.members=[a,b];e.state.day=37;e.state.period=0;
   N2.select(GameUI,a.id);N2.gainRapport(b.id,62,{affection:false});N2.setEnergy(a.id,95);N2.setEnergy(b.id,95);N2.save();
   const all=Object.keys(GAME_CONFIG.SCENES);
   return {a:a.id,b:b.id,all,balance:N2.balance(a.id,'personal'),formal:localStorage.getItem('red_thread_agency_a5_save_v1')};
  });
  const l=s=>page.locator(s);
  const host=scene=>page.evaluate(sc=>{N2Town.travel(sc);GameUI.renderAll();let h=N2Town.host();GameUI.handleWorldEntityClick({id:h.id,char:h});},scene);
  const read=()=>page.evaluate(({a,b})=>({history:[a,b].map(id=>[M3Experience.summary(GameEngine,id).total.toString(),M3Experience.count(GameEngine,id).toString()]),days:[a,b].map(id=>N2.profile(id).venueInvites354||null),wallet:N2.balance(a,'personal'),street:M3StreetPlay.counts(a).teahouse.duo,actor:N2.actor().id}),seed);
  const open=()=>l('#m354VenueOpen').click();
  const black=await page.evaluate(seed=>{const real=Object.keys(M3VenueInvites.venues);const labels=real.flatMap(sc=>M3VenueInvites.venues[sc].slice(1).map(p=>p[0]));return [seed.all.filter(x=>!real.includes(x)),new Set(labels).size];},seed);
  assert.deepEqual(black,[[],44]);
  for(const sc of width===320?seed.all:['shop','teahouse','nightmarket']){
   await host(sc);if(sc==='nightmarket')assert.equal(await l('#m332NightOpen').count(),1);
   await open();assert.equal(await l('#m354Guest option').count(),2);
   assert.equal(await l('#m354Venue').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await l('[data-m354-back]').click();assert(await l('#m354VenueOpen').evaluate(e=>document.activeElement===e));
   await l('#n2GossipClose').click();
  }
  await host('teahouse');await open();await l('#m354Guest').selectOption(seed.b);
  const choice=(person,ix)=>l('[name="side'+person+'"][value="'+ix+'"]').check();
  const choose=()=>l('#m354Pick button[type=submit]').click();
  await choice(0,0);await choice(1,1);await choose();assert.match(await l('.m348-feedback').innerText(),/没有共同/);
  assert.deepEqual((await read()).history,[['0','0'],['0','0']]);
  await choice(0,0);await choice(1,0);await choose();assert.match(await l('.m348-feedback').innerText(),/第 37 天下午见/);
  assert.equal(await l('[data-m354-action=arrive]').count(),0);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{GameEngine.state.period=1;N2.save();});
  await host('teahouse');await open();
  const confirm=async kind=>{const f=l('[data-m354-action='+kind+']');assert(await f.locator('button[type=submit]').isDisabled());for(const inp of await f.locator('input[name=consent]').all())await inp.check();await f.locator('button[type=submit]').click();};
  await confirm('arrive');
  const arrived=await read();assert.deepEqual(arrived.days,[{dates:1},{dates:1}]);assert.deepEqual(arrived.history,[['0','0'],['0','0']]);assert.equal(arrived.wallet,seed.balance);
  const pf=l('[data-m354-action=private]');assert.equal(await pf.locator('input:checked').count(),0);
  await page.evaluate(id=>{N2.lookup(id).privateDailyIntimacyPreference=false;},seed.b);
  await confirm('private');assert.match(await l('.m348-feedback').innerText(),/候选范围|不能进行/);
  assert.deepEqual(await read(),arrived);
  await page.evaluate(id=>{N2.lookup(id).privateDailyIntimacyPreference=true;},seed.b);
  await confirm('private');
  const completed=await read();assert.deepEqual(completed.history,[['1','1'],['1','1']]);assert.deepEqual(completed.days,[{dates:1,private:1},{dates:1,private:1}]);
  assert.equal(completed.wallet,seed.balance-80);assert.equal(completed.street,1);assert.equal(completed.actor,seed.a);
  await page.reload({waitUntil:'domcontentloaded'});await host('teahouse');await open();
  assert.match(await l('[data-m354-row]').innerText(),/已完成亲密/);assert.equal(await l('[data-m354-action]').count(),0);assert.deepEqual(await read(),completed);
  await l('#m354Guest').selectOption(seed.b);await choice(0,0);await choice(1,0);await choose();
  assert.match(await l('.m348-feedback').innerText(),/第 37 天下午见/);
  await confirm('arrive');await confirm('private');
  const twice=await read();
  assert.deepEqual(twice.history,[['2','2'],['2','2']]);
  assert.equal(twice.wallet,seed.balance-160);
  assert.equal(await l('[data-m354-action]').count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('red_thread_agency_a5_save_v1')),seed.formal);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'22 venue plans, no-match, persisted appointment, separate attendance/trust, explicit act, no double count');
  await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
