'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9033',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.forced=false;
    const r=h.sandboxAdd(e,m.id,'male','F','partner_no');
    if(!r.ok||!h.sandboxReveal(e,m.id).ok)throw Error('fixture');
    e.state.money=25000;e.state.stats.totalExpense=0;e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,rid:r.row.id,midA:m.male.id,midB:m.female.id,day:e.state.day};
   });
   const openProfile=async role=>{
    await p.locator(`.married-avatar-wrap[data-profile-married="${ids.mid}:${role}"]`).click();
    const fold=p.locator('#profileOpenWill');
    await fold.locator('summary').click();return fold;
   };
   const setting=async(role,choice)=>{
    const fold=await openProfile(role);assert.equal(await fold.locator('option').count(),4);
    await fold.locator('select').selectOption(choice);await fold.locator('#profileOpenWillSave').click();
    assert.match(await fold.locator('[role=status]').innerText(),/未扣费/);
    await p.locator('#btnCloseProfile').click();
   };
   const snap=()=>p.evaluate(({mid,rid})=>{
    const e=GameEngine,m=e.state.marriages.find(r=>r.id===mid),r=m.outsideRelations.find(x=>x.id===rid);
    return {cash:e.state.money,expense:e.state.stats.totalExpense,day:e.state.day,state:r.state,consent:r.consent,
      trial:r.openTrial||null,partnerReceipt:m.female.openTrialReceived||0};
   },ids);
   await setting('female','no');
   await setting('male','trial');
   const openCase=()=>p.evaluate(({mid,rid})=>GameUI.openOutsideCase(mid,rid),ids);
   await openCase();
   const button=p.locator('[data-outside-act=open]');
   await button.click();assert.match(await p.locator('#outsideChildResult').innerText(),/已拒绝/);
   assert.equal((await snap()).cash,25000);
   await p.locator('#outsideCaseClose').click();
   await setting('female','trial');
   await openCase();
   assert.match(await button.innerText(),/20,000/);
   await button.click();
   let x=await snap();assert.equal(x.state,'open');assert.equal(x.cash,5000);assert.equal(x.expense,20000);
   assert.equal(x.partnerReceipt,10000);assert.equal(x.trial.until,ids.day+30);
   assert.match(await p.locator('#familyOpenTrialActive').innerText(),/30 天/);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal((await snap()).trial.until,ids.day+30);
   await p.evaluate(({mid,rid})=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===mid);
    for(const x of [m.male,m.female])x.age=31;
    e.state.day=m.outsideRelations.find(x=>x.id===rid).openTrial.until-1;e.settleNewDay();e.saveGame();
   },ids);
   x=await snap();assert.equal(x.state,'discovered');assert.equal(x.cash,5000);
   assert.equal(x.trial,null);assert.equal(x.consent.partner,null);
   await openCase();await p.locator('[data-outside-act=open]').click();
   assert.match(await p.locator('#outsideChildResult').innerText(),/经费不足/);
   assert.equal((await snap()).cash,5000);
   assert.deepEqual(errors,[]);await p.close();
   console.log('PASS',width,height,'profile modes, refusal, atomic fee, reload, expiry and no autorecharge');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
