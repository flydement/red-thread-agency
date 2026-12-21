'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
    GameEngine.enterSandbox('fresh');const s=GameEngine.state;
    const a={...GameEngine.generateRandomCharacter('shop',{gender:'F',forceRandom:true,youngAdult:true}),
      id:'economycheck',name:'测试角色',age:29,gender:'F',status:'single'};
    s.members=[a];s.marriages=[];N2.select(GameUI,a.id);
    const p=N2.profile(a.id);p.personalBalance=10000;s.money=20000;s.day=7;
    p.m3LifePlan={active:{lane:'career',level:0,start:1,end:7,before:[],claimed:false}};
    p.work={history:[{day:2},{day:6}]};window.savedN2=N2.save;
  });
  await page.evaluate(()=>{GameEngine.state.day=8;M3LifePlan.open(GameUI);});
  assert(await page.locator('#m3PlanClaim').isEnabled());
  assert.match(await page.locator('#m3LifePlan article').first().textContent(),/已完成/);
  await page.evaluate(()=>{N2.save=()=>false;});
  await page.locator('#m3PlanClaim').click();
  assert.match(await page.locator('#m3PlanFeedback').innerText(),/存档失败/);
  assert.equal(await page.evaluate(()=>N2.profile('economycheck').personalBalance),10000);
  assert(await page.locator('#m3PlanClaim').isEnabled());
  await page.evaluate(()=>{N2.save=window.savedN2;});
  await page.locator('#m3PlanClaim').click();
  assert.equal(await page.evaluate(()=>N2.profile('economycheck').personalBalance),10120);
  assert.equal(await page.locator('#m3PlanClaim').count(),0);
  const banked=await page.evaluate(()=>{
    const e=GameEngine,p=N2.profile('economycheck');
    e.state.day=20;p.m3LifePlan={active:{lane:'career',level:0,start:14,end:20,before:[],claimed:false}};
    p.work={history:[{day:15},{day:20}]};M3LifePlan.bankCompleted(e);
    e.state.day=40;p.work={history:[]};
    return M3LifePlan.view().active;
  });
  assert.equal(banked.earnedDay,20);assert.equal(banked.expired,false);assert.equal(banked.progress,2);
  await page.evaluate(()=>{N2.save=()=>false;N2Street.clinic(GameUI);});
  await page.locator('[data-n2-street="temporary"]').click();
  assert.match(await page.locator('#modalSheet').innerText(),/存档失败，本次未扣款/);
  assert.deepEqual(await page.evaluate(()=>{const p=N2.profile('economycheck');return [p.personalBalance,p.contraceptionUntil];}),[10120,0]);
  const shared=await page.evaluate(()=>{
    const e=GameEngine,a=N2.actor(),p=N2.profile(a.id);p.walletSource='shared';p.sexKeyPurchasedForTraining=false;
    a.isUnmarriedPregnant=true;a.pregnancyDueDay=99;
    e.state.anonymousPregnancies=[{motherId:a.id}];
    const before=e.state.stats.totalExpense;
    const out=N2Street.terminatePregnancyFor(a);
    return {out,cash:e.state.money,before,expense:e.state.stats.totalExpense,pregnant:a.isUnmarriedPregnant,due:a.pregnancyDueDay,
      ledger:e.state.anonymousPregnancies.length};
  });
  assert.equal(shared.out.ok,false);assert.equal(shared.cash,20000);assert.equal(shared.expense,shared.before);
  assert.equal(shared.pregnant,true);assert.equal(shared.due,99);assert.equal(shared.ledger,1);
  console.log('PASS old economy purchases, rollback on save failure, and overdue earned claims');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
