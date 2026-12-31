const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9008');
   const fixture=await p.evaluate(()=>{
    const e=GameEngine,a=NeighborAffairs,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);for(let i=0;i<4;i++)c.sandboxStory(e,'family');
    const prepare=(person,name,gender)=>Object.assign(person,{name,age:30,gender,neighborAffairPreference:true,
      neighborActivityPreference:true,childPlanPreference:true,isUnmarriedPregnant:false});
    const pairs=[];
    e.state.money=1500;
    for(let i=0;i<2;i++){
      const first=e.state.marriages[i*2],second=e.state.marriages[i*2+1];
      first.children=[];second.children=[];first.forced=false;second.forced=false;
      const from=prepare(first.male,'往来人物甲'+i,'M'),to=prepare(second.female,'往来人物乙'+i,'F');
      for(let n=0;n<4;n++)if(!a.interact(e,from.id,to.id,'help').ok)throw Error('seed contact');
      const t=a.snapshot(e).threads.at(-1);
      if(i===0)e.state.neighborAffairs.find(r=>r.id===t.id).history.push({day:1,text:'更早的往来归档'});
      if(i===1&&!a.start(e,t.id,()=>0).ok)throw Error('seed secret');
      pairs.push({id:t.id,actor:from.id,target:to.id});
    }
    GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
    return pairs;
   });
   const jump=p.locator('#neighborDeepJump');
   const tea=p.locator('[data-neighbor-affair-interact=tea]');
   assert.equal(await jump.isDisabled(),true);
   await p.locator('#neighborAffairActor').selectOption(fixture[0].actor);
   await p.locator('#neighborAffairTarget').selectOption(fixture[0].target);
   assert.equal(await jump.isEnabled(),true);
   const [teaBox,jumpBox]=await Promise.all([tea.boundingBox(),jump.boundingBox()]);
   // N2.14-16 (52fcc91) stacks the compose actions in one column at <=360px; the shortcut then sits right under tea.
   if(width<=360)assert.ok(Math.abs(teaBox.x-jumpBox.x)<1&&jumpBox.y>teaBox.y&&jumpBox.y-(teaBox.y+teaBox.height)<12,'shortcut sits under tea');
   else assert.ok(Math.abs(teaBox.y-jumpBox.y)<1&&jumpBox.x>teaBox.x,'shortcut sits next to tea');
   await jump.click();
   const detail=p.locator('#neighborRelationshipDetail');
   const panels=name=>detail.locator(`[data-neighbor-extra="${name}"]`);
   assert.equal(await panels('deep').evaluate(el=>el.open),true);
   await detail.locator('#neighborRelationshipBack').click();
   assert.equal(await jump.evaluate(el=>document.activeElement===el),true);
   await p.locator(`[data-neighbor-relationship="${fixture[0].id}"]`).click();

   await panels('cards').locator(':scope > summary').click();
   assert.equal(await detail.locator('[data-neighbor-card]').count(),6);
   const paid=detail.locator('[data-neighbor-card=neighborhood_breakfast]');
   assert.match(await paid.innerText(),/¥35/);
   await paid.click();
   assert.match(await detail.locator('#neighborActivityFeedback').innerText(),/早市早餐/);
   assert.equal(await paid.isDisabled(),true);
   assert.match(await paid.innerText(),/等 1 天/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),1465);
   assert.equal(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await panels('deep').locator(':scope > summary').click();
   const safe=detail.locator('#neighborSafeConfirm');
   assert.equal(await safe.isEnabled(),true,'ordinary neighbors may use safe interaction');
   assert.equal(await detail.locator('#neighborDeepConfirm').count(),0,'no need to begin a secret relationship');
   assert.equal(await detail.locator('#neighborRelationshipHistory li').count(),5);
   assert.ok(await p.evaluate(()=>GameEngine.state.neighborAffairs[0].history.length>5),'only the display is trimmed');

   const publicHistory=await detail.locator('#neighborRelationshipHistory').innerText();
   await safe.click();
   assert.match(await detail.locator('#neighborSafeCount').innerText(),/安全交流：1 次/);
   assert.equal(await detail.locator('#neighborRelationshipHistory').innerText(),publicHistory);
   await detail.locator('#neighborOrdinaryConfirm').click();
   assert.match(await detail.locator('#neighborOrdinaryCount').innerText(),/普通交流：1 次/);
   assert.equal(await detail.locator('#neighborRelationshipHistory').innerText(),publicHistory);


   await detail.locator('#neighborRelationshipBack').click();
   await p.locator(`[data-neighbor-relationship="${fixture[1].id}"]`).click();
   await panels('deep').locator(':scope > summary').click();
   const both=detail.locator('[data-neighbor-deep-consent]');
   const pregnancy=detail.locator('[data-neighbor-pregnancy-consent]');
   const confirm=detail.locator('#neighborDeepConfirm');
   const tile=detail.locator('[data-neighbor-consent-person]');
   assert.equal(await both.count(),2);
   assert.equal(await both.first().isVisible(),false);
   await tile.first().locator('.avatar-thumb').click();
   assert.equal(await both.first().isChecked(),false,'opening an avatar does not imply willingness');
   assert.match(await detail.locator('#neighborConsentForm0 legend').innerText(),/往来人物甲1/);
   await both.first().check();
   assert.equal(await confirm.isDisabled(),true);
   await tile.last().locator('.avatar-thumb').click();
   assert.equal(await both.first().isVisible(),false,'only the selected identity options are visible');
   await both.last().check();
   assert.equal(await confirm.isEnabled(),true);
   assert.equal(await safe.isEnabled(),true);
   await safe.click();
   assert.match(await detail.locator('#neighborSafeCount').innerText(),/安全交流：1 次/);
   assert.equal(await confirm.isDisabled(),true,'safe interaction does not commit any private choices');
   await tile.first().click();
   await both.first().check();
   await tile.last().click();
   await both.last().check();
   await pregnancy.last().check();
   assert.equal(await confirm.isDisabled(),true,'one-sided pregnancy consent is not enough');
   await pregnancy.last().uncheck();
   await confirm.click();
   assert.match(await detail.locator('#neighborActivityFeedback').innerText(),/未尝试怀孕/);
   assert.equal(await confirm.isDisabled(),true,'consent resets after each interaction');
   await tile.first().click();
   await both.first().check();
   await pregnancy.first().check();
   await tile.last().click();
   await both.last().check();
   await pregnancy.last().check();
   await p.evaluate(()=>{window.savedTestRandom=Math.random;Math.random=()=>0;});
   await confirm.click();
   await p.evaluate(()=>{Math.random=window.savedTestRandom;delete window.savedTestRandom;});
   assert.match(await detail.locator('#neighborActivityFeedback').innerText(),/预产期/);

   await detail.locator('#neighborRelationshipBack').click();
   await p.locator(`[data-neighbor-relationship="${fixture[1].id}"]`).click();
   const birthPlan=detail.locator('[data-neighbor-affair-birth]');
   assert.equal(await birthPlan.evaluate(el=>el.open),false);
   await birthPlan.locator(':scope > summary').click();
   assert.match(await birthPlan.innerText(),/怀孕中|预产期/);
   assert.equal(await birthPlan.locator('.neighbor-extra-body').isVisible(),true);
   await birthPlan.locator(':scope > summary').click();
   await panels('end').locator(':scope > summary').click();
   const end=detail.locator('[data-neighbor-end=paid]');
   assert.equal(await end.isDisabled(),true);
   await detail.locator('#neighborEndActor').selectOption(fixture[1].actor);
   assert.equal(await detail.locator('[data-neighbor-end=free]').isEnabled(),true);
   await end.click();
   assert.match(await detail.innerText(),/已结案/);
   assert.match(await detail.locator('#neighborSafeCount').innerText(),/安全交流：1 次/);
   assert.match(await detail.innerText(),/怀孕中.*原记录保留/);
   assert.equal(await detail.locator('[data-neighbor-extra]').count(),0);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),965);
   await detail.locator('#neighborRelationshipBack').click();
   await p.locator('[data-neighbor-filter=ended]').click();
   assert.equal(await p.locator('[data-neighbor-affair-thread]').count(),1);
   await p.reload();
   await p.locator('[data-tab=manage]').click();
   await p.locator('[data-msub=neighbors]').click();
   assert.match(await p.locator('[data-neighbor-filter=ended]').innerText(),/已结案 1/);
   assert.equal(await p.evaluate(()=>GameEngine.state.marriages.length),4);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'cards, cooldowns, independent confirmation, paid ending, archive filter and reload');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
