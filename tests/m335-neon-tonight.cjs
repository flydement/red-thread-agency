'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',err=>errors.push(err.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9338/M3/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
   const m=e.state.marriages[0],a=m.male,s=m.female;
   const b={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'neon-335-b',name:'夜市乙',age:30,status:'single'};
   for(const x of [a,b,s])Object.assign(x,{age:30,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true,privateDailyIntimacyPreference:true});
   e.state.members.push(b);e.state.period=2;e.state.day=14;N2.select(GameUI,a.id);N2Town.travel('nightmarket');N2.recognize(b);N2.gainRapport(b.id,49);N2.save();
   return {a:a.id,b:b.id,s:s.id};
  });
  const pane=p.locator('#m332NightMeet'),tonight=pane.locator('#m335Tonight'),btn=k=>pane.locator('[data-m332-night='+k+']');
  const open=async()=>{await p.evaluate(()=>N2Gossip.open(GameUI,N2Town.host().id));await p.locator('#m332NightOpen').click();};
  const role=async(who,day)=>{await p.evaluate(({who,day})=>{if(day)GameEngine.state.day=day;N2.select(GameUI,who);N2Town.travel('nightmarket');N2.save();},{who,day});await open();};
  const action=(action,value)=>p.evaluate(({action,value})=>M3NeonMeet.act(action,value),{action,value});
  const choose=async id=>{await pane.locator('#m332NightTarget').selectOption(id);await btn('pick').click();};
  const stats=()=>p.evaluate(ids=>{
    const e=GameEngine,s=e.state,m=s.marriages[0];
    return {experiences:[ids.a,ids.b,ids.s].map(id=>M3Experience.count(e,id).toString()),
     mails:s.n2Conversation?.requests?.length||0,outings:s.n2Outings?.length||0,
     marriages:s.marriages.map(m=>m.id),satisfaction:m.satisfaction,privateRows:s.privateCompanions?.length||0,
     spouseCount:m.spouseIntimacyCount||0,secretChildren:s.secretFamilyRecords?.length||0};
  },ids);
  const start=async(day)=>{
    await role(ids.a,day);await choose(ids.b);await role(ids.b);await choose(ids.a);await btn('line').first().click();
  };
  await start(14);
  assert.match(await tonight.innerText(),/50\/55/);assert.equal(await btn('tonightOffer').count(),0);
  assert.equal((await action('tonightOffer')).ok,false);
  await p.evaluate(a=>N2.gainRapport(a,10),ids.a);await open();
  await btn('tonightOffer').click();
  assert.equal((await action('tonightAccept')).ok,false);
  await role(ids.a);await btn('tonightAccept').click();
  const prior=await stats();
  await btn('tonightPrivate').click();assert.deepEqual(await stats(),prior);
  await role(ids.b);await btn('tonightStop').click();assert.deepEqual(await stats(),prior);
  assert.equal((await action('tonightPrivate')).ok,false);
  await start(15);
  await btn('tonightOffer').click();await role(ids.a);await btn('tonightAccept').click();await btn('tonightPrivate').click();
  await p.reload({waitUntil:'domcontentloaded'});await open();
  assert.match(await tonight.innerText(),/你已确认/);assert.deepEqual(await stats(),prior);
  await role(ids.s);
  assert.equal(await tonight.count(),0);assert.equal((await action('tonightPrivate')).ok,false);
  await role(ids.b);await btn('tonightPrivate').click();
  const expected={...prior,experiences:prior.experiences.map((x,i)=>i===2?x:(BigInt(x)+1n).toString())};
  assert.deepEqual(await stats(),expected);
  assert.match(await tonight.innerText(),/没有发送伴侣通知/);
  assert.equal((await action('tonightPrivate')).ok,false);assert.deepEqual(await stats(),expected);
  await role(ids.a,16);assert.equal(await tonight.count(),0);
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'rapport gate, distinct assent, withdraw, reload, private counts, no spouse notification');
  await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
