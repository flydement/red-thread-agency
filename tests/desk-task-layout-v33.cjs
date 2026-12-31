const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
   const target='#pane-manage';
   const opening=p.locator('[data-tab="manage"]');
   await opening.click();
   assert.equal(await p.locator('#manageTodoPage .focus-strip').isVisible(),true);
   assert.equal(await p.locator(target+' #propShopSection').count(),0,'not a mixed business landing view');
   assert.equal(await p.locator(target+' .weekly-goal-strip').count(),0,'goals are not duplicated');
   const nav=p.locator(target+' .manage-subtabs');
   assert.equal(await nav.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   const filter=p.locator('#manageTodoPage [data-todo-toggle-filters]');
   if(await filter.count()){
     if(await filter.getAttribute('aria-expanded')!=='true')await filter.click();
     await p.locator('#manageTodoPage [data-todo-cat="all"]').click();
     const search=p.locator('#manageTodoPage [data-todo-search]');
     if(await search.count()){
       await search.fill('___not_a_guest___');
       assert.match(await p.locator('#manageTodoPage [data-todo-match-meta]').innerText(),/0/);
       await p.locator('#manageTodoPage [data-todo-clear-search]').click();
     }
   }
   for(const tab of ['overview','county','inbox','friends','dating','married']){
    await p.locator(`[data-msub="${tab}"]`).click();
    assert.equal(await p.locator(target+' .weekly-goal-strip').count(),0,tab);
    if(tab==='overview')assert.equal(await p.locator('#propShopSection').isVisible(),true);
    if(tab==='county')assert.equal(await p.locator('#county-agenda').isVisible(),true);
    if(tab==='inbox')assert.equal(await p.locator('#county-inbox').isVisible(),true);
   }
   await p.locator('[data-tab="matchboard"]').click();
   // A5.143 (23da16b): the matchboard keeps weekly goals behind the 本周目标 toggle.
   const plan=p.locator('#pane-matchboard [data-agency-plan]');
   if(await plan.getAttribute('aria-expanded')!=='true')await plan.click();
   assert.equal(await p.locator('#pane-matchboard .weekly-goal-strip').isVisible(),true);
   await opening.click();
   assert.equal(await p.locator('#manageTodoPage').isVisible(),true,'return to the management landing resets to todo');
   await p.evaluate(()=>GameUI.goToPropShop());
   assert.equal(await p.locator('#propShopSection').isVisible(),true,'programmatic shortcut still jumps to tools');
   await p.locator('#openCountyBtn').click();await p.locator('#county-agenda').waitFor();
   await p.locator('#openInboxBtn').click();await p.locator('#county-inbox').waitFor();
   await p.locator('#openDebugBtn').click();await p.locator('#rtaSandboxSaveNotice').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'todo-only landing, goals only on matchboard, all management and top-bar links');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
