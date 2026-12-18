'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9050',{waitUntil:'domcontentloaded'});
   const mid=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.spousePatience={male:0,female:100};e.saveGame();GameUI.setTab('marriages');return m.id;
   });
   const row=p.locator(`[data-marriage-row="${mid}"]`);
   const values=await row.locator('[data-spouse-patience]').allTextContents();
   assert.deepEqual(values,['0/100','100/100']);
   assert.equal(await row.locator('.household-strip').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await row.locator(`.married-avatar-wrap[data-profile-married="${mid}:female"]`).click();
   assert.deepEqual(await p.locator('[data-profile-spouse-patience]').allTextContents(),values);
   assert.equal(await p.locator('#profileMarriedChat').evaluate(el=>el.open),false);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'both numbers visible without hover or unfolding, including zero and full');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
