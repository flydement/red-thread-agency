'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',err=>errors.push(err.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9331/M3/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];
    m.forced=false;m.spouseIntimacyPrefs={};m.compatibility=66;m.satisfaction=72;
    for(const who of [m.male,m.female]){
      Object.assign(who,{age:30,trust:62,countyHouseholdPressure:false,n2TalkPreference:true,privateDailyTalkPreference:true,privateDailyIntimacyPreference:true});
      const r=N2.profile(who.id);r.bodyCare={baseScore:500};r.succubusTrainingUntilDay=0;N2.setEnergy(who.id,60);
    }
    e.state.day=10;N2.select(GameUI,m.male.id);e.state.money=4242;N2.save();
    return {a:m.male.id,b:m.female.id};
  });
  const pane=p.locator('#m34PartnerInvite');
  const pick=pane.locator('#m318Option-body');
  const go=(who,day)=>p.evaluate(({who,day})=>{GameEngine.state.day=day;N2.select(GameUI,who);N2.save();},{who,day});
  const open=async()=>{await p.locator('#openInboxBtn').click();await p.locator('#m34LifeInvites').click();};
  const act=(a,k)=>pane.locator('[data-m34-act='+a+']'+(k?'[data-m34-kind='+k+']':''));
  const send=key=>p.evaluate(key=>M3PartnerInvites.act('send','body',key),key);
  const run=action=>p.evaluate(action=>M3PartnerInvites.act(action),action);
  const setBody=(id,s)=>p.evaluate(({id,s})=>{N2.profile(id).bodyCare.baseScore=s;N2.save();},{id,s});
  const setEnergy=(id,ev)=>p.evaluate(({id,ev})=>N2.setEnergy(id,ev),{id,ev});
  const stats=()=>p.evaluate(({a,b})=>{const s=GameEngine.state,m=s.marriages[0];return {a:N2.getEnergy(a),b:N2.getEnergy(b),count:m.spouseIntimacyCount||0,
    mem:m.m331Memories?.length||0,funds:s.money,satisfaction:m.satisfaction,follow:m.m317FollowupDone||0};},ids);
  const baseline=await stats();
  await open();assert(await pick.locator('option[value=unwind]').evaluate(e=>e.disabled));
  assert.match((await send('unwind')).msg,/600/);
  await setBody(ids.a,600);await p.evaluate(()=>M3PartnerInvites.open(GameUI));
  assert(await pick.locator('option[value=unwind]').evaluate(e=>!e.disabled));
  assert(await pick.locator('option[value=pace]').evaluate(e=>e.disabled));
  await pick.selectOption('unwind');assert.match(await pane.locator('#m331BodyQuote').innerText(),/不耗精力/);
  await act('send','body').click();assert.deepEqual(await stats(),baseline);
  assert.match((await run('accept')).msg,/收件人/);
  await go(ids.b,10);await open();await act('decline').click();assert.deepEqual(await stats(),baseline);
  await go(ids.a,11);await setBody(ids.a,900);await open();
  await pick.selectOption('evening');
  const quote=await pane.locator('#m331BodyQuote').innerText();
  assert.match(quote,/−4 精力.*−8 精力/);
  await act('send','body').click();await go(ids.b,11);
  await setBody(ids.a,740);assert.match((await run('accept')).msg,/需达到 750/);
  await setBody(ids.a,900);await setEnergy(ids.b,8);await open();
  assert(await act('accept').isDisabled());
  assert.match((await run('accept')).msg,/精力不足/);
  assert.deepEqual(await stats(),{...baseline,b:8});
  await setEnergy(ids.b,60);await p.evaluate(()=>M3PartnerInvites.open(GameUI));await act('accept').click();
  assert.deepEqual(await stats(),{...baseline,a:56,b:52,count:baseline.count+1});
  await go(ids.a,12);await open();assert(await act('send','checkin').isEnabled());await act('send','checkin').click();
  await go(ids.b,12);await open();await act('accept').click();
  assert.deepEqual(await stats(),{...baseline,a:56,b:52,count:baseline.count+1,satisfaction:75,follow:11});
  // M3.115 (6d5eba3): intimacy adds body wear (bodyWear115), so the accepted evening left the sender at 898.
  assert.equal(await p.evaluate(id=>M3Body.score(id),ids.a),898);
  await go(ids.a,13);assert.match((await send('keepsake')).msg,/需达到 900/);
  await setBody(ids.a,902);assert.equal((await send('keepsake')).ok,true);
  await go(ids.b,13);assert.equal((await run('accept')).ok,true);
  await p.reload({waitUntil:'domcontentloaded'});await open();
  await pane.locator('#m331Memories summary').click();assert.match(await pane.locator('#m331Memories').innerText(),/第 13 天/);
  assert.deepEqual(await stats(),{...baseline,a:54,b:46,count:baseline.count+1,satisfaction:75,follow:11,mem:1});
  await go(ids.a,14);assert.match((await send('keepsake')).msg,/第 20 天/);
  assert.equal((await send('quietNight')).ok,true);
  await go(ids.b,14);await open();await act('counter','boundaries').click();
  assert.match(await pane.innerText(),/边界与期待/);
  assert.equal((await stats()).count,baseline.count+1);
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'body thresholds, two-party confirmation, energy, memory, follow-up and counteroffer');await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
