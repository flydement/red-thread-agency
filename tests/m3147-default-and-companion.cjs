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
  const shortcut=p.locator('#m3147CurrentCompanionTalk');
  const confirmation=p.locator('#m352InPerson');
  const submit=confirmation.locator('[type=submit]');
  await shortcut.click();assert(await confirmation.isVisible());assert.equal(await confirmation.locator('[name=party0]:checked,[name=party1]:checked').count(),0);
  await confirmation.locator('[name=party0][value=yes]').check();
  await confirmation.locator('[name=party1][value=no]').check();await submit.click();
  assert.match(await p.locator('#m34InviteFeedback').innerText(),/有人不愿意/);
  assert.equal(await p.evaluate(()=>String(M3Experience.summary(GameEngine,N2.actor().id).total)),'0');
  await p.locator('#m317InviteBack').click();
  await shortcut.click();
  await confirmation.locator('[name=party0][value=yes]').check();await confirmation.locator('[name=party1][value=yes]').check();await submit.click();
  assert.match(await p.locator('#m34InviteFeedback').innerText(),/亲密经历已记录/);
  const settled=await p.evaluate(()=>{
    const e=GameEngine,a=N2.actor(),row=e.state.m36Experience['p:'+a.id],q=M3Experience.summary(e,a.id);
    return [String(q.total),String(q.together),String(q.unshared),row.details386.acts,e.state.privateCompanionThreads[0].intimateCount];
  });
  assert.deepEqual(settled,['1','1','0',{vaginal:'1'},2]);
  assert(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'default one, explicit overrides, recipient confirms, shared record');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
