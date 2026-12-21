'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9460/',{waitUntil:'domcontentloaded'});
  const result=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const mk=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),
      id,name:id,age:30,gender,status:'dating',n2TalkPreference:true,privateDailyTalkPreference:true,privateDailyIntimacyPreference:true,countyHouseholdPressure:false});
    const a=mk('林晓薇','F'),b=mk('叶文博','M'),c=mk('其他人','M'),child={...c,id:'minor',age:17};
    e.state.members=[{...c,status:'single'}];e.state.friends=[];e.state.marriages=[];
    e.state.dating=[{id:'qa147-dating',male:b,female:a,affection:95}];
    e.state.privateCompanionThreads=[{id:'qa147-legacy',participantIds:[a.id,b.id],affinity:100,intimateCount:2,originalLinks:[]}];
    N2.select(GameUI,a.id);for(const who of [a,b])N2.setEnergy(who.id,100);
    const d=M386ExperienceDetails;
    const scratch=()=>document.createElement('div');
    const read=(people,input)=>{
      const el=scratch();el.innerHTML=d.activityMarkup(e,people);
      if(input)el.querySelector('[value='+input+']').checked=true;
      return d.withActivity(e,people,el,()=>d.settled(e,people,1,1,'companion').get(people[0].id).acts);
    };
    const cases={default:read([a,b]),custom:read([a,b],'hand'),unconfirmed:read([a,b],'intoxication'),inapplicable:read([b,c])};
    const forbidden=PrivateHistory.recordMany(e,[a,child]);
    N2.save();GameUI.showPrivateCompanionDesk({actorId:a.id,threadId:'qa147-legacy'});
    return {cases,forbidden};
  });
  assert.deepEqual(result,{cases:{default:{vaginal:'1'},custom:{hand:'1'},unconfirmed:{},inapplicable:{}},forbidden:false});
  const shortcut=p.locator('#m3147CurrentCompanionTalk'),confirmation=p.locator('#m3148CurrentForm');
  const submit=confirmation.locator('[type=submit]'),checks=confirmation.locator('[name=m3148Consent]');
  const global=p.locator('#modalSheet');
  await shortcut.click();assert(await confirmation.isVisible());assert.equal(await checks.count(),2);
  assert.equal(await confirmation.locator('[name=m3148Consent]:checked').count(),0);
  await checks.first().check();assert(await submit.isDisabled());
  await confirmation.locator('#m3148CurrentCancel').click();
  assert.equal(await p.evaluate(()=>String(M3Experience.summary(GameEngine,N2.actor().id).total)),'0');
  await p.evaluate(()=>{
    const e=GameEngine,c=M3PartnerInvites.view();
    c.pair.m34PartnerInvite={kind:'outing',from:c.other.id,to:c.own.id,day:c.day,status:'waiting',option:'walk'};
  });
  await shortcut.click();await checks.first().check();await checks.last().check();
  await p.evaluate(()=>{window._qaSave148=GameEngine.saveGame;GameEngine.saveGame=()=>false;});
  await submit.click();
  assert.match(await p.locator('#m3148CurrentResult').innerText(),/存档未写入/);
  assert.deepEqual(await p.evaluate(()=>{const a=N2.actor(),e=GameEngine;return [String(M3Experience.summary(e,a.id).total),e.state.privateCompanionThreads[0].intimateCount,N2.getEnergy(a.id)];}),['0',2,100]);
  await p.evaluate(()=>{GameEngine.saveGame=window._qaSave148;});
  await shortcut.click();await checks.first().check();await checks.last().check();await submit.click();
  assert.match(await p.locator('#m3148CurrentResult').innerText(),/累计 3 次/);
  assert.match(await p.locator('[data-pc-thread-row=qa147-legacy] .pc-thread-count').innerText(),/3/);
  assert.equal(await global.isVisible(),false);
  assert.equal(await p.locator('#m34PartnerInvite').count(),0);
  assert.deepEqual(await p.evaluate(()=>{const r=M3PartnerInvites.view().entry;return [r.kind,r.status];}),['outing','waiting']);
  const settled=await p.evaluate(()=>{
    const e=GameEngine,a=N2.actor(),row=e.state.m36Experience['p:'+a.id],q=M3Experience.summary(e,a.id);
    return [String(q.total),String(q.together),String(q.unshared),row.details386.acts,e.state.privateCompanionThreads[0].intimateCount];
  });
  assert.deepEqual(settled,['1','1','0',{vaginal:'1'},3]);
  assert(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'default one, explicit overrides, inline dual confirmation, failed-save rollback, shared record, no invite popup');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
