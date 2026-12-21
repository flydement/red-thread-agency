'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9464/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const person=(id,gender,status='single')=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:30,gender,status,job:'店员',orientation:'hetero',needsParentConfirm:false,n2RelationshipPreference:true,n2TalkPreference:true});
   const a=person('第三方','F','household_other'),b=person('朋友','M'),c=person('原房主','M','married'),
     d=person('原配偶','F','married'),f=person('另一位朋友','M');
   e.state.marriages=[{id:'qa-home',male:c,female:d,satisfaction:60,compatibility:60,outsideRelations:[
     {id:'qa-third',lead:'male',state:'discovered',person:a,interactionCount:8,consent:{lead:true,third:true},revealedOn:e.state.day}]}];
   e.state.members=[b,f];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);
   const r=e.addPersonalFriend(b.id).friend;
   r.familiarity=49;
   N2Relations.open(GameUI,N2.lookup(b.id));
  });
  const action=p.locator('[data-n2-relative=dating]');
  assert.equal(await action.isDisabled(),true);
  await p.evaluate(()=>{
   GameEngine.state.friends[0].familiarity=50;
   N2Relations.open(GameUI,N2.lookup('朋友'));
  });
  assert.equal(await action.isEnabled(),true);
  assert.equal(await p.locator('[data-n2-relative=friend_wedding]').isDisabled(),true);
  await p.locator('#n2RelativeActor').check();
  await action.click();
  assert.equal(await p.evaluate(()=>GameEngine.state.dating.length),0);
  await p.locator('#n2RelativeActor').check();
  await p.locator('#n2RelativeTarget').check();
  await action.click();
  assert.deepEqual(await p.evaluate(()=>{
   const e=GameEngine;const row=e.state.marriages[0].outsideRelations[0];
   const yes=e.state.dating.length;
   const r=e.addPersonalFriend('另一位朋友').friend;r.familiarity=100;
   const denied=e.promoteFriendToDating(r.id,{personalActorId:'第三方'});
   N2.save();
   return [yes,row.id,row.interactionCount,row.person.status,N2.lookup('第三方').status,denied.ok];
  }),[1,'qa-third',8,'household_other','dating',false]);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>N2.lookup('第三方')&&GameUI.world);
  assert.deepEqual(await p.evaluate(()=>{
   const e=GameEngine;const r=e.state.marriages[0].outsideRelations[0];
   const before=[N2.lookup('第三方').status,r.interactionCount];
   const out=e.adviseDivorce('qa-home',{exposedRowId:r.id});
   return [...before,out.ok,Boolean(out.dating),e.state.dating.length,N2.lookup('第三方').status];
  }),['dating',8,true,false,1,'dating']);
  await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
