'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.R4Enterprise&&window.R4LivingBudget);
   await page.evaluate(()=>{
    const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:35,job:'社区网格员',wealthTier:2,status:'single'});
    s.members=[make('econ-a'),make('econ-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};CountyChronicle.setAdults(e,false);N2.select(GameUI,'econ-a');
    const p=N2.profile('econ-a');p.personalBalance=10000;p.energy=100;N2.save();M3Desk.open('budget');
   });
   const fit=async()=>assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2));
   await fit();
   assert.match(await page.locator('.r492-budget-overview').first().innerText(),/已关闭/);
   const budget=await page.evaluate(()=>{const e=GameEngine,p=N2.profile('econ-a'),before=p.personalBalance;const off=R4LivingBudget.forecast(p,e.state.day);if(p.personalBalance!==before||off.week!==0)throw Error('off mode should be read-only');
    if(!R4LivingBudget.configure('econ-a',{enabled:true,costs:{housing:10,transport:5,food:15},goal:0}).ok)throw Error('budget enable');
    M3Desk.open('budget');return R4LivingBudget.forecast(p,e.state.day);
   });
   assert.equal(budget.week,210);assert.equal(budget.remaining,9790);assert.equal(budget.days,333);
   assert.match(await page.locator('.r492-budget-overview').first().innerText(),/¥210/);await fit();
   const next=await page.evaluate(()=>{const e=GameEngine,p=N2.profile('econ-a');e.state.day++;N2.save();const f=R4LivingBudget.forecast(p,e.state.day);M3Desk.open('budget');return f;});
   assert.deepEqual(next.category,{housing:10,transport:5,food:15});assert.equal(next.paidDays,1);
   await page.evaluate(()=>M3Desk.open('enterprise'));
   await page.locator('[data-r487-action="buy"]').click();
   await page.locator('[data-r492-periods] summary').click();assert.equal(await page.locator('.r492-times article').count(),3);await fit();
   const plans=await page.evaluate(()=>{const e=GameEngine,p=N2.profile('econ-a'),b=R4Enterprise.read(p).stall,before=JSON.stringify(e.state),plan=R4Enterprise.planning('stall',b,e,p);if(JSON.stringify(e.state)!==before)throw Error('read-only planning');return plan;});
   assert.equal(plans.daily,30);assert.equal(plans.times.length,3);assert(plans.times[0].demand>plans.times[1].demand);
   await page.locator('[data-r492-custom] summary').click();await fit();
   const qty=page.locator('#r492-qty');await qty.fill('7');await page.locator('[data-r492-plus]').click();assert.equal(await qty.inputValue(),'8');await qty.fill('7');
   const before=await page.evaluate(()=>N2.profile('econ-a').personalBalance);
   assert.match(await page.locator('[data-r492-procure]').innerText(),/¥28/);await page.locator('[data-r492-procure]').click();
   const after=await page.evaluate(()=>{const p=N2.profile('econ-a');return {stock:R4Enterprise.read(p).stall.stock,wallet:p.personalBalance};});
   assert.equal(after.stock,7);assert.equal(after.wallet,before-28);
   await page.locator('[data-r492-custom] summary').click();await qty.fill('999');assert(await page.locator('[data-r492-procure]').isDisabled());await qty.fill('3');
   await page.evaluate(()=>{const e=GameEngine;e._testWrite=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};});
   await page.locator('[data-r492-procure]').click();
   assert.deepEqual(await page.evaluate(()=>{const e=GameEngine,p=N2.profile('econ-a');e.writeLiveSave=e._testWrite;delete e._testWrite;return {stock:R4Enterprise.read(p).stall.stock,wallet:p.personalBalance};}),after);
   await page.locator('[data-r492-procure]').click();assert.equal(await page.evaluate(()=>R4Enterprise.read(N2.profile('econ-a')).stall.stock),10);
   await page.evaluate(()=>{N2Town.travel('market');M3Desk.open('enterprise');});await page.locator('[data-r487-action="open"]').click();
   assert.equal(await page.locator('[data-r492-periods]').count(),0);assert(await page.locator('[data-r487-action="open"]').isDisabled());
   await page.evaluate(()=>{N2.select(GameUI,'econ-b');M3Desk.open('enterprise');});assert.equal(await page.locator('[data-r492-custom]').count(),0);
   const journal=await page.evaluate(()=>{
    const p=N2.profile('econ-a'),e=GameEngine,save=N2.save;
    N2.save=()=>false;
    const failed=M3VenueInvites.saveAction(e,()=>{N2.pay(12,'econ-a',{source:'personal',ledger:'enterprise_cost'});return {ok:true};});
    N2.save=save;N2.pay(12,'econ-a',{source:'personal'});N2.save();
    const unrelated=p.r4Wallet81.rows[0];
    N2.credit(17,'econ-a',{source:'personal',ledger:'work'});N2.save=()=>false;
    M3VenueInvites.saveAction(e,()=>{N2.pay(12,'econ-a',{source:'personal',ledger:'housing'});return {ok:true};});
    N2.save=save;N2.save();
    return {failed,unrelated,previous:p.r4Wallet81.rows[0]};
   });
   assert.equal(journal.failed.ok,false);assert.equal(journal.unrelated.kind,'other');assert.equal(journal.unrelated.delta,-12);
   assert.equal(journal.previous.kind,'work');assert.equal(journal.previous.delta,17);
   assert.deepEqual(errors,[]);await page.close();console.log('PASS R4.92',width,height,'read-only forecast, budget totals, custom quantity, atomic rollback, actual stock, actor isolation');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
