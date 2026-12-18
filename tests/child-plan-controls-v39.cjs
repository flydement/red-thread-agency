const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const width of [320,390,1280]){
   const p=await b.newPage({viewport:{width,height:850},hasTouch:width<900});
   const errors=[];p.on('pageerror',x=>errors.push(x.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
     const e=GameEngine,c=CountyChronicle,h=HouseholdRelations;
     e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
     const m=e.state.marriages[0];m.female.age=31;m.female.isUnmarriedPregnant=false;m.female.name='阿琴';
     const a=h.inviteOpen(e,m.id,'female','F',{fixture:'all'}).row;
     const b=h.inviteOpen(e,m.id,'female','M',{fixture:'all'}).row;b.person.age=34;
     const c1=h.inviteOpen(e,m.id,'male','F',{fixture:'all'}).row;c1.person.age=49;
     if(!a||!b||!c1)throw Error('scenario');
     e.saveGame();GameUI.setTab('marriages');
     return {m:m.id,a:a.id,b:b.id,older:c1.id,parents:[m.female.id,b.person.id]};
   });
   const btn=key=>p.locator(`#pane-marriages [data-outside-id="${key}"]`);
   const birth=p.locator('[data-outside-child="birth"]'),care=p.locator('[data-outside-child="care"]'),reason=p.locator('#outsideChildReason');
   assert.match(await btn(f.a).innerText(),/阿琴的第三者/);
   await btn(f.a).click();
   assert.equal(await birth.isDisabled(),true);
   assert.match(await reason.innerText(),/同性组合/);
   assert.match(await p.locator('#modalSheet .county-plan').first().innerText(),/是阿琴的第三者/);
   assert.equal(await care.isEnabled(),true);
   const before=await p.evaluate(({m})=>{const e=GameEngine,rec=e.state.marriages.find(x=>x.id===m);return [e.state.money,e.state.talkPoints,rec.satisfaction];},f);
   assert.equal(await p.locator('#familyActivityChoice option').count(),8);
   await p.locator('#familyActivityChoice').selectOption('cooking');
   assert.match(await p.locator('#familyActivityPreview').innerText(),/¥60.*满意度 \+5.*信任各 \+5/);
   await p.locator('#familyActivityChoice').selectOption('outing');
   await p.locator('#familyActivitySend').click();
   assert.match(await p.locator('#modalSheet').innerText(),/上次：三人行 · 一起出游/);
   await p.locator('#familyActivityChoice').selectOption('talk');
   assert.equal(await p.locator('#familyActivitySend').isDisabled(),false);
   assert.equal(await p.locator('#familyActivityReason').innerText(),'');
   const after=await p.evaluate(({m})=>{const e=GameEngine,rec=e.state.marriages.find(x=>x.id===m);return [e.state.money,e.state.talkPoints,rec.satisfaction];},f);
   assert.deepEqual(after,[before[0]-120,before[1],Math.min(100,before[2]+6)]);
   await p.evaluate(({m,a})=>{
     const e=GameEngine,h=HouseholdRelations,rec=e.state.marriages.find(x=>x.id===m),row=rec.outsideRelations.find(x=>x.id===a);
     if(!h.runFamilyActivity(e,m,a,'talk').ok)throw Error('same-day activity failed');
     e.state.day+=7;row.consent.third=false;
     if(h.runFamilyActivity(e,m,a,'talk').ok)throw Error('cannot activity without consent');
     row.consent.third=true;e.saveGame();
   },f);
   await p.locator('#outsideCaseClose').click();
   await btn(f.older).click();
   assert.match(await reason.innerText(),/年龄条件/);
   await p.locator('#outsideCaseClose').click();
   await btn(f.b).click();
   assert.equal(await birth.isEnabled(),true);
   await birth.click();
   assert.match(await p.locator('#outsideChildResult').innerText(),/已记录亲生子女计划/);
   assert.match(await p.locator('#outsideActivePregnancy').innerText(),/270 天/);
   assert.equal(await birth.isDisabled(),true);assert.equal(await care.isEnabled(),true);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(await p.evaluate(({m})=>GameEngine.state.householdPregnancies.filter(x=>x.familyId===m).map(q=>[q.motherId,q.fatherId])[0],f),f.parents);
   await p.locator('#outsideCaseClose').click();
   await p.reload();
   await p.locator('[data-tab="marriages"]').click();
   assert.match(await p.locator('.outside-child-panel').first().innerText(),/怀孕中|距预产期/);
   await btn(f.b).click();
   assert.equal(await birth.isDisabled(),true);
   assert.match(await p.locator('#outsideActivePregnancy').innerText(),/270 天/);
   await p.locator('#outsideCaseClose').click();
   await p.evaluate(({m})=>{
     const e=GameEngine,h=HouseholdRelations;
     if(!h.sandboxFinishChild(e,m).ok)throw Error('birth completion');
     const row=e.state.marriages.find(x=>x.id===m);
     while(row.children.length<4)row.children.push({...row.children[0],nickname:'上限用例'+row.children.length});
     GameUI.renderAll();
   },f);
   await btn(f.b).click();
   assert.match(await reason.innerText(),/4\/4/);
   assert.equal(await birth.isDisabled(),true);assert.equal(await care.isDisabled(),true);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,'parent names, eligible click, same-sex/age/pending/limit explanations, autosave and completion');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
