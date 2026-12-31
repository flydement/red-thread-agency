const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8877/M3/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(5000);
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const f=await page.evaluate(()=>{
    const e=GameEngine,api=NeighborAffairs,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);
    for(let i=0;i<4;i++)c.sandboxStory(e,'family');
    const make=(from,to,tag,secret)=>{
     Object.assign(from,{name:tag+'发起人',age:30,neighborAffairPreference:true});
     Object.assign(to,{name:tag+'来往人',age:31,neighborAffairPreference:true});
     for(let i=0;i<4;i++)if(!api.interact(e,from.id,to.id,'help').ok)throw Error('Seed interaction failed');
     const id=api.snapshot(e).threads.at(-1).id;
     if(secret&&!api.start(e,id,()=>0).ok)throw Error('Seed secret failed');
     return {id,actor:from.id,target:to.id};
    };
    const m=e.state.marriages;
    const own=make(m[0].male,m[1].female,'自己的',false);
    const other=make(m[2].male,m[3].female,'别人的',true);
    window.switchNeighborTestRole=id=>{
     N2.select(GameUI,id);
     GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
    };
    window.switchNeighborTestRole(m[0].female.id);
    return {own,other};
   });
   const desk=page.locator('#neighborAffairDesk');
   const results=desk.locator('#neighborAffairResults');
   const count=desk.locator('#neighborAffairThreadCount');
   const badge=page.locator('#pane-manage [data-msub="neighbors"]');
   assert.equal(await count.innerText(),'0');
   assert.match(await badge.innerText(),/友邻\s*\(?0/);
   assert.doesNotMatch(await results.innerText(),/别人的|自己的/);
   assert.equal(await desk.locator('[data-neighbor-filter="secret"][aria-pressed]').innerText(),'未曝光 0');
   await page.evaluate(id=>window.switchNeighborTestRole(id),f.own.actor);
   assert.equal(await count.innerText(),'1');
   assert.equal(await results.locator('[data-neighbor-affair-thread]').count(),1);
   assert.match(await results.innerText(),/自己的来往人/);
   assert.doesNotMatch(await results.innerText(),/别人的/);
   const actor=desk.locator('#neighborAffairActor');
   assert.equal(await actor.isDisabled(),true);
   assert.equal(await actor.inputValue(),f.own.actor);
   await results.locator('[data-neighbor-relationship]').click();
   assert.match(await page.locator('#neighborRelationshipDetail').innerText(),/自己的来往人/);
   await page.locator('#neighborRelationshipBack').click();
   await page.evaluate(id=>window.switchNeighborTestRole(id),f.other.target);
   assert.match(await results.innerText(),/别人的发起人/);
   assert.doesNotMatch(await results.innerText(),/自己的/);
   assert.equal(await desk.locator('[data-neighbor-filter="secret"][aria-pressed]').innerText(),'未曝光 1');
   await page.evaluate(()=>window.switchNeighborTestRole(''));
   assert.equal(await count.innerText(),'2');
   assert.equal(await actor.isDisabled(),false);
   assert.match(await results.innerText(),/别人的/);
   assert.match(await results.innerText(),/自己的/);
   assert.equal(await page.evaluate(()=>GameEngine.state.neighborAffairs.length),2);
   assert.equal(await desk.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'unrelated, participant, role switch, agency and original records');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
