'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:320,height:760},{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const p=await b.newPage({viewport}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9171',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
     const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
     const make=(name,gender,x)=>Object.assign(e.generateRandomCharacter('park',{gender,youngAdult:true,forceRandom:true}),{
       name,gender,age:28,status:'single',orientation:'hetero',mainTrait:'gentle',willingness:58,
       needsParentConfirm:false,preferNoEx:false,job:'教师',isUnmarriedPregnant:false,exes:[],...x
     });
     const a=make('林偏好','F',{isForeign:false,nationality:'本地',ethnicityTag:'本地'});
     const j=make('日籍对象','M',{isForeign:true,nationality:'日本',ethnicityTag:'东亚'});
     const l=make('国人对象','M',{isForeign:false,nationality:'本地',ethnicityTag:'本地'});
     const hint=make('未知背景','M',{isForeign:true,nationality:'国际友人',ethnicityTag:'未登记'});
     const makePeer=(name,x)=>make(name,'M',x);
     const tests=[
       ['local',l],['japan',j],['korea',makePeer('韩国',{nationality:'韩国',ethnicityTag:'东亚'})],
       ['white',makePeer('白人',{nationality:'法国',ethnicityTag:'白人'})],['black',makePeer('黑人',{nationality:'加纳',ethnicityTag:'黑人'})],
       ['southeast',makePeer('东南亚',{nationality:'印度尼西亚',ethnicityTag:'未登记'})],
       ['india',makePeer('印度',{nationality:'印度',ethnicityTag:'印度人'})]
     ];
     const rb=RelationshipBackground;
     for(const [key,target] of tests){
       const viewer={...a,backgroundPreference:key};
       if(rb.bonus(viewer,target)!==3||rb.bonus(viewer,hint)!==0)throw Error('background '+key);
       if(rb.bonus({...viewer,age:17},target)!==0)throw Error('underage boost');
     }
     e.state.members=[a,j,l,hint];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
     e.saveGame();GameUI.openCharacterProfileModal(a);
     return {a:a.id,j:j.id,l:l.id,bj:e.evaluateOneSide(a,j).breakdown.statusMod,bl:e.evaluateOneSide(a,l).breakdown.statusMod};
   });
   await p.locator('#profileBackground summary').click();
   const pref=p.locator('#profileBackground [data-background-pref]');
   assert.deepEqual(await pref.locator('option').allTextContents(),['全部','国人','黑人','白人','东南亚人','日本人','韩国人','印度人']); // M3.89 (28d7540) added 印度人
   await pref.selectOption('japan');await p.locator('#profileBackgroundSave').click();
   assert.match(await p.locator('#profileBackgroundFeedback').innerText(),/日本人/);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   const out=await p.evaluate(({a,j,l,bj,bl})=>{
     const e=GameEngine,s=e.state, person=id=>s.members.find(x=>x.id===id);
     const me=person(a),peer=person(j),local=person(l);
     const jp=e.evaluateOneSide(me,peer).breakdown.statusMod-bj;
     const domestic=e.evaluateOneSide(me,local).breakdown.statusMod-bl;
     const f={id:'fixture_friend',male:peer,female:me,familiarity:50,compatibility:55};
     s.friends=[f];const orig=Math.random;Math.random=()=>0;
     try{e.chatFriendPair(f.id);}finally{Math.random=orig;}
     s.friends=[];e.saveGame();
     return {jp,domestic,friend:[f.familiarity,f.compatibility]};
   },ids);
   assert.deepEqual(out,{jp:3,domestic:0,friend:[61,57]});
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal(await p.evaluate(id=>RelationshipBackground.get(GameEngine.state.members.find(x=>x.id===id)),ids.a),'japan');
   const invite=await p.evaluate(({a,j,l})=>{
     const e=GameEngine,s=e.state;CountyChronicle.setAdults(e,true);const actor=s.members.find(p=>p.id===a);
     const japanese=s.members.find(p=>p.id===j),partner=s.members.find(p=>p.id===l);
     partner.gender='F';actor.orientation='hetero';actor.status='single';actor.mainTrait='gentle';
     japanese.orientation='hetero';japanese.gender='M';japanese.status='married';partner.status='married';
     s.members=s.members.filter(p=>p.id!==j&&p.id!==l);
     const m={id:'fixture_marry',male:japanese,female:partner,outsideRelations:[],children:[],satisfaction:80};s.marriages=[m];
     const score=e.evaluateOneSide.bind(e);
     e.evaluateOneSide=()=>({total:64});
     try{
       const c=HouseholdRelations.secretCandidates(e,m,'male').find(x=>x.person.id===a);
       const roll=c.base+HouseholdRelations.secretModes.match.edge+.025;
       actor.backgroundPreference='all';
       const noBoost=HouseholdRelations.inviteSecret(e,m.id,'male',a,'match',()=>roll);
       actor.backgroundPreference='japan';actor.secretInvitationPreference=false;
       const refusal=HouseholdRelations.inviteSecret(e,m.id,'male',a,'match',()=>0);
       delete actor.secretInvitationPreference;
       const boosted=HouseholdRelations.inviteSecret(e,m.id,'male',a,'match',()=>roll);
       return [noBoost.ok,refusal.ok,boosted.ok];
     }finally{e.evaluateOneSide=score;}
   },ids);
   assert.deepEqual(invite,[false,false,true]);
   assert.deepEqual(errors,[]);
   console.log('PASS',viewport.width,'selector, seven backgrounds, neutral default, gains, invitation, refusal and reload');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
