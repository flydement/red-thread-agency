'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[390,844],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);e.state.day=10;
    e.state.friends=[];e.state.dating=[];e.state.marriages=[];
    const mk=(name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),id:name,name,gender,
      age:30,status:'single',job:'教师',rareOccName:'',countyHouseholdPressure:false,n2HotelPreference:true,isUnmarriedPregnant:false});
    const a=mk('hotel-a','F'),b=mk('hotel-b','M');e.state.members=[a,b];
    N2.select(GameUI,a.id);N2.recognize(b);N2.profile(a.id).personalBalance=10000;
  });
  const btn=id=>p.locator('[data-n2-street="'+id+'"]'),energy=id=>p.evaluate(id=>N2.getEnergy(id),id);
  const reopen=async(value)=>{
    await p.evaluate(value=>{N2.setEnergy('hotel-a',value);N2Street.hotel(GameUI);},value);
    await p.locator('#n2HotelGuest').selectOption('hotel-b');await btn('continue').click();
    await p.locator('#n2HotelActorAgree').check();await p.locator('#n2HotelGuestAgree_0').check();
  };
  const warning=p.locator('#n2HotelEnergyWarning'),preview=p.locator('#n2HotelEnergyPreview');
  const read=()=>p.evaluate(()=>({money:N2.balance('hotel-a','personal'),count:N2.profile('hotel-a').hotelCount||0}));
  await reopen(1);
  assert.equal(await preview.innerText(),'10');assert.match(await warning.innerText(),/当前 1 点，本次需 10 点/);
  assert(await btn('checkin').isDisabled());assert.deepEqual(await read(),{money:10000,count:0});
  // Check again in the click handler if energy was changed after the UI last redrew.
  await reopen(10);assert(await btn('checkin').isEnabled());
  await p.evaluate(()=>N2.setEnergy('hotel-a',1));await btn('checkin').click();
  assert.deepEqual(await read(),{money:10000,count:0});
  assert(await btn('checkin').isDisabled());
  await reopen(10);
  await p.locator('#n2HotelBargain').selectOption('800');
  assert.match(await warning.innerText(),/本次需 15 点/);assert(await btn('checkin').isDisabled());
  await p.locator('#n2HotelBargain').selectOption('0');assert(await btn('checkin').isEnabled());
  const guest=await energy('hotel-b');
  await btn('checkin').click();
  assert.equal(await energy('hotel-a'),0);assert.equal(await energy('hotel-b'),guest);
  assert.deepEqual(await read(),{money:9880,count:1});
  // Existing 50% career/secret discount must apply to the quote and the debit.
  await p.evaluate(()=>N2.openUnspokenSecrets(GameUI));
  await p.locator('[data-secret-preset]').filter({hasText:'天选小姐之人'}).click();
  assert.equal(await p.evaluate(()=>N2.setCareer('失足妇女').ok),true);
  const discountedBefore=await read();
  await reopen(5);
  assert.equal(await preview.innerText(),'5');assert(await btn('checkin').isEnabled());
  await btn('checkin').click();
  assert.equal(await energy('hotel-a'),0);
  assert.deepEqual(await read(),{money:discountedBefore.money-60+2000,count:2});
  console.log('PASS hotel energy quote, stale-state guard, bargain and discount',width,height);
  await p.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
