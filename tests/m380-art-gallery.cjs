'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   p.setDefaultTimeout(7000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8890/M3/',{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const make=(id,name,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),id,name,age:30,gender,status:'single',needsParentConfirm:false});
    const a=make('m380-a','展馆模特甲','F'),b=make('m380-b','展馆模特乙','M');
    e.state.members=[a,b];e.state.money=12000;
    N2.select(GameUI,a.id);N2.setWalletMode(a.id,'shared');
    N2.profile(a.id).personalBalance=10000;N2.setEnergy(a.id,100);N2.save();
    return {a:a.id,b:b.id,money:e.state.money};
   });
   const panel=p.locator('#n2StreetPanel');
   const button=id=>panel.locator('[data-n2-street="'+id+'"]');
   const figures=panel.locator('#m380FigureCount');
   const state=()=>p.evaluate(f=>({
    public:GameEngine.state.money,personal:N2.balance(f.a,'personal'),energy:N2.getEnergy(f.a),
    art:N2.profile(f.a).artFigureModelCount??0,intimate:Number(M3Experience.summary(GameEngine,f.a).total),
    other:N2.profile(f.b).artFigureModelCount??0,
   }),f);
   const check=async(personal,energy,art)=>assert.deepEqual(await state(),{public:f.money,personal,energy,art,intimate:0,other:0});
   await p.locator('#n2CommerceStreet').click();
   // Daytime street grew to 14 shops (M3.125 怡红院, M3.180 澡堂子 …); A5.192 adds the night-street doors for adults.
   assert.equal(await panel.locator('.n2-storefront[data-n2-street]').count(),14);
   assert.match(await button('gallery').innerText(),/艺术馆/);
   const art=await button('gallery').locator('canvas').evaluate(el=>[el.dataset.storeArt,el.getContext('2d').getImageData(64,31,1,1).data[3]]);
   assert.deepEqual(art,['10',255]);
   await button('gallery').click();
   assert.match(await panel.locator('#n2StreetTitle').innerText(),/艺术馆/);
   assert.equal(await panel.locator('#n2StreetBalance').innerText(),'¥10,000','the gallery displays the receiving personal wallet even when shared mode is selected');
   assert.equal(await figures.innerText(),'0');
   await button('figure-model').click();
   await button('art-cancel').click();await check(10000,100,0);
   await button('fashion-model').click();await button('art-confirm').click();
   await check(10500,75,0);
   await p.evaluate(f=>{N2.setEnergy(f.a,100);N2Street.openShop(GameUI,'gallery');},f);
   await button('figure-model').click();await button('art-confirm').click();
   await check(12500,20,1);
   assert.equal(await figures.innerText(),'1');
   assert.match(await panel.locator('#n2StreetFeedback').innerText(),/\+¥2,000/);
   assert.equal(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await button('back').click();
   assert.equal(await button('gallery').evaluate(el=>el===document.activeElement),true);
   await p.evaluate(()=>N2.openOwnProfile(GameUI));
   // Activity statistics moved out of 个人情况 into their own 次数统计 fold (6a3d41d).
   await p.locator('#profileActivityStats > summary').click();
   assert.equal(await p.locator('[data-profile-activity-group=art] h4').innerText(),'艺术献身 · 公开');
   assert.match(await p.locator('[data-profile-activity-stat=nude-model]').innerText(),/裸体模特[\s\S]*1 次/);
   await p.reload({waitUntil:'domcontentloaded'});await check(12500,20,1);
   await p.evaluate(f=>{N2.setEnergy(f.a,7);N2Street.openShop(GameUI,'gallery');},f);
   assert.equal(await button('figure-model').isDisabled(),true);
   assert.equal(await button('fashion-model').isDisabled(),true);
   await check(12500,7,1);
   await p.evaluate(f=>{N2.select(GameUI,f.b);N2Street.openShop(GameUI,'gallery');},f);
   assert.equal(await figures.innerText(),'0');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'storefront, separate rewards, consent/cancel, statistics, energy, reload and role isolation');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
