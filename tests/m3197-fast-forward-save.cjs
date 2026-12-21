'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
   const result=await page.evaluate(()=>{
    const e=GameEngine,formalKey=e.currentSaveKey(),formalBefore=localStorage.getItem(formalKey);
    const enter=e.enterSandbox('fresh');if(!enter.ok)throw Error(enter.msg);
    const key=e.currentSaveKey(),start=e.state.day,oldWrite=e.writeLiveSave;
    const events=[],writes=[];
    addEventListener('m349-save-state',event=>events.push(event.detail.ok));
    e.writeLiveSave=function(raw){writes.push(JSON.parse(raw).day);return oldWrite.call(this,raw);};
    e.state.currentScene='park';
    if(!e.state.staff.includes('receptionist'))e.state.staff.push('receptionist');
    const guest=e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true});
    guest.walkInType='self';e.state.walkIns=[guest];
    const first=e.fastForwardDays(7),firstDay=e.state.day,original=localStorage.getItem(key);
    const firstWrites=writes.slice(),firstEvents=events.slice(),guestRegistered=e.state.members.some(r=>r.id===guest.id);
    e.writeLiveSave=()=>{writes.push('attempt');throw Error('simulated blocked storage');};
    const failure=e.fastForwardDays(7),failedDay=e.state.day,failedHistory=JSON.parse(e.exportSaveJSON()).day;
    const unchanged=localStorage.getItem(key)===original;
    const failWrites=writes.slice(firstWrites.length),failEvents=events.slice(firstEvents.length);
    e.writeLiveSave=oldWrite;
    const rescue=e.saveGame(),rescuedDay=JSON.parse(localStorage.getItem(key)).day;
    return {start,firstDay,first,firstWrites,firstEvents,guestRegistered,failure,failedDay,failedHistory,
      unchanged,failWrites,failEvents,rescue,rescuedDay,formalUnchanged:localStorage.getItem(formalKey)===formalBefore};
   });
   assert(result.first.ok&&result.first.saved&&result.guestRegistered);
   assert.equal(result.first.advancedDays,7);assert.equal(result.firstDay,result.start+7);
   assert.deepEqual(result.firstWrites,[result.firstDay]);assert.deepEqual(result.firstEvents,[true]);
   assert(!result.failure.ok&&!result.failure.saved&&result.unchanged);
   assert.match(result.failure.msg,/未能保存.*导出本页进度/);
   assert.equal(result.failedDay,result.firstDay+7);assert.equal(result.failedHistory,result.failedDay);
   assert.deepEqual(result.failWrites,['attempt']);assert.deepEqual(result.failEvents,[false]);
   assert(result.rescue&&result.formalUnchanged);assert.equal(result.rescuedDay,result.failedDay);
   assert.deepEqual(errors,[]);await page.close();console.log('PASS batched save, failed write, rescue and normal slot isolation',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
