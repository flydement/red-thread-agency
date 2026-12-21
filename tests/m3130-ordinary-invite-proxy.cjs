'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<900}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  if(process.env.PROXY_FIXTURE==='1')await p.route(/\/js\/n2Life.js(?:\?|$)/,r=>r.fulfill({path:path.join(__dirname,'../js/n2Life.js'),contentType:'text/javascript'}));
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9453/',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:32,gender,status:'single',
     n2TalkPreference:true,n2OutingPreference:true,n2OutingQuickOptIn:false,willingness:60,needsParentConfirm:false,countyHouseholdPressure:false});
   const people=[make('sender','F'),make('invitee','M'),make('guest2','M'),make('guest3','M')];
   e.state.members=people;e.state.friends=[];e.state.dating=[];e.state.marriages=[];e.state.currentScene='park';
   N2.select(GameUI,'sender');for(const guest of people.slice(1))N2.gainRapport(guest.id,35);
   N2.profile('sender').personalBalance=1000;N2.save();
   N2Life.open(GameUI,'invite','','invitee');
  });
  await p.locator('#n2LifePlace').selectOption('banquet_room');
  const day=await p.locator('#n2LifeDay').inputValue();
  await p.getByRole('button',{name:'寄出普通邀约'}).click();
  assert.equal(await p.locator('#n2LifePlace').inputValue(),'banquet_room');
  assert.equal(await p.locator('#n2LifeDay').inputValue(),day);
  assert.ok(await p.locator('.n2-life-sent').getByText(/¥280/).first().isVisible());
  assert.deepEqual(await p.evaluate(()=>[N2.selectedId(),N2.balance('sender','personal'),GameEngine.state.n2Outings[0].status,GameEngine.state.n2Outings[0].attendance.length]),['sender',1000,'invited',0]);
  await p.evaluate(()=>N2.lookup('invitee').n2OutingPreference=false);
  await p.getByRole('button',{name:'代对方接受'}).click();
  assert.match(await p.locator('#n2LifeFeedback').innerText(),/不愿/);
  await p.evaluate(()=>N2.lookup('invitee').n2OutingPreference=true);
  await p.getByRole('button',{name:'代对方接受'}).click();
  assert.deepEqual(await p.evaluate(()=>[N2.selectedId(),N2.balance('sender','personal'),GameEngine.state.n2Outings[0].status,GameEngine.state.n2Outings[0].attendance.length]),['sender',1000,'accepted',0]);
  await p.evaluate(()=>{GameEngine.state.currentScene='park';});
  assert.match(await p.evaluate(()=>N2Life.attendOnBehalf(GameEngine.state.n2Outings[0].id).msg),/场地/);
  await p.evaluate(()=>{GameEngine.state.currentScene='teahouse';N2Life.open(GameUI,'calendar');});
  await p.getByRole('button',{name:'本人签到'}).click();
  assert.deepEqual(await p.evaluate(()=>[N2.balance('sender','personal'),GameEngine.state.n2Outings[0].attendance]),[1000,['sender']]);
  await p.getByRole('button',{name:'代对方签到并完成活动 · 结算 ¥280'}).click();
  assert.deepEqual(await p.evaluate(()=>[N2.selectedId(),N2.balance('sender','personal'),GameEngine.state.n2Outings[0].status,GameEngine.state.n2Outings[0].attendance]),['sender',720,'done',['sender','invitee']]);
  assert.equal(await p.evaluate(()=>N2Life.attendOnBehalf(GameEngine.state.n2Outings[0].id).ok),false);
  await p.evaluate(()=>N2Life.open(GameUI,'invite','','guest2'));
  await p.locator('#n2LifePlace').selectOption('banquet_room');
  await p.locator('#n2LifeDay').selectOption({index:1});
  const future=await p.locator('#n2LifeDay').inputValue();
  await p.getByRole('button',{name:'寄出普通邀约'}).click();
  assert.equal(await p.locator('#n2LifeDay').inputValue(),future);
  await p.getByRole('button',{name:'代对方谢绝'}).click();
  assert.deepEqual(await p.evaluate(()=>[N2.selectedId(),N2.balance('sender','personal'),GameEngine.state.n2Outings[1].status,GameEngine.state.n2Outings[1].attendance]),['sender',720,'declined',[]]);
  assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS ordinary invitation: four viewports, real invite/attendance UI, same actor and draft, refusal, correct venue, one normal fee');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
