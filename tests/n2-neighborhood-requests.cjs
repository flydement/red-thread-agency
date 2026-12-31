'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8994',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.GameUI?.world);
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');e.state.day=1;
    const make=name=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),{name,age:28,status:'single'});
    const a=make('送信人'),b=make('另一位街坊');e.state.members=[a,b];N2.select(GameUI,a.id);
    N2.setWalletMode(a.id,'shared');
    N2Town.travel('market');
    return {a:a.id,b:b.id,money:e.state.money,personal:N2.balance(a.id,'personal')};
   });
   const book=async()=>{const open=p.locator('[data-m3-requests]'); if(await p.locator('#n2BookClose').isVisible())await p.locator('#n2BookClose').click(); await open.click();};
   const claim=p.locator('#n2ClaimNeighborhoodRequest');
   const accept=id=>p.locator('[data-n2-neighborhood-request='+id+']').click();
   const travel=async id=>{await book();await p.locator('[data-m3-request-go='+id+']').click();};
   await book();assert.equal(await p.locator('[data-n2-neighborhood-request]').count(),3);
   await accept('delivery');assert.ok(await claim.isDisabled());
   await travel('station');await book();assert.ok(await claim.isDisabled());
   await travel('market');await book();await claim.click();
   assert.match(await p.locator('#n2NeighborhoodRequests').innerText(),/本期已领取/);
   assert.equal(await p.evaluate(()=>N2Town.claimRequest().ok),false);
   assert.deepEqual(await p.evaluate(()=>[GameEngine.state.money,N2.balance(N2.actor().id,'personal')]),[ids.money,ids.personal+140]);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   assert.equal(await p.evaluate(()=>N2Town.requests().claimed),true);
   assert.equal(await p.evaluate(id=>{N2.select(GameUI,id);return N2Town.requests().offer;},ids.b),null);
   await book();await accept('help');await travel('park');
   await book();await p.locator('[data-m3-request-go]').filter({hasText:'找当地街坊'}).first().click();
   await p.locator('[data-n2-local=help]').first().click();
   await p.locator('#n2GossipClose').click();await book();await claim.click();
   assert.equal(await p.evaluate(()=>N2Town.requests().claimed),true);
   await p.evaluate(()=>{GameEngine.state.day=5;});
   await book();await accept('interview');
   for(const id of ['teahouse','market']){
     await travel(id);
     await book();await p.locator('[data-m3-request-go]').filter({hasText:'找当地街坊'}).first().click();
     await p.locator('[data-n2-local=chat]').click();
     await p.locator('#n2GossipClose').click();
   }
   await book();assert.ok(await claim.isEnabled());
   await p.evaluate(()=>{GameEngine.state.day=9;});
   // M3.197 (af2fee2): a completed request stays claimable after its cycle ends (late rewards), but only once.
   assert.equal(await p.evaluate(()=>N2Town.claimRequest().ok),true);
   assert.equal(await p.evaluate(()=>N2Town.claimRequest().ok),false);
   console.log('PASS N2 neighborhood board: 3 contextual requests, anti-retroactivity, deadlines, per-role completion, personal payout/reload',width,height);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
