'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});p.setDefaultTimeout(12000);
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9470/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,name,gender,age)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),id,name,gender,age,
    status:'single',relationshipConcern:'strong',trust:65,n2RelationshipPreference:true});
   const a=make('qa-a','坦白者','F',30),b=make('qa-b','当前伴侣','M',32),c=make('qa-c','其他角色','M',31),d=make('qa-d','未成年角色','F',17);
   e.state.members=[c,d];e.state.dating=[];e.state.friends=[];
   e.state.marriages=[{id:'qa-pair',male:{...b,status:'married'},female:{...a,status:'married'},satisfaction:75,compatibility:75,children:[]}];
   e.state.privateCompanionThreads=[{id:'qa-t',participantIds:[a.id,c.id],originalPeople:[a,c],intimateCount:3}];
   N2.select(GameUI,a.id);N2.profile(a.id).fiftyShadesCount=2;
   N2.openUnspokenSecrets(GameUI);
  });
  const preset=p.locator('[data-secret-preset]').filter({hasText:'极限魅魔'});
  await preset.click();assert.equal(await preset.getAttribute('aria-pressed'),'true');
  assert.match(await preset.innerText(),/95%/);
  const outcome=await p.evaluate(()=>{
   const e=GameEngine,D=RelationshipDisclosure,m=e.state.marriages[0],receiver=m.male;
   const next=kind=>D.list(e,'qa-a').options.find(x=>x.kind===kind);
   const receive=(kind,key='plain')=>D.disclose(e,'qa-a',kind,next(kind).incident,key,()=>.94,{personalId:'qa-a',separateChildChoice:true});
   const plain=receive('private'),pawn=receive('fifty_shades');
   const denied=e.addUnspokenSecret('qa-d','极限魅魔').ok;
   const tryRate=threshold=>{
     const m2=structuredClone(m);
     return D.react(e,m2,false,{...receiver,relationshipConcern:'strong'},{kind:'private',method:D.methods.plain,rng:()=>threshold}).forgiven;
   };
   const cutoff=[tryRate(.9499),tryRate(.95)];
   const passive=D.react(e,structuredClone(m),false,receiver,{kind:'private',rng:()=>.999});
   const trace=e.state.relationshipDisclosures.map(r=>[r.kind,r.forgiven,r.separated]);
   e.removeUnspokenSecret('qa-a','极限魅魔');const ordinary=tryRate(.94);
   return {plain:plain.msg,pawn:pawn.msg,trace,cutoff,passive:passive.forgiven,ordinary,denied};
  });
  assert.match(outcome.plain,/愿意原谅/);assert.match(outcome.pawn,/愿意原谅/);
  assert.deepEqual(outcome.trace,[['private',true,false],['fifty_shades',true,false]]);
  assert.deepEqual(outcome.cutoff,[true,false]);
  assert.equal(outcome.passive,false);assert.equal(outcome.ordinary,false);assert.equal(outcome.denied,false);
  await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
