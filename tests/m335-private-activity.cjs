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
   const m=e.state.marriages[0],a=m.male,b=m.female;m.satisfaction=65;b.relationshipConcern='normal';
   for(const x of [a,b])Object.assign(x,{age:32,n2DisclosurePreference:true,n2HearDisclosurePreference:true,countyHouseholdPressure:false});
   const stranger={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'audit-stranger',name:'不应披露的名字',age:31,status:'single'};
   e.state.members=[stranger];
   e.state.m36Experience={['p:'+a.id]:{count:'203',playCount:'200',contestCount:1,trainingPoints:'50'}};
   N2.select(GameUI,a.id);
   PrivateHistory.record(e,m);
   PrivateHistory.recordMany(e,[a,stranger,a]);
   PrivateHistory.recordMany(e,[a,stranger],{count:false,actual:true,unprotected:true});
   N2.save();N2.openOwnProfile(GameUI);return [a.id,b.id,stranger.id];
  });
  const [a,b,c]=people;
  const own=()=>p.evaluate(()=>N2.openOwnProfile(GameUI));
  const ownReport=async()=>{const field=p.locator('#m36Experience');if(!await field.evaluate(el=>el.open))await field.locator('summary').first().click();return p.locator('#m335ExperienceStats');};
  const role=id=>p.evaluate(id=>{N2.select(GameUI,id);N2.save();},id);
  const read=id=>p.evaluate(id=>{const e=GameEngine,q=M3Experience.summary(e,id);return Object.fromEntries(Object.entries(q).map(([k,v])=>[k,typeof v==='bigint'?Number(v):v]));},id);
  assert.deepEqual(await read(a),{partner:b,total:7,together:1,disclosed:0,unshared:2,unclassified:4,protectedCount:6,unprotected:1,outsideUnprotected:1,disclosedUnprotected:0,unsharedUnprotected:1});
  assert.deepEqual(await p.evaluate(id=>[Number(M3Experience.count(GameEngine,id)),Number(M3Experience.indexFor(GameEngine,id))],a),[205,255]);
  const rep=await ownReport();
  // M3.108 (aefdae5): the .m386-total header became the 「累计互动次数」 metric (js/m3Experience.js:280).
  assert.match(await rep.locator('[data-experience-metric=total] dd').innerText(),/^7\s*次/);
  for(const [k,v] of Object.entries({protected:6,unprotected:1,disclosed:0,unshared:2,shared:1}))
    assert.match(await rep.locator('[data-experience-metric='+k+'] dd').innerText(),new RegExp(v+' 次'));
  await rep.getByText('统计说明',{exact:true}).click();
  assert.match(await rep.innerText(),/旧档按默认分类/);
  assert(await rep.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  assert.equal(await p.evaluate(id=>N2Conversation.offer(id,'experience',{confirmed:true}).ok,c),false);
  assert.equal(await p.evaluate(id=>N2Conversation.request(id,'experience').ok,b),false);
  await p.locator('#m335DiscloseExperience').click();
  // M3.120 (7d0fdd7): one confirmation checkbox per offer card instead of a shared #n2ConfessionConfirm.
  await p.locator('[data-m3120-offer=experience] [data-m3120-confirm]').check();
  await p.locator('[data-n2-confess=experience]').click();
  assert.match(await p.locator('#n2ConversationFeedback').innerText(),/同意听取前/);
  assert.equal(await p.evaluate(b=>N2Conversation.offer(b,'experience',{confirmed:true}).ok,b),false);
  const request=await p.evaluate(()=>GameEngine.state.n2Conversation.requests.at(-1).id);
  assert.equal(await p.evaluate(id=>N2Conversation.respond(id,true).ok,request),false);
  await p.evaluate(([a,c])=>{PrivateHistory.recordMany(GameEngine,[N2.lookup(a),N2.lookup(c)],{unprotected:true});N2.save();},[a,c]);
  await role(b);await p.evaluate(()=>N2Conversation.mail(GameUI));
  const mail=p.locator('#n2DisclosureMail');assert.doesNotMatch(await mail.innerText(),/本次新坦白的次数|不应披露的名字/);
  assert.deepEqual(await p.evaluate(([a,b])=>{
    const e=GameEngine,d=RelationshipDisclosure;
    return [d.experienceReaction(e,a,b,0,()=>.4).forgiven,d.experienceReaction(e,a,b,.5,()=>.4).forgiven];
  },[a,b]),[true,false]);
  await p.evaluate(()=>{window.savedRandom343=Math.random;Math.random=()=>.4;});
  await mail.locator('[data-n2-answer=yes]').click();
  await p.evaluate(()=>{Math.random=window.savedRandom343;});
  assert.match(await mail.innerText(),/暂未原谅/);
  assert.match(await mail.innerText(),/使用安全措施：6/);
  assert.match(await mail.innerText(),/未使用安全措施：1/);
  assert.equal(await p.evaluate(()=>GameEngine.state.marriages[0].satisfaction),65);
  assert.match(await mail.innerText(),/本次新坦白的次数：2/);
  assert.match(await mail.innerText(),/所有性行为次数（游戏记录）：7/);
  assert.doesNotMatch(await mail.innerText(),/不应披露的名字/);
  assert.equal(await p.evaluate(id=>N2Conversation.respond(id,true).ok,request),false);
  assert.deepEqual(await read(a),{partner:b,total:8,together:1,disclosed:2,unshared:1,unclassified:4,protectedCount:6,unprotected:2,outsideUnprotected:2,disclosedUnprotected:1,unsharedUnprotected:1});
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await read(a),{partner:b,total:8,together:1,disclosed:2,unshared:1,unclassified:4,protectedCount:6,unprotected:2,outsideUnprotected:2,disclosedUnprotected:1,unsharedUnprotected:1});
  await role(a);assert.equal(await p.evaluate(b=>N2Conversation.offer(b,'experience',{confirmed:true}).ok,b),true);
  await role(b);await p.evaluate(()=>N2Conversation.mail(GameUI));
  await mail.locator('[data-n2-answer=no]').click();assert.equal(await p.evaluate(()=>GameEngine.state.n2Conversation.requests.at(-1).experienceReaction),undefined);assert.deepEqual(await read(a),{partner:b,total:8,together:1,disclosed:2,unshared:1,unclassified:4,protectedCount:6,unprotected:2,outsideUnprotected:2,disclosedUnprotected:1,unsharedUnprotected:1});
  assert.deepEqual(await read(c),{partner:'',total:3,together:null,disclosed:null,unshared:null,unclassified:0,protectedCount:1,unprotected:2,outsideUnprotected:0,disclosedUnprotected:0,unsharedUnprotected:0});
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'actual vs rank, legacy, privacy, frozen disclosure, duplicate/reload');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
