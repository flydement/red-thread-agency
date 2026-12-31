const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9018');
   const f=await p.evaluate(()=>{
    const e=GameEngine,a=NeighborAffairs,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);for(let i=0;i<3;i++)c.sandboxStory(e,'family');
    const s=e.state,first=s.marriages[0],second=s.marriages[1];
    const x=Object.assign(first.male,{age:30,neighborAffairPreference:true,name:'选择身份甲'});
    const y=Object.assign(second.female,{age:31,neighborAffairPreference:true,name:'选择身份乙'});
    for(let i=0;i<4;i++)if(!a.interact(e,x.id,y.id,'help').ok)throw Error('seed contact');
    const id=a.snapshot(e).threads[0].id;if(!a.start(e,id,()=>0).ok)throw Error('seed secret');
    GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
    return {id,x:x.id,y:y.id,remaining:s.marriages[2].id,money:s.money};
   });
   const card=p.locator(`[data-neighbor-relationship="${f.id}"]`), detail=p.locator('#neighborRelationshipDetail');
   const reveal=detail.locator('[data-neighbor-extra=reveal]');
   const actor=detail.locator('#neighborRevealActor'),check=detail.locator('#neighborRevealAccept'),confirm=detail.locator('#neighborRevealConfirm');
   await card.click();
   await reveal.locator('summary').click();
   assert.match(await reveal.innerText(),/不可撤回.*2 户原婚姻/);
   assert.equal(await confirm.isDisabled(),true);
   await actor.selectOption(f.x);await check.check();assert.equal(await confirm.isEnabled(),true);
   await actor.selectOption(f.y);assert.equal(await check.isChecked(),false,'switch identity invalidates confirmation');
   await detail.locator('#neighborRelationshipBack').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.neighborAffairs[0].status),'secret');
   await card.click();await reveal.locator('summary').click();await actor.selectOption(f.y);await check.check();await confirm.click();
   assert.match(await detail.innerText(),/当事人已自主公开/);
   assert.equal(await reveal.count(),0);
   assert.equal(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   // c6c1fcf / README: exposure that would end a marriage opens a 县城来信 choice; both original spouses choose 立刻离婚.
   const originals=await p.evaluate(f=>GameEngine.state.marriages.map(m=>m.id).filter(id=>id!==f.remaining).sort(),f);
   assert.equal(originals.length,2);
   assert.deepEqual(await p.evaluate(()=>{const e=GameEngine,M=MarriageReconciliation;
     const pending=M.list(e).map(m=>m.id).sort();return {pending,resolved:pending.map(id=>M.resolve(e,id,'divorce').ok)};}),
     {pending:originals,resolved:[true,true]});
   assert.deepEqual(await p.evaluate(()=>({state:GameEngine.state.neighborAffairs[0].status,by:GameEngine.state.neighborAffairs[0].selfExposedBy,
     marriages:GameEngine.state.marriages.map(m=>m.id),money:GameEngine.state.money})),{state:'exposed',by:f.y,marriages:[f.remaining],money:f.money});
   await p.reload();
   await p.locator('[data-tab=manage]').click();await p.locator('[data-msub=neighbors]').click();
   assert.match(await p.locator('[data-neighbor-filter=exposed]').innerText(),/已曝光 1/);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'preview, identity reset, cancel, exact original families only, one-time public state and reload');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
