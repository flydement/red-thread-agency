const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
const old=process.env.OLD_BASE_URL;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  let legacy;
  if(old){
   const p=await browser.newPage();await p.goto(old,{waitUntil:'domcontentloaded'});
   legacy=await p.evaluate(()=>{
    const e=GameEngine,s=e.state;
    const male=s.members.find(m=>m.gender==='M'),female=s.members.find(m=>m.gender==='F');
    for(const c of [male,female])Object.assign(c,{willingness:100,trust:100,patience:100,age:26,appTier:4,wealthTier:3,needsParentConfirm:false,mainTrait:'gentle',unlockedHidden:true});
    Object.assign(e.getOrInitBond(male.id,female.id),{dates:0,bonusA:30});
    const p=e.prepareDateTheater(male.id,female.id);
    if(!p.ok||!e.commitDateTheater(male.id,female.id,p.spot.id,p.vignette.id,0).ok)throw Error('v29 date fixture');
    return {goal:e.getWeeklyGoalsSummary().items.find(g=>g.id==='goal_dates').progress,snapshot:e.exportSaveJSON(),money:s.money};
   });
   assert.equal(legacy.goal,0,'v29 reproduction: date recorded but goal unchanged');
   await p.close();
  }
  for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
    const p=await browser.newPage({viewport});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
    await p.goto(base,{waitUntil:'domcontentloaded'});
    await p.evaluate(()=>{
      const e=GameEngine,s=e.state, a=s.members.find(m=>m.gender==='M'),b=s.members.find(m=>m.gender==='F');
      for(const c of [a,b])Object.assign(c,{willingness:100,trust:100,patience:100,age:26,appTier:4,wealthTier:3,needsParentConfirm:false,mainTrait:'gentle',unlockedHidden:true});
      Object.assign(e.getOrInitBond(a.id,b.id),{dates:0,bonusA:30});
      GameUI.setTab('matchboard');
    });
    const goal=p.locator('#pane-matchboard [data-weekly-goal="goal_dates"] .goal-pill-prog');
    assert.equal(await goal.innerText(),'0/2');
    await p.locator('#btnStartDate').click();
    assert.equal(await goal.innerText(),'0/2','preview is not counted');
    await p.locator('#cancelDateTheater').click();
    assert.equal(await goal.innerText(),'0/2','cancel is not counted');
    await p.locator('#btnStartDate').click();
    await p.locator('#dateChoiceStack button:not([disabled])').first().click();
    await p.locator('#closeDateResultBtn').click();
    assert.equal(await goal.innerText(),'1/2');
    await p.evaluate(()=>{CountyChronicle.data(GameEngine.state);if(!GameEngine.enterSandbox('copy').ok)throw Error('copy');CountyChronicle.sandboxStory(GameEngine,'couple');GameUI.manageSubTab='dating';GameUI.setTab('manage');});
    assert.equal(await p.locator('#pane-manage [data-weekly-goal]').count(),0,'goals only on matchboard');
    await p.locator('[data-dating-date]').first().click();
    await p.locator('[data-tab="matchboard"]').click();
    assert.equal(await goal.innerText(),'2/2');
    const more=await p.evaluate(({oldData})=>{
      const e=GameEngine,c=CountyChronicle,s=e.state;
      const stalled=e.dateDatingCouple(s.dating[0].id);
      if(!stalled.ok)throw Error('same-day repeated date was blocked');
      s.day=7;s.dayOfMonth=7;e.settleWeekly();
      if(e.getWeeklyGoalsSummary().items.find(g=>g.id==='goal_dates').progress!==2)throw Error('week reset on day seven');
      s.day=8;s.dayOfMonth=8;
      if(e.getWeeklyGoalsSummary().items.find(g=>g.id==='goal_dates').progress!==0)throw Error('new week wrong');
      if(!c.sandboxStory(e,'family').ok||!c.sandboxStory(e,'family').ok)throw Error('fixtures');
      const [live,archived]=s.marriages;archived.archived=true;
      const bat=e.batchRevisitMarriages([live.id,archived.id],'phone');
      if(!bat.ok||bat.count!==1||archived.lastRevisit||e.revisitCouple(archived.id).ok)throw Error('archived revisit');
      if(e.getWeeklyGoalsSummary().items.find(g=>g.id==='goal_events').progress!==1)throw Error('batch revisit target');
      const a=s.members.find(m=>m.gender==='M'),b=s.members.find(m=>m.gender==='F');
      for(const entry of [a,b])Object.assign(entry,{willingness:100,trust:100,patience:100,age:26,appTier:4,wealthTier:3,needsParentConfirm:false,mainTrait:'gentle',unlockedHidden:true});
      e.getOrInitBond(a.id,b.id).bonusA=30;
      const cfg=GAME_CONFIG,pick=cfg.DATE_VIGNETTES.find(v=>v.choices.some(o=>o.cost>0)),choice=pick.choices.findIndex(o=>o.cost>0);
      const spot=cfg.DATE_SPOTS.find(x=>x.cost+pick.choices[choice].cost>50) || cfg.DATE_SPOTS.at(-1);
      const charge=spot.cost+pick.choices[choice].cost-50;
      s.money=Math.max(0,charge-1);
      const previous=s.money, before=e.getOrInitBond(a.id,b.id).dates;
      if(e.commitDateTheater(a.id,b.id,spot.id,pick.id,choice).ok||s.money!==previous||e.getOrInitBond(a.id,b.id).dates!==before)throw Error('unaffordable date posted');
      let backfill=null;
      if(oldData){
        const restored=e.importSaveJSON(oldData.snapshot);
        if(!restored.ok)throw Error('old import');
        backfill=e.getWeeklyGoalsSummary().items.find(g=>g.id==='goal_dates').progress;
        if(backfill!==1||e.state.money!==oldData.money)throw Error('v29 existing date not backfilled');
        const again=e.importSaveJSON(e.exportSaveJSON());
        if(!again.ok||e.getWeeklyGoalsSummary().items.find(g=>g.id==='goal_dates').progress!==1)throw Error('repeated migration');
      }
      e.state.money=10000;e.saveGame();
      return {backfill};
    },{oldData:legacy||null});
    if(legacy)assert.equal(more.backfill,1);
    await p.locator('#openCountyBtn').click();
    assert.equal(await p.locator('#county-inbox').count(),0);
    assert.equal(await p.locator('.county-week-grid li').count(),7);
    assert.equal(await p.locator('[data-county-venue]').count(),7);
    await p.locator('[data-county-program="market"]').click();
    assert.match(await p.locator('.county-week-grid').innerText(),/东门早茶拼桌/);
    await p.locator('#openInboxBtn').click();
    assert.equal(await p.locator('#county-agenda').count(),0);
    assert.equal(await p.locator('#county-collab').count(),0);
    assert.equal(await p.locator('#county-inbox').isVisible(),true);
    assert.deepEqual(errors,[]);
    console.log('PASS',viewport.width,'date paths, calendar separated, week boundary, batch revisit, insufficient cash, and old-save backfill');
    await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
