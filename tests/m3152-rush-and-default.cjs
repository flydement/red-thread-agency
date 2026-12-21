'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:9472/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:32,gender,status:'single',
    willingness:75,n2OutingPreference:undefined,n2TalkPreference:true,countyHouseholdPressure:false,needsParentConfirm:false,job:'职工'});
   const a=mk('sender','M'),b=mk('guest','F'),c=mk('refuses','F');c.n2OutingPreference=false;
   e.state.members=[a,b,c];e.state.n2Outings=[];e.state.marriages=[];e.state.dating=[];e.state.friends=[];
   N2.select(GameUI,a.id);N2.gainRapport(b.id,30);N2.gainRapport(c.id,30);
   N2.profile(a.id).personalBalance=1500;N2.setEnergy(a.id,100);N2.save();
   N2Life.open(GameUI,'invite','','guest');
  });
  const peer=page.locator('#n2LifePeer'),place=page.locator('#n2LifePlace'),agree=page.locator('#n2LifeRushProxy'),rush=page.locator('#n2LifeForceDate');
  const read=()=>page.evaluate(()=>({id:N2.selectedId(),balance:N2.balance('sender','personal'),rows:GameEngine.state.n2Outings,rapport:N2.rapport('guest')}));
  assert(await rush.isDisabled());
  assert.match(await page.locator('#n2LifeRushHint').innerText(),/尚未明确同意/);
  assert.equal(await page.evaluate(()=>N2Life.forceDate('guest','park').ok),false);
  await agree.check();assert(await rush.isEnabled());
  await place.selectOption('teahouse');assert.equal(await agree.isChecked(),false);assert(await rush.isDisabled());
  await peer.selectOption('refuses');assert(await rush.isDisabled());assert(await agree.isDisabled());
  assert.equal(await page.evaluate(()=>N2Life.forceDate('refuses','park',{proxy:true}).ok),false);
  await peer.selectOption('guest');await agree.check();
  const before=await read();
  await page.evaluate(()=>{window._qaSave=GameEngine.saveGame;GameEngine.saveGame=()=>false;});
  await rush.click();assert.match(await page.locator('#n2LifeFeedback').innerText(),/未扣费/);
  assert.deepEqual(await read(),before);
  await page.evaluate(()=>{GameEngine.saveGame=window._qaSave;});
  await rush.click();
  const after=await read();
  assert.equal(after.id,'sender');assert.equal(after.balance,1500-345);assert.equal(after.rows.length,1);
  assert.equal(after.rows[0].status,'done');assert.equal(after.rows[0].replyOnBehalf,true);
  assert.deepEqual(after.rows[0].attendance,['sender','guest']);
  assert.equal(await page.evaluate(()=>N2.lookup('guest').n2OutingPreference===true),false);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await read(),after);
  await page.evaluate(()=>N2Street.openShop(GameUI,'pawn'));
  await page.locator('[data-n2-street=pawnBeauty]').click();
  const stats=()=>page.evaluate(()=>{
   const id=N2.actor().id,e=GameEngine,t=M3Experience.summary(e,id).total;
   return [String(t),String(M386ExperienceDetails.report(e,id,t).categories.vaginal),e.state.m36Experience['p:'+id].details386.acts];
  });
  assert.deepEqual(await stats(),['1','1',{vaginal:'1'}]);
  await page.evaluate(()=>N2.openOwnProfile(GameUI));
  await page.locator('#m36Experience summary').first().click();
  const type=page.locator('#m386ExperienceBreakdown summary').filter({hasText:'类型明细'});
  await type.click();
  const metric=page.locator('#m386ExperienceBreakdown details[open] .m386-metric').filter({has:page.locator('dt').getByText('阴交',{exact:true})});
  assert.match(await metric.innerText(),/1 次/);
  await page.reload({waitUntil:'domcontentloaded'});assert.deepEqual(await stats(),['1','1',{vaginal:'1'}]);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
