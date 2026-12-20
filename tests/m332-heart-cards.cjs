'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',err=>errors.push(err.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9332/M3/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.forced=false;m.spouseIntimacyPrefs={};
    for(const who of [m.male,m.female]){
      Object.assign(who,{age:30,trust:62,countyHouseholdPressure:false,n2TalkPreference:true,privateDailyTalkPreference:true,privateDailyIntimacyPreference:true});
      N2.setEnergy(who.id,60);
    }
    const outsider={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'m332-outsider',age:33,status:'single'};
    e.state.members.push(outsider);
    e.state.day=10;N2.select(GameUI,m.male.id);e.state.money=4242;N2.save();return {a:m.male.id,b:m.female.id,c:outsider.id};
  });
  const pane=p.locator('#m332HeartCards'),invite=p.locator('#m34PartnerInvite');
  const go=(who,day)=>p.evaluate(({who,day})=>{GameEngine.state.day=day;N2.select(GameUI,who);N2.save();},{who,day});
  const openInv=async()=>{await p.locator('#openInboxBtn').click();await p.locator('#m34LifeInvites').click();};
  const open=async()=>{await openInv();await invite.locator('#m332HeartOpen').click();};
  const action=(a,k)=>pane.locator('[data-m332-action='+a+']'+(k?'[data-m332-card='+k+']':''));
  const select=k=>pane.locator('input[value='+k+']').check();
  const rawAct=(action,value)=>p.evaluate(({action,value})=>M3HeartCards.act(action,value),{action,value});
  const inspect=()=>p.evaluate(()=>M3HeartCards.view());
  const pair=()=>p.evaluate(()=>{const m=GameEngine.state.marriages[0];return [m.spouseIntimacyCount||0,m.m34PartnerInvite?.status||'',GameEngine.state.money];});
  await open();await select('tonight');await select('outfit');await action('seal').click();
  assert.deepEqual((await inspect()).myCards,['outfit','tonight']);
  assert.deepEqual(await pair(),[0,'',4242]);
  await p.reload({waitUntil:'domcontentloaded'});await open();assert(await action('unseal').isVisible());
  await action('unseal').click();assert(await action('seal').isVisible());
  await select('tonight');await select('outfit');await action('seal').click();
  await go(ids.c,10);assert.equal(await inspect(),null);assert.equal((await rawAct('seal',['tonight'])).ok,false);
  await go(ids.b,10);await open();
  assert.deepEqual((await inspect()).myCards,[]);assert.equal((await inspect()).otherSubmitted,true);
  assert.doesNotMatch(await pane.innerText(),/只显示你的卡：/);
  await select('wink');await select('tonight');await action('seal').click();
  const matches=pane.locator('.m332-heart-matches');
  assert.match(await matches.innerText(),/把夜晚留给彼此/);
  assert.doesNotMatch(await pane.innerText(),/换装惊喜|一句俏皮话/);
  assert.equal(await p.evaluate(()=>Object.hasOwn(GameEngine.state.marriages[0].m332Cards,'sealed')),false);
  assert.equal((await rawAct('seal',['outfit'])).ok,false);
  assert.deepEqual(await pair(),[0,'',4242]);
  await action('propose','tonight').click();assert.deepEqual(await pair(),[0,'waiting',4242]);
  await go(ids.a,10);await openInv();await invite.locator('[data-m34-act=decline]').click();
  assert.deepEqual(await pair(),[0,'declined',4242]);
  await go(ids.a,11);await open();await pane.locator('#m332SignalChoice').selectOption('song');await action('signalOffer').click();
  assert.equal((await rawAct('signalAccept')).ok,false);
  assert.equal((await rawAct('signalSend')).ok,false);
  await go(ids.b,11);await open();assert.match(await pane.innerText(),/留一首歌给我/);
  await action('signalAccept').click();await action('signalSend').click();assert.deepEqual(await pair(),[0,'waiting',4242]);
  await go(ids.a,11);await openInv();assert.match(await invite.innerText(),/暗号来信.*留一首歌给我/);
  await invite.locator('[data-m34-act=decline]').click();assert.deepEqual(await pair(),[0,'declined',4242]);
  await invite.locator('#m332HeartOpen').click();await action('signalRemove').click();
  assert.equal((await inspect()).code,null);
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'sealed cards, matched-only display, independent invitations, two-party signal, decline');await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
