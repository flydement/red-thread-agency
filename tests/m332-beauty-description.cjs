'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9339/M3/',{waitUntil:'domcontentloaded'});
  const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=name=>({...e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),name,age:32,status:'single',
       intimacyStatus:'experienced',intimacyConfirmed:true,sexualHistoryLocked:true,preferNoIntimacyExperience:true,isUnmarriedPregnant:false});
    const a=make('档案本人'),b=make('其他角色');e.state.members=[a,b];
    N2.select(GameUI,a.id);
    Object.assign(N2.profile(a.id),{personalBalance:6500,hotelCount:4,bodyFeastCount:3,bodyCare:{baseScore:650}});
    N2.save();N2Street.openShop(GameUI,'beauty');return {a:a.id,b:b.id};
  });
  const item='beauty-selfDescription',btn=key=>p.locator('[data-n2-street="'+key+'"]');
  const read=()=>p.evaluate(id=>{
    const e=GameEngine,a=N2.lookup(id),profile=N2.profile(id);
    return {money:N2.balance(id,'personal'),agency:e.state.money,status:PrivateHistory.status(a,e),
      intimacyConfirmed:a.intimacyConfirmed,sexualHistoryLocked:a.sexualHistoryLocked,original:a.intimacyStatus,pref:a.preferNoIntimacyExperience,
      hotel:profile.hotelCount,feast:profile.bodyFeastCount,score:M3Body.score(id),preg:a.isUnmarriedPregnant,history:M3Body.history(id)};
  },ids.a);
  const before=await read();
  // M3.114 (e28b268): purchases without a custom dialog complete on the button (js/n2Street.js:84-94), no beauty-confirm step.
  assert.match(await p.locator('#n2StreetPanel').innerText(),/5,000/);
  assert.equal(await p.evaluate(id=>M3Beauty.buy(id,'selfDescription','shared').ok,ids.a),false);
  assert.deepEqual(await read(),before);
  await btn(item).click();await p.waitForFunction(id=>N2.balance(id,'personal')===1500,ids.a);assert(await btn(item).isDisabled());
  const after={...before,money:1500};assert.deepEqual(await read(),after);
  assert.equal(await p.evaluate(id=>M3Beauty.buy(id,'selfDescription','personal').ok,ids.a),false);
  await btn('beauty-description').click();assert(await p.locator('#m332SelfDescription').isVisible());
  await p.locator('#m332SelfDescription').selectOption('none');await p.locator('#m332SelfDescriptionSave').click();
  await p.evaluate(()=>N2.openOwnProfile(GameUI)); // the saved line is shown on the profile page
  assert.equal(await p.locator('#n2OwnExperienceLine').innerText(),'自述无性经历');
  const separate=await p.evaluate(()=>{
    const cap=document.getElementById('n2OwnExperienceCaption'),val=document.getElementById('n2OwnExperienceLine');
    return cap.nextElementSibling.tagName==='BR'&&val.getBoundingClientRect().top>cap.getBoundingClientRect().top;
  });assert(separate);
  assert.deepEqual(await read(),after);
  await p.reload({waitUntil:'domcontentloaded'});await p.evaluate(()=>N2.openOwnProfile(GameUI));
  assert.equal(await p.locator('#n2OwnExperienceLine').innerText(),'自述无性经历');
  assert.deepEqual(await read(),after);
  await p.evaluate(id=>{N2.select(GameUI,id);N2.profile(id).personalBalance=4999;N2Street.openShop(GameUI,'beauty');},ids.b);
  assert(await btn(item).isDisabled());
  assert.equal(await p.evaluate(id=>M3Beauty.updateSelfDescription(id,'hidden').ok,ids.a),false);
  await p.evaluate(()=>{CountyChronicle.setAdults(GameEngine,false);N2Street.openShop(GameUI,'beauty');});
  assert.equal(await btn(item).count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'purchase, line break, immutable statistics, private self-description, actor isolation and reload');await p.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
