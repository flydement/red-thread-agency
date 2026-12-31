'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9054',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];
    m.male.age=m.female.age=30;m.female.relationshipConcern='easy';
    m.children=[];e.state.secretFamilyRecords=[];e.state.anonymousPregnancies=[];
    m.male.district=GAME_CONFIG.SCENES.market.district;
    const t=Object.assign(e.generateRandomCharacter('park',{gender:'F',youngAdult:true,forceRandom:true}),{name:'未公开测试人物',age:30});
    m.outsideRelations=[{id:'outside_no_kid_1',lead:'male',person:t,state:'hidden',privateInvite:true,consent:{lead:true,third:true,partner:null},decisions:[]}];
    e.state.anonymousCounts={[m.male.id]:1};e.state.money=6000;
    GameUI.openCharacterProfileModal(m.male,{isMarried:true,marriageId:m.id,role:'male'});
    return {mid:m.id,a:m.male.id,b:m.female.id};
   });
   const fold=p.locator('#profileDisclosure');
   await p.locator('#btnProfileDiscloseJump').click();
   assert.equal(await fold.evaluate(el=>el.open),true);
   assert.match(await fold.innerText(),/不要求已怀孕或有子女/);
   await fold.locator('#profileDisclosureCase').selectOption({label:'第三者关系（互动 0 次） · 未公开测试人物 · 记录 2'}); // label shows the interaction count since M3.85 (4b2d53e)
   await fold.locator('[data-profile-disclose=plain]').click();
   assert.match(await fold.locator('#profileDisclosureFeedback').innerText(),/已私下告知.*毫不介意/);
   assert.equal(await fold.locator('#profileDisclosureCase option').count(),1);
   await p.locator('#btnCloseProfile').click();
   const out=await p.evaluate(({mid,a,b})=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===mid),t=m.outsideRelations[0];
    const had=RelationshipDisclosure.list(e,b).received;
    const release=RelationshipDisclosure.list(e,a).options;
    const before=m.satisfaction;
    const privateState=t.state;
    m.female.relationshipConcern='strict';
    e.state.currentScene='market';
    const radio=GossipRadio.broadcast(e,'market',()=>0);
    return {before,after:m.satisfaction,privateState,afterState:t.state,info:had.map(x=>x.subjectName),
      facts:RelationshipDisclosure.linkedFacts(e,had[0]).length,anonOnly:release.map(x=>x.kind),radio:radio.ok,pending:radio.pending};
   },ids);
   assert.deepEqual(out,{before:out.before,after:out.before,privateState:'hidden',afterState:'discovered',info:['未公开测试人物'],
     facts:0,anonOnly:['anonymous'],radio:true,pending:0});
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'direct confession without kids, only exact recipient, no duplicate public penalty');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
