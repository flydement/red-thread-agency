const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,pay] of [[320,true],[390,false],[1280,true]]){
   const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(pay=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0],row=h.sandboxAdd(e,m.id,'male','F','all').row;
    m.female.name='配偶测试';m.female.openRelationshipPreference=false;
    row.consent.partner=false;e.state.money=99999;
    if(!h.sandboxReveal(e,m.id).ok)throw Error('reveal fixture');
    if(h.resolve(e,m.id,row.id,'open').ok)throw Error('open without consent');
    if(h.payPressureOpen(e,m.id,row.id).ok||e.state.money!==99999)throw Error('insufficient funds charged');
    e.state.money=100000;row.consent.third=false;
    if(h.payPressureOpen(e,m.id,row.id).ok||e.state.money!==100000)throw Error('third-party veto was bypassed');
    row.consent.third=true;
    if(!pay)m.female.openRelationshipPreference=true;
    e.saveGame();GameUI.setTab('marriages');
    return {mid:m.id,id:row.id,expense:e.state.stats.totalExpense,trust:m.female.trust,day:e.state.day};
   },pay);
   await p.locator(`[data-outside-id="${f.id}"]`).first().click();
   const allow=p.locator('[data-outside-act="open"]');
   assert.equal(await allow.isDisabled(),false);
   assert.match(await p.locator('#familyOpenReason').innerText(),/配偶（已拒绝）/);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator('#outsideAskOpen').click();
   if(pay){
    assert.match(await p.locator('#outsideChildResult').innerText(),/没有同意/);
    assert.equal(await allow.isDisabled(),false);
    await p.locator('#outsidePaidOpen').click();
    assert.match(await p.locator('#outsideChildResult').innerText(),/配偶仍未同意/);
    assert.equal(await p.locator('#outsidePaidOpen').count(),0);
   }else{
    assert.match(await p.locator('#outsideChildResult').innerText(),/同意自愿开放/);
    assert.equal(await p.locator('#outsidePaidOpen').isDisabled(),true);
    assert.equal(await allow.isDisabled(),false);
    await allow.click();
   }
   await p.reload({waitUntil:'domcontentloaded'});
   const persisted=await p.evaluate(({f,pay})=>{
    const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===f.mid),r=m.outsideRelations[0];
    if(pay&&(h.payPressureOpen(e,m.id,r.id).ok||h.careCases(e,m).length))throw Error('repeat payment or false consent');
    return {state:r.state,consent:r.consent,trust:m.female.trust,support:r.supportUntil||null,money:e.state.money,expense:e.state.stats.totalExpense};
   },{f,pay});
   assert.equal(persisted.state,pay?'pressured':'open');
   assert.deepEqual(persisted.consent,{lead:true,partner:!pay,third:true});
   assert.equal(persisted.money,pay?0:100000);
   assert.equal(persisted.expense,f.expense+(pay?100000:0));
   assert.equal(persisted.support,pay?f.day+30:null);
   if(pay)assert.ok(persisted.trust<f.trust);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,pay?'separate paid branch, exact fees and no manufactured consent':'reconfirmation enables voluntary registration');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
