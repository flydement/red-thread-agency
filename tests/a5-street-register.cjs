'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const width of [320,1280]){
   const page=await browser.newPage({viewport:{width,height:800}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.GameUI?.world&&window.R4Tx);
   const old=await page.evaluate(sandbox=>{
     const e=GameEngine;if(sandbox)e.enterSandbox('fresh');
     const s=e.state,lists=Object.values(s.sceneCandidates).filter(x=>x.length);
     lists[1].push({...lists[0][0]},s.members[0]);
     const ids=[...new Set(lists.flat().map(p=>p.id))].filter(id=>!s.members.some(m=>m.id===id));
     if(sandbox)A5Residents.setup({cap:1});
     GameUI.setTab('dossiers');
     window.write=e.writeLiveSave;e.writeLiveSave=()=>{throw Error('quota')};
     return {ids,size:s.members.length,money:s.money,income:s.stats.totalIncome,fee:s.regFee,walk:s.walkIns.map(p=>p.id)};
   },width===320);
   assert(old.ids.length>5);
   const btn=page.locator('#registerAllStreet');
   assert(await btn.isVisible());
   await btn.click();
   const read=()=>page.evaluate(()=>{
     const s=GameEngine.state;
     return {members:s.members.map(p=>p.id),money:s.money,income:s.stats.totalIncome,walk:s.walkIns.map(p=>p.id),left:GameEngine.streetRegistrationPlan().people.length};
   });
   const rolled=await read();
   assert.equal(rolled.money,old.money);assert.equal(rolled.members.length,old.size);assert.equal(rolled.left,old.ids.length);
   await page.evaluate(()=>{window.writes=0;GameEngine.writeLiveSave=function(...args){window.writes++;return window.write.apply(this,args)};});
   await page.evaluate(()=>{GameEngine.state.regFee+=1});
   await btn.click();
   assert.equal(await page.evaluate(()=>window.writes),0);
   assert.deepEqual(await read(),rolled);
   assert((await page.locator('#streetRegistrationInfo').innerText()).includes(((old.fee+1)*old.ids.length).toLocaleString('zh-CN')));
   await page.evaluate(()=>{GameEngine.state.regFee-=1;GameUI.renderAll()});
   await btn.click();
   const done=await read();
   assert.equal(done.members.length,old.size+old.ids.length);
   assert.equal(new Set(done.members).size,done.members.length);assert(old.ids.every(id=>done.members.includes(id)));
   assert.equal(done.money,old.money+old.fee*old.ids.length);assert.equal(done.income-old.income,done.money-old.money);
   assert.deepEqual(done.walk,old.walk);assert.equal(done.left,0);
   assert(await btn.isDisabled());assert.equal(await page.evaluate(()=>window.writes),1);
   if(width===1280){
     await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world);
     assert.deepEqual((await read()).members,done.members);
   }
   assert(await page.evaluate(()=>{const e=GameEngine;N2.select(GameUI,e.state.members[0].id);GameUI.setTab('dossiers');return !document.querySelector('#registerAllStreet')&&!e.registerAllStreetMembers().ok;}));
   assert.deepEqual(errors,[]);console.log('PASS',width,old.ids.length,'members, rollback, one write, dedupe, personal mode');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
