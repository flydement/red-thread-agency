'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9055',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    for(let i=0;i<4;i++)CountyChronicle.sandboxStory(e,'family');
    const [a,b,c,d]=e.state.marriages;
    for(const m of [a,b,c,d]){m.male.age=m.female.age=30;m.male.isUnmarriedPregnant=m.female.isUnmarriedPregnant=false;m.outsideRelations=[];delete m.familyChildPlan;delete m.spousePregnancyPlan;}
    e.state.householdPregnancies=[];e.state.detachedSpousePregnancies=[];
    const due=e.state.day+200;
    a.spousePregnancyPlan={id:'spouse_case',motherId:a.female.id,fatherId:a.male.id,dueDay:due};
    const t=Object.assign(e.generateRandomCharacter('park',{gender:'F',youngAdult:true,forceRandom:true}),{age:29,name:'不得在确认框暴露的第三者'});
    b.outsideRelations=[{id:'outside_hidden',lead:'male',state:'hidden',person:t,privateInvite:true}];
    e.state.secretFamilyRecords=[{id:'hidden_birth',rowId:'outside_hidden',parentIds:[t.id,b.male.id],status:'pending',exposed:false,dueDay:due}];
    e.state.anonymousPregnancies=[{motherId:c.female.id,dueDay:due}];
    const pendingOnly=e.batchArchiveMarriages([a.id,b.id,c.id]);
    const single=e.archiveMarriage(b.id);
    GameUI.setTab('marriages');
    GameUI.openBatchArchiveConfirmModal([a.id,b.id,c.id,d.id]);
    return {a:a.id,b:b.id,c:c.id,d:d.id,month:e.state.archivedStats.count,pendingOnly:pendingOnly.skippedCount,
      single:single.ok,hiddenSeed:JSON.stringify(e.state.secretFamilyRecords)};
   });
   assert.equal(ids.pendingOnly,3);assert.equal(ids.single,false);
   const sheet=p.locator('#modalSheet');
   assert.match(await sheet.locator('#batchArchivePregnancySkip').innerText(),/3 户.*第三者/);
   assert.doesNotMatch(await sheet.innerText(),/不得在确认框暴露/);
   assert.match(await sheet.locator('#btnConfirmBatchArchive').innerText(),/\(1\)/);
   await sheet.locator('#btnConfirmBatchArchive').click();
   const result=await p.evaluate(({a,b,c,d})=>{
    const e=GameEngine,s=e.state;
    return {remaining:s.marriages.map(m=>m.id).sort(),kept:[a,b,c].sort(),archived:s.archivedStats.count,
      hidden:JSON.stringify(s.secretFamilyRecords),eligible:s.marriages.some(m=>m.id===d),
      visible:e.marriageArchivePlan([a,b,c]).skippedPregnancies.length};
   },ids);
   assert.deepEqual(result,{remaining:[ids.a,ids.b,ids.c].sort(),kept:[ids.a,ids.b,ids.c].sort(),
     archived:ids.month+1,hidden:ids.hiddenSeed,eligible:false,visible:3});
   await p.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await p.evaluate(()=>GameEngine.state.marriages.map(m=>m.id).sort()),[ids.a,ids.b,ids.c].sort());
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'spouse, hidden third and anonymous pregnancy skipped; eligible household archived; reload');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
