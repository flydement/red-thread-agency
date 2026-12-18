const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,pressure] of [[320,true],[390,false],[1280,true]]){
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(pressure=>{
    const e=GameEngine,c=CountyChronicle,h=HouseholdRelations,sf=SecretFamily;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0],row=h.sandboxAdd(e,m.id,'female','M','all').row;
    m.female.name='女方发起人';m.female.age=47;
    row.person.name='男第三者';row.person.age=65;
    row.coerced=pressure;row.consent.third=!pressure;
    row.person.childPlanPreference=!pressure;
    const options=sf.view(e,row.id);
    if(!options.pressureReason.includes('18–46'))throw Error('upper age gate missing');
    m.female.age=46;row.person.age=66;e.state.money=10000;
    if(sf.begin(e,row.id,{pressure:true}).ok||e.state.money!==10000)throw Error('age gate allowed a charge');
    row.person.age=65;e.state.money=9999;
    if(sf.begin(e,row.id,{pressure:true}).ok||e.state.money!==9999)throw Error('cash gate');
    e.state.money=10000;
    if(pressure&&sf.begin(e,row.id).ok)throw Error('pressure became voluntary');
    GameUI.openRelationshipCase(row.id);
    return {mid:m.id,id:row.id,mother:m.female.id,father:row.person.id,spouse:m.male.id,cash:e.state.money,
      expense:e.state.stats.totalExpense,children:m.children.length,consent:row.consent.third};
   },pressure);
   if(pressure){
    assert.equal(await p.locator('#officePrivatePlan').isDisabled(),true);
    await p.locator('#officePressurePrivatePlan').click();
    assert.match(await p.locator('#officeFeedback').innerText(),/已扣除 ¥10,000/);
   }else{
    await p.locator('#officePrivatePlan').click();
    assert.match(await p.locator('#officeFeedback').innerText(),/由 女方发起人 提出/);
   }
   assert.match(await p.locator('#officePrivateChildren').innerText(),/母亲：女方发起人 · 父亲：男第三者/);
   assert.equal(await p.locator('#officePressurePrivatePlan').isDisabled(),true,'double booking and duplicate payment');
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload({waitUntil:'domcontentloaded'});
   const result=await p.evaluate(({f,pressure})=>{
    const e=GameEngine,sf=SecretFamily,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===f.mid),row=m.outsideRelations[0];
    const pending=sf.forPerson(e,f.mother)[0];
    if(!pending||pending.proposerId!==f.mother||pending.mode!==(pressure?'pressure':'voluntary'))throw Error('plan metadata not restored');
    if(pending.support!==(pressure?10000:0)||e.state.money!==f.cash-pending.support||e.state.stats.totalExpense!==f.expense+pending.support)
      throw Error('expense mismatch');
    if(row.consent.third!==f.consent||row.coerced!==pressure||row.state!=='hidden')throw Error('relationship mutated by plan');
    if(!sf.sandboxFinish(e,f.id).ok||m.children.length!==f.children||sf.forPerson(e,f.spouse).length)throw Error('privacy or settlement failed');
    if(!h.deskAction(e,f.id,'disclose',{},()=>0).success)throw Error('exposure failed');
    const publicChild=m.children.find(r=>r.id===pending.child.id);
    if(!publicChild||publicChild.householdOrigin!=='亲生子女')throw Error('exposed child not ordinary');
    return {parentIds:publicChild.householdParentIds,record:publicChild.id};
   },{f,pressure});
   assert.deepEqual(result.parentIds,[f.mother,f.father]);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,pressure?'private payment, limits, consent and exposure':'female owner initiates voluntary plan with male third');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
