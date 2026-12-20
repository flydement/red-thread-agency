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
   const b={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'neon-335-b',name:'夜市乙',gender:'F',age:30,status:'single'};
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
  await role(ids.a,14);
  await pane.locator('#m336NightSearch').fill('夜市乙');
  await pane.locator('#m336NightGender').selectOption('M');
  assert.equal(await pane.locator('#m332NightTarget').isDisabled(),true);
  await pane.locator('#m336NightGender').selectOption('F');
  await pane.locator('#m336NightStatus').selectOption({label:'已婚'});
  assert.equal(await pane.locator('#m332NightTarget').isDisabled(),true);
  await pane.locator('#m336NightStatus').selectOption({label:'未显示伴侣'});
  assert.match(await pane.locator('#m332NightTarget option').last().innerText(),/夜市乙 · 女 · 30 岁/);
  await pane.locator('#m332NightTarget').selectOption(ids.b);
  const avatar=pane.locator('#m337NightPreview button');
  assert.equal(await avatar.locator('.avatar-thumb').count(),1);
  await avatar.click();
  assert.match(await p.locator('#modalSheet h2').innerText(),/人物资料 · 夜市乙/);
  await p.getByRole('button',{name:'返回霓虹舞邀'}).click();
  assert.equal(await pane.locator('#m332NightTarget').inputValue(),ids.b);
  assert.equal(await pane.locator('#m336NightStatus').inputValue(),'未显示伴侣');
  assert.equal(await p.evaluate(a=>Object.hasOwn(GameEngine.state.m332NightMeet?.picks||{},a),ids.a),false);
  await choose(ids.b);
  assert.equal(await pane.locator('#m336NightSearch').inputValue(),'夜市乙');
  assert.equal(await pane.locator('#m332NightTarget').inputValue(),ids.b);
  await role(ids.b);await choose(ids.a);assert.equal(await pane.locator('article .m337-night-portrait').count(),1);await btn('line').first().click();
  assert.match(await tonight.innerText(),/50\/55/);assert.equal(await btn('tonightOffer').count(),0);
  assert.equal((await action('tonightOffer')).ok,false);
  await p.evaluate(a=>N2.gainRapport(a,10),ids.a);await open();
  const boxes=tonight.getByRole('checkbox');
  const active=()=>p.evaluate(()=>N2.actor().id);
  const begin=async()=>{
    await btn('tonightOffer').click();
    assert.equal(await boxes.count(),2);
    assert.equal(await boxes.first().isChecked(),false);
    assert.equal(await boxes.last().isChecked(),false);
    assert.equal(await btn('tonightConfirmDate').isDisabled(),true);
    assert.equal((await action('tonightConfirmDate',[ids.a,ids.a])).ok,false);
    await boxes.first().check();assert.equal(await btn('tonightConfirmDate').isDisabled(),true);
    await boxes.last().check();await btn('tonightConfirmDate').click();
    assert.equal(await active(),ids.b);
    assert.equal(await boxes.first().isChecked(),false);assert.equal(await boxes.last().isChecked(),false);
    assert.equal(await btn('tonightConfirmPrivate').isDisabled(),true);
  };
  const prior=await stats();
  await begin();
  await boxes.first().check();
  assert.equal(await btn('tonightConfirmPrivate').isDisabled(),true);
  await btn('tonightStop').click();assert.deepEqual(await stats(),prior);
  assert.equal((await action('tonightConfirmPrivate',[ids.a,ids.b])).ok,false);
  await start(15);
  await begin();
  await boxes.first().check();await p.reload({waitUntil:'domcontentloaded'});await open();
  assert.equal(await boxes.first().isChecked(),false);assert.deepEqual(await stats(),prior);
  await role(ids.s);
  assert.equal(await tonight.count(),0);assert.equal((await action('tonightConfirmPrivate',[ids.a,ids.b])).ok,false);
  await role(ids.b);
  await boxes.first().check();await boxes.last().check();
  await p.evaluate(id=>{N2.lookup(id).privateDailyIntimacyPreference=false;},ids.a);
  await btn('tonightConfirmPrivate').click();
  assert.match(await pane.getByRole('status').innerText(),/未接受/);assert.deepEqual(await stats(),prior);
  await p.evaluate(id=>{N2.lookup(id).privateDailyIntimacyPreference=true;},ids.a);
  await btn('tonightConfirmPrivate').click();
  assert.equal(await active(),ids.b);
  const expected={...prior,experiences:prior.experiences.map((x,i)=>i===2?x:(BigInt(x)+1n).toString())};
  assert.deepEqual(await stats(),expected);
  assert.match(await tonight.innerText(),/没有发送伴侣通知/);
  assert.equal((await action('tonightConfirmPrivate',[ids.a,ids.b])).ok,false);assert.deepEqual(await stats(),expected);
  await role(ids.a,16);assert.equal(await tonight.count(),0);
  await p.evaluate(id=>N2Relations.open(GameUI,N2.lookup(id)),ids.b);
  const request=p.locator('#n2AdultRequests');
  if(!await request.evaluate(el=>el.open))await request.locator('summary').click();
  await request.locator('[data-n2-adult-act=pc_social]').click();
  assert.match(await p.locator('#n2RelativeFeedback').innerText(),/聊聊近况/);

  await open();
  assert.equal((await action('pickPeer',ids.b)).ok,false);
  await choose(ids.b);
  assert.equal(await btn('line').count(),0);
  await p.reload({waitUntil:'domcontentloaded'});await open();
  assert.equal(await btn('pickPeer').isVisible(),true);
  assert.equal((await action('pickPeer',ids.s)).ok,false);
  await btn('pickPeer').click();
  assert.equal(await active(),ids.a);
  assert.match(await pane.innerText(),/互选成功/);
  assert.equal(await btn('line').count(),3);
  assert.equal((await action('pickPeer',ids.b)).ok,false);
  assert.deepEqual(await stats(),expected);
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+2));assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'combined filters, same-window confirmation, refusal, reload, private counts');
  await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
