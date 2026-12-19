'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8993',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.GameUI?.world);
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');e.state.day=1;
    const make=name=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),{name,age:28,status:'single'});
    const a=make('走读者'),b=make('另一个人');e.state.members=[a,b];N2.select(GameUI,a.id);
    return {a:a.id,b:b.id,money:e.state.money};
   });
   const book=()=>p.evaluate(()=>N2Town.notebook(GameUI));
   const claim=p.locator('#n2ClaimWalkingRoute');
   await book();assert.ok(await claim.isDisabled());
   await p.locator('[data-n2-visit=park]').click();
   await p.locator('.n2-board-buttons [data-n2-here]').first().click();
   await p.locator('[data-n2-local=help]').first().click();
   await p.locator('#n2GossipClose').click();
   await book();assert.ok(await claim.isDisabled());
   await p.locator('[data-n2-visit=nightmarket]').click();
   await book();await claim.click();
   assert.match(await p.locator('#n2WalkingRoute').innerText(),/本期已领取/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),ids.money);
   assert.equal(await p.evaluate(()=>N2Town.claimRoute().ok),false);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   assert.equal(await p.evaluate(()=>N2Town.route().claimed),true);
   assert.equal(await p.evaluate(id=>{N2.select(GameUI,id);return N2Town.route().claimed;},ids.b),false);
   assert.equal(await p.evaluate(id=>{N2.select(GameUI,id);GameEngine.state.day=4;return N2Town.route().visited.length;},ids.a),0);
   console.log('PASS N2 walking route: travel/help/claim, scoped actor, no cash, reload and next cycle',width,height);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
