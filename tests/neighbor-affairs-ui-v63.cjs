const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,paid] of [[320,760,true],[390,844,false],[844,390,false],[1280,900,true]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base);
   await p.locator('[data-tab="manage"]').click();
   assert.equal(await p.locator('#manageTodoPage').count(),1);
   await p.locator('[data-msub=neighbors]').click();
   const desk=p.locator('#neighborAffairDesk');
   assert.match(await desk.innerText(),/开启成年关系剧情/);
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);
    c.sandboxStory(e,'family');c.sandboxStory(e,'family');
    const [left,right]=e.state.marriages;
    left.children=[];right.children=[];
    Object.assign(left.male,{age:31,gender:'M',name:'崔远山',childPlanPreference:true,neighborAffairPreference:true,neighborDivorcePreference:false});
    Object.assign(left.female,{age:29,gender:'F',name:'左家配偶'});
    Object.assign(right.female,{age:30,gender:'F',name:'黎小雨',childPlanPreference:true,neighborAffairPreference:true,neighborDivorcePreference:true});
    Object.assign(right.male,{age:32,gender:'M',name:'右家配偶'});
    for(const p of [left.male,left.female,right.male,right.female])p.isUnmarriedPregnant=false;
    e.state.money=12000;e.saveGame();GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
    return {left:left.id,right:right.id,father:left.male.id,mother:right.female.id,own:left.female.id,money:e.state.money,expense:e.state.stats.totalExpense};
   });
   assert.equal(await p.locator('#neighborAffairThreadCount').innerText(),'0');
   const actor=desk.locator('#neighborAffairActor'),target=desk.locator('#neighborAffairTarget'),search=desk.locator('#neighborAffairSearch'),note=desk.locator('#neighborAffairFeedback');
   const act=key=>desk.locator('[data-neighbor-affair-act="'+key+'"]');
   const talk=key=>desk.locator('[data-neighbor-affair-interact="'+key+'"]');
   await actor.selectOption(f.father);
   assert.equal(await target.locator('option[value="'+f.own+'"]').count(),0);
   await search.fill('黎小雨');
   assert.equal(await target.locator('option[value="'+f.mother+'"]').count(),1);
   await target.selectOption(f.mother);
   await talk('chat').click();
   assert.equal(await p.locator('[data-msub=neighbors] .relationship-tab-count').innerText(),'1');
   assert.equal(await act('start').count(),0);
   assert.equal(await target.inputValue(),f.mother);
   await talk('help').click();
   await talk('tea').click();
   assert.equal(await act('start').count(),0);
   await talk('chat').click();
   assert.equal(await act('start').count(),1);
   await act('start').click();
   const threadId=await desk.locator('[data-neighbor-affair-thread]').getAttribute('data-neighbor-affair-thread');
   assert.match(await desk.locator('[data-neighbor-affair-thread]').innerText(),/秘密关系.*未曝光/);
   await act('keep').click();
   assert.equal(await note.evaluate(el=>el===document.activeElement),true);
   assert.match(await desk.locator('[data-neighbor-affair-thread]').innerText(),/未曝光/);
   const birth=desk.locator('[data-neighbor-affair-birth]');
   await birth.locator('summary').click();
   const trigger=act(paid?'birth-paid':'birth').filter({hasText:paid?'崔远山':'黎小雨'});
   assert.equal(await trigger.isEnabled(),true);
   const cost=paid?await p.evaluate(id=>NeighborAffairs.birthOptions(GameEngine,id).cost,threadId):0;
   await trigger.click();
   assert.match(await birth.innerText(),/怀孕中.*270 天/);
   assert.equal(await birth.evaluate(el=>el.open),true);
   const first=await p.evaluate(f=>{
    const e=GameEngine,s=e.state,m=s.marriages.find(m=>m.id===f.left),n=s.marriages.find(m=>m.id===f.right);
    return {money:s.money,expense:s.stats.totalExpense,publicCount:HouseholdRelations.getVisible(e,m).length+HouseholdRelations.getVisible(e,n).length};
   },f);
   assert.deepEqual(first,{money:f.money-80-cost,expense:f.expense+80+cost,publicCount:0});
   await p.reload();
   await p.locator('[data-tab=manage]').click();
   await p.locator('[data-msub=neighbors]').click();
   assert.match(await birth.locator('summary').innerText(),/怀孕中.*270 天/);
   assert.equal(await act('divorce').filter({hasText:'崔远山'}).isDisabled(),true);
   assert.match(await desk.locator('[data-neighbor-affair-thread]').innerText(),/崔远山.*拒绝离婚/);
   await act('divorce').filter({hasText:'黎小雨'}).click();
   assert.equal(await p.evaluate(f=>GameEngine.state.marriages.some(m=>m.id===f.right),f),false);
   assert.equal(await p.evaluate(f=>GameEngine.state.marriages.some(m=>m.id===f.left),f),true);
   await p.evaluate(id=>{
    NeighborAffairs.sandboxReveal(GameEngine,id);
    GameUI.renderManage();
   },threadId);
   assert.equal(await act('keep').count(),0);
   // c6c1fcf / README: exposure that would end a marriage now goes to a 县城来信 choice; pick 立刻离婚.
   assert.equal(await p.evaluate(f=>Boolean(MarriageReconciliation.pending(GameEngine,GameEngine.state.marriages.find(m=>m.id===f.left))),f),true);
   assert.equal(await p.evaluate(f=>{const r=MarriageReconciliation.resolve(GameEngine,f.left,'divorce');GameUI.renderManage();return r.ok;},f),true);
   assert.equal(await act('divorce').count(),0);
   assert.match(await desk.locator('[data-neighbor-affair-thread]').innerText(),/关系已公开/);
   assert.equal(await p.evaluate(f=>GameEngine.state.marriages.some(m=>m.id===f.left),f),false);
   assert.equal(await desk.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,paid?'paid father request':'free mother proposal','different families, steps, affordability, privacy, reveal and divorce');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
