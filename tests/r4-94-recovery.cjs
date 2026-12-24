'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--disable-gpu']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.R4DailyPanel&&window.M3174ProfileHealth);
   await page.evaluate(()=>{
    const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:35,job:'社区网格员',wealthTier:2,status:'single'});
    s.members=[make('recover-a'),make('recover-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};CountyChronicle.setAdults(e,false);
    N2.select(GameUI,'recover-a');const p=N2.profile('recover-a');p.personalBalance=300;p.energy=50;p.health174={overall:75,parts:{head:0,hands:42},cleanliness:{overall:20,parts:{head:10,hands:0}},conditions:{test_marker:true}};N2.save();N2Street.open(GameUI);
   });
   const read=()=>page.evaluate(()=>{const p=N2.profile('recover-a');return {health:p.health174,wallet:p.personalBalance,energy:p.energy,ledger:p.r4Wallet81};});
   await page.evaluate(()=>{N2.profile('recover-a').energy=0;N2Street.open(GameUI);});
   // 精力为 0 时饭店不能恢复，指南要指向诊所。
   assert.equal(await page.locator('[data-n2-street="recovery-food"]').count(),0);
   assert(await page.locator('[data-n2-street="recovery-clinic-energy"]').isVisible());
   await page.evaluate(()=>{N2.profile('recover-a').energy=-1;N2Street.open(GameUI);});
   assert(await page.locator('[data-n2-street="recovery-clinic-energy"]').isVisible());
   await page.evaluate(()=>{N2.profile('recover-a').energy=50;N2Street.open(GameUI);});
   const old=await read();
   assert.equal(await page.locator('.r494-vital').count(),3);
   assert.match(await page.locator('.r494-recovery').innerText(),/75\/100/);
   await page.locator('.r494-recovery summary').click();assert.equal(await page.locator('.r494-status-table tbody tr').count(),10);
   assert.match(await page.locator('.r494-status-table tr').filter({hasText:'头部'}).innerText(),/诊所专项检查/);
   const forecast='免费冲洗预计 20 → 70，仍有 2 处部位未满。';
   assert((await page.locator('.r494-recovery').innerText()).includes(forecast));
   await page.evaluate(()=>M3Desk.open('daily'));
   const shortcut=page.locator('[data-r481-action="bath"]');
   await page.locator('[data-r491-filter="focus"]').click();
   assert(await shortcut.isVisible());
   assert((await shortcut.locator('xpath=ancestor::article').innerText()).includes(forecast));
   await shortcut.click();
   const advice=page.locator('[data-bath-advice]');
   assert.equal(await advice.innerText(),forecast);
   assert.deepEqual(await read(),old);
   await page.evaluate(()=>N2Street.open(GameUI));
   assert(await page.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   await page.locator('[data-n2-street="recovery-clinic"]').click();assert(await page.locator('[data-n2-street="whole-wellness"]').isVisible());assert(await page.locator('[data-n2-street="repair-head"]').isVisible());
   await page.evaluate(()=>N2Street.open(GameUI));await page.locator('[data-n2-street="recovery-bath"]').click();
   const wash=page.locator('[data-n2-street="bath-wash"]'),self=page.locator('[data-n2-street="bath-self"]');
   assert(await wash.isVisible());await wash.click();const free=await read();assert.equal(free.health.cleanliness.overall,70);assert.equal(free.wallet,300);
   assert.match(await advice.innerText(),/今天已冲洗.*¥60/);
   assert(!await wash.count());assert(await self.isEnabled());
   await page.evaluate(()=>{const e=GameEngine;e._testWrite=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};});
   await self.click();assert.deepEqual(await read(),free);
   await page.evaluate(()=>{const e=GameEngine;e.writeLiveSave=e._testWrite;delete e._testWrite;});
   await self.click();const done=await read();assert.equal(done.wallet,240);assert.equal(done.energy,old.energy);assert.equal(done.health.overall,old.health.overall);
   assert.deepEqual(done.health.parts,old.health.parts);assert.deepEqual(done.health.conditions,old.health.conditions);
   assert.equal(done.health.cleanliness.overall,100);assert(Object.values(done.health.cleanliness.parts).every(n=>n===100));
   assert.equal(done.health.cleanliness.lastFreeBathDay,free.health.cleanliness.lastFreeBathDay);
   assert.equal(done.ledger.rows[0].kind,'bath_self');assert.equal(done.ledger.rows[0].delta,-60);assert(await self.isDisabled());
   await page.evaluate(()=>{const p=N2.profile('recover-a');p.health174.cleanliness.overall=50;p.personalBalance=59;N2Street.openShop(GameUI,'bathhouse');});assert(await self.isDisabled());
   assert.match(await advice.innerText(),/还差 ¥1/);
   await page.evaluate(()=>{GameEngine.state.day++;const c=N2.profile('recover-a').health174.cleanliness;c.overall=100;c.parts.head=50;M3Desk.open('daily');});
   await page.locator('[data-r491-filter="life"]').click();
   await shortcut.click();assert.match(await advice.innerText(),/可清洁 1 处部位，全部洗净，无需付费/);
   await wash.click();assert.equal((await read()).health.cleanliness.parts.head,100);
   await page.evaluate(()=>M3Desk.open('daily'));assert.equal(await shortcut.count(),0);
   await page.evaluate(()=>{N2.select(GameUI,'recover-b');N2Street.openShop(GameUI,'bathhouse');});assert(await self.isDisabled());assert.equal(await page.evaluate(()=>M3174ProfileHealth.read(GameEngine,'recover-b').overallCleanliness),100);
   // A save rejected before journal staging must not label a later unrelated payment as a bath.
   await page.evaluate(()=>{N2.select(GameUI,'recover-a');const p=N2.profile('recover-a');p.personalBalance=300;p.health174.cleanliness.overall=40;N2.save();N2Street.openShop(GameUI,'bathhouse');window.realSave=N2.save;N2.save=()=>false;});
   await self.click();
   await page.evaluate(()=>{N2.save=window.realSave;delete window.realSave;});
   const later=await page.evaluate(()=>{N2.pay(60,'recover-a',{source:'personal'});N2.save();return N2.profile('recover-a').r4Wallet81.rows[0];});
   assert.equal(later.delta,-60);assert.equal(later.kind,'other');
   assert.deepEqual(errors,[]);await page.close();console.log('PASS R4.94–95',width,height,'recovery guide, free rinse, repeatable ordinary cleanup, wallet, state rollback and role isolation');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
