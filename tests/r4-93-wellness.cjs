'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--disable-gpu']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.R4DailyPanel&&window.M3174ProfileHealth);
   await page.evaluate(()=>{
    const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:35,job:'社区网格员',wealthTier:2,status:'single'});
    s.members=[make('well-a'),make('well-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};CountyChronicle.setAdults(e,false);
    N2.select(GameUI,'well-a');const p=N2.profile('well-a');p.personalBalance=1000;p.energy=100;p.health174={overall:75,parts:{head:63,hands:42},cleanliness:{overall:30,parts:{head:20}},conditions:{}};N2.save();M3Desk.open('daily');
   });
   const checkContrast=()=>page.evaluate(()=>{
    const rgb=c=>(c.match(/[\d.]+/g)||[]).map(Number);
    const lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
    const bg=el=>{for(let e=el;e;e=e.parentElement){const c=rgb(getComputedStyle(e).backgroundColor);if(c.length===3||c[3]>.99)return c;if(getComputedStyle(e).backgroundImage.includes('linear-gradient'))return [229,238,229];}return [255,255,255];};
    return [...document.querySelectorAll('.r491-action .r491-cardtop strong,.r491-action .r491-action-card>small,.r491-action button,.r491-action [data-r491-count],.r491-action .r491-hero small,.r491-action .r491-hero b,.r491-action .r491-hero p,.r491-action .r491-tag')].filter(e=>e.getClientRects().length).map(e=>{const a=lum(rgb(getComputedStyle(e).color)),b=lum(bg(e));return {text:e.textContent,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};}).filter(e=>e.ratio<4.5);
   });
   assert.deepEqual(await checkContrast(),[]);
   await page.locator('[data-r491-filter="life"]').click();assert.deepEqual(await checkContrast(),[]);
   await page.locator('[data-r481-action="clinic"]').click();
   assert.match(await page.locator('.r493-wellness').innerText(),/75 → 95/);
   const buy=page.locator('[data-n2-street="whole-wellness"]');
   const read=()=>page.evaluate(()=>{const p=N2.profile('well-a');return {health:p.health174,wallet:p.personalBalance,energy:p.energy,ledger:p.r4Wallet81};});
   const old=await read();await page.evaluate(()=>{const e=GameEngine;e._testWrite=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};});
   await buy.click();assert.deepEqual(await read(),old);
   await page.evaluate(()=>{const e=GameEngine;e.writeLiveSave=e._testWrite;delete e._testWrite;});
   await buy.click();let after=await read();assert.equal(after.health.overall,95);assert.equal(after.wallet,900);assert.equal(after.energy,old.energy);
   assert.deepEqual({...after.health,overall:75},old.health);assert.equal(after.ledger.rows[0].kind,'wellness');assert.equal(after.ledger.rows[0].delta,-100);
   assert.match(await page.locator('.r493-wellness').innerText(),/95 → 100/);
   await buy.click();after=await read();assert.equal(after.health.overall,100);assert.equal(after.wallet,800);assert(await buy.isDisabled());
   await page.evaluate(()=>{const p=N2.profile('well-a');p.health174.overall=0;N2Street.openShop(GameUI,'clinic');});
   assert(await buy.isDisabled());assert(await page.locator('[data-n2-street="repair-overall"]').isEnabled());
   await page.evaluate(()=>{const p=N2.profile('well-a');p.health174.overall=50;p.personalBalance=99;N2Street.openShop(GameUI,'clinic');});
   assert(await buy.isDisabled());assert.match(await page.locator('.r493-wellness').innerText(),/余额不足/);
   await page.evaluate(()=>{N2.select(GameUI,'well-b');N2Street.openShop(GameUI,'clinic');});
   assert(await buy.isDisabled());assert.equal(await page.evaluate(()=>M3174ProfileHealth.read(GameEngine,'well-b').overall),100);
   assert(await page.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   await page.evaluate(()=>{N2.select(GameUI,'well-a');const p=N2.profile('well-a');p.health174={overall:45,parts:{head:55,hands:65},cleanliness:{overall:21},conditions:{}};p.energy=50;N2.save();});
   const formal=await read();
   assert.equal(await page.evaluate(()=>R4DailyPanel.restorePracticeVitals('well-a').ok),false);
   await page.evaluate(()=>GameUI.openSandboxModal());
   const reset=page.locator('#n2SbRestoreVitals');assert(await reset.isVisible());
   const practice=await read();assert.deepEqual(practice,formal);
   await page.evaluate(()=>{const e=GameEngine;e._testWrite=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};});
   await reset.click();assert.deepEqual(await read(),practice);
   await page.evaluate(()=>{const e=GameEngine;e.writeLiveSave=e._testWrite;delete e._testWrite;});
   await reset.click();const restored=await read();assert.equal(restored.health.overall,100);assert.equal(restored.health.parts.head,100);assert.equal(restored.health.cleanliness.overall,100);assert.equal(restored.energy,100);assert.equal(restored.wallet,formal.wallet);
   await page.evaluate(()=>{const p=N2.profile('well-a');p.health174={...p.health174,overall:20,conditions:{test_treatment:true}};GameUI.openSandboxModal();});
   const blocked=await read();await reset.click();assert.deepEqual(await read(),blocked);
   assert(await page.evaluate(()=>GameEngine.exitSandbox().ok));assert.deepEqual(await read(),formal);
   // A rejected save before journal staging must not label the next unrelated expense as wellness.
   await page.evaluate(()=>{const p=N2.profile('well-a');p.personalBalance=500;p.health174.overall=50;N2.save();N2Street.openShop(GameUI,'clinic');window._realSave=N2.save;N2.save=()=>false;});
   const beforeFailed=await read();await buy.click();assert.deepEqual(await read(),beforeFailed);
   await page.evaluate(()=>{N2.save=window._realSave;delete window._realSave;});
   const later=await page.evaluate(()=>{N2.pay(100,'well-a',{source:'personal'});N2.save();return N2.profile('well-a').r4Wallet81.rows[0];});
   assert.equal(later.delta,-100);assert.equal(later.kind,'other');
   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS R4.93',width,height,'contrast, wellness, cap, zero, quota rollback, wallet, role and sandbox isolation');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
