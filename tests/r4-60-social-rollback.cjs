'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const results=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);
   const make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,age:32,status:'single',n2TalkPreference:true,n2OutingPreference:true,countyHouseholdPressure:false});
   const a=make('tx-a'),b=make('tx-b');e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];e.state.day=17;e.state.period=0;
   N2.select(GameUI,a.id);N2Town.travel('teahouse');N2.gainRapport(b.id,55,{affection:false});N2.save();
   const run=fn=>{
    const before=JSON.stringify(e.state),state=e.state,uid=e.uid,save=N2.save,raw=localStorage.getItem(e.currentSaveKey());
    let calls=0;N2.save=()=>{calls++;return false};
    const fail=fn();N2.save=save;
    const unchanged=JSON.stringify(e.state)===before&&e.state===state&&e.uid===uid&&localStorage.getItem(e.currentSaveKey())===raw;
    const retry=fn();return [fail.ok,unchanged,calls,retry.ok];
   };
   const cases=[run(()=>M3TeaTable.act('start',b.id,'oldshop')),run(()=>M3TeaTable.act('reply','0'))];
   e.state.period=2;
   cases.push(run(()=>M3TeaEvenings.make('tonight',b.id)));
   const row=e.state.m334TeaEvenings[0];
   cases.push(run(()=>M3TeaEvenings.act(row.id,'confirm',b.id)));
   N2Town.travel('nightmarket');e.state.period=2;N2.save();
   cases.push(run(()=>M3NeonMeet.act('pick',b.id,e.state.day)));
   cases.push(run(()=>M3NeonMeet.act('withdraw','',e.state.day)));
   return cases;
  });
  assert.deepEqual(results,Array(6).fill([false,true,1,true]));console.log('PASS six ordinary social actions rollback and retry');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
