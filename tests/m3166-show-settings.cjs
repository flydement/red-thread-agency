'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9493/',{waitUntil:'domcontentloaded'});
  const initial=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender,job)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:30,job,status:'single'});
   const a=mk('a','F','失足妇女'),b=mk('b','M','职工');e.state.members=[a,b];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);const D=M386ExperienceDetails,keys=Object.keys(D.stageDetails);
   N2.profile(a.id).preferred3111=['anal',...keys];
   e.state.m36Experience={'p:a':{accepted386:['anal','hand',...keys],details386:{acts:{anal_milk:'2'}}},'p:b':{accepted386:['anal','hand',...keys]}};
   const result={keys,old:D.preference(e,a.id),pool:D.clubRange(e,a,b),
     rangeSave:D.setRange(a.id,keys).ok,preferenceSave:D.savePreference(a.id,keys).ok,
     oldCount:String(D.report(e,a.id,0n).categories.anal_milk),next:D.planClub(e,a,[b],{types:keys,fixedCount:1}).length};
   N2.save();N2.openOwnProfile(GameUI);return result;
  });
  assert.deepEqual(initial.old,['anal']);assert.deepEqual(initial.pool,['hand','anal']);
  assert(!initial.rangeSave&&!initial.preferenceSave);assert.equal(initial.oldCount,'2');assert.equal(initial.next,0);
  await page.locator('#m36Experience>summary').click();
  for(const k of initial.keys){
   assert.equal(await page.locator('#m386ExperienceOptions [data-m386-accept="'+k+'"]').count(),0);
   assert.equal(await page.locator('#m3111Preferences [value="'+k+'"]').count(),0);
   assert.equal(await page.locator('#m395TheatrePreferences [data-m395-program="'+k+'"]').count(),1);
  }
  assert.equal(await page.locator('#m386ExperienceOptions [data-m386-accept=anal]').count(),1);
  assert.equal(await page.locator('#m3111Preferences [value=anal]').count(),1);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
