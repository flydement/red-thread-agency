'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9163',{waitUntil:'domcontentloaded'});
   const init=await p.evaluate(()=>{
     const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
     for(let i=0;i<4;i++)CountyChronicle.sandboxStory(e,'family');
     const s=e.state,[a,b,c,d]=s.marriages;
     const person=(gender,name)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),
       {gender,age:30,name,status:'single',isUnmarriedPregnant:false});
     for(const m of s.marriages){m.male.age=m.female.age=30;m.outsideRelations=[];delete m.spousePregnancyPlan;delete m.familyChildPlan;
       for(const ch of [m.male,m.female]){ch.isUnmarriedPregnant=false;delete ch.privateContinuations;}}
     const lostThird=person('F','随归档不在册'),liveThird=person('F','在册第三者'),fallback=person('M','仍在册');
     const pair=(id,ids)=>( {id,participantIds:ids,status:'neighbor',originals:ids.map(id=>({id,name:'历史快照'}))} );
     const out=(id,p,extra={})=>({id,person:p,lead:'male',state:'hidden',...extra});
     a.outsideRelations=[out('outside_ghost',lostThird)];
     b.outsideRelations=[out('outside_keep',liveThird,{desk:{rapport:{[lostThird.id]:8,[liveThird.id]:16},peers:{outside_ghost:{score:100},outside_other:{score:18}}}})];
     d.outsideRelations=[out('outside_other',person('F','另一在册第三者'))];
     fallback.privateContinuations=[out('outside_legacy',person('F','已失效人物'))];
     fallback.privateContinuations[0].person.deceased=true;
     s.members.push(fallback);
     s.neighborAffairs=[pair('neighbor_drop',[a.male.id,b.male.id]),pair('neighbor_stay',[b.female.id,c.male.id]),pair('neighbor_next',[b.male.id,c.male.id])];
     s.privateCompanionThreads=[pair('companion_drop',[lostThird.id,b.male.id]),pair('companion_stay',[d.female.id,b.male.id]),pair('companion_next',[c.female.id,b.male.id])];
     s.privateCompanionSocial=[{ids:[a.male.id,b.male.id]},{ids:[d.female.id,b.male.id]}];
     s.privateCompanionLetters=[{id:'companion_letter_1',status:'pending',senderId:a.male.id,recipientId:b.male.id}];
     s.relationshipDeskArchive=[{id:'ended_old',ownerId:a.male.id,thirdId:lostThird.id},{id:'ended_keep',ownerId:b.male.id,thirdId:liveThird.id}];
     s.secretFamilyRecords=[{id:'born_historical',kind:'neighbor_birth',neighborId:'neighbor_drop',status:'born',parentIds:[b.female.id,a.male.id],child:{id:'kid_test',nickname:'历史子女'}}];
     s.householdPregnancies=[];s.detachedSpousePregnancies=[];s.anonymousPregnancies=[];
     e.saveGame();GameUI.setTab('marriages');GameUI.openBatchArchiveConfirmModal([a.id]);
     return {a:a.id,c:c.id,liveThird:liveThird.id,deletedThird:lostThird.id,arch:e.state.archivedStats.count};
   });
   await p.locator('#btnConfirmBatchArchive').click();
   const snapshot=()=>p.evaluate(()=>{
     const e=GameEngine,s=e.state;
     return {neighbors:NeighborAffairs.snapshot(e).threads.map(r=>r.id),companions:PrivateCompanion.snapshot(e).threads.map(r=>r.id),
       thirds:HouseholdRelations.deskCases(e).map(r=>r.id),history:s.relationshipDeskArchive.map(r=>r.id),
       social:s.privateCompanionSocial.length,notice:s.privateCompanionLetters.length,births:s.secretFamilyRecords.map(x=>x.id),
       peers:Object.keys(s.marriages.find(m=>m.outsideRelations.some(r=>r.id==='outside_keep')).outsideRelations[0].desk.peers),
       archive:s.archivedStats.count};
   });
   assert.deepEqual(await snapshot(),{neighbors:['neighbor_stay','neighbor_next'],companions:['companion_stay','companion_next'],
     thirds:['outside_keep','outside_other'],history:['ended_keep'],social:1,notice:0,births:['born_historical'],peers:['outside_other'],archive:init.arch+1});
   const applied=await p.evaluate(id=>GameEngine.archiveMarriage(id),init.c);
   assert.equal(applied.ok,true);
   assert.deepEqual((await snapshot()).neighbors,[]);
   assert.deepEqual((await snapshot()).companions,['companion_stay']);
   await p.evaluate(()=>{
     const e=GameEngine;e.state.privateCompanionThreads.push({id:'old_ghost',participantIds:['missing_A','missing_B']});
     e.saveGame();
   });
   await p.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual((await snapshot()).companions,['companion_stay']);
   assert.deepEqual(await p.evaluate(()=>GameEngine.state.privateCompanionThreads.map(r=>r.id)),['companion_stay']);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'batch, single, legacy reload, preserved valid relationships and birth history');
  }
 }finally{await b.close();}
})().catch(x=>{console.error(x);process.exitCode=1;});
