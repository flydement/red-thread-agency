'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const result=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);e.state.day=10;
   const make=(id)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,age:30,status:'single',countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true});
   const a=make('r4street-a'),b=make('r4street-b');e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];
   N2.select(GameUI,a.id);N2Town.travel('market');N2.gainRapport(b.id,55,{affection:false});N2.profile(a.id).personalBalance=2000;N2.save();
   const draft={actor:a.id,day:e.state.day,scene:e.state.currentScene,kind:'social',guests:[b.id]},consent=[a.id,b.id];
   const before=JSON.stringify(e.state),slot=e.currentSaveKey(),raw=localStorage.getItem(slot),state=e.state,save=N2.save;
   let calls=0;N2.save=()=>{calls++;return false};
   const failed=M3StreetPlay.finish(draft,consent),unchanged=before===JSON.stringify(e.state)&&raw===localStorage.getItem(slot)&&state===e.state;
   N2.save=save;const retried=M3StreetPlay.finish(draft,consent);const duplicate=M3StreetPlay.finish(draft,consent);
   return {failed:failed.ok,unchanged,calls,retried:retried.ok,duplicate:duplicate.ok,rapport:N2.rapport(b.id),count:M3StreetPlay.counts(a.id).market.social};
  });
  assert.deepEqual(result,{failed:false,unchanged:true,calls:1,retried:true,duplicate:false,rapport:60,count:1});
  console.log('PASS ordinary street action rollback and retry');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
