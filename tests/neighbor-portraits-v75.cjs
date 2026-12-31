const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(()=>{
    const eng=GameEngine;eng.enterSandbox('fresh');CountyChronicle.setAdults(eng,true);
    CountyChronicle.sandboxStory(eng,'family');CountyChronicle.sandboxStory(eng,'family');
    const [a,b]=eng.state.marriages;
    Object.assign(a.male,{name:'纪不一样三十六个字名字测试',age:30,gender:'M',neighborAffairPreference:true,neighborDivorcePreference:true});
    Object.assign(b.female,{name:'顾不同的很长姓名显示测试',age:32,gender:'F',neighborAffairPreference:true,neighborDivorcePreference:true});
    for(const c of [a.male,a.female,b.male,b.female])c.isUnmarriedPregnant=false;
    eng.saveGame();GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
    return {first:a.male.id,second:b.female.id,firstName:a.male.name,secondName:b.female.name};
   });
   const desk=page.locator('#neighborAffairDesk'),modal=page.locator('#modalOverlay');
   const profile=page.locator('.profile-modal-head');
   const actor=desk.locator('#neighborAffairActor'),target=desk.locator('#neighborAffairTarget');
   await actor.selectOption(fixture.first);
   await target.selectOption(fixture.second);
   const preview=desk.locator('#neighborAffairPairPreview');
   assert.equal(await preview.locator('button[data-neighbor-profile] img').count(),2);
   await desk.locator('[data-neighbor-affair-interact=chat]').click();
   const thread=desk.locator('[data-neighbor-affair-thread]');
   const tiles=thread.locator('button[data-neighbor-profile]');
   assert.equal(await tiles.count(),2);
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-neighbor-affair-thread] button[data-neighbor-profile] img')).every(img=>img.complete&&img.naturalWidth===200));
   await tiles.first().click();
   assert.match(await profile.innerText(),new RegExp(fixture.firstName));
   assert.match(await profile.locator('h2').innerText(),new RegExp(fixture.firstName));
   await modal.locator('#btnCloseProfile').click();
   assert.equal(await tiles.first().evaluate(el=>document.activeElement===el),true);
   assert.equal(await actor.inputValue(),fixture.first);
   assert.equal(await target.inputValue(),fixture.second);

   const show=thread.locator('[data-neighbor-relationship]');
   await show.click();
   const detail=modal.locator('#neighborRelationshipDetail');
   assert.equal(await modal.getAttribute('aria-labelledby'),'neighborRelationshipTitle');
   assert.equal(await detail.locator('h2').evaluate(el=>document.activeElement===el),true);
   assert.match(await detail.innerText(),/友邻往来/);
   assert.match(await detail.innerText(),/好感度/);
   assert.match(await detail.innerText(),/最近记录/);
   // M3.137 moved the recent history into a collapsed #neighborHistoryFold.
   await detail.locator('#neighborHistoryFold > summary').click();
   const hasTimeline=await page.evaluate(()=>Boolean(NeighborAffairs.snapshot(GameEngine).threads[0]?.history?.length));
   if(hasTimeline)assert.match(await detail.locator('#neighborRelationshipHistory li').first().innerText(),/邻里闲聊/);
   else assert.match(await detail.innerText(),/邻里闲聊/);
   assert.equal(await detail.locator('img').count(),2);
   await detail.locator('button[data-neighbor-profile]').last().click();
   assert.match(await profile.innerText(),new RegExp(fixture.secondName));
   await modal.locator('#btnCloseProfile').click();
   assert.equal(await detail.locator('button[data-neighbor-profile]').last().evaluate(el=>document.activeElement===el),true);

   const fits=selector=>page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1);
   assert.equal(await fits('#neighborRelationshipDetail'),true);
   assert.equal(await fits('#modalSheet'),true);
   await page.keyboard.press('Escape');
   await modal.waitFor({state:'hidden'});
   assert.equal(await show.evaluate(el=>document.activeElement===el),true);
   assert.notEqual(await modal.getAttribute('aria-labelledby'),'neighborRelationshipTitle');
   await page.evaluate(f=>{
    const e=GameEngine,a=NeighborAffairs;
    for(let i=0;i<4;i++)a.interact(e,f.first,f.second,'help');
    const key=a.snapshot(e).threads[0].id;
    if(!a.start(e,key,()=>0).ok)throw Error('Fixture secret failed');
    GameUI.renderManage();
   },fixture);
   await show.click();
   assert.match(await detail.innerText(),/秘密关系.*未曝光/);
   const privacy=await page.evaluate(()=>{
    const e=GameEngine;return {visible:e.state.marriages.flatMap(m=>HouseholdRelations.getVisible(e,m)).length,
      raw:JSON.stringify(NeighborAffairs.snapshot(e).threads)};
   });
   assert.equal(privacy.visible,0);
   await modal.locator('#neighborRelationshipBack').click();
   assert.equal(await page.evaluate(()=>JSON.stringify(NeighborAffairs.snapshot(GameEngine).threads)),privacy.raw);
   assert.equal(await fits('#neighborAffairDesk'),true);
   assert.equal(await actor.inputValue(),fixture.first);
   assert.equal(await target.inputValue(),fixture.second);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'clickable real avatars, profiles and back-focus, scoped status details, privacy, selection, no overflow');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
