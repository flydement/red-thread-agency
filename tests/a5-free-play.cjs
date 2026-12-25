'use strict';
// Eight free-play loops: 21+, explicit consent, and a refusal path.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.A5FreePlay&&window.N2);
  const o=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state,F=A5FreePlay,o={};
   const mk=(id,name,g,age=28)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:g}),id,name,gender:g,age,job:'教师',orientation:'bisexual',status:'single',arrested:false,needsParentConfirm:false,countyHouseholdPressure:false,privateDailyIntimacyPreference:true,anonymousPreference:true,n2TalkPreference:true});
   const me=mk('me','本人甲','M'),a=mk('a','友人乙','F'),b=mk('b','友人丙','F'),c=mk('c','友人丁','M'),young=mk('young','青年戊','F',19);
   s.members=[me,a,b,c,young];s.friends=[];s.dating=[];s.marriages=[];s.day=40;s.period=2;s.currentScene='nightclub';
   CountyChronicle.setAdults(e,true);N2.select(GameUI,'me');
   for(const p of [a,b,c,young]){N2.recognize(p);N2.gainRapport(p.id,50,{affection:false});}
   const p=N2.profile('me');p.energy=90;p.energyDay=s.day;p.personalBalance=5000;
   const all=(...ids)=>['me',...ids];
   o.young=F.finish('theatre',['young','a'],all('young','a')).ok;
   o.noconsent=F.finish('theatre',['a','b'],['me','a']).ok;
   o.theatre=F.finish('theatre',['a','b'],all('a','b')).ok;
   o.anonSafe=F.finish('anon',['a','b'],[],{}).ok;
   o.anonUp=F.finish('anon',['a','b'],all('a','b'),{upgrade:true}).ok;
   s.currentScene='park';o.street1=F.finish('street',['a','b'],all('a','b')).ok;
   s.day++;p.energyDay=s.day;p.energy=90;s.currentScene='market';o.street2=F.finish('street',['a','b'],all('a','b')).ok;
   s.day++;p.energyDay=s.day;p.energy=90;s.currentScene='teahouse';o.street3=F.finish('street',['a','b'],all('a','b'));
   o.lateInvite=F.finish('late',['a','b'],[],{step:'invite'}).ok;
   s.day++;p.energyDay=s.day;p.energy=90;
   o.lateArrive=F.finish('late',['a','b'],[],{step:'arrive',arriveIds:['a','b']}).ok;
   o.late=F.finish('late',['a','b'],all('a','b'),{step:'settle'}).ok;
   p.a5Trip={to:'sea',from:s.day,back:s.day+3,mate:'a',log:[],night:0};
   o.trip=F.finish('trip',['b'],all('a','b')).ok;
   delete p.a5Trip;
   p.r4Housing88={home:'apartment',mode:'own',start:1,upgrades:{},lastRecovery:0};
   p.a5Gather={day:s.day-1,stayIds:['a','b'],stays:1,total:1};
   o.morning=F.finish('morning',[],all('a','b'),{stay:true}).ok;
   s.privateCompanionThreads=[{id:'t1',participantIds:['me','a'],affinity:70}];
   o.companion=F.finish('companion',['b'],all('a','b'));
   s.neighborAffairs=[
    {id:'n1',participantIds:['me','a'],status:'secret',affection:80},
    {id:'n2',participantIds:['me','b'],status:'secret',affection:80}
   ];
   o.tea=F.finish('tea',[],['me','a','b']);
   return o;
  });
  assert.equal(o.young,false);
  assert.equal(o.noconsent,false);
  assert.equal(o.theatre,true);
  assert.equal(o.anonSafe,true);
  assert.equal(o.anonUp,true);
  assert.equal(o.street1,true);
  assert.equal(o.street2,true);
  assert.equal(o.street3.ok,true);
  assert.equal(o.lateInvite,true);
  assert.equal(o.lateArrive,true);
  assert.equal(o.late,true);
  assert.equal(o.trip,true);
  assert.equal(o.morning,true);
  assert.equal(o.companion.ok,true);
  assert.equal(o.tea.ok,true);
  await page.evaluate(()=>{GameUI.closeModal?.();M3Desk.open('freeplay');});
  assert.match(await page.locator('.a5-freeplay').innerText(),/自由场/);
  assert.match(await page.locator('.a5-freeplay').innerText(),/年满 21 岁/);
  assert.deepEqual(errors,[]);
  console.log('PASS free play loops');
  console.log(JSON.stringify({companion:o.companion,tea:o.tea,street3:o.street3.msg}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
