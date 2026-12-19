'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:320,height:760},{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
   const p=await b.newPage({viewport});
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8995',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.GameUI?.world);
   const ids=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');e.state.day=1;
    const mk=name=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true}),{name,age:28,status:'single'});
    const a=mk('兼职甲'),b=mk('隔壁乙');e.state.members=[a,b];N2.select(GameUI,a.id);N2.setWalletMode(a.id,'shared');
    return {a:a.id,b:b.id,money:e.state.money,personal:N2.balance(a.id,'personal')};
   });
   const close=()=>p.locator('#m3IncomeClose').click();
   const open=()=>p.locator('[data-m3-income]').click();
   const control=key=>p.locator('[data-m3-income-act='+key+']');
   await open();await p.locator('[data-m3-income-id=tea]').click();
   assert.ok(await control('shift').isDisabled());
   await p.locator('[data-m3-income-travel]').click();await control('shift').click();
   assert.ok(await control('shift').isDisabled());
   const energy=await p.evaluate(()=>N2.getEnergy(N2.actor().id));
   assert.equal(energy,88);
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.N2?.actor());
   assert.deepEqual(await p.evaluate(()=>[M3Income.view().active.progress,M3Income.view().onShift]),[1,true]);
   assert.equal(await p.evaluate(id=>{N2.select(GameUI,id);return M3Income.view().active;},ids.b),null);
   await p.evaluate(id=>{N2.select(GameUI,id);GameEngine.state.day=2;},ids.a);
   await open();await control('shift').click();await control('claim').click();
   assert.deepEqual(await p.evaluate(()=>[GameEngine.state.money,N2.balance(N2.actor().id,'personal')]),[ids.money,ids.personal+330]);
   assert.equal(await p.evaluate(()=>M3Income.act('claim').ok),false);
   assert.match(await p.locator('#m3Income').innerText(),/最近领薪 · 1 笔/);
   await p.locator('[data-m3-income-id=station]').click();
   await p.evaluate(()=>{GameEngine.state.day=6;});
   await close();await open();
   assert.match(await p.locator('#m3Income').innerText(),/未在期限内完成/);
   assert.equal(await p.evaluate(()=>M3Income.act('claim').ok),false);
   await p.locator('[data-m3-income-id=sort]').click();
   await p.locator('[data-m3-income-travel]').click();
   await p.evaluate(()=>N2.setEnergy(N2.actor().id,8));await close();await open();
   assert.ok(await control('shift').isDisabled());
   assert(await p.locator('#m3Income').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   console.log('PASS M3 personal shifts, progress/reload/role isolation, fixed personal credit, expiry and energy',viewport.width,viewport.height);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
