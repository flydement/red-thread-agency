'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<=390,hasTouch:width<=390}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const seed=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(name,gender)=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,gender,age:30,status:'single',willingness:100,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2FollowupPreference:true,n2OutingPreference:true,n2OutingQuickOptIn:false});
   const a=make('话题测试甲','F'),b=make('熟人测试乙','M'),c=make('测试丙','M');e.state.members=[a,b,c];e.state.day=31;
   N2.select(GameUI,a.id);N2.recognize(b);N2.recognize(c);N2.gainRapport(b.id,49,{affection:false});N2.save();
   return {a:a.id,b:b.id,c:c.id,d:e.state.day,bytes:localStorage.getItem('red_thread_agency_r4_save_v1')};
  });
  const loc=s=>page.locator(s);
  await loc('#n2UnspokenSecretsBtn').click();
  await page.getByRole('button',{name:/交流王者/}).click();
  await page.evaluate(({b})=>N2.contact(GameUI,N2.lookup(b)),seed);
  await loc('[data-n2-say=daily]').click();
  const one=await page.evaluate(({b})=>N2.rapport(b),seed);
  await loc('[data-n2-say=daily]').click();
  assert.equal(await page.evaluate(({b})=>N2.rapport(b),seed),one+3);
  const chat=await page.evaluate(({b,a})=>{
   const e=GameEngine,x=N2.actor(),q=N2.lookup(b);
   const results=['daily','leisure','hometown','workday','future','heart'].map(key=>N2Talk.begin(b,key));
   const repeated=N2.rapport(b),loops=Array.from({length:40},()=>N2Talk.begin(b,'daily'));
   const last=N2Talk.begin(b,'daily');
   q.n2TalkPreference=false;
   const refused=N2Talk.begin(b,'daily');q.n2TalkPreference=true;q.n2FollowupPreference=false;
   const depth=N2Talk.begin(b,'heart');q.n2FollowupPreference=true;
   return {has:N2.conversationKing(x),results:results.map(r=>[r.ok,r.gain]),repeated,final:N2.rapport(b),loops:loops.every(r=>r.ok),bumps:loops.map(r=>r.gain),last:last.gain,refused:refused.ok,depth:depth.ok,
    count:e.state.n2.chatRounds.pairs[JSON.stringify([a,b].sort())].length,bonus:e.evaluateUnspokenSecretBonus(x,q,'hotel').chance};
  },seed);
  assert.ok(chat.has&&chat.loops);
  assert.ok(chat.results.every(([ok,g])=>ok&&g>0));
  assert.ok(chat.repeated<100);assert.equal(chat.bumps[0],3);assert.equal(chat.final,100);assert.equal(chat.last,0);assert.equal(chat.count,6);
  assert.equal(chat.refused,false);assert.equal(chat.depth,false);assert.equal(chat.bonus,0);
  await page.evaluate(({b})=>{N2.select(GameUI,b);},seed);
  await loc('#n2PersonalSettings').click();
  assert.equal(await loc('#n2QuickOutingOptIn').isChecked(),false);
  await loc('#n2QuickOutingOptIn').check();await loc('#n2SaveSettings').click();
  const info=await page.evaluate(({a,b,c,d})=>{
   const e=GameEngine,bal=N2.balance(a,'personal');
   N2.select(GameUI,a);const pending=N2Life.send(c,'park',d);
   const before=N2Life.send(b,'hotel',d);
   GameUI.closeModal();N2Life.open(GameUI,'invite','',b);
   return {pending,pendingState:e.state.n2Outings.at(-1).status,before,bal};
  },seed);
  assert.ok(info.pending.ok);assert.equal(info.pendingState,'invited');assert.equal(info.before.ok,false);
  assert.match(await loc('#n2LifeQuickHint').innerText(),/不代表同意任何私密活动/);
  await loc('#n2LifeSend').click();
  assert.match(await loc('#n2LifeFeedback').innerText(),/仍需当天签到/);
  const res=await page.evaluate(({a,b,d})=>{
   const e=GameEngine,found=e.state.n2Outings.find(r=>r.to===b);
   const conflict=N2Life.send(b,'book',d);
   const p=N2.lookup(b);p.n2OutingPreference=false;
   const blocked=N2Life.send(b,'teahouse',d+1);
   return {found,conflict,blocked,bal:N2.balance(a,'personal')};
  },seed);
  assert.equal(res.found.status,'accepted');assert.deepEqual(res.found.attendance,[]);
  assert.equal(res.conflict.ok,false);assert.equal(res.blocked.ok,false);assert.equal(res.bal,info.bal);
  await page.reload({waitUntil:'domcontentloaded'});
  const loaded=await page.evaluate(({a,b,bytes})=>({status:GameEngine.state.n2Outings.find(r=>r.to===b).status,opt:N2.lookup(b).n2OutingQuickOptIn,has:N2.conversationKing(N2.lookup(a)),same:localStorage.getItem('red_thread_agency_r4_save_v1')===bytes}),seed);
  assert.deepEqual(loaded,{status:'accepted',opt:true,has:true,same:true});
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'repeat a real topic to 100 and keep cap, opt-in-only ordinary invites, refused/locked guards, persistence');
  await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
