const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const width of [320,390,1280]){
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   const f=await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'couple');
    const d=e.state.dating[0],make=(id,state,day)=>{
      const person=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
      Object.assign(person,{age:31,name:'保留'+id,status:'household_other',patience:48,deskBoundaryPreference:true,deskCoolingPreference:true,deskCommunityPreference:true});
      return {id:'test_'+id,lead:'male',person,state,startDay:day,revealedOn:state==='hidden'?undefined:day+1,
        reviewOn:state==='pressured'?day+2:undefined,privateInvite:state==='hidden',coerced:state==='pressured',
        consent:{lead:true,partner:state==='open',third:state!=='pressured'},decisions:[{day,act:'retained'}]};
    };
    const hidden=make('A','hidden',1),open=make('B','open',2),pressured=make('C','pressured',3),overflow=make('D','hidden',4);
    d.male.privateContinuations=[hidden,overflow];
    d.female.privateContinuations=[open,pressured];
    d.male.openRelationshipPreference=false;
    d.male.deskBoundaryPreference=true;
    e.state.talkPoints=12;e.state.money=5000;
    const result=e.promoteDatingToMarriage(d.id);
    if(!result.ok)throw Error(result.msg);
    const m=e.state.marriages[0];
    const check=(ok,msg)=>{if(!ok)throw Error(msg);};
    check(m.outsideRelations.map(r=>r.state).join()==='hidden,open,pressured','state changed or capacity wrong');
    check(m.outsideRelations.map(r=>r.lead).join()==='male,female,female','wrong owner after remarriage');
    check(h.continuations(m.male)[0].id===overflow.id&&!h.continuations(m.female).length,'duplicate or lost overflow');
    check(!h.getAlerts(e).length&&!h.careCases(e,m).length,'new spouse inherited old consent or old alert');
    check(m.outsideRelations[1].consent.partner===null,'old consent assumed for new spouse');
    // Mimic an existing save from before the patch: one active relation still lives on the character.
    const legacy=m.outsideRelations.pop();m.female.privateContinuations=[legacy];
    e.saveGame();
    return {mid:m.id,hidden:hidden.id,open:open.id,pressured:pressured.id,overflow:overflow.id,owner:m.male.id};
   });
   await p.reload({waitUntil:'domcontentloaded'});
   const migration=await p.evaluate(f=>{
    const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(r=>r.id===f.mid);
    GameUI.setTab('marriages');
    return [m.outsideRelations.map(r=>r.id),h.continuations(m.male).map(r=>r.id),h.getVisible(e,m).map(r=>r.id),h.getAlerts(e).length];
   },f);
   assert.deepEqual(migration,[[f.hidden,f.open,f.pressured],[f.overflow],[f.open,f.pressured],0]);
   const privateList=p.locator(`[data-marriage-private="${f.mid}"]`);
   assert.match(await privateList.locator('summary').innerText(),/候补 1 段/);
   await privateList.locator('summary').click();
   await privateList.locator(`[data-private-row="${f.overflow}"]`).click();
   assert.match(await p.locator('.profile-modal-head').innerText(),/保留D/);
   assert.equal(await p.locator('#profileTargetTrait').isVisible(),false);
   await p.locator('#profileJumpAttributes').click();
   assert.equal(await p.locator('#profileTargetTrait').isVisible(),true);
   await p.locator('#profileAttributeEditor summary').click();
   assert.equal(await p.locator('#profileTargetTrait').isVisible(),false);
   await p.locator('#btnCloseProfile').click();
   await p.locator(`[data-profile-married="${f.mid}:male"]`).first().click();
   assert.equal(await p.locator('#profileTargetTrait').isVisible(),false);
   assert.match(await p.locator('#profileOutsideRelations').innerText(),/保留A/);
   await p.locator('#profileAttributeEditor summary').click();
   assert.equal(await p.locator('#profileTargetTrait').isVisible(),true);
   await p.locator('#btnCloseProfile').click();
   await p.evaluate(id=>GameUI.openRelationshipCase(id),f.hidden);
   await p.locator('#officeInteraction').selectOption('boundaries');
   await p.locator('#officeExtra').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/先询问再联系/);
   assert.equal(await p.locator('#officeExtra').isDisabled(),false);
   await p.locator('#officeInteraction').selectOption('community');
   await p.locator('#officeExtra').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/耐心 \+6/);
   await p.locator('#officeInteraction').selectOption('cooling');
   await p.locator('#officeExtra').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/暂停推进七天/);
   const paused=await p.evaluate(id=>HouseholdRelations.deskAction(GameEngine,id,'disclose'),f.hidden);
   assert.equal(paused.ok,false);
   assert.match(paused.msg,/冷静期/);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.evaluate(id=>GameUI.openRelationshipCase(id),f.open);
   assert.equal(await p.locator('#officeFamilyOptions').count(),0);
   await p.locator('#officeNewPartner').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/未同意/);
   const preserved=await p.evaluate(f=>{
     const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(r=>r.id===f.mid);
     const row=m.outsideRelations.find(r=>r.id===f.open);
     if(row.state!=='open'||row.consent.partner!==null||!row.pendingNewPartner)throw Error('refusal changed relationship');
     e.state.day+=8;m.male.openRelationshipPreference=true;
     if(!h.deskAction(e,f.open,'new_partner').success||!row.consent.partner||row.pendingNewPartner)throw Error('consent missing');
     if(!h.resolve(e,f.mid,f.open,'end').ok)throw Error('cannot remove to free slot');
     const promoted=m.outsideRelations.find(r=>r.id===f.overflow);
     const hidden=m.outsideRelations.find(r=>r.id===f.hidden);
     return [promoted?.state,h.continuations(m.male).length,hidden?.person.patience,hidden?.consent.partner,h.getVisible(e,m).map(r=>r.id)];
   },f);
   assert.deepEqual(preserved,['hidden',0,54,null,[f.pressured]]);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'carry-over, legacy migration, privacy, overflow, new consent, folding and three interactions');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
