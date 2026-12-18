const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,844,1280]){
   const p=await browser.newPage({viewport:{width,height:width===844?390:850}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   // Can also test this isolated patch before the main HTML adds the script.
   if(process.env.INJECT_NEIGHBOR_CONTRACTS==='1')await p.route(base+'/',async route=>{
    const resp=await route.fetch();
    const html=(await resp.text()).replace('</body>','<script src="js/neighborContracts.js"></script></body>');
    await route.fulfill({response:resp,body:html});
   });
   await p.goto(base);
   const {expense,mid}=await p.evaluate(()=>{
    const g=GameEngine;g.enterSandbox('fresh');CountyChronicle.sandboxStory(g,'family');g.state.money=1000;g.saveGame();return {expense:g.state.stats.totalExpense,mid:g.state.marriages[0].id};
   });
   await p.locator('[data-tab="manage"]').click();
   assert.equal(await p.locator('#neighborContracts').count(),0,'todo remains default');
   await p.locator('[data-msub="overview"]').click();
   const board=p.locator('#neighborContracts');
   assert.equal(await board.locator('[data-neighbor-accept]').count(),3);
   await board.locator('[data-neighbor-accept="tea"]').click();
   assert.match(await board.innerText(),/第 3 天截止/);
   await p.evaluate(()=>{
    const g=GameEngine;
    g.recordWeeklyProgress('goal_dates',2,{silent:true});
    if(g.state.neighborContracts.active.ready)throw Error('silent save backfill credited');
    g.recordWeeklyProgress('unrelated_goal',2);
    if(g.state.neighborContracts.active.ready)throw Error('unrelated action credited');
    g.recordWeeklyProgress('goal_dates');g.saveGame();
   });
   await p.reload();
   await p.locator('[data-tab="manage"]').click();
   await p.locator('[data-msub="overview"]').click();
   assert.match(await board.innerText(),/1\/2/);
   await p.evaluate(()=>{
    const g=GameEngine;
    g.state.day=3;g.recordWeeklyProgress('goal_dates');g.state.day=4;g.saveGame();GameUI.renderManage();
   });
   await board.locator('[data-neighbor-settle="claim"]').click();
   const result=await p.evaluate(()=>{
    const g=GameEngine;
    return {money:g.state.money,expense:g.state.stats.totalExpense,d:g.state.neighborContracts,reclaim:NeighborContracts.settle(g,'claim').ok};
   });
   // Existing weekly goals can also award money; the contract's debit is exact and claim is single-use.
   assert.ok(result.money>=1075);
   assert.equal(result.expense,expense+25);
   assert.equal(result.d.completed,1);assert.equal(result.d.active,null);assert.equal(result.reclaim,false);
   assert.equal(await board.locator('[data-neighbor-accept]').count(),0);
   await p.evaluate(()=>{
    const g=GameEngine;g.state.day=5;GameUI.renderManage();
   });
   await board.locator('[data-neighbor-accept="steps"]').click();
   await p.locator('[data-tab="marriages"]').click();
   const actions=p.locator(`[data-marriage-action-fold="wall:${mid}"]`);
   if(!await actions.evaluate(el=>el.open))await actions.locator('summary').click();
   await p.locator('[data-revisit-id="'+mid+'"][data-revisit-mode="phone"]').click();
   assert.match(await p.locator('#modalSheet').innerText(),/婚后多维回访/);
   await p.locator('#btnCloseModal').click();
   await p.locator('[data-tab="manage"]').click();
   await p.locator('[data-msub="overview"]').click();
   assert.match(await board.innerText(),/1\/2/,'a genuine marriage follow-up credits the active contract');
   await p.evaluate(()=>{
    const g=GameEngine;g.state.day=20;g.recordWeeklyProgress('goal_events',2);GameUI.renderManage();
   });
   await board.locator('[data-neighbor-settle="close"]').click();
   await p.evaluate(()=>{
    const g=GameEngine;g.state.day=21;g.state.neighborContracts.completed=2;g.saveGame();GameUI.renderManage();
   });
   assert.equal(await board.locator('[data-neighbor-accept="trail"]').count(),0);
   await p.evaluate(()=>{GameEngine.state.day=23;GameUI.renderManage();});
   await board.locator('[data-neighbor-accept="trail"]').click();
   const distinct=await p.evaluate(()=>{
    const g=GameEngine,a=g.state.neighborContracts.active;
    g.recordWeeklyProgress('goal_dates',6);g.recordWeeklyProgress('goal_dates',6);
    const first=a.days.goal_dates.length;
    g.state.day++;g.recordWeeklyProgress('goal_dates');
    g.state.day++;g.recordWeeklyProgress('goal_dates');
    return [first,a.days.goal_dates.length,a.ready];
   });
   assert.deepEqual(distinct,[1,3,true]);
   assert.equal(await p.locator('#pane-manage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,'overview and todo separation, selection, live progress, reload, claim, expired and distinct-day targets');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
