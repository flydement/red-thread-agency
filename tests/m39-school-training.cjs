'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9317',{waitUntil:'domcontentloaded'});
  const ids=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=name=>({...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),
     name,age:31,edu:'高中',educationHistory:[],status:'single',isUnmarriedPregnant:false,intimacyStatus:'none',intimacyConfirmed:false,sexualHistoryLocked:false});
   const a=make('进修报名人'),b=make('另一位学员');
   e.state.members=[a,b];e.state.friends=[];e.state.dating=[];e.state.marriages=[];e.state.day=14;e.state.money=300000;
   N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=130000;
   // An existing education enrollment must run independently.
   N2.profile(a.id).educationProgram={from:'高中',to:'大专',due:21};N2.save();return [a.id,b.id];
  });
  const btn=id=>page.locator('[data-n2-street='+id+']');
  const school=()=>page.evaluate(()=>N2Street.school(GameUI));
  const setDay=day=>page.evaluate(day=>{GameEngine.state.day=day;N2.save();N2Street.school(GameUI);},day);
  const read=()=>page.evaluate(id=>{
   const e=GameEngine,a=N2.lookup(id),xp=M3Experience,t=xp.trainingStats(e,id);
   return {degree:a.edu,history:a.educationHistory,education:N2.profile(id).educationProgram,
     personal:N2.balance(id,'personal'),office:e.state.money,actual:Number(xp.count(e,id)),index:Number(xp.indexFor(e,id)),
     classes:Number(t.courses),plan:xp.trainingCourse(e,id),private:PrivateHistory.status(a,e)};
  },ids[0]);
  const initial=await read();
  assert.deepEqual([initial.actual,initial.index,initial.classes,initial.private],[0,0,0,'none']);
  assert.deepEqual(await page.evaluate(()=>M3Experience.trainingTiers.map(t=>[t.points,t.price,t.days])),
   [[10,2000,1],[50,10000,2],[100,20000,3],[250,50000,5],[500,100000,7]]);
  await school();await page.locator('#m39SchoolTraining > summary').click();
  await btn('knowledge-500').click();assert.match(await page.locator('#n2StreetPanel').innerText(),/学习 7 天后回学校领取 500 点/);
  await btn('trainingBack').click();assert.deepEqual(await read(),initial);
  await btn('knowledge-500').click();await btn('trainingPay').click();
  assert.match(await page.locator('#n2StreetFeedback').innerText(),/第 21 天起/);
  const enrolled={...initial,personal:30000,plan:{points:500,due:21,remaining:7}};
  assert.deepEqual(await read(),enrolled);
  assert.equal(await btn('trainingFinish').count(),0);
  assert.equal(await page.evaluate(id=>M3Experience.finishTraining(id).ok,ids[0]),false);
  await page.reload({waitUntil:'domcontentloaded'});
  await setDay(20);assert.deepEqual(await read(),{...enrolled,plan:{...enrolled.plan,remaining:1}});
  assert.equal(await btn('trainingFinish').count(),0);
  await setDay(21);assert.deepEqual(await read(),{...enrolled,plan:{...enrolled.plan,remaining:0}});
  await page.evaluate(([a,b])=>{N2.select(GameUI,b);N2Street.school(GameUI);},ids);
  assert.equal(await btn('trainingFinish').count(),0);
  assert.equal(await page.evaluate(id=>M3Experience.finishTraining(id).ok,ids[0]),false);
  await page.evaluate(id=>{N2.select(GameUI,id);N2Street.school(GameUI);},ids[0]);
  await btn('trainingFinish').click();
  assert.match(await page.locator('#n2StreetFeedback').innerText(),/指数 \+500.*培训 \+1 次/);
  const graduated={...enrolled,index:500,classes:1,plan:null};
  assert.deepEqual(await read(),graduated);
  assert.equal(await page.evaluate(id=>M3Experience.finishTraining(id).ok,ids[0]),false);
  await page.reload({waitUntil:'domcontentloaded'});assert.deepEqual(await read(),graduated);
  await page.evaluate(()=>N2.openOwnProfile(GameUI));
  assert.match(await page.locator('#m36Experience > summary').innerText(),/500 点/);
  await page.locator('#m36Experience > summary').click();
  assert.match(await page.locator('#m36Experience').innerText(),/实际性经历 0 次.*培训加分 500 点/s);
  await page.getByText('履历与当前关系',{exact:true}).click();
  assert.match(await page.locator('#m39ProfileTraining').innerText(),/性知识培训\s*1\s*次/);
  await school();await page.locator('#m39SchoolTraining > summary').click();
  assert(await btn('knowledge-500').isDisabled());
  assert(await page.locator('#n2StreetPanel').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',width,height,'5 tiers, 7-day wait, manual claim, reload, no change to education or actual encounters');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
