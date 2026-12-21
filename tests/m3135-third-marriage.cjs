'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9463/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const person=(id,name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name,age:30,gender,status:'single',job:'店员',
     orientation:'hetero',needsParentConfirm:false,n2RelationshipPreference:true,n2TalkPreference:true});
   const a=person('qa-a','在册角色','F'),b=person('qa-b','拟结婚角色','M'),c=person('qa-c','原房主','M'),
     d=person('qa-d','原配偶','F'),f=person('qa-f','另一位朋友','M');
   a.status='household_other';c.status='married';d.status='married';
   const outside={id:'qa-third',lead:'male',state:'discovered',person:a,interactionCount:8,consent:{lead:true,third:true},revealedOn:e.state.day};
   e.state.marriages=[{id:'qa-original',male:c,female:d,satisfaction:60,compatibility:60,children:[],outsideRelations:[outside]}];
   e.state.members=[b,f];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);
   const fr=e.addPersonalFriend(b.id).friend;
   fr.familiarity=100;
   N2.gainRapport(b.id,100);
   N2Relations.open(GameUI,N2.lookup(b.id));
  });
  const marry=p.locator('[data-n2-relative=friend_wedding]');
  assert.equal(await marry.isEnabled(),true);
  assert.equal(await p.locator('[data-n2-relative=dating]').isEnabled(),false);
  await marry.click();
  assert.equal(await p.evaluate(()=>GameEngine.state.marriages.length),1);
  await p.locator('#n2RelativeActor').check();
  await p.locator('#n2RelativeTarget').check();
  await marry.click();
  const data=await p.evaluate(()=>{
   const e=GameEngine,m=e.state.marriages.find(m=>m.id==='qa-original'),r=m.outsideRelations[0];
   const next=e.state.marriages.find(w=>w.id!==m.id);
   e.state.marriages=[m,next]; // reordering cannot promote the old third-party snapshot
   const fr=e.addPersonalFriend('qa-f').friend;fr.familiarity=100;
   const denied=e.promoteFriendToMarriage(fr.id,{personalActorId:'qa-a'});
   N2.save();
   return [r.id,r.interactionCount,r.person.status,[next.male.id,next.female.id].includes('qa-a'),N2.lookup('qa-a').status,
     e.state.members.some(x=>['qa-b','qa-a'].includes(x.id)),denied.ok,denied.msg];
  });
  assert.deepEqual(data.slice(0,7),['qa-third',8,'household_other',true,'married',false,false]);
  assert.match(data[7],/正式交往或婚姻/);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>N2.lookup('qa-a')&&GameUI.world);
  const after=await p.evaluate(()=>{
   const e=GameEngine,m=e.state.marriages.find(m=>m.id==='qa-original');
   const before=[N2.lookup('qa-a').status,m.outsideRelations[0].interactionCount];
   const out=e.adviseDivorce(m.id,{exposedRowId:'qa-third'});
   return [...before,out.ok,Boolean(out.dating),e.state.dating.length,N2.lookup('qa-a').status,
     e.state.members.some(x=>x.id==='qa-a'),Boolean(e.state.marriages.find(w=>[w.male.id,w.female.id].includes('qa-a')))];
  });
  assert.deepEqual(after,['married',8,true,false,0,'married',false,true]);
  await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
