'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}});
  page.setDefaultTimeout(8000);const errors=[];
  page.on('pageerror',err=>errors.push(err.message));page.on('dialog',d=>d.accept());
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9181',{waitUntil:'domcontentloaded'});
  const ids=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   const newP=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
     name,gender,age:29,orientation:'hetero',status:'single',willingness:80,needsParentConfirm:false,isUnmarriedPregnant:false
   });
   const a=newP('个人甲','M'),b=newP('个人乙','F'),c=newP('无关丙','F');
   e.state.members=[a,b,c];e.state.money=5000;e.saveGame();
   N2.select(GameUI,a.id);N2.talk(b);return [a.id,b.id,c.id];
  });
  const [a,b,c]=ids;
  const el=s=>page.locator(s);
  const snap=()=>page.evaluate(([a,b])=>({roles:GameEngine.state.n2Outings?.map(r=>[r.status,r.attendance.length]),a:N2.profile(a).balance,b:N2.profile(b).balance,office:GameEngine.state.money,rapport:N2.rapport(N2.actor()?.id===a?b:a)}),ids);
  const switchTo=async id=>{await el('#n2ActorButton').click();await el('#n2ActorSelect').selectOption(id);await el('#n2ActorConfirm').click();};
  await el('[data-n2-life=invite]').click();
  assert.equal(await el('#n2LifePeer option').count(),1);
  await el('#n2LifePlace').selectOption('teahouse');await el('#n2LifeSend').click();
  assert.match(await el('#n2LifeFeedback').innerText(),/邀约已寄出/);
  const before=await snap();
  assert.deepEqual(before.roles,[['invited',0]]);
  const rid=await page.evaluate(()=>GameEngine.state.n2Outings[0].id);
  await el('#n2LifeClose').click();
  await switchTo(c);
  assert.equal(await page.evaluate(id=>N2Life.decide(id,'accept').ok,rid),false);
  await el('[data-n2-life=inbox]').click();
  assert.equal(await el('[data-n2-life-act=accept]').count(),0);await el('#n2LifeClose').click();
  await switchTo(b);
  await el('[data-n2-life=inbox]').click();await el('[data-n2-life-act=accept]').click();
  assert.match(await el('#n2LifeFeedback').innerText(),/已接受/);
  await el('[data-n2-life-tab=calendar]').click();
  assert.match(await el('.n2-life-week').innerText(),/茶馆小聚 · 个人甲/);
  assert.equal(await el('#modalSheet').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
  await (async()=>{await page.evaluate(()=>{const r=GameEngine.state.n2Outings.at(-1);GameEngine.state.currentScene=N2Moments.scripts[r.place].scene;});await el('[data-n2-life-tab=calendar]').click();})(); // M3.195 (163544b): sign-in is only possible on site
  await el('[data-n2-life-act=attend]').click();
  assert.match(await el('#n2LifeFeedback').innerText(),/等待另一位/);
  assert.deepEqual(await snap(),{...before,roles:[['accepted',1]]});
  await el('#n2LifeClose').click();await switchTo(a);
  await el('[data-n2-life=calendar]').click();
  await page.evaluate(id=>{N2.profile(id).personalBalance=0;N2.save();},a);
  await (async()=>{await page.evaluate(()=>{const r=GameEngine.state.n2Outings.at(-1);GameEngine.state.currentScene=N2Moments.scripts[r.place].scene;});await el('[data-n2-life-tab=calendar]').click();})(); // M3.195 (163544b): sign-in is only possible on site
  await el('[data-n2-life-act=attend]').click();
  assert.match(await el('#n2LifeFeedback').innerText(),/个人钱包余额不足/);
  assert.deepEqual((await snap()).roles,[['accepted',1]]);
  await page.evaluate(({id,balance})=>{N2.profile(id).personalBalance=balance;N2.save();},{id:a,balance:before.a});
  await (async()=>{await page.evaluate(()=>{const r=GameEngine.state.n2Outings.at(-1);GameEngine.state.currentScene=N2Moments.scripts[r.place].scene;});await el('[data-n2-life-tab=calendar]').click();})(); // M3.195 (163544b): sign-in is only possible on site
  await el('[data-n2-life-act=attend]').click();
  assert.match(await el('#n2LifeFeedback').innerText(),/活动完成/);
  const after=await snap();assert.deepEqual(after,{...before,roles:[['done',2]],a:before.a-45,rapport:before.rapport+18});
  assert.equal(await page.evaluate(id=>N2Life.decide(id,'attend').ok,rid),false);
  await el('[data-n2-life-tab=journal]').click();assert.match(await el('#n2Life').innerText(),/已完成/);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await snap(),after);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'signed private calendar, identity isolation, personal payment and persistence');
  await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
