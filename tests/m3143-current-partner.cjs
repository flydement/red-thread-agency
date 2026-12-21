'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9447/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),
      id,name,gender,age:30,status:'dating',orientation:'bisexual',n2RelationshipPreference:true,
      privateDailyTalkPreference:true,privateDailyIntimacyPreference:true,n2TalkPreference:true,trust:70});
    const a=make('qa143-a','叶文博','M'),b=make('qa143-b','林晓薇','F'),c=make('qa143-c','其他来往人','F');
    const obsolete={...c,id:'qa143-old',status:'ordained'};
    e.state.friends=[];e.state.members=[{...c,status:'single'}];
    e.state.marriages=[{id:'qa143-obsolete',male:a,female:obsolete,satisfaction:0}];
    e.state.dating=[{id:'qa143-dating',male:a,female:b,affection:90,compatibility:90,dates:3,daysDating:0}];
    e.state.privateCompanionThreads=[
      {id:'qa143-same',participantIds:[b.id,a.id],intimateCount:2,affinity:100,nextCheckDay:22,originalLinks:[]},
      {id:'qa143-other',participantIds:[a.id,c.id],intimateCount:1,affinity:70,originalLinks:[]}
    ];
    N2.select(GameUI,a.id);
    M3Experience.record(e,[a,b],{occurrences:2,activity:'companion'});
    M3Experience.record(e,[a,c],{activity:'companion'});
    N2.save();N2.openOwnProfile(GameUI);
    return {a:a.id,b:b.id};
  });
  const report=p.locator('#m335ExperienceStats'),pane=p.locator('#m36Experience');
  await pane.locator('summary').first().click();
  assert.match(await report.locator('.m386-subhead').first().innerText(),/林晓薇.*交往中/);
  for(const [k,n] of Object.entries({shared:2,unshared:1,disclosed:0})){
    assert.match(await report.locator('[data-experience-metric='+k+'] dd').innerText(),new RegExp(n+' 次'));
  }
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  await p.evaluate(id=>{GameUI.closeModal();GameUI.showPrivateCompanionDesk({actorId:id,threadId:'qa143-same'});},ids.a);
  const active=p.locator('#pcActive');
  assert.match(await active.innerText(),/不算隐瞒/);
  assert.equal(await active.locator('#pcAwkward').count(),0);
  assert(await active.locator('#pcOpenCurrentPartner').isVisible());
  const before=await p.evaluate(ids=>{
    const e=GameEngine;return {pending:RelationshipDisclosure.list(e,ids.a).options.filter(x=>x.kind==='private').map(x=>x.incident),
      noPenalty:PrivatePartnerDaily.awkward(e,ids.a,ids.b,'qa143-same').ok,affection:e.state.dating[0].affection};
  },ids);
  assert.deepEqual(before,{pending:['qa143-other'],noPenalty:false,affection:90});
  const marriage=await p.evaluate(ids=>{
    const e=GameEngine;e.state.marriages=[];
    e.state.dating[0].male.relationshipOrientation='heterosexual';
    e.state.dating[0].female.relationshipOrientation='heterosexual';
    const out=e.promoteDatingToMarriage('qa143-dating',{personalActorId:ids.a});
    if(!out.ok)return out;
    const row=e.state.privateCompanionThreads.find(t=>t.id==='qa143-same');
    const outside=e.state.privateCompanionThreads.find(t=>t.id==='qa143-other');
    return {ok:true,pair:out.marriage.id,ended:row.endedDay===e.state.day,
      reason:row.endedReason,relationshipMatches:row.endedMarriageId===out.marriage.id,history:row.intimateCount,
      unknownUnchanged:!outside.endedDay,checkCleared:row.nextCheckDay===null};
  },ids);
  assert.equal(marriage.ok,true,marriage.msg);
  assert.deepEqual({...marriage,pair:undefined},{ok:true,pair:undefined,ended:true,reason:'marriage',relationshipMatches:true,history:2,unknownUnchanged:true,checkCleared:true});
  await p.reload({waitUntil:'domcontentloaded'});
  const state=await p.evaluate(({ids,pair})=>{
    const e=GameEngine,r=e.state.privateCompanionThreads.find(t=>t.id==='qa143-same');
    const current=M3Experience.summary(e,ids.a);
    return [r.endedMarriageId===pair,r.intimateCount,current.partner,String(current.together),String(current.unshared)];
  },{ids,pair:marriage.pair});
  assert.deepEqual(state,[true,2,ids.b,'2','1']);
  await p.evaluate(id=>GameUI.showPrivateCompanionDesk({actorId:id}),ids.a);
  assert.equal(await p.locator('[data-pc-thread-row=qa143-same]').count(),0);
  await p.locator('[data-pc-list-mode=ended]').click();
  assert.match(await p.locator('[data-pc-thread-row=qa143-same]').innerText(),/结婚后已结束/);
  assert.equal(await p.locator('[data-pc-thread-row=qa143-other]').count(),0);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'dating profile, shared/not concealed, no penalty, wedding closure and reload');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
