'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   const fixture=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const person=(id,name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),
      id,name,gender,age:30,status:'single',orientation:'hetero',privateCompanionPreference:true,
      privateCompanionSocialPreference:true,n2TalkPreference:true,needsParentConfirm:false,countyHouseholdPressure:false});
    const a=person('reinvite-a','甲档案','F'),b=person('reinvite-b','乙档案','M');
    e.state.members=[a,b];e.state.friends=[];e.state.marriages=[];e.state.dating=[];
    e.state.privateCompanionSocial=[{ids:[a.id,b.id],affinity:90,count:5,chatCount:5,giftCount:0}];
    N2.select(GameUI,a.id);N2.gainRapport(b.id,90,{affection:false});e.state.day=16;N2.save();
    const letters=PrivateCompanionLetters, first=letters.offer(e,a.id,b.id);
    if(!first.ok)throw Error(first.msg);
    const initial=letters.accept(e,first.letter.id,b.id);if(!initial.ok)throw Error(initial.msg);
    const liveBlock=letters.offer(e,b.id,a.id);
    const historic=e.state.privateCompanionThreads.find(r=>r.id===initial.id);
    Object.assign(historic,{intimateCount:4,chatCount:7,count:11});
    e.state.day=17;
    const ended=PrivateCompanion.end(e,initial.id,a.id,{confirmed:true});if(!ended.ok)throw Error(ended.msg);
    const saved=JSON.stringify(historic);
    N2Relations.open(GameUI,b);
    return {a:a.id,b:b.id,initial:initial.id,oldLetter:first.letter.id,saved,liveBlock:liveBlock.msg};
   });
   assert.match(fixture.liveBlock,/已建立私密伴侣关系/);
   const section=p.locator('#n2AdultRequests');
   if(!(await section.evaluate(el=>el.open)))await section.locator('summary').click();
   await section.locator('#n2AdultConsent').check();
   await section.locator('[data-n2-adult-act=pc_letter]').click();
   const pending=await p.evaluate(({a,b})=>{
    const e=GameEngine,svc=PrivateCompanionLetters;
    return {newLetters:svc.list(e),duplicate:svc.offer(e,a,b),reverse:svc.offer(e,b,a)};
   },fixture);
   assert.equal(pending.newLetters.length,1);
   assert.match(pending.duplicate.msg,/已有待处理/);assert.match(pending.reverse.msg,/已有待处理/);
   const second=pending.newLetters[0].id;assert.notEqual(second,fixture.oldLetter);
   const result=await p.evaluate(({a,b,initial,id})=>{
    const e=GameEngine,svc=PrivateCompanionLetters;
    N2.select(GameUI,b);
    const result=svc.accept(e,id,b);
    return {result,liveAgain:svc.offer(e,b,a),initial:JSON.stringify(e.state.privateCompanionThreads.find(r=>r.id===initial))};
   },{...fixture,id:second});
   assert.equal(result.result.ok,true,result.result.msg);assert.notEqual(result.result.id,fixture.initial);
   assert.match(result.liveAgain.msg,/已建立私密伴侣关系/);assert.equal(result.initial,fixture.saved);
   await p.reload({waitUntil:'domcontentloaded'});
   const restored=await p.evaluate(({a,initial,newId})=>{
    const e=GameEngine,threads=PrivateCompanion.snapshot(e,a).threads;
    return {archive:JSON.stringify(e.state.privateCompanionThreads.find(r=>r.id===initial)),
      status:threads.map(r=>[r.id,r.ended,r.intimateCount]),
      accepted:PrivateCompanionLetters.list(e,{status:'accepted',personId:a}).length,
      pending:PrivateCompanionLetters.list(e).length,newPresent:threads.some(r=>r.id===newId)};
   },{...fixture,newId:result.result.id});
   assert.deepEqual(restored,{archive:fixture.saved,status:[[result.result.id,false,0],[fixture.initial,true,4]],
      accepted:2,pending:0,newPresent:true});
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS private companion reinvite, archive, live and pending guards',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
