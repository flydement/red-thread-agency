const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:8769';
// A5 is a standalone release with its own save keys (a3204a3, js/engine.js SAVE_KEY / PRACTICE_SAVE_KEY).
const formal = 'red_thread_agency_a5_save_v1', practice = 'red_thread_agency_a5_practice_v1';
(async () => {
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(base,{waitUntil:'domcontentloaded'});
   const original=await p.evaluate(k=>localStorage.getItem(k),formal);
   const state=()=>p.evaluate(({formal,practice})=>{
    const e=GameEngine;
    return {day:e.state.day,period:e.state.period,year:e.state.year,money:e.state.money,sandbox:e.isSandbox(),
      formal:localStorage.getItem(formal),practice:JSON.parse(localStorage.getItem(practice)),full:TodayPressure.unlimited(e)};
   },{formal,practice});
   const sandbox=()=>p.locator('#openDebugBtn').click();
   // Fast-forward (js/m3Tools.js advance) runs asynchronously behind a #m3Progress dialog; wait for it to finish.
   const jump=async id=>{
    const day=await p.evaluate(()=>GameEngine.state.day);
    await p.getByText('⏩ 时间快进',{exact:true}).click();
    await p.locator('#'+id).click();
    await p.waitForFunction(day=>!document.getElementById('m3Progress')&&GameEngine.state.day!==day,day,{timeout:60000});
   };
   await sandbox();
   const intro=await state();assert.equal(intro.sandbox,true);assert.equal(intro.formal,original);
   assert.match(await p.locator('#rtaSandboxSaveNotice').innerText(),/独立测试档/);
   await p.locator('#sbAdd2k').click();
   const amount=(await state()).money;
   assert.equal(amount,intro.money+2000);
   await p.locator('#rtaPracticeCheckpoint').click();
   await p.locator('#sbUnlimitedTest').click();
   let x=await state();assert.equal(x.full,true);assert.equal(x.practice.money,amount);assert.equal(x.practice.sandboxPressureMode.unlimited,true);
   await p.evaluate(()=>{GameEngine.state.money-=45000;GameEngine.saveGame();});
   assert.equal((await state()).money,x.money);
   await p.locator('#sbTransferTestSave').click();
   assert.equal(await p.locator('#sbExportSave').isVisible(),true);
   const startDay=x.day,period=x.period;
   for(const [id,days,reopen] of [['sbFast7',7,false],['sbFastMonth',30,true],['sbFast90',90,true]]){
    if(reopen)await sandbox();
    const before=await state(),topBefore=await p.locator('#topDateText').textContent();
    await jump(id);x=await state();
    assert.equal(x.day,before.day+days);assert.equal(x.period,period);assert.equal(x.practice.day,x.day);
    assert.notEqual(await p.locator('#topDateText').textContent(),topBefore);assert.equal(x.formal,original);
   }
   assert.equal(x.day,startDay+127);
   await sandbox();
   const old=await p.evaluate(()=>{
    CountyChronicle.setAdults(GameEngine,true);CountyChronicle.sandboxStory(GameEngine,'family');
    const m=GameEngine.state.marriages[0];return {id:m.id,age:m.male.age,day:GameEngine.state.day,year:GameEngine.state.year};
   });
   await jump('sbAdvanceYear');
   x=await state();assert.equal(x.day,old.day+360);assert.equal(x.year,old.year+1);assert.equal(x.formal,original);
   assert.equal(await p.evaluate(id=>GameEngine.state.marriages.find(m=>m.id===id).male.age,old.id),old.age+1);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal((await state()).full,true);
   await sandbox();await p.locator('#rtaPracticeExit').click();
   x=await state();assert.equal(x.sandbox,false);assert.equal(x.formal,original);assert.equal(x.practice.day,old.day+360);
   await sandbox();assert.equal((await state()).day,old.day+360);
   await p.locator('#sbUnlimitedTest').click();
   assert.equal((await state()).full,false);assert.equal((await state()).money,amount);
   assert.deepEqual(errors,[]);await p.close();
   console.log('PASS',width,height,'sandbox isolated, all time jumps, test modes and save separation');
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
