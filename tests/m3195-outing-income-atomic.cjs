'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{for(const [width,height] of [[390,844],[1280,900]]){
    const page=await browser.newPage({viewport:{width,height}});
    await page.route('https://fonts.googleapis.com/**',r=>r.abort());
    await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{
      const e=GameEngine;e.enterSandbox('fresh');const s=e.state;
      const mk=(id,gender)=>({...e.generateRandomCharacter('market',{gender,forceRandom:true,youngAdult:true}),id,name:id,age:29,
        gender,status:'single',n2OutingPreference:true,n2TalkPreference:true});
      const a=mk('out-a','F'),b=mk('out-b','M');s.members=[a,b];s.marriages=[];s.friends=[];s.dating=[];s.day=6;
      N2.select(GameUI,a.id);N2.profile(a.id).personalBalance=10000;N2Town.travel('market');
      s.n2Outings=[{id:'audit-outing',from:a.id,to:b.id,place:'teahouse',day:s.day,status:'accepted',source:'personal',attendance:[]}];
      window.realSave=N2.save;N2Life.open(GameUI,'calendar');
    });
    const sign=page.locator('[data-n2-life-act=attend]'),guide=page.locator('[data-n2-life-venue=teahouse]');
    assert(await sign.isDisabled());assert(await guide.isEnabled());
    assert.match(await page.evaluate(()=>N2Life.decide('audit-outing','attend').msg),/请先到约定场地/);
    await guide.click();assert(await sign.isEnabled());
    await page.evaluate(()=>{N2.save=()=>false;});
    await sign.click();
    assert.equal(await page.evaluate(()=>GameEngine.state.n2Outings[0].attendance.length),0);
    await page.evaluate(()=>{N2.save=window.realSave;});await sign.click();
    await page.evaluate(()=>{N2.select(GameUI,'out-b');N2Town.travel('market');N2Life.open(GameUI,'calendar');});
    assert(await sign.isDisabled());assert(await guide.isEnabled());await guide.click();
    const checkpoint=()=>page.evaluate(()=>{
      const s=GameEngine.state,r=s.n2Outings[0],key=JSON.stringify(['out-a','out-b']);
      return {r:JSON.parse(JSON.stringify(r)),private:N2.balance('out-a','personal'),shared:s.money,expenses:s.stats.totalExpense,
        rapport:s.n2.rapport[key],affection:s.dating[0]?.affection,familiarity:s.friends[0]?.familiarity};
    });
    const before=await checkpoint();
    await page.evaluate(()=>{N2.save=()=>{throw Error('test failure');};});
    await sign.click();
    assert.deepEqual(await checkpoint(),before);
    assert.match(await page.locator('#n2LifeFeedback').innerText(),/未能保存，本次未扣费/);
    await page.evaluate(()=>{
      // Shared-wallet retry exercises both money counters and relationship rollback.
      const s=GameEngine.state,[a,b]=s.members;s.n2Outings[0].source='shared';s.money=30000;s.stats.totalExpense=10;
      s.friends=[{male:b,female:a,familiarity:9}];s.dating=[{male:b,female:a,affection:55}];
    });
    const shared=await checkpoint();
    await sign.click();assert.deepEqual(await checkpoint(),shared);
    await page.evaluate(()=>{N2.save=window.realSave;});await sign.click();
    const done=await checkpoint();
    assert.equal(done.r.status,'done');assert.equal(done.private,10000);assert.equal(done.shared,29955);assert.equal(done.expenses,55);
    assert.equal(await page.evaluate(()=>N2Life.decide('audit-outing','attend').ok),false);
    const income=await page.evaluate(()=>{
      const p=N2.profile('out-b');p.sideJob={id:'tea',deadline:4,done:2};p.personalBalance=10000;
      const overdue=M3Income.view().active;
      const state=()=>JSON.stringify({job:p.sideJob,history:p.sideJobHistory,reputation:p.sideJobReputation,personal:p.personalBalance});
      const before=state();N2.save=()=>false;
      const failed=M3Income.act('claim'),rolledBack=state()===before;
      N2.save=window.realSave;
      const successful=M3Income.act('claim'),duplicate=M3Income.act('claim');
      return {overdue:overdue.complete&&!overdue.expired,failed:!failed.ok,rolledBack,successful:successful.ok,
        duplicate:duplicate.ok,personal:p.personalBalance,history:p.sideJobHistory.length};
    });
    assert.deepEqual(income,{overdue:true,failed:true,rolledBack:true,successful:true,duplicate:false,personal:10330,history:1});
    await page.close();console.log('PASS outing venue/atomic settlement and delayed payroll retry',width,height);
  }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
