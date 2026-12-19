'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const p=await b.newPage({viewport});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8996',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.GameUI?.world);
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');e.state.day=10;
    const mk=name=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),{name,age:28,status:'single'});
    const a=mk('迁移甲'),b=mk('隔壁乙');e.state.members=[a,b];N2.select(GameUI,a.id);N2.setWalletMode(a.id,'shared');
    N2.profile(a.id).sideJobHistory=[{id:'sort',day:8},{id:'sort',day:8},{id:'tea',day:7},{id:'sort',day:99},{id:'junk',day:1},{id:'sort',day:2}];
    N2.save();
    return {a:a.id,b:b.id,money:e.state.money,personal:N2.balance(a.id,'personal')};
   });
   const open=()=>p.locator('[data-m3-income]').click(), close=()=>p.locator('#m3IncomeClose').click();
   const claim=p.locator('[data-m3-income-act=claim]'), shift=p.locator('[data-m3-income-act=shift]');
   const lead=p.locator('[data-m3-income-id=sort-lead]');
   const points=()=>p.evaluate(()=>M3Income.view().venues.map(x=>x.points));
   await open();assert.deepEqual(await points(),[1,1,0]);assert.ok(await lead.isDisabled());
   assert.equal(await p.evaluate(()=>M3Income.act('hire','sort-lead').ok),false);
   await p.locator('[data-m3-income-id=sort]').click();await p.locator('[data-m3-income-travel]').click();
   await shift.click();await claim.click();assert.deepEqual(await points(),[2,1,0]);assert.ok(await lead.isEnabled());
   await lead.click();assert.ok(await shift.isDisabled());
   for(const day of [11,12]){
     await close();
     await p.evaluate(day=>{GameEngine.state.day=day;},day);
     await open();await shift.click();
   }
   await claim.click();assert.deepEqual(await points(),[4,1,0]);
   assert.deepEqual(await p.evaluate(()=>[GameEngine.state.money,N2.balance(N2.actor().id,'personal')]),[ids.money,ids.personal+450]);
   assert.equal(await p.evaluate(()=>M3Income.act('claim').ok),false);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   assert.deepEqual(await points(),[4,1,0]);
   await p.evaluate(id=>N2.select(GameUI,id),ids.b);assert.deepEqual(await points(),[0,0,0]);
   console.log('PASS M3 income reputation, deduped legacy, venue unlock, advanced payouts, actor and reload',viewport.width,viewport.height);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
