const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await br.newPage({viewport:{width,height},hasTouch:width<900});
   const errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.route('https://fonts.googleapis.com/**',route=>route.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9020',{waitUntil:'domcontentloaded'});
   const id=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle,n=NeighborAffairs;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');c.sandboxStory(e,'family');
    const [a,b]=e.state.marriages;
    a.forced=b.forced=false;
    const x=Object.assign(a.male,{name:'自选减压者',age:30,neighborAffairPreference:true});
    const y=Object.assign(b.female,{name:'另一位当事人',age:30,neighborAffairPreference:true});
    for(let i=0;i<4;i++)n.interact(e,x.id,y.id,'help');
    const id=n.snapshot(e).threads.at(-1).id;if(!n.start(e,id,()=>0).ok)throw Error('seed');
    x.countyHouseholdPressure=true;e.state.money=10000;
    e.saveGame();GameUI.manageSubTab='neighbors';GameUI.setTab('manage');return id;
   });
   const opener=p.locator(`[data-neighbor-relationship="${id}"]`),detail=p.locator('#neighborRelationshipDetail');
   const tiles=detail.locator('[data-neighbor-consent-person]');
   const relief=detail.locator('[data-neighbor-self-relief]'),votes=detail.locator('[data-neighbor-deep-consent]');
   const confirm=detail.locator('#neighborDeepConfirm');
   async function open(){await opener.click();await detail.locator('[data-neighbor-extra=deep] > summary').click(); /* nested activity <details> added later */}
   await open();await tiles.first().locator('.avatar-thumb').click();
   assert.equal(await votes.first().isDisabled(),true);
   assert.equal(await relief.count(),1);
   await relief.check();
   assert.equal(await votes.first().isEnabled(),true);
   assert.equal(await votes.first().isChecked(),false,'paying does not mark the person as consenting');
   await votes.first().check();assert.equal(await confirm.isDisabled(),true);
   await detail.locator('#neighborRelationshipBack').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.money),10000);
   await open();await tiles.first().click();
   assert.equal(await relief.isChecked(),false);
   await relief.check();await votes.first().check();
   await tiles.last().click();
   assert.equal(await votes.last().isChecked(),false);
   await votes.last().check();
   assert.equal(await confirm.isEnabled(),true);
   await confirm.click();
   assert.match(await detail.locator('#neighborActivityFeedback').innerText(),/¥10,000/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),0);
   assert.equal(await p.evaluate(()=>GameEngine.state.marriages[0].male.countyHouseholdPressure),true);
   assert.equal(await confirm.isDisabled(),true);
   assert.equal(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errs,[]);
   console.log('PASS',width,height,'own avatar, no auto-consent, no charge on cancel, one charge, no permanent change');
   await p.close();
  }
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
