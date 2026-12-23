'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:9498/M3/',{waitUntil:'domcontentloaded'});
 const actual=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const person=(id,g)=>({...e.generateRandomCharacter('park',{gender:g,forceRandom:true,youngAdult:true}),
     id,name:id,age:29,gender:g,status:'single',orientation:'hetero',childPlanPreference:true,countyHouseholdPressure:false,
     isUnmarriedPregnant:false,pregnancyDueDay:null,isForeign:false,nationality:'本地',ethnicityTag:'本地'});
   const a=person('a','F'),others=Array.from({length:5},(_,i)=>person('g'+i,'M'));
   e.state.members=[a,...others];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
   e.state.currentScene='nightclub';e.state.period=2;N2.select(GameUI,a.id);e.state.currentScene='nightclub';
   function scenario(guests,typeKeys,expected,slots=[]){
     e.state.m36Experience=Object.fromEntries([a,...others].map(p=>['p:'+p.id,{accepted386:typeKeys}]));
     const ids=guests.map(p=>p.id),profile=N2.profile(a.id),ticket=(profile.m389Club?.ticket||0)+1;
     profile.m389Club={day:e.state.day,ticket,stage:'offered',candidateIds:others.map(x=>x.id)};
     const draws=[(expected-.5)/M386ExperienceDetails.clubLimit(ids.length),.9,...Array(ids.length-1).fill(.07)];
     for(let i=0;i<expected;i++){
       if(i>=ids.length)draws.push(.05);
       draws.push(slots[i]??.54);
     }
     const ok=M389Nightclub.finish([a.id,...ids],{day:e.state.day,actor:a.id,ticket,selected:ids,usingProtection:true},
       {drawRng:()=>draws.shift()??.1}).ok;
     const r=profile.m389Club, sum=M3Experience.summary(e,a.id).total;
     const q=M386ExperienceDetails.report(e,a.id,sum);
     return {ok,trio:Number(q.trioSessions),large:Number(q.largeSessions),multi:Number(q.multiSessions),pair:Number(q.pairSessions),names:r.completed.length,chosen:r.selectedCount,rows:r.completed.map(x=>[x.peer,x.occurrences,x.acts]),
       totals:[Number(sum),Number(q.bySource.club),Number(q.backgrounds.local),Number(q.groups),Number(q.groupPeers)],
       guestTotal:others.map(p=>Number(M3Experience.summary(e,p.id).total)),
       acts:Object.fromEntries(Object.entries(q.categories).filter(([,n])=>n).map(([k,v])=>[k,Number(v)]))};
   }
   const first=scenario(others.slice(0,3),['vaginal'],10);
   const second=scenario(others.slice(0,3),['hand','oral','anal'],23,
     [...Array(8).fill(.1),...Array(9).fill(.62),...Array(6).fill(.98)]);
   const third=scenario(others,['hand','oral'],2);
   const variety=new Set();
   for(let i=0;i<400;i++){
     const r=M386ExperienceDetails.planClub(e,a,others,{seed:'run'+i,focus:'oral'});
     variety.add(r.reduce((sum,row)=>sum+row.occurrences,0));
   }
   M389Nightclub.open(GameUI,()=>{});
   return {first,second,third,variety:[...variety]};
 });
 const {first,second,third,variety}=actual;
 assert(first.ok&&second.ok&&third.ok);
 for(const scene of [first,second,third])assert.deepEqual([scene.multi,scene.pair],scene.names>1?[1,0]:[0,1]);
 for(const scene of [first,second,third])assert.deepEqual([scene.trio,scene.large],[Number(scene.names===2),Number(scene.names>=3)]);
 assert.deepEqual(first.acts,{vaginal:10});
 assert.deepEqual(second.acts,{hand:8,oral:9,anal:6});
 assert.deepEqual(first.totals,[10,10,10,1,10]);
 assert.deepEqual(second.totals,[23,23,23,1,23]);
 assert.deepEqual(third.totals,[2,2,2,1,2]);
 assert(third.names===2&&third.chosen===5);
 assert.equal(first.guestTotal.reduce((a,b)=>a+b,0),10);
 assert(first.rows.some(r=>r[1]>1));
 assert.equal(second.guestTotal.reduce((a,b)=>a+b,0),23);
 assert(variety.length>12&&variety.includes(2)&&variety.includes(9)&&variety.includes(10)&&variety.includes(23));
 assert.match(await p.locator('.m390-club-numbers').innerText(),/邀约对象\s*5 位.*实际互动\s*2 次/s);
 assert.match(await p.locator('.m390-club-note').first().innerText(),/实际互动对象 2 位/);
 assert.equal(await p.locator('.m392-club-people li').count(),2);
 console.log('PASS: 3 people / 10 in one type; 3 / 23 with exact 8+9+6; 5 / 2; per-person and all ledger totals reconcile');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
