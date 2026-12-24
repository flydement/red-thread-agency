'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const base=process.env.BASE_URL||'http://127.0.0.1:8768/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameEngine?.state&&window.R4CommunityProject&&window.R4Enterprise);
   await page.evaluate(()=>{
    const e=GameEngine,s=e.state,make=id=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),id,name:id,age:35,job:'社区网格员',wealthTier:2,status:'single'});
    s.members=[make('polish-a'),make('polish-b')];s.friends=[];s.dating=[];s.marriages=[];s.n2={profiles:{},rapport:{}};CountyChronicle.setAdults(e,false);
    N2.select(GameUI,'polish-a');const p=N2.profile('polish-a');p.personalBalance=50000;p.lifeSkill=50;p.socialSkill=50;p.energy=100;
    p.personalTodo={day:s.day,done:{chat:true,help:true},claimed:false};N2.save();M3Desk.open('daily');
   });
   const fit=async()=>assert(await page.locator('#m3Board').evaluate(x=>x.scrollWidth<=x.clientWidth+2),'panel fits '+width);
   await fit();assert(await page.locator('.r491-hero').isVisible());assert.equal(await page.locator('.r491-action-card').first().getAttribute('data-r491-state'),'reward');
   await page.locator('[data-r491-filter="finance"]').click();assert(await page.locator('[data-r481-action="enterprise"]').isVisible());assert(!(await page.locator('[data-r481-action="project"]').isVisible()));
   await page.locator('[data-r491-filter="town"]').click();assert(await page.locator('[data-r481-action="project"]').isVisible());assert(!(await page.locator('[data-r481-action="wallet"]').isVisible()));
   await page.locator('[data-r491-filter="all"]').click();assert(await page.locator('[data-r481-action="wallet"]').isVisible());await fit();
   await page.locator('[data-r481-action="enterprise"]').click();
   await page.locator('[data-r487-action="buy"]').click();
   const before=await page.evaluate(()=>{const p=N2.profile('polish-a'),b=R4Enterprise.read(p).stall,f=R4Enterprise.forecast('stall',b,GameEngine,p),a=R4Enterprise.analysis('stall',b,f);return {wallet:p.personalBalance,restock:a.restock,cost:a.restockCost};});
   assert(before.restock>0);await page.locator('[data-r491-restock]').click();
   const after=await page.evaluate(()=>{const p=N2.profile('polish-a');return {wallet:p.personalBalance,stock:R4Enterprise.read(p).stall.stock};});
   assert.equal(after.stock,before.restock);assert.equal(after.wallet,before.wallet-before.cost);
   assert.match(await page.locator('.r491-insight').first().innerText(),/参考经营利润/);await fit();
   await page.evaluate(()=>{N2Town.travel('market');M3Desk.open('enterprise');});
   await page.locator('[data-r487-action="open"]').click();
   const receipt=await page.evaluate(()=>{const b=R4Enterprise.read(N2.profile('polish-a')).stall;return b.rows[0];});
   assert.match(await page.locator('.r491-insight').first().innerText(),/今日经营结算/);assert.match(await page.locator('.r491-insight').first().innerText(),new RegExp(String(receipt.sales)+'件'));
   assert(await page.locator('[data-r487-action="open"]').isDisabled());assert.equal(await page.locator('[data-r491-restock]').count(),0);await fit();
   await page.evaluate(()=>M3Desk.open('project'));assert.equal(await page.locator('.r491-step').count(),3);assert.equal(await page.locator('.r491-step.is-current').count(),1);await fit();
   await page.evaluate(()=>{const p=N2.profile('polish-a'),v=R4CommunityProject.view(p,GameEngine.state.day);N2Town.travel(v.task[0]);M3Desk.open('project');});await page.locator('[data-r490-method="hands"]').click();
   assert.equal(await page.locator('.r491-step.is-done').count(),1);assert.match(await page.locator('.r491-step.is-done').innerText(),/精力 −/);await fit();
   await page.evaluate(()=>M3Desk.open('housing'));assert(await page.locator('.r488-current .r491-summary').isVisible());await fit();
   await page.evaluate(()=>M3Desk.open('career'));assert(await page.locator('.r486-career .r491-identity').isVisible());await fit();
   await page.evaluate(()=>M3Desk.open('week'));assert(await page.locator('.r489-week').isVisible());await fit();
   assert.deepEqual(errors,[]);await page.close();console.log('PASS R4.91',width,height,'filters, priority, actual stock, settlement, timeline, housing, career, weekly layout');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
