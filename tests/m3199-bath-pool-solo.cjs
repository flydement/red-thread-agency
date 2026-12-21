'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),
     id,name,age:30,gender,status:'single',orientation:'hetero',privateDailyIntimacyPreference:true,
     n2TalkPreference:true,countyHouseholdPressure:false});
    const a=make('solo-a','池边甲','F'),peer=make('solo-p','聊过的池客','M'),other=make('solo-o','其它客人','M');
    peer.age=45;
    Object.assign(e.state,{members:[a,peer,other],friends:[],marriages:[],dating:[]});
    N2.select(GameUI,a.id);N2.recognize(peer);
    for(const r of e.state.members){N2.profile(r.id).personalBalance=10000;N2.setEnergy(r.id,90);}
    window.__soloRandom=Math.random;Math.random=()=>0;N2.save();N2Street.openShop(GameUI,'bathhouse');
   });
   const btn=k=>page.locator('[data-n2-street="'+k+'"]'),draft=page.locator('#m3188CafeDraft'),
     guest=page.locator('#m3186BathGuest'),finish=page.locator('#m3188CafeFinish');
   await btn('bath-pool').click();await page.locator('[data-m3181-guest="solo-p"] button').click();
   assert.equal(await btn('bath-solo').count(),0);
   await btn('bath-topic-daily').click();
   assert.equal(await btn('bath-solo').count(),1);
   const state=()=>page.evaluate(()=>({
    balances:['solo-a','solo-p','solo-o'].map(id=>N2.balance(id,'personal')),
    energy:['solo-a','solo-p','solo-o'].map(id=>N2.getEnergy(id)),
    acts:['solo-a','solo-p','solo-o'].map(id=>Number(GameEngine.state.m36Experience?.['p:'+id]?.details386?.acts?.hand||0))
   }));
   const before=await state();
   await btn('bath-solo').click();
   assert.match(await page.locator('#m3188CafeTitle').innerText(),/大汤池子一对一/);
   assert.match(await draft.innerText(),/聊过的池客/);assert.equal(await draft.locator('[data-cafe-person]').count(),1);
   assert(await finish.isDisabled());assert.equal(await draft.locator('input:checked').count(),0);
   assert(await draft.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await draft.locator('[data-cafe-choice][value="hand"]').check();await page.locator('#m3188CafeSelf').check();
   assert(await finish.isDisabled());
   await page.locator('#m3188CafeCancel').click();
   assert(await guest.isVisible());assert.deepEqual(await state(),before);
   await btn('bath-solo').click();await draft.locator('[data-cafe-choice][value="hand"]').check();
   await draft.locator('[data-cafe-consent]').check();await page.locator('#m3188CafeSelf').check();
   assert(await finish.isEnabled());
   await page.evaluate(()=>{window.__soloSave=N2.save;N2.save=()=>false;});
   await finish.click();assert.match(await page.locator('#m3188CafeError').innerText(),/未写入/);
   assert.deepEqual(await state(),before);
   await page.evaluate(()=>{N2.save=window.__soloSave;Math.random=window.__soloRandom;});
   await finish.click();
   assert(await guest.isVisible());assert.match(await guest.innerText(),/聊过的池客/);
   const final=await state();assert.deepEqual(final.balances,[10030,10000,10000]);
   assert.deepEqual(final.acts,[1,1,0]);assert.equal(final.energy[2],before.energy[2]);
   assert(final.energy[0]<before.energy[0]&&final.energy[1]<before.energy[1]);
   // The original pool list, including the same guest, remains available.
   await btn('back').click();assert.equal(await page.locator('[data-m3181-guest="solo-p"]').count(),1);
   await page.evaluate(()=>{
    const e=GameEngine; e.state.members=e.state.members.filter(p=>p.id==='solo-a');
    window.__soloAfterRandom=Math.random;Math.random=()=>0;
    N2Street.openShop(GameUI,'bathhouse');
   });
   await btn('bath-pool').click();await page.locator('[data-m3181-guest^="bath-visitor-"] button').first().click();
   await btn('bath-topic-daily').click();assert.match(await guest.innerText(),/临时池客.*只支持聊天/);
   assert.equal(await btn('bath-solo').count(),0);
   await page.evaluate(()=>{Math.random=window.__soloAfterRandom;});
   assert.deepEqual(errors,[]);await page.close();console.log('PASS direct pool one-on-one stays with current guest, cancel/save/consent',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
