'use strict';
// An accepted invitation stays in 个人来信 and leads the person to the place, the sign-in and, when missed, a new invitation.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,700],[390,844],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.GameUI?.world&&window.N2Life?.dueToday);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');const s=e.state;s.day=20;s.period=1;
   const mk=(id,g)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender:g,youngAdult:true}),id,name:id,gender:g,age:30,status:'single',willingness:80,needsParentConfirm:false,countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true});
   s.members=[mk('本人','F'),mk('友甲','M'),mk('友乙','F'),mk('友丙','M')];N2.select(GameUI,'本人');for(const id of ['友甲','友乙','友丙'])N2.recognize(N2.lookup(id));N2.profile('本人').personalBalance=5000;
   const row=(id,from,place,day,status)=>({id,from,to:'本人',place,day,status,created:19,source:'personal',attendance:[],auto:true,counts:true});
   s.n2Outings=[row('t1','友甲','park',20,'invited'),row('t2','友乙','book',22,'accepted'),row('t3','友丙','teahouse',18,'accepted')];s.currentScene='market';e.saveGame();N2Life.open(GameUI,'inbox');
  });
  const el=q=>p.locator('#n2Life '+q),due=el('#n2LifeDue');
  let text=await due.innerText();assert.match(text,/第 22 天去「.+」签到，还有 2 天/);assert.match(text,/错过了 · 重新约/);assert.equal(await el('[data-n2-life-act=attend]').count(),0);
  await el('[data-n2-life-act=accept]').click();assert.match(await el('#n2LifeFeedback').innerText(),/今天就可以赴约/);
  text=await due.innerText();assert.match(text,/2 场/);assert.match(text,/就是今天：先去「.+」，再点「本人签到」/);
  assert.equal(await p.evaluate(()=>N2Life.dueToday('本人')),1);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+width+'due.png'});
  assert.equal(await el('[data-n2-life-act=attend]').isDisabled(),true);
  await p.evaluate(()=>GameUI.closeModal());assert.match(await p.locator('[data-n2-life=inbox]').first().innerText(),/今天有约/);
  await p.evaluate(()=>N2Life.open(GameUI,'inbox'));
  await el('#n2LifeDue [data-n2-life-venue]').click();assert.equal(await p.evaluate(()=>GameEngine.state.currentScene),'park');
  assert.match(await due.innerText(),/已到「.+」，点「本人签到」就算赴约/);
  await el('[data-n2-life-act=attend]').click();assert.match(await el('#n2LifeFeedback').innerText(),/活动完成/);
  assert.equal(await p.evaluate(()=>N2Life.dueToday('本人')),0);assert.equal(await due.locator('[data-n2-moment=t1]').count(),1);
  // Tonight's tea house booking leads there too.
  await p.evaluate(()=>{GameEngine.state.m334TeaEvenings=[{id:'tea-x',kind:'tonight',day:20,ids:['友乙','本人'],host:'友乙',status:'accepted',accepted:['友乙','本人'],checked:[]}];N2Life.open(GameUI,'inbox');});
  assert.match(await due.innerText(),/老街茶馆/);await el('#n2LifeDue [data-n2-life-venue=teahouse]').click();
  assert.equal(await p.evaluate(()=>GameEngine.state.currentScene),'teahouse');await el('[data-n2-life-tea]').click();assert.match(await p.locator('#modalSheet').innerText(),/友乙/);
  await p.evaluate(()=>N2Life.open(GameUI,'inbox'));
  assert.equal(await p.locator('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
  await el('[data-n2-life-again]').click();assert.deepEqual([await el('#n2LifePeer').inputValue(),await el('#n2LifePlace').inputValue()],['友丙','teahouse']);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,'a5 letter due: accepted stays, travel, sign in, tea booking, missed and home tile');
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
