'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9460/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const person=(id,gender,age)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age,gender,status:'single',preferred3111:[]});
   const a=person('qa-a','F',29),b=person('qa-b','M',32),c=person('qa-c','M',17);
   e.state.members=[a,b,c];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);
   window.qaRecord=(items,count=1)=>M386ExperienceDetails.withTypes(e,[N2.lookup(a.id),N2.lookup(b.id)],items,
     ()=>M3Experience.record(e,[N2.lookup(a.id),N2.lookup(b.id)],{occurrences:count}));
   window.qaLevels=()=>['qa-a','qa-b'].map(id=>M3125CategorySchool.level(e,id,'oral'));
   window.qaScore=(items)=>{const before=['qa-a','qa-b'].map(id=>M3115IntimacyQuality.totals(e,id).sum);
     qaRecord(items);return ['qa-a','qa-b'].map((id,i)=>Number(M3115IntimacyQuality.totals(e,id).sum-before[i]));};
   qaRecord(['oral'],4);
   N2.openUnspokenSecrets(GameUI);
  });
  const preset=p.locator('[data-secret-preset]').filter({hasText:'嘴强王者'});
  assert.ok(await preset.isVisible());
  const before=await p.evaluate(()=>{
   const e=GameEngine,s=e.state,x=structuredClone(s.m36Experience),h=structuredClone(s.n2.profiles); // deep: records and body wear change nested objects (M3.115)
   const oral=qaScore(['oral']);s.m36Experience=structuredClone(x);s.n2.profiles=structuredClone(h);
   const other=qaScore(['hand']);s.m36Experience=structuredClone(x);s.n2.profiles=structuredClone(h);
   return {oral,other};
  });
  await preset.click();
  assert.equal(await preset.getAttribute('aria-pressed'),'true');
  const result=await p.evaluate(()=>{
   const e=GameEngine,s=e.state,x=structuredClone(s.m36Experience),h=structuredClone(s.n2.profiles); // deep: records and body wear change nested objects (M3.115)
   const other=qaScore(['hand']);s.m36Experience=structuredClone(x);s.n2.profiles=structuredClone(h);
   const oral=qaScore(['oral']);
   qaRecord(['oral'],2);
   const a=s.m36Experience['p:qa-a'],b=s.m36Experience['p:qa-b'];
   const invalid=e.addUnspokenSecret('qa-c','嘴强王者');
   N2.save();return {other,oral,levels:qaLevels(),counts:[a.actual335,b.actual335,a.details386.acts.oral,b.details386.acts.oral],
     bonus:[a.oralPracticeBonus133,b.oralPracticeBonus133],invalid:invalid.ok};
  });
  assert.deepEqual(result.other,before.other);
  assert.deepEqual(result.oral,[before.oral[0]+8,before.oral[1]]);
  assert.deepEqual(result.levels,[1,0]);
  assert.deepEqual(result.counts,['7','7','7','7']);
  assert.deepEqual(result.bonus,['3',undefined]);
  assert.equal(result.invalid,false);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>N2.lookup('qa-a')&&GameUI.world);
  assert.deepEqual(await p.evaluate(()=>{
   const e=GameEngine;return [M3125CategorySchool.level(e,'qa-a','oral'),e.getUnspokenSecretEntries('qa-a').some(x=>x.effect==='oral_master')];
  }),[1,true]);
  await p.evaluate(()=>N2.openUnspokenSecrets(GameUI));
  await preset.click();
  assert.deepEqual(await p.evaluate(()=>[M3125CategorySchool.level(GameEngine,'qa-a','oral'),
      GameEngine.getUnspokenSecretEntries('qa-a').some(x=>x.effect==='oral_master')]),[1,false]);
  assert.ok(await p.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
