'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9027',{waitUntil:'domcontentloaded'});
   const seed=await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.forced=false;
    delete m.female.openRelationshipPreference;
    const out=h.sandboxAdd(e,m.id,'male','F','partner_no');
    if(!out.ok||!h.sandboxReveal(e,m.id).ok||!h.resolve(e,m.id,out.row.id,'pressure').ok)throw Error('fixture');
    out.row.reviewOn=e.state.day;out.row.supportUntil=e.state.day+7;
    e.saveGame();GameUI.showCountyTab('inbox');
    return {mid:m.id,rid:out.row.id,cash:e.state.money,day:e.state.day};
   });
   const alert=p.locator(`.outside-alerts [data-outside-id="${seed.rid}"]`);
   await alert.click();const sheet=p.locator('#modalSheet');
   assert.match(await sheet.innerText(),/受压|迫于压力/);
   assert.equal(await sheet.locator('#familySupportButton').isDisabled(),true);
   await sheet.locator('#outsideJumpOpen').click();
   assert.match(await sheet.locator('#familyOpenReason').innerText(),/已拒绝/);
   await sheet.locator('#outsideAskOpen').click();
   assert.match(await sheet.locator('#outsideChildResult').innerText(),/已明确拒绝/);
   await sheet.locator('#outsideAcknowledgeReview').click();
   assert.equal(await alert.count(),0);
   const restored=await p.evaluate(({mid,rid})=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===mid),r=m.outsideRelations.find(x=>x.id===rid);
    return [e.state.money,r.reviewOn,r.state,r.consent.partner,r.reviewAcknowledgedOn];
   },seed);
   assert.deepEqual(restored,[seed.cash,seed.day,'pressured',false,seed.day]);
   await p.reload({waitUntil:'domcontentloaded'});await p.evaluate(()=>GameUI.showCountyTab('inbox'));
   assert.equal(await alert.count(),0);
   await p.evaluate(({mid,rid})=>{
    const e=GameEngine,m=e.state.marriages.find(x=>x.id===mid);m.female.openRelationshipPreference=true;
    GameUI.openOutsideCase(mid,rid);
   },seed);
   await sheet.locator('#outsideAskOpen').click();
   await sheet.locator('[data-outside-act=open]').click();
   assert.match(await sheet.innerText(),/三方自愿开放/);
   assert.equal(await p.evaluate(({mid,rid})=>{
    const m=GameEngine.state.marriages.find(x=>x.id===mid),r=m.outsideRelations.find(x=>x.id===rid);
    return r.state==='open'&&!m.female.countyHouseholdPressure&&!r.supportUntil;
   },seed),true);
   await p.evaluate(mid=>{
    const m=GameEngine.state.marriages.find(x=>x.id===mid);
    m.children[0].custodianId=m.female.id;
    GameUI.openCharacterProfileModal(m.female,{isMarried:true,marriageId:mid,role:'female'});
   },seed.mid);
   await sheet.locator('#profileOpenParentage').click();
   const register=sheet.locator('#profileParentageRegister');
   assert.match(await register.innerText(),/主动告知.*只在/);
   assert.equal(await register.locator('button[data-profile-child-life]').count(),1);
   assert.equal(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'review receipt, same-day refusal, voluntary transition, visible parentage');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
