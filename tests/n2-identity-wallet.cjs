'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const p=await b.newPage({viewport}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9166',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
     const e=GameEngine;e.enterSandbox('fresh');
     const person=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
       name,gender,orientation:'hetero',status:'single',age:28,willingness:90,isUnmarriedPregnant:false,
       needsParentConfirm:false,job:'教师',wealthTier:2,favorsCrossBorderMarriage:false,n2RelationshipPreference:true
     });
     const a=person('刘实测','M'),b=person('曹实测','F'),c=person('许已婚','F'),d=person('陌生人','M');
     e.state.members=[a,b,c,d];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
     e.state.money=5000;e.saveGame();
     return [a,b,c,d].map(x=>x.id);
   });
   await p.locator('#n2ActorButton').click();
   await p.locator('#n2ActorSearch').fill('刘实测');
   const opt=p.locator('#n2ActorSelect option');
   assert.equal(await opt.count(),2);
   await p.locator('#n2ActorSelect').selectOption(seed[0]);await p.locator('#n2ActorConfirm').click();
   assert.match(await p.locator('#n2ActorButton').innerText(),/刘实测/);
   const actions=await p.evaluate(([a,b])=>{
     const e=GameEngine,know=()=>e.findCharacterTarget(b)?.char;
     for(let i=0;i<8;i++)N2.talk(know());
     const refused=N2Relations.relationship(b,'friend',{confirmed:false});
     const befriended=N2Relations.relationship(b,'friend',{confirmed:true});
     const dating=N2Relations.relationship(b,'dating',{confirmed:true});
     const office=e.state.money,before=N2.profile(a).balance;
     const beforeDates=e.state.dating[0]?.dates||0;
     const declined=N2Relations.relationship(b,'date',{confirmed:true,rng:()=>1});
     const accepted=N2Relations.relationship(b,'date',{confirmed:true,rng:()=>0});
     const result={refused:refused.ok,befriended:befriended.ok||/已经是朋友/.test(befriended.msg),dating:dating.ok,declined:declined.ok,accepted:accepted.ok,
       count:(e.state.dating[0]?.dates||0)-beforeDates,delta:N2.profile(a).balance-before,office:e.state.money-office};
     const m=e.state.dating[0];
     m.affection=95;
     const prev=N2.profile(a).balance;
     result.married=N2Relations.relationship(b,'wedding',{confirmed:true}).ok;
     result.reward=N2.profile(a).balance-prev;
     const live=()=>e.findCharacterTarget(b)?.char;
     N2.profile(a).sterile=true;
     result.protected=N2.hotelPregnancy(N2.actor(),live(),[a,b],()=>0).ok;
     N2.profile(a).sterile=false;
     result.noConsent=N2.hotelPregnancy(N2.actor(),live(),[a],()=>0).ok;
     result.withConsent=N2.hotelPregnancy(N2.actor(),live(),[a,b],()=>0).ok;
     result.father=e.state.marriages[0]?.spousePregnancyPlan?.fatherId;
     e.saveGame();
     return result;
   },seed);
   // M3.129 (9ee3c68): adding a friend needs no separate confirmation, so the unconfirmed call already befriends them.
   assert.deepEqual(actions,{refused:true,befriended:true,dating:true,declined:false,accepted:true,count:1,delta:-60,office:0,
     married:true,reward:1200,protected:false,noConsent:false,withConsent:true,father:seed[0]});
   await p.reload({waitUntil:'domcontentloaded'});
   assert.match(await p.locator('#n2ActorButton').innerText(),/刘实测/);
   assert.match(await p.locator('#topMoneyText').innerText(),/21,140/);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',viewport.width,'identity search, exact wallet, relationship, protection, persisted father');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
