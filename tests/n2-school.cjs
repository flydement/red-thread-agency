'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[1280,900]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<500}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9196',{waitUntil:'domcontentloaded'});
  const id=await p.evaluate(()=>{
   const e=GameEngine,s=e.state,a=Object.assign(e.generateRandomCharacter('park',{youngAdult:true,forceRandom:true,gender:'F'}),{
     name:'结业测试',job:'教师',edu:'高中',status:'single',age:30,wealthTier:2,educationHistory:[]
   });
   s.members=[a];s.marriages=[];s.dating=[];s.friends=[];s.money=5000;CountyChronicle.setAdults(e,true);
   e.saveGame();return a.id;
  });
  const l=s=>p.locator(s),go=id=>l('[data-n2-street='+id+']');
  await p.evaluate(id=>N2.select(GameUI,id),id);await l('#n2CommerceStreet').click();
  await go('school').click();assert.match(await l('#modalSheet').innerText(),/当前学历\s*高中/ /* M3.114 shows the current level; target levels are listed per discipline */);
  assert.equal(await l('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  await go('school-course-0').click();assert.match(await l('#modalSheet').innerText(),/个人钱包.*本次应付.*¥1,800/s);
  await go('cancel').click();assert.equal(await p.evaluate(()=>N2.balance()),20000);
  await go('school-course-0').click();
  await p.evaluate(()=>N2.setWalletMode(N2.actor().id,'shared'));
  await go('confirm').click();assert.match(await l('#n2StreetFeedback').innerText(),/钱包已更换.*未扣款/);
  await go('school-course-0').click();assert.match(await l('#modalSheet').innerText(),/共用钱包/);
  await go('confirm').click();assert.match(await l('#n2StreetFeedback').innerText(),/已报名/);
  assert.deepEqual(await p.evaluate(()=>[N2.actor().edu,N2.balance(N2.actor().id,'personal'),GameEngine.state.money]),['高中',20000,3200]);
  await p.reload({waitUntil:'domcontentloaded'});
  await l('#n2CommerceStreet').click();await go('school').click();
  const course=await p.evaluate(()=>N2.profile(N2.actor().id).educationProgram);
  assert.deepEqual(course,{from:'高中',to:'大专',subject:'社会学',days:7,due:await p.evaluate(()=>GameEngine.state.day+7)}); // A5.81: per-discipline enrolment, default 社会学
  assert.equal(await go('school-finish').count(),0);
  await p.evaluate(()=>{GameEngine.state.day+=6;N2Street.school(GameUI);});
  assert.match(await l('#modalSheet').innerText(),/剩 1 天/);
  assert.equal(await p.evaluate(()=>N2Growth.finish().ok),false);
  await p.evaluate(()=>{GameEngine.state.day+=1;N2Street.school(GameUI);});
  await go('school-finish').click();assert.match(await l('#n2StreetFeedback').innerText(),/已结业.*大专/);
  assert.deepEqual(await p.evaluate(()=>[N2.actor().edu,N2.actor().educationHistory.length,GameEngine.state.money,N2Growth.finish().ok]),['大专',1,3200,false]);
  assert.match(await l('#modalSheet').innerText(),/当前学历\s*大专/);
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await p.evaluate(()=>[N2.actor().edu,N2.actor().educationHistory.length,!!N2.profile(N2.actor().id).educationProgram]),['大专',1,false]);
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS',width,height,'school, cancel, wallet changes, shared payment, saved enrollment, due-day and one-time graduation');
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
