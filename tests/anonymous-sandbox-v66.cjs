const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8966';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base);
   const before=await p.evaluate(()=>{
    // v100 (5379600): the sandbox button opens an isolated test save, so the fixture is seeded inside that save.
    const e=GameEngine;
    if(!e.enterSandbox('fresh').ok)throw Error('sandbox not entered');
    const s=e.state;
    const existing=s.members[0];
    existing.anonymousPregnancyPreference=false;
    e.updateSandboxSpawn({enabled:true,minAge:16,maxAge:16,preferPregnant:true,femalePct:0});
    e.saveGame();
    return {existing:existing.id,money:s.money,count:s.members.length};
   });
   await p.locator('#openDebugBtn').click();
   const start=p.locator('#rtaPracticeAnonymous');
   assert.equal(await start.isDisabled(),true);
   await p.locator('#rtaPracticeAdult').check();
   assert.equal(await start.isEnabled(),true);
   await start.click();
   assert.equal(await p.locator('[data-msub=anonymous]').count(),1);
   const people=p.locator('[data-anonymous-person]');
   const ids=await people.evaluateAll(els=>els.map(el=>el.value).filter(Boolean));
   assert.equal(ids.length,2);
   assert.ok(await p.locator('#anonymousWilling').isChecked()===false);
   assert.match(await p.locator('#anonymousReplies').innerText(),/本人同意/);
   const state=await p.evaluate(({ids,before})=>{
    const e=GameEngine,s=e.state,w=s.members.find(x=>x.id===ids[0]),m=s.members.find(x=>x.id===ids[1]);
    return {people:[w,m].map(x=>[x.gender,x.age,x.anonymousSandboxFixture,x.isUnmarriedPregnant]),
      count:s.members.length,existing:AnonymousLedger.preference(s.members.find(x=>x.id===before.existing)),
      money:s.money,pregnancies:s.anonymousPregnancies,motherVote:AnonymousLedger.preference(w)};
   },{ids,before});
   assert.deepEqual(state.people,[['F',28,true,false],['M',29,true,false]]);
   assert.equal(state.count,before.count+2);assert.equal(state.money,before.money);
   assert.equal(state.existing,false);assert.equal(state.motherVote,true);assert.equal(state.pregnancies,undefined);
   await p.locator('#anonymousWilling').check();
   await p.locator('#anonymousGuaranteedPlan summary').click();
   await p.locator('#anonymousMothers input').check();
   await p.evaluate(()=>{GameEngine.state.money=50000;});
   await p.locator('[data-anonymous-mode=guaranteed]').click();
   await p.reload();
   const saved=await p.evaluate(id=>{
    const s=GameEngine.state,r=AnonymousLedger.activeForMother(GameEngine,id);
    return {saved:s.members.some(p=>p.id===id&&p.anonymousSandboxFixture),mother:r?.motherId,money:s.money};
   },ids[0]);
   assert.deepEqual(saved,{saved:true,mother:ids[0],money:0});
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'×'+height+' sandbox route, no automatic effects, explicit paid registration, save/reload');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
