'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,gender,age)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),
     id,name:'池客 '+id,age,gender,status:'single',orientation:'hetero',privateDailyIntimacyPreference:true,
     n2TalkPreference:true,countyHouseholdPressure:false});
    const a=make('pool-self','F',30);
    const mates=['A','B','C'].map(id=>make(id,'M',50));
    Object.assign(e.state,{members:[a,...mates,make('extra','M',30)],friends:[],marriages:[],dating:[]});
    N2.select(GameUI,a.id);
    for(const r of [a,...mates]){N2.profile(r.id).personalBalance=10000;N2.setEnergy(r.id,90);}
    N2.save();
    N2Street.openShop(GameUI,'bathhouse');
   });
   const btn=k=>page.locator('[data-n2-street="'+k+'"]'), draft=page.locator('#m3188CafeDraft');
   await page.evaluate(()=>{const random=Math.random;Math.random=()=>{Math.random=random;return .24;};});
   await btn('bath-pool').click();
   const guest=id=>page.locator('[data-m3181-guest="'+id+'"] button');
   const chat=async id=>{await guest(id).click();await btn('bath-topic-daily').click();};
   await chat('A');assert.equal(await btn('bath-duo').count(),0);
   await btn('bath-topic-daily').click();assert.equal(await btn('bath-duo').count(),0);
   await btn('back').click();await chat('B');assert(await btn('bath-duo').isVisible());
   await btn('back').click();await chat('C');await btn('bath-duo').click();
   assert.match(await draft.innerText(),/池客 C[\s\S]*池客 B/);assert.doesNotMatch(await draft.innerText(),/池客 A/);
   const finish=page.locator('#m3188CafeFinish'),state=()=>page.evaluate(()=>{
    const e=GameEngine,a=N2.actor(),lid=id=>e.state.m36Experience?.['p:'+id];
    return {wallet:N2.balance(a.id,'personal'),overall:M3174ProfileHealth.read(e,a.id).overall,
      acts:['pool-self','A','B','C'].map(id=>Number(lid(id)?.actual335||0))};
   });
   const before=await state();
   const rows=draft.locator('[data-cafe-person]');
   await rows.nth(0).locator('[data-cafe-choice][value=hand]').check();
   await rows.nth(0).locator('[data-cafe-consent]').check();
   await page.locator('#m3188CafeSelf').check();assert(await finish.isDisabled());
   await rows.nth(1).locator('[data-cafe-choice][value=hand]').check();
   await rows.nth(1).locator('[data-cafe-consent]').check();
   await page.locator('#m3188CafeSelf').check();assert(await finish.isEnabled());
   await page.evaluate(()=>{window.priorSave=N2.save;N2.save=()=>false;});
   await finish.click();assert.deepEqual(await state(),before);
   await page.evaluate(()=>{N2.save=window.priorSave;});
   await finish.click();
   const done=await state();
   assert.deepEqual(done.acts,[2,0,1,1]);assert.equal(done.wallet,before.wallet+60);assert(done.overall<before.overall);
   await btn('back').click();await btn('bath-refresh').click();
   await page.locator('[data-bath-guest]').first().click();await btn('bath-topic-daily').click();
   assert.equal(await btn('bath-duo').count(),0);
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS latest two distinct pool guests, exclusion, confirmation, rollback and refresh',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
