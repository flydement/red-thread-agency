'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const info=await page.evaluate(()=>{
   const eng=GameEngine;eng.enterSandbox('fresh');eng.state.day=17;
   const make=(name,gender)=>({...eng.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),name,gender,age:30,status:'single',countyHouseholdPressure:false,n2TalkPreference:true,n2OutingPreference:true});
   const a=make('本人甲','F'),b=make('朋友乙','M');eng.state.members=[a,b];N2.select(GameUI,a.id);N2.recognize(b);N2.setEnergy(a.id,95);
   return {a:a.id,b:b.id,day:eng.state.day,money:N2.balance(a.id,'personal'),office:eng.state.money,old:localStorage.getItem('red_thread_agency_m3_save_v1')};
  });
  const l=s=>page.locator(s);
  await l('#n2UnspokenSecretsBtn').click();await page.getByRole('button',{name:/精打细算/}).click();await page.getByRole('button',{name:/街坊能手/}).click();
  await page.evaluate(({b})=>N2Life.open(GameUI,'invite','',b),info);
  assert.match(await l('#n2LifePlace option[value=teahouse]').innerText(),/¥36/);
  assert.match(await l('#n2LifePlace option[value=book]').innerText(),/¥56/);
  await l('#n2LifePlace').selectOption('teahouse');await l('#n2LifeSend').click();
  const sent=await page.evaluate(({a})=>({r:GameEngine.state.n2Outings.at(-1),money:N2.balance(a,'personal')}),info);
  assert.equal(sent.money,info.money);assert.equal(sent.r.status,'invited');assert.equal(sent.r.thriftyFare,true);
  await page.evaluate(({a})=>{N2.removeUnspokenSecret(a,'精打细算');N2.save();},info);
  await page.reload({waitUntil:'domcontentloaded'});
  const result=await page.evaluate(({a,b,id})=>{
   N2.select(GameUI,b);const accepted=N2Life.decide(id,'accept');N2Town.travel('teahouse');
   const first=N2Life.decide(id,'attend'),notPaid=N2.balance(a,'personal');
   N2.select(GameUI,a);N2Town.travel('teahouse');const second=N2Life.decide(id,'attend'),duplicate=N2Life.decide(id,'attend');return {accepted,first,notPaid,second,duplicate,after:N2.balance(a,'personal')};
  },{...info,id:sent.r.id});
  assert.ok(result.accepted.ok&&result.first.ok&&result.second.ok);assert.equal(result.notPaid,info.money);
  assert.equal(result.after,info.money-36);assert.equal(result.duplicate.ok,false);
  await page.evaluate(()=>M3Income.open(GameUI));
  assert.match(await l('[data-m3-income-id="sort"]').locator('xpath=ancestor::article').innerText(),/¥132/);
  await l('[data-m3-income-id="sort"]').click();
  assert.match(await l('#m3Income').innerText(),/完工 ¥132/);
  await page.evaluate(({a})=>{N2.removeUnspokenSecret(a,'街坊能手');N2.save();},info);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{GameEngine.state.currentScene='market';M3Income.open(GameUI);});
  await l('[data-m3-income-act="shift"]').click();await l('[data-m3-income-act="claim"]').click();
  assert.match(await l('#m3IncomeFeedback').innerText(),/¥132/);
  await l('#m3Income details').filter({hasText:/最近领薪/}).locator('summary').click();
  assert.match(await l('#m3Income details[open]').innerText(),/\+¥132/);
  const legacy=await page.evaluate(({a,b,old})=>{
   const eng=GameEngine,p=N2.profile(a),paid=N2.balance(a,'personal');
   const dupe=M3Income.act('claim').ok;
   p.sideJob={id:'sort',deadline:eng.state.day,done:1};
   const oldPay=M3Income.view().active.pay;
   N2.addUnspokenSecret(a,'精打细算');p.walletSource='shared';
   const next=N2Life.send(b,'book',eng.state.day+1),nextRow=eng.state.n2Outings.at(-1);
   return {dupe,oldPay,paid,office:eng.state.money,good:next.ok,shared:nextRow.source,hasDiscount:nextRow.thriftyFare===true,saveSafe:localStorage.getItem('red_thread_agency_m3_save_v1')===old};
  },info);
  assert.deepEqual(legacy,{dupe:false,oldPay:110,paid:info.money-36+132,office:info.office,good:true,shared:'shared',hasDiscount:false,saveSafe:true});
  assert.deepEqual(errors,[]);console.log('PASS',width,height,'locked quotes across reload/removal, no double payment, personal/shared separation, legacy base pay');await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
