const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,430,1280]){
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.male.name='陈先生';m.female.name='林女士';
    const row=h.inviteOpen(e,m.id,'male','F',{fixture:'all'}).row;
    Object.assign(row.person,{age:29,name:'徐女士',isUnmarriedPregnant:false});
    const refused=h.planChild(e,m.id,row.id,'birth',{proposerId:m.female.id});
    if(refused.ok||h.pregnanciesInHousehold(e,m).length)throw Error('wrong proposer accepted');
    row.person.childPlanPreference=false;
    if(h.planChild(e,m.id,row.id,'birth',{proposerId:row.person.id}).ok)throw Error('refused plan registered');
    delete row.person.childPlanPreference;
    GameUI.setTab('marriages');
    return {mid:m.id,rid:row.id,third:row.person.id,father:m.male.id,motherInLaw:m.female.id};
   });
   await p.locator(`[data-outside-id="${f.rid}"]`).first().click();
   await p.locator('#outsideCaseProfile').click();
   const direct=p.locator('#profileOwnChildPlan');
   assert.equal(await direct.isVisible(),true);
   if(width<600)assert.ok((await direct.boundingBox()).height>=44);
   await direct.click();
   assert.match(await p.locator('#outsideParentRoles').innerText(),/母亲：徐女士 · 父亲：陈先生/);
   assert.match(await p.locator('#outsidePlanProposer').innerText(),/提出方：徐女士/);
   assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await p.locator('#outsideCaseClose').click();
   assert.equal(await direct.evaluate(e=>e===document.activeElement),true);
   await direct.click();
   await p.locator('[data-outside-child="birth"]').click();
   assert.match(await p.locator('#outsideChildResult').innerText(),/9 个月/);
   await p.reload({waitUntil:'domcontentloaded'});
   const final=await p.evaluate(({mid})=>{
    const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===mid);
    const prior={...h.pregnanciesInHousehold(e,m)[0]},remaining=h.childPlanRemaining(e,m);
    const result=h.sandboxFinishChild(e,mid);
    if(!result.ok)throw Error(result.msg);
    GameUI.showCountyTab('agenda');
    return {remaining,parentIds:result.child.householdParentIds,proposer:prior.proposerId};
   },f);
   assert.deepEqual(final,{remaining:9,parentIds:[f.third,f.father],proposer:f.third});
   const week=p.locator('.county-week-grid');
   assert.equal(await week.locator('li').count(),7);
   assert.equal(await week.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(width<=520)assert.equal(await week.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),2);
   await p.evaluate(id=>GameUI.openRelationshipCase(id),f.rid);
   assert.equal(await p.locator('#modalSheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   if(width<600)assert.ok((await p.locator('#officeInteraction').boundingBox()).height>=44);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'woman proposes, correct parents and consent, reload, week layout and touch targets');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
