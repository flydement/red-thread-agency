'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   await page.route('https://fonts.googleapis.com/**',route=>route.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:9586/',{waitUntil:'domcontentloaded'});
   const roles=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const person=(id,name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),
     id,name,age:30,gender,status:'single',orientation:'hetero',privateDailyIntimacyPreference:true,
     privateCompanionIntimacyPreference:true,n2HotelPreference:true,n2TalkPreference:true,countyHouseholdPressure:false});
    const me=person('pool-me','池边主角','F'),other=person('pool-other','另一角色','F'),
     fallback=person('pool-fallback','普通首选','M'),contact=person('pool-contact','聊过的池友','M'),extra=person('pool-extra','普通后补','M');
    contact.age=45;
    e.state.members=[me,fallback,contact,extra,other];e.state.friends=[];e.state.marriages=[];e.state.dating=[];
    N2.select(GameUI,me.id);N2.recognize(contact);N2.save();
    const draw=()=>M3188BathCafe.begin('show',()=>0).draft.guests[0].p.id;
    window.__poolDraw=draw;
    const before=draw();
    window.__poolRandom=Math.random;Math.random=()=>0;
    N2Street.openShop(GameUI,'bathhouse');
    return {before,ids:e.state.members.map(p=>p.id)};
   });
   assert.equal(roles.before,'pool-fallback');
   const button=key=>page.locator('[data-n2-street='+key+']');
   await button('bath-pool').click();
   assert.equal(await page.locator('[data-m3181-guest="pool-contact"]').count(),1);
   assert.equal(await page.evaluate(()=>__poolDraw()),'pool-fallback','mere presence must not grant priority');
   await page.locator('[data-m3181-guest="pool-contact"] button').click();
   await button('bath-topic-daily').click();
   assert.match(await page.locator('#m3186BathGuest').innerText(),/熟悉度/);
   await button('back').click();
   assert.equal(await button('bath-cafe').innerText(),'去二楼小馆');
   await button('bath-cafe').click();
   await page.locator('[data-cafe-mode=show]').click();
   assert.match(await page.locator('[data-cafe-person]').first().innerText(),/聊过的池友/);
   assert.equal(await page.locator('[data-cafe-consent]:checked').count(),0);
   assert.equal(await page.locator('#m3188CafeSelf').isChecked(),false);
   assert.equal(await page.locator('#m3188CafeFinish').isDisabled(),true);
   const draws=await page.evaluate(()=>{
    Math.random=window.__poolRandom;
    const e=GameEngine,draw=()=>__poolDraw(),a=N2.lookup('pool-contact');
    const full=M3188BathCafe.begin('show',()=>.999999).draft.guests.map(row=>row.p.id);
    a.privateDailyIntimacyPreference=false;const excluded=draw();
    a.privateDailyIntimacyPreference=true;
    N2.select(GameUI,'pool-other');const other=draw();
    N2.select(GameUI,'pool-me');const sameActor=draw();
    e.state.day++;const nextDay=draw();
    return {full,excluded,other,sameActor,nextDay,ids:e.state.members.map(p=>p.id)};
   });
   assert.equal(draws.full[0],'pool-contact');assert(draws.full.includes('pool-fallback'));
   assert.equal(new Set(draws.full).size,draws.full.length);
   assert.deepEqual([draws.excluded,draws.other,draws.sameActor,draws.nextDay],
    ['pool-fallback','pool-fallback','pool-contact','pool-fallback']);
   assert.deepEqual(draws.ids,roles.ids);
   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS actual pool chat prioritizes eligible contact without auto consent',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
