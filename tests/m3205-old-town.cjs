'use strict';
// Restored M3.205 daily unlock gate for 古城故事汇 via Shen Lao (#m3205OldTownHost).
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await b.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const a={...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id:'old-town-a',age:31,name:'寻根主角',status:'single'};
    Object.assign(e.state,{members:[a],marriages:[],dating:[],friends:[]});
    N2.select(GameUI,a.id);N2.setEnergy(a.id,65);
    window.openShen=()=>{e.state.currentScene='old_town_lane';GameUI.world.rebuildEntities();N2Gossip.open(GameUI,'npc_shen_antique');};
    window.readShen=()=>({day:e.state.day,oldFlag:N2.profile(a.id).oldTownStageDay3205,energy:N2.getEnergy(a.id),balance:N2.balance(a.id,'personal'),health:M3174ProfileHealth.read(e,a.id),story:M3213HeritageTheatre.summary(e,a.id)});
    openShen();N2.save();
   });
   // Locked state: must show unlock button and open Shen Lao dialog, not direct heritage entry.
   await page.evaluate(()=>{delete N2.profile(N2.actor().id).oldTownStageDay3205;openShen();});
   const beforeLocked=await page.evaluate(()=>readShen());
   assert.equal(await page.locator('#m3213HeritageHost').count(),0);
   assert.equal(await page.locator('#m3205OldTownHost').count(),1);
   assert.equal(await page.locator('#m3205OldTownHost').innerText(),'和沈老私下聊聊 · 解锁古城故事汇');
   await page.locator('#m3205OldTownHost').click();
   assert.equal(await page.locator('#m3205OldTownStage').count(),1);
   assert.equal(await page.locator('[data-heritage-start]').count(),0);
   await page.locator('[data-shen-back]').click();
   assert.deepEqual(await page.evaluate(()=>readShen()),beforeLocked);

   // Unlocked state: shows 古城故事汇 button, opens stage with 进入寻根七幕 leading to #m3213Heritage.
   await page.evaluate(()=>{N2.profile(N2.actor().id).oldTownStageDay3205=GameEngine.state.day;openShen();});
   const beforeUnlocked=await page.evaluate(()=>readShen());
   assert.equal(await page.locator('#m3205OldTownHost').innerText(),'古城故事汇');
   await page.locator('#m3205OldTownHost').click();
   assert.equal(await page.locator('[data-heritage-start]').count(),1);
   await page.locator('[data-heritage-start]').click();
   assert.equal(await page.locator('#m3213Heritage').count(),1);
   await page.locator('#m3213Back').click();
   assert.equal(await page.locator('#m3205OldTownStage').count(),1);
   await page.locator('[data-shen-back]').click();
   assert.deepEqual(await page.evaluate(()=>readShen()),beforeUnlocked);

   assert.deepEqual(errors,[]);console.log(width+'x'+height+': old daily unlock gate restored and verified');
   await page.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
