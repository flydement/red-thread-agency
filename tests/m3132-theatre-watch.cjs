'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await b.newPage({viewport:{width,height}});
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9458/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const person=(id,gender)=>({...e.generateRandomCharacter('park',{forceRandom:true,gender,youngAdult:true}),id,name:id,age:30,gender,status:'single',job:gender==='F'?'脱衣舞女':'店员',privateDailyIntimacyPreference:true});
   e.state.members=[person('audience','M'),person('star1','F'),person('star2','F')];e.state.marriages=[];e.state.friends=[];e.state.dating=[];
   N2.select(GameUI,'audience');e.state.currentScene='nightclub';e.state.period=2;
   N2.profile('audience').personalBalance=3000;
   N2.profile('star1').theatrePrograms395=['water_show','hidden_egg','chest_show'];
   N2.profile('star2').theatrePrograms395=['strip_dance'];
   M394Theatre.open(GameUI,()=>GameUI.closeModal(),'watch');
  });
  const menu=p.locator('#m394Lead'), programs=p.locator('#m394WatchPrograms input'),button=p.locator('#m394Finish');
  assert.equal(await p.locator('#m394Program').count(),0);
  assert.equal(await programs.count(),0);
  await menu.selectOption('star1');assert.equal(await programs.count(),3);
  await programs.nth(0).check();await programs.nth(1).check();
  assert.match(await p.locator('#m394Quote').innerText(),/2 项 · 合计 ¥1,000/);
  assert.equal(await button.isDisabled(),true);
  await p.locator('[name=join]').check();
  assert.match(await p.locator('#m394Quote').innerText(),/2 项 · 合计 ¥1,400/);
  assert.equal(await p.evaluate(()=>N2.balance('audience','personal')),3000);
  await menu.selectOption('star2');
  assert.equal(await programs.count(),1);
  assert.equal(await programs.first().isChecked(),false);
  assert.equal(await p.locator('[name=join]').isChecked(),false);
  await menu.selectOption('star1');await programs.nth(0).check();await programs.nth(1).check();
  // M3.218.8 (c66f20e) moved the per-person confirmations into a fold.
  await p.locator('#m394ConfirmFold').evaluate(d=>{d.open=true;});
  const confirmations=p.locator('[name=confirm]');
  assert.equal(await confirmations.count(),2);
  await confirmations.first().check();assert.equal(await button.isDisabled(),true);
  await confirmations.last().check();await button.click();
  const outcome=await p.evaluate(()=>{const r=GameEngine.state.m394Theatre.receipt;return [r.shows,r.audience,r.interactions,r.charge,r.lines.length,N2.balance('audience','personal')]});
  assert.deepEqual(outcome,[2,2,0,1000,2,2000]);
  assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  const checkOwnProfile=async()=>{
    await p.evaluate(()=>{GameUI.closeModal();N2.openOwnProfile(GameUI);});
    await p.locator('#m36Experience > summary').click();
    const personal=p.locator('#m3145OwnViewing');
    assert.match(await personal.locator('summary').innerText(),/观看 2 次/);
    await personal.locator('summary').click();
    assert.equal(await personal.locator('[data-performance=watch] dd').first().innerText(),'2 次');
    assert.deepEqual(await personal.locator('.m393-performance-type [data-performance=watch] dd').allTextContents(),['1 次','1 次']);
    assert.match(await p.locator('#m393PerformanceStats > summary').innerText(),/登台表演 · 到场观众.*0 场/s /* summary renamed */);
    assert(await personal.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  };
  await checkOwnProfile();
  await p.reload({waitUntil:'domcontentloaded'});
  await checkOwnProfile();
  await p.close();console.log('PASS',width,height);
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
