const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
 for(const viewport of [{width:1280,height:900},{width:375,height:820}]){
  const p=await b.newPage({viewport});const errors=[];p.on('pageerror',x=>errors.push(x.message));
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
  const checks=await p.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle,h=HouseholdRelations;
   if(!e.enterSandbox('fresh').ok)throw Error('sandbox');
   c.setAdults(e,true);c.sandboxStory(e,'family');
   const s=e.state,m=s.marriages[0],original=m.children[0];m.female.isUnmarriedPregnant=false;
   const same=h.inviteOpen(e,m.id,'female','F',{fixture:'all'});
   if(!same.ok||h.birthAvailable(m,same.row)||h.planChild(e,m.id,same.row.id,'birth').ok)throw Error('same-sex biological gate');
   if(!h.planChild(e,m.id,same.row.id,'care').ok||h.childPlanRemaining(e,m)!==1)throw Error('shared care plan');
   const shared=h.sandboxFinishChild(e,m.id);
   if(!shared?.ok||shared.child.householdCareIds.length!==3||shared.child.householdParentIds.length!==0||e.getChildAgeMonths(shared.child)!==60)throw Error('shared care record');
   const other=h.inviteOpen(e,m.id,'female','M',{fixture:'all'});
   if(!other.ok||!h.planChild(e,m.id,other.row.id,'birth').ok||h.childPlanRemaining(e,m)!==9)throw Error('birth plan');
   if(h.finishChildPlan(e,m)!==null||m.children.length!==2)throw Error('birth not due');
   const born=h.sandboxFinishChild(e,m.id);
   if(!born?.ok||e.getChildAgeMonths(born.child)!==0||born.child.householdParentIds.join('|')!==[m.female.id,other.row.person.id].join('|'))throw Error('lineage wrong');
   if(m.children[0]!==original||s.stats.births!==1||h.getVisible(e,m).length!==2)throw Error('old child or adult cap changed');
   if(!h.resolve(e,m.id,other.row.id,'end').ok||born.child.householdParentIds.length!==2||born.child.householdCareIds.length!==2)throw Error('lineage changed with household departure');
   if(!h.planChild(e,m.id,same.row.id,'care').ok||!h.sandboxFinishChild(e,m.id).ok||h.planChild(e,m.id,same.row.id,'care').ok)throw Error('children cap');
   e.saveGame();GameUI.setTab('marriages');
   return {children:m.children.length,first:m.children[0].nickname,adult:h.getVisible(e,m).length,period:s.month};
  });
  assert.equal(checks.children,4);assert.equal(checks.adult,1);
  await p.locator('.outside-child-panel summary').first().click();
  assert.match(await p.locator('.outside-child-panel').first().innerText(),/亲生父母/);
  await p.reload();
  const saved=await p.evaluate(()=>GameEngine.state.marriages[0].children.length);
  assert.equal(saved,4);assert.deepEqual(errors,[]);
  console.log('PASS',viewport.width,'birth and same-sex care, due dates, lineup, lineage, separation and child cap');
  await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
