'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9342/M3/',{waitUntil:'domcontentloaded'});
  const people=await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
   const m=e.state.marriages[0],a=m.male,b=m.female;
   for(const x of [a,b])Object.assign(x,{age:32,n2DisclosurePreference:true,n2HearDisclosurePreference:true,countyHouseholdPressure:false});
   const stranger={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'audit-stranger',name:'不应披露的名字',age:31,status:'single'};
   e.state.members=[stranger];
   e.state.m36Experience={['p:'+a.id]:{count:'103',playCount:'100',trainingPoints:'50'}};
   N2.select(GameUI,a.id);
   PrivateHistory.record(e,m);
   PrivateHistory.recordMany(e,[a,stranger,a]);
   PrivateHistory.recordMany(e,[a,stranger],{count:false,actual:true});
   M3Experience.recordContest(e,a);
   N2.save();N2.openOwnProfile(GameUI);return [a.id,b.id,stranger.id];
  });
  const [a,b,c]=people;
  const own=()=>p.evaluate(()=>N2.openOwnProfile(GameUI));
  const ownReport=async()=>{const field=p.locator('#m36Experience');if(!await field.evaluate(el=>el.open))await field.locator('summary').first().click();return p.locator('#m335ExperienceStats');};
  const role=id=>p.evaluate(id=>{N2.select(GameUI,id);N2.save();},id);
  const read=id=>p.evaluate(id=>{const e=GameEngine,q=M3Experience.summary(e,id);return Object.fromEntries(Object.entries(q).map(([k,v])=>[k,typeof v==='bigint'?Number(v):v]));},id);
  assert.deepEqual(await read(a),{partner:b,total:6,together:1,disclosed:0,unshared:2,unclassified:3});
  assert.deepEqual(await p.evaluate(id=>[Number(M3Experience.count(GameEngine,id)),Number(M3Experience.indexFor(GameEngine,id))],a),[205,255]);
  const rep=await ownReport();assert.match(await rep.innerText(),/6 次[\s\S]*已坦白\s+0 次[\s\S]*未坦白\s+2 次[\s\S]*共同参与 1 次[\s\S]*旧档未分类 3 次/);
  assert(await rep.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  assert.equal(await p.evaluate(id=>N2Conversation.offer(id,'experience',{confirmed:true}).ok,c),false);
  assert.equal(await p.evaluate(id=>N2Conversation.request(id,'experience').ok,b),false);
  await p.locator('#m335DiscloseExperience').click();await p.locator('#n2ConfessionConfirm').check();
  await p.locator('[data-n2-confess=experience]').click();
  assert.match(await p.locator('#n2ConversationFeedback').innerText(),/同意听取前/);
  assert.equal(await p.evaluate(b=>N2Conversation.offer(b,'experience',{confirmed:true}).ok,b),false);
  const request=await p.evaluate(()=>GameEngine.state.n2Conversation.requests.at(-1).id);
  assert.equal(await p.evaluate(id=>N2Conversation.respond(id,true).ok,request),false);
  await p.evaluate(([a,c])=>{PrivateHistory.recordMany(GameEngine,[N2.lookup(a),N2.lookup(c)]);N2.save();},[a,c]);
  await role(b);await p.evaluate(()=>N2Conversation.mail(GameUI));
  const mail=p.locator('#n2DisclosureMail');assert.doesNotMatch(await mail.innerText(),/本次新坦白的次数|不应披露的名字/);
  await mail.locator('[data-n2-answer=yes]').click();
  assert.match(await mail.innerText(),/本次新坦白的次数：2/);
  assert.match(await mail.innerText(),/所有性行为次数（游戏记录）：6/);
  assert.doesNotMatch(await mail.innerText(),/不应披露的名字/);
  assert.equal(await p.evaluate(id=>N2Conversation.respond(id,true).ok,request),false);
  assert.deepEqual(await read(a),{partner:b,total:7,together:1,disclosed:2,unshared:1,unclassified:3});
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await read(a),{partner:b,total:7,together:1,disclosed:2,unshared:1,unclassified:3});
  await role(a);assert.equal(await p.evaluate(b=>N2Conversation.offer(b,'experience',{confirmed:true}).ok,b),true);
  await role(b);await p.evaluate(()=>N2Conversation.mail(GameUI));
  await mail.locator('[data-n2-answer=no]').click();assert.deepEqual(await read(a),{partner:b,total:7,together:1,disclosed:2,unshared:1,unclassified:3});
  assert.deepEqual(await read(c),{partner:'',total:3,together:null,disclosed:null,unshared:null,unclassified:0});
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'actual vs rank, legacy, privacy, frozen disclosure, duplicate/reload');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
