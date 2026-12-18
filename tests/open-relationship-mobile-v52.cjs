const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,carried] of [[320,760,false],[390,850,true],[844,390,false],[1280,900,true]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(carried=>{
    const e=GameEngine,h=HouseholdRelations;
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0],r=h.sandboxAdd(e,m.id,'male','F','all').row;
    m.female.openRelationshipPreference=true;
    if(carried){
     m.outsideRelations=[];
     r.state='open';m.male.privateContinuations=[r];
     h.attachContinuations(m);
     if(!r.pendingNewPartner)throw Error('missing carryover');
    }else{
     r.consent.partner=false;r.privateInvite=true;
     const rng=Math.random;
     try{Math.random=()=>.999;if(!h.sandboxReveal(e,m.id).ok)throw Error('missing exposure');}
     finally{Math.random=rng;}
    }
    if(r.consent.partner!==null)throw Error('unasked spouse was recorded as refusal');
    const money=e.state.money,satisfaction=m.satisfaction;
    e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,id:r.id,money,satisfaction};
   },carried);
   await page.locator('[data-outside-id="'+fixture.id+'"]').first().click();
   const action=page.getByRole('button',{name:'按三方意愿，登记自愿开放',exact:true});
   assert.match(await page.locator('#familyOpenReason').innerText(),/待确认/);
   assert.equal(await action.evaluate(el=>getComputedStyle(el).textAlign),'center');
   assert.equal(await page.locator('#outsideAskOpen').evaluate(el=>getComputedStyle(el).textAlign),'center');
   assert.equal(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(carried){
    await page.locator('#outsideAskOpen').click();
    assert.match(await page.locator('#outsideChildResult').innerText(),/同意自愿开放/);
    assert.match(await page.locator('#familyOpenReason').innerText(),/可以免费登记/);
    assert.equal(await action.count(),1);
   }
   await action.click();
   const feedback=page.locator('#outsideChildResult');
   assert.match(await feedback.innerText(),/三方自愿/);
   assert.equal(await feedback.evaluate(el=>{
    const a=el.getBoundingClientRect(),b=document.getElementById('modalSheet').getBoundingClientRect();
    return a.top<b.bottom&&a.bottom>b.top;
   }),true);
   await page.reload({waitUntil:'domcontentloaded'});
   const persisted=await page.evaluate(f=>{
    const e=GameEngine,m=e.state.marriages.find(m=>m.id===f.mid),r=m.outsideRelations.find(r=>r.id===f.id);
    return {state:r.state,partner:r.consent.partner,pending:r.pendingNewPartner,money:e.state.money,satisfaction:m.satisfaction,asks:r.decisions.filter(o=>o.act==='ask_open'&&o.role==='partner').length};
   },fixture);
   assert.deepEqual(persisted,{state:'open',partner:true,pending:false,money:fixture.money,satisfaction:carried?fixture.satisfaction:Math.min(100,fixture.satisfaction+4),asks:1});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,carried?'carried relationship registration':'one-tap inquiry and registration');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
