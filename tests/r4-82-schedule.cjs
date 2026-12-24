'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
   const page=await browser.newPage({viewport:{width:390,height:844}});
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   // Browser entry point, no fixtures written to user's real save.
   const result=await page.evaluate(()=>{
     const S=window.R4TownSchedule,e=GameEngine;
     if(!S)throw Error('R4TownSchedule not loaded from index.html');
     CountyChronicle.setAdults(e,false);
     const a=e.state.members[0],id='river_jog';
     N2.select(GameUI,a.id);
     e.state.day=1;e.state.period=0;
     const before=S.weight(e,id,62,'退休教师'),young=S.weight(e,id,22,'在读大专生');
     e.state.period=2;
     const after=S.weight(e,id,62,'退休教师'),youngAfter=S.weight(e,id,22,'在读大专生');
     e.state.period=1;const weekday=S.weight(e,'office_plaza',32,'会计');
     e.state.day=5;const friday=!S.weekend(e);e.state.day=7;const sunday=S.weekend(e);
     e.state.day=6;const weekend=S.weight(e,'office_plaza',32,'会计');
     const pool=['退休教师','会计','独立摄影师'];
     const allWeighted=pool.map(j=>S.weight(e,'park',44,j)).every(w=>w>0);
     // Stable candidate identities when retained; enough fresh entries remain.
     const original=[];
     for(let i=0;i<30;i++){
       const p=e.generateRandomCharacter(id,{forceRandom:true,streetEncounter:true});
       Object.assign(p,{age:50,job:'退休教师'});
       original.push(p);
       e.state.n2.rapport[JSON.stringify([a.id,p.id].sort())]=100;
     }
     const family={...original[0],id:'test_family_retention',familyLifeKey:'test'};
     const minor={...original[1],id:'test_minor_retention',age:16};
     const dead={...original[2],id:'test_dead_retention',dead:true};
     const candidates=[...original,family,minor,dead,a];
     const keep=S.retain(e,id,candidates,4);
     const stable=keep.length>0&&keep.every(x=>original.includes(x))&&S.retain(e,id,candidates,4).every((x,i)=>x===keep[i]);
     e.state.sceneCandidates[id]=candidates;
     e.refreshSceneCandidates(id);
     const list=e.state.sceneCandidates[id];
     const kept=keep.every(x=>list.includes(x));
     const fresh=list.filter(x=>!candidates.includes(x)).length;
     const unique=new Set(list.map(x=>x.id)).size===list.length;
     const stamped=!S.stale(e,id);
     e.state.period=2;
     const staleNext=S.stale(e,id);
     const summary=S.summary(e,id);
     const untouched=S.retain(e,'nightclub',candidates,4).length===0&&S.pickJob(e,'nightclub',40,pool)===null;
     e.state.sandboxSpawn={...e.state.sandboxSpawn,enabled:true,minAge:41,maxAge:41,femalePct:100};
     const sandbox=S.retain(e,id,candidates,4).length===0&&S.pickJob(e,id,41,pool)===null;
     // Visiting an older-format street without a stamp sets one inside the normal
     // travel transaction; a period change refreshes even the non-golden period.
     e.state.sandboxSpawn.enabled=false;e.state.day=1;e.state.period=0;
     delete e.state.scenes[id].r4ScheduleStamp;
     const oldFormat=S.stale(e,id);
     const traveled=N2Town.travel(id).ok&&!S.stale(e,id);
     const morning=e.state.sceneCandidates[id].map(p=>p.id);
     e.advancePeriod('R4.82 normal schedule test');
     const afternoon=e.state.period===1&&!S.stale(e,id)&&e.state.sceneCandidates[id].some(p=>!morning.includes(p.id));
     // Restore test scenario to a compatible save and verify stamps survive reload.
     N2.save();
     return {before,after,young,youngAfter,weekday,weekend,allWeighted,stable,kept,fresh,unique,stamped,staleNext,summary,untouched,sandbox,oldFormat,traveled,afternoon,friday,sunday};
   });
   assert(result.before>result.after,'retirees generally more active in morning');
   assert(result.youngAfter>result.young,'student rhythm changes with period');
   assert(result.weekday>result.weekend,'office weekday differs from weekend');
   for(const key of ['allWeighted','stable','kept','unique','stamped','staleNext','untouched','sandbox','oldFormat','traveled','afternoon','friday','sunday'])assert(result[key],key);
   assert(result.fresh>=2,'fresh faces always remain');
   assert.match(result.summary,/非固定行程/);
   await page.reload({waitUntil:'domcontentloaded'});
   assert(await page.evaluate(()=>GameEngine.state.currentScene==='river_jog'&&!R4TownSchedule.stale(GameEngine,'river_jog')),'street stamp survives saved reload');
   console.log('PASS normal town schedules, occupational and age rhythms, weekend, stable eligible guest retention, freshness and legacy sandbox');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
