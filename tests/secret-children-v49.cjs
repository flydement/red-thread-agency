const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,variant] of [[320,'already-born'],[390,'early-exposure'],[844,'exposure-divorce'],[1280,'retained']]){
   const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(variant=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0],row=h.sandboxAdd(e,m.id,'male','F','all').row;
    Object.assign(row.person,{name:'秘密母亲',age:28,deskDisclosePreference:true});
    m.male.name='亲生父亲';m.male.deskDisclosePreference=true;
    row.privateInvite=variant==='exposure-divorce';
    row.coerced=true;
    if(SecretFamily.begin(e,row.id).ok)throw Error('pressure plan wrongly permitted');
    row.coerced=false;
    row.person.childPlanPreference=false;
    if(SecretFamily.begin(e,row.id).ok)throw Error('refusal was ignored');
    delete row.person.childPlanPreference;
    e.state.talkPoints=0;
    GameUI.setTab('marriages');
    return {mid:m.id,id:row.id,mother:row.person.id,father:m.male.id,spouse:m.female.id,births:e.state.stats.births,publicLength:m.children.length};
   },variant);
   await p.locator(`[data-profile-married="${f.mid}:male"]`).first().click();
   await p.locator(`[data-profile-secret-family="${f.id}"]`).click();
   await p.locator('#officePrivatePlan').click();
   assert.match(await p.locator('#officePrivateChildren').innerText(),/还需 9 个月/);
   assert.equal(await p.locator('#officePrivatePlan').isDisabled(),true);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload({waitUntil:'domcontentloaded'});
   const result=await p.evaluate(({f,variant})=>{
    const e=GameEngine,h=HouseholdRelations,sf=SecretFamily;
    const m=e.state.marriages.find(x=>x.id===f.mid),row=m.outsideRelations[0];
    const check=(ok,msg)=>{if(!ok)throw Error(msg);};
    const privateVisible=id=>sf.forPerson(e,id);
    const normalCount=person=>FamilyGrowth.profileChildren(e,person).count;
    const baseline=normalCount(m.male),wrongBaseline=normalCount(m.female);
    check(privateVisible(f.mother).length===1&&!privateVisible(f.spouse).length,'hidden plan leaked');
    check(sf.settle(e)===0&&e.state.stats.births===f.births,'plan settled too early');
    if(variant!=='early-exposure'){
      check(sf.sandboxFinish(e,f.id).ok,'sandbox finish');
      check(m.children.length===f.publicLength&&e.state.stats.births===f.births,'secret birth appeared in household or totals');
      check(privateVisible(f.mother)[0].child.id===privateVisible(f.father)[0].child.id,'different children assigned');
      check(normalCount(m.male)===baseline&&normalCount(m.female)===wrongBaseline&&!privateVisible(f.spouse).length,'private child publicly counted');
    }
    if(variant==='exposure-divorce'){
      e.state.day+=7;const dice=[0,0];h.weekly(e,()=>dice.shift()??.999);
      // c6c1fcf / README: an exposure that would end the marriage waits for a 县城来信 choice; take 立刻离婚.
      check(MarriageReconciliation.pending(e,m),'exposure should have opened a divorce choice');
      check(MarriageReconciliation.resolve(e,m.id,'divorce').ok,'reconciliation divorce');
      check(!e.state.marriages.some(x=>x.id===f.mid),'exposure should have caused divorce');
    }else{
      if(variant==='retained'){
        check(e.adviseDivorce(m.id).ok,'unrelated divorce');
        check(h.deskCases(e).some(c=>c.id===f.id&&!c.family),'secret child relationship not retained');
      }
      check(h.deskAction(e,f.id,'disclose').success,'disclosure failed');
    }
    if(variant==='early-exposure')check(sf.sandboxFinish(e,f.id).ok,'exposed plan not completed');
    check(!privateVisible(f.mother).length&&!privateVisible(f.father).length,'secret entry duplicated after exposure');
    check(e.state.stats.births===f.births+1,'public total not increased exactly once');
    sf.expose(e,row.id,m);
    check(e.state.stats.births===f.births+1,'second exposure duplicated birth');
    const publicChild=sf.publicLinks(e,f.mother)[0]?.child;
    check(publicChild?.id===sf.publicLinks(e,f.father)[0]?.child.id&&!sf.publicLinks(e,f.spouse).length,'wrong biological attribution');
    if(variant==='already-born'||variant==='early-exposure'){
      const child=m.children.find(c=>c.id===publicChild.id);
      check(child?.householdParentIds.join()===f.mother+','+f.father&&m.children.length===f.publicLength+1,'ordinary household record wrong');
      check(normalCount(m.male)===baseline+1&&normalCount(m.female)===wrongBaseline,'double or wrong ordinary count');
      GameUI.setTab('marriages');
    }
    e.saveGame();return {child:publicChild.id};
   },{f,variant});
   await p.reload({waitUntil:'domcontentloaded'});
   assert.equal(await p.evaluate(({f,id})=>SecretFamily.publicLinks(GameEngine,f.mother).some(c=>c.key===id),{f,id:result.child}),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,variant,'same child and lineage across privacy, exposure and save');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
