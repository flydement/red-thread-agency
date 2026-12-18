const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8767';

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   const f=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0],child=m.children[0];
    child.nickname='特别长名字用于测试换行的小朋友';child.age=6;child.birthYear=1;child.birthMonth=1;
    m.male.name='测试配偶';m.male.age=40;m.male.childPlanPreference=false;
    m.female.name='测试妻子';m.female.age=37;m.female.childPlanPreference=true;m.female.isUnmarriedPregnant=false;
    e.state.year=7;e.state.money=6000;
    e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,child:child.id};
   });
   const open=()=>p.locator('[data-profile-married="'+f.mid+':female"]').first().click();
   const fold=p.locator('#profileSpousePregnancy'),summary=fold.locator('summary');
   await open();
   assert.equal(await fold.evaluate(el=>el.open),false);
   assert.equal(await fold.locator('[data-spouse-pregnancy-act="paid"]').isVisible(),false);
   assert.match(await summary.innerText(),/未登记/);
   await p.locator('#profileChildQuick').click();
   assert.equal(await p.locator('#profileChildList').evaluate(el=>el.open&&document.activeElement===el.firstElementChild),true);
   await summary.click();
   await fold.locator('[data-spouse-pregnancy-act="free"]').click();
   assert.equal(await fold.evaluate(el=>el.open),true);
   assert.match(await p.locator('#profileSpousePregnancyFeedback').innerText(),/未同意/);
   await fold.locator('[data-spouse-pregnancy-act="paid"]').click();
   assert.match(await summary.innerText(),/270 天/);
   assert.equal(await fold.locator('[data-spouse-pregnancy-act="cancel"]').count(),0);
   assert.match(await fold.innerText(),/不能撤销/);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#btnCloseProfile').click();
   const family=p.locator('[data-marriage-row="'+f.mid+'"] .outside-child-panel');
   assert.match(await family.locator('summary').innerText(),/270 天/);
   await family.locator('summary').click();
   const child=family.locator('[data-household-child="'+f.child+'"]');
   await child.click();
   await p.locator('[data-private-education="library"]').click();
   assert.match(await p.locator('#childLifeFeedback').innerText(),/已安排/);
   await p.locator('#childLifeBack').click();
   assert.equal(await family.evaluate(el=>el.open),true);
   assert.equal(await child.evaluate(el=>document.activeElement===el),true);
   assert.equal(await family.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload();
   await p.locator('[data-tab="marriages"]').click();await open();
   assert.equal(await fold.evaluate(el=>el.open),false);
   assert.match(await summary.innerText(),/270 天/);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'pregnancy fold, due summary, no cancellation button, child shortcut and focus return');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
