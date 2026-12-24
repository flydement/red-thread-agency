'use strict';
// Large social circle: pages stay quick and the newer records stay capped. Limits are generous, about ten times the usual time.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:390,height:844}}),errors=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world&&window.A5Goals);
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state;s.members=[];
   for(let i=0;i<200;i++)s.members.push({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'z'+i,name:'居民'+i,status:'single',orientation:'hetero',n2OutingPreference:true,n2TalkPreference:true,n2VisitPreference:true,countyHouseholdPressure:false});
   N2.select(GameUI,'z0');for(const x of s.members.slice(1,120)){N2.recognize(x);N2.gainRapport(x.id,50,{affection:false});}
   s.day=400;s.month=10;s.dayOfMonth=13;const p=N2.profile('z0');p.personalBalance=1e6;p.r4Housing88={home:'courtyard',mode:'own',start:1,upgrades:{kitchen:1,sofa:1},lastRecovery:0};
   const time={},t=(n,f)=>{const a=[];for(let i=0;i<7;i++){const x=performance.now();f();a.push(performance.now()-x);}time[n]=Math.round(a.sort((x,y)=>x-y)[3]);};
   for(const v of ['trip','fair','housing','growth','enterprise','daily'])t(v,()=>M3Desk.open(v));GameUI.closeModal();
   for(const v of ['matchboard','dossiers','marriages','manage'])t(v,()=>GameUI.setTab(v));
   // two years of trips, guests, fairs and shop days: every list stops at its cap
   const grow=()=>{for(let i=0;i<120;i++){s.day++;s.dayOfMonth=12+i%5;p.energyDay=s.day;p.energy=90;A5Trip.settle(e);const g=A5Home.guests()[0];if(g)A5Home.act('tea',g.id);if(!A5Trip.away('z0'))A5Trip.start('town');}};
   grow();const first=e.exportSaveJSON().length;
   p.a5Trips=Array.from({length:500},(_,i)=>({to:'sea',from:i+1,back:i+4,mate:'友人'}));s.day+=20;p.energyDay=s.day;p.energy=90;p.a5Trip={to:'town',from:s.day-2,back:s.day,mate:'',log:[]};A5Trip.settle(e);N2.save();
   return {time,first,trips:p.a5Trips.length,guests:p.homeGuests54.length,events:p.r4Growth84.events.length,points:p.r4Growth84.points.length};
  });
  for(const [k,v] of Object.entries(o.time))assert(v<250,k+' took '+v+' ms');
  assert.deepEqual([o.trips,o.guests],[30,10]);assert(o.events<=120&&o.points<=90,'archive is capped');
  assert.deepEqual(errors,[]);console.log('PASS a5 performance '+JSON.stringify(o.time));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
