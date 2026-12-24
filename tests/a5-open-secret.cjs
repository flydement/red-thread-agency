'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.setDefaultTimeout(10000);p.on('pageerror',err=>errors.push(err.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);e.state.day=10;
    e.state.members=[];e.state.friends=[];e.state.dating=[];e.state.marriages=[];e.state.m36Experience={};
    const make=(name,gender,age=30)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,gender,age,status:'single',
      job:'职工',rareOccName:'',countyHouseholdPressure:false,n2HotelPreference:true,privateCompanionIntimacyPreference:true,unspokenSecrets:[]});
    const [a,b,c,teen]=[make('开放主角','F'),make('同伴甲','M'),make('同伴乙','F'),make('未成年','F',17)];
    e.state.members=[a,b,c,teen];N2.select(GameUI,a.id);N2.recognize(b);N2.recognize(c);
    Object.assign(N2.profile(a.id),{personalBalance:20000,energy:100});N2.save();
    return [a.id,b.id,c.id,teen.id];
   });
   const go=()=>p.evaluate(()=>N2.openUnspokenSecrets(GameUI));
   const preset=word=>p.locator('[data-secret-preset]').filter({hasText:word});
   await go();
   assert.equal(await preset('性开放者').count(),1);
   assert.equal(await preset('性开放者').getAttribute('aria-pressed'),'false');
   await preset('性开放者').click();
   assert.equal(await preset('性开放者').getAttribute('aria-pressed'),'true');
   assert.match(await p.locator('.n2-secret-chips').innerText(),/性开放者[\s\S]*多人关系减耗[\s\S]*精力、整洁度与健康度消耗减半/);
   const rules=await p.evaluate(([a,b,c,teen])=>{
    const e=GameEngine,A=N2.lookup(a),B=N2.lookup(b),C=N2.lookup(c);
    const cost=(who,peers)=>N2.energyCost(who,11,{intimacyPartners:peers,bodyActivity:'intimacy'}).cost;
    const wear=(who,people)=>M3174ProfileHealth.wearFor(N2.lookup(who),M3174ProfileHealth.charges({vaginal:1},1),people);
    const beforePair=cost(a,[A,B]),beforeGroup=cost(a,[A,B,C]),peerCost=cost(b,[A,B,C]);
    const pairWear=wear(a,[A,B]),groupWear=wear(a,[A,B,C]),peerWear=wear(b,[A,B,C]);
    const bonus=e.evaluateUnspokenSecretBonus(A,B,'third').chance;
    const teenAdd=e.addUnspokenSecret(teen,'性开放者');
    const teenHas=e.getUnspokenSecretPresets(e.state.members.find(p=>p.id===teen)).includes('性开放者');
    e.addUnspokenSecret(a,'偏好多人成伴');
    const stacked=cost(a,[A,B,C]);
    e.removeUnspokenSecret(a,'偏好多人成伴');
    window.confirm=()=>true;
    const healthBefore=M3174ProfileHealth.read(e,a);
    M386ExperienceDetails.withTypes(e,[A,B,C],['vaginal'],()=>M3Experience.record(e,[A,B,C],{activity:'street'}));
    const healthAfter=M3174ProfileHealth.read(e,a);
    e.state.m36Experience={};
    N2.profile(a).health174=undefined;N2.profile(b).health174=undefined;
    const pairBefore=M3174ProfileHealth.read(e,a);
    M386ExperienceDetails.withTypes(e,[A,B],['vaginal'],()=>M3Experience.record(e,[A,B],{activity:'street'}));
    const pairAfter=M3174ProfileHealth.read(e,a);
    return {beforePair,beforeGroup,peerCost,pairWear,groupWear,peerWear,bonus,teenAdd,teenHas,stacked,
      healthDrop:healthBefore.overall-healthAfter.overall,cleanDrop:healthBefore.overallCleanliness-healthAfter.overallCleanliness,
      pelvisDrop:healthBefore.parts.find(x=>x.id==='pelvis').value-healthAfter.parts.find(x=>x.id==='pelvis').value,
      pelvisCleanDrop:healthBefore.parts.find(x=>x.id==='pelvis').cleanliness-healthAfter.parts.find(x=>x.id==='pelvis').cleanliness,
      pairHealthDrop:pairBefore.overall-pairAfter.overall,pairCleanDrop:pairBefore.overallCleanliness-pairAfter.overallCleanliness,
      pairPelvisDrop:pairBefore.parts.find(x=>x.id==='pelvis').value-pairAfter.parts.find(x=>x.id==='pelvis').value};
   },ids);
   assert.equal(rules.beforePair,11);
   assert.equal(rules.beforeGroup,6);
   assert.equal(rules.peerCost,11);
   assert.deepEqual(rules.pairWear.overall,{health:1,clean:4});
   assert.deepEqual(rules.pairWear.parts.pelvis,{health:2,clean:10});
   assert.deepEqual(rules.groupWear.overall,{health:1,clean:2});
   assert.deepEqual(rules.groupWear.parts.pelvis,{health:1,clean:5});
   assert.deepEqual(rules.peerWear.overall,{health:1,clean:4});
   assert.equal(rules.bonus,0);
   assert.equal(rules.teenAdd.ok,false);
   assert.equal(rules.teenHas,false);
   assert.equal(rules.stacked,6);
   // Trio records one vaginal count per peer, then 性开放者 halves the combined wear.
   assert.equal(rules.healthDrop,1);
   assert.equal(rules.cleanDrop,4);
   assert.equal(rules.pelvisDrop,2);
   assert.equal(rules.pelvisCleanDrop,10);
   assert.equal(rules.pairHealthDrop,1);
   assert.equal(rules.pairCleanDrop,4);
   assert.equal(rules.pairPelvisDrop,2);
   await p.reload({waitUntil:'domcontentloaded'});await go();
   assert.equal(await preset('性开放者').getAttribute('aria-pressed'),'true');
   await p.evaluate(id=>N2.removeUnspokenSecret(id,'性开放者'),ids[0]);
   const restored=await p.evaluate(([a,b,c])=>{
    const e=GameEngine,A=N2.lookup(a),B=N2.lookup(b),C=N2.lookup(c);
    e.state.m36Experience={};
    for(const id of [a,b,c])N2.profile(id).health174=undefined;
    window.confirm=()=>true;
    const before=M3174ProfileHealth.read(e,a);
    M386ExperienceDetails.withTypes(e,[A,B,C],['vaginal'],()=>M3Experience.record(e,[A,B,C],{activity:'street'}));
    const after=M3174ProfileHealth.read(e,a);
    return [N2.energyCost(a,11,{intimacyPartners:[A,B,C],bodyActivity:'intimacy'}).cost,
      M3174ProfileHealth.wearFor(A,M3174ProfileHealth.charges({vaginal:1},1),[A,B,C]).parts.pelvis.health,
      before.overall-after.overall,before.overallCleanliness-after.overallCleanliness,
      before.parts.find(x=>x.id==='pelvis').value-after.parts.find(x=>x.id==='pelvis').value];
   },ids);
   assert.deepEqual(restored,[11,2,2,8,4]);
   assert.deepEqual(errors,[]);
   console.log('PASS A5.44 性开放者 preset, group half costs, pair unchanged, strongest-only energy, adult gate, save',width,height);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
