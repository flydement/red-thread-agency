const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9015',{waitUntil:'domcontentloaded'});
   const data=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];
    Object.assign(m,{satisfaction:94,compatibility:79,forced:false});
    for(const x of [m.male,m.female])Object.assign(x,{age:32,countyHouseholdPressure:false,
      privateDailyIntimacyPreference:undefined,childPlanPreference:undefined,isUnmarriedPregnant:false});
    GameUI.renderAll();GameUI.setTab('marriages');
    return {mid:m.id,a:m.male.id,b:m.female.id};
   });
   const avatar=role=>p.locator(`.married-avatar-wrap[data-profile-married="${data.mid}:${role}"]`);
   // M3.98 (73d69b1) nests activity-category <details> inside the card; target the card's own summary.
   const box=p.locator('#profileSpouseIntimacy');
   const open=async function(role){
    await avatar(role).click();
    assert.equal(await box.evaluate(el=>el.open),false);
    await box.locator(':scope > summary').click();
   };
   await open('male');
   assert.equal(await box.locator(':scope > summary').innerText(),'夫妻恩爱 · 0 次');
   assert.equal(await box.locator('[data-spouse-intimacy=safe]').isEnabled(),true,'both willing in a good relationship');
   const conflict=box.locator('#profileSpouseIntimacyConflict');
   assert.equal(await conflict.isVisible(),true,'conflict entry is not hidden when both are willing');
   await p.evaluate(()=>{window.rt98Random=Math.random;Math.random=()=>.99;});
   await conflict.click();
   assert.match(await box.locator('#profileSpouseIntimacyFeedback').innerText(),/争执.*未记次/);
   assert.match(await box.locator(':scope > summary').innerText(),/0 次/);
   const unchanged=await p.evaluate(({mid,a,b})=>{
    Math.random=window.rt98Random;
    const e=GameEngine,m=e.state.marriages.find(r=>r.id===mid);
    const after=[m.satisfaction,m.intimacyAffection,SpouseIntimacy.countFor(e,a),SpouseIntimacy.countFor(e,b),m.spouseIntimacyPrefs??null];
    m.satisfaction=94;delete m.intimacyAffection;
    return after;
   },data);
   assert.deepEqual(unchanged,[82,86,0,0,null]);

   // Activity counts moved out of 个人情况 into their own #profileActivityStats fold (次数统计).
   const personal=p.locator('#profileActivityStats');
   await personal.locator(':scope > summary').click();
   assert.match(await personal.locator('[data-profile-activity-stat=spouse-intimacy]').innerText(),/0 次/);
   await box.locator('select').selectOption('no');
   assert.equal(await box.locator('[data-spouse-intimacy=safe]').isDisabled(),true);
   assert.equal(await box.locator('#profileSpouseIntimacyConflict').isVisible(),true);
   await p.locator('#btnCloseProfile').click();
   await open('female');
   await box.locator('select').selectOption('yes');
   assert.equal(await box.locator('[data-spouse-intimacy=safe]').isDisabled(),true);
   assert.equal(await box.locator('#profileSpouseIntimacyConflict').isVisible(),true);
   await p.locator('#btnCloseProfile').click();
   await open('male');
   await box.locator('select').selectOption('yes');
   for(const key of ['safe','special','safe'])await box.locator(`[data-spouse-intimacy="${key}"]`).click();
   await box.locator('[data-spouse-intimacy=risk]').click();
   assert.match(await box.locator('#profileSpouseIntimacyFeedback').innerText(),/不会怀孕/);
   assert.match(await box.locator(':scope > summary').innerText(),/4 次/);
   assert.equal(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   const checked=await p.evaluate(({mid,a,b})=>{
    const e=GameEngine, g=SpouseIntimacy,m=e.state.marriages.find(r=>r.id===mid);
    const out={initial:[m.satisfaction,m.intimacyAffection,m.spousePregnancyPlan??null]};
    // M3.123 (fdb6c14): daily settlement runs M3123Harmony.daily instead of SpouseIntimacy.settle, so days alone
    // no longer add automatic records; automatic loving goes through SpouseIntimacy.auto (sandbox autonomy),
    // which records once per day and is idempotent on the same day.
    m.satisfaction=80; e.settleNewDay();
    m.satisfaction=94;
    e.settleNewDay(); e.settleNewDay();
    out.before=g.countFor(e,a);
    e.settleNewDay();
    out.auto=[g.auto(e,m),g.auto(e,m)];
    out.after=[g.countFor(e,a),g.countFor(e,b),m.spouseIntimacyCount];
    m.children=[];
    out.risky=g.act(e,mid,a,'risk',{pregnancyIds:[a,b]},()=>0);
    out.due=[m.spousePregnancyPlan?.due-e.state.day,m.spousePregnancyPlan?.mode];
    g.prefer(e,mid,a,'no');
    out.declined=g.act(e,mid,b,'safe');
    out.conflict=g.conflict(e,mid,b,()=>.95);
    out.preDivorce=g.countFor(e,a);
    out.split=g.conflict(e,mid,b,()=>0);
    out.detached=e.state.detachedSpousePregnancies?.length||0;
    return out;
   },data);
   assert.deepEqual(checked.initial,[78,100,null]);
   assert.equal(checked.before,4);assert.deepEqual(checked.auto,[true,false]);assert.deepEqual(checked.after,[5,5,5]);
   assert.equal(checked.risky.ok,true);assert.deepEqual(checked.due,[270,'voluntary']);
   assert.equal(checked.declined.ok,false);assert.equal(checked.preDivorce,6);
   assert.equal(checked.conflict.ok,true);assert.equal(checked.split.divorced,true);assert.equal(checked.detached,1);
   await p.reload({waitUntil:'domcontentloaded'});
   const persisted=await p.evaluate(({a,b})=>{
    const e=GameEngine;
    return [a,b].map(id=>ProfileActivityStats.forPerson(e,id).flatMap(g=>g.items).find(row=>row.id==='spouse-intimacy')?.count);
   },data);
   assert.deepEqual(persisted,[6,6]);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'avatars, independent preferences, repeat actions, low compatibility, auto cadence, pregnancy, divorce and persistence');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
