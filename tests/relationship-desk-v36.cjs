const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.locator('[data-tab="manage"]').click();
   assert.equal(await p.locator('#manageTodoPage').isVisible(),true);
   await p.locator('[data-msub="outside"]').click();
   assert.match(await p.locator('#relationshipDesk').innerText(),/成年剧情关闭/);
   const f=await p.evaluate(()=>{
     const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
     GameUI.openSandboxModal();c.setAdults(e,true);
     c.sandboxStory(e,'family');
     const a=e.state.marriages[0];a.male.name='林叔测试';a.female.name='方姐测试';a.male.orientation='hetero';
     const add=(m,lead,gender,n)=>{
       const r=h.sandboxAdd(e,m.id,lead,gender,'all');
       if(!r.ok)throw Error(r.msg);
       r.row.person.name=n;return r.row;
     };
     const x=add(a,'male','F','小唐长名字用于测试人物卡片自动换行费不费劲'),y=add(a,'male','F','小邱'),z=add(a,'female','M','小沈');
     c.sandboxStory(e,'family');const other=e.state.marriages[0];const target=add(other,'male','F','小顾');
     x.person.deskDisclosePreference=false;
     x.person.deskCommitPreference=true;x.person.deskMediationPreference=true;y.person.deskMediationPreference=true;
     a.male.deskDisclosePreference=true;a.male.deskCommitPreference=true;
     a.female.openRelationshipPreference=false;a.female.deskDivorcePreference=true;
     target.person.deskExitPreference=true;
     e.state.talkPoints=18;
     e.saveGame();GameUI.closeModal();GameUI.manageSubTab='outside';GameUI.setTab('manage');GameUI.renderAll();
     return {a:a.id,x:x.id,y:y.id,z:z.id,o:target.id,xPerson:x.person.id,other:other.id,original:a.female.id};
   });
   const noOverflow=async(list)=>{
     const issues=await p.evaluate(sel=>sel.flatMap(q=>[...document.querySelectorAll(q)].filter(el=>el.getClientRects().length&&el.scrollWidth>el.clientWidth+1).map(el=>[q,el.scrollWidth,el.clientWidth])),list);
     assert.deepEqual(issues,[]);
   };
   await noOverflow(['#pane-manage','.manage-subtabs','#relationshipDesk','.relationship-filters','.relationship-case']);
   assert.equal(await p.locator('[data-office-case]').count(),4);
   assert.equal(await p.locator('#officeResults .char-svg-avatar').count(),8);
   await p.waitForFunction(()=>[...document.querySelectorAll('#officeResults .char-svg-avatar')].every(el=>el.complete&&el.naturalWidth>0));
   assert.equal(await p.locator('.relationship-group').count(),2);
   await p.locator('#officeGroup').selectOption('owner');
   assert.equal(await p.locator('.relationship-group').count(),3);
   await p.locator('#officeGroup').selectOption('third');
   assert.equal(await p.locator('.relationship-group').count(),4);
   await p.locator('#officeSearch').fill('小唐');
   assert.equal(await p.locator('[data-office-case]').count(),1);
   await p.locator(`[data-office-case="${f.x}"]`).click();
   assert.equal(await p.locator('#officePerson option').count(),2,'unaware spouse cannot be consulted secretly');
   const pair=p.locator('#modalSheet .office-family-roster');
   assert.equal(await pair.locator('.char-svg-avatar:visible').count(),3);
   assert.match(await pair.innerText(),/林叔测试[\s\S]*方姐测试[\s\S]*小唐/);
   assert.doesNotMatch(await pair.innerText(),/小邱|小沈/);
   await noOverflow(['#modalSheet','.relationship-filters','.relationship-controls','.relationship-actions','.relationship-pair','.relationship-person']);
   await p.evaluate(()=>{GameEngine.state.talkPoints=0;});
   await p.locator('#officeTone').selectOption('boundaries');
   await p.locator('#officeTalk').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/底线/);
   assert.equal(await p.locator('#officeTone').inputValue(),'boundaries');
   const snapshot=()=>p.evaluate(id=>{
     const c=HouseholdRelations.deskCases(GameEngine).find(c=>c.id===id);
     return {points:GameEngine.state.talkPoints,rapport:c.row.desk.rapport[c.row.person.id],notes:c.row.desk.notes.length};
   },f.x);
   const before=await snapshot();
   assert.deepEqual(before,{points:0,rapport:4,notes:1});
   await p.locator('#officeTalk').click();
   assert.deepEqual(await snapshot(),{points:0,rapport:8,notes:1},'repeat conversation builds rapport without another identical note');
   await p.locator('#officeTone').selectOption('listen');
   await p.locator('#officeTalk').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/先有人听我说/);
   assert.deepEqual(await snapshot(),{points:0,rapport:14,notes:2});
   await p.evaluate(()=>{GameEngine.state.talkPoints=18;});
   await p.locator('#officePeer').selectOption(f.y);
   await p.locator('#officeMaintain').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/协调度 18/);
   await p.locator('#officeDisclose').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/没有通知伴侣/);
   assert.equal(await p.evaluate(()=>HouseholdRelations.getAlerts(GameEngine).length),0);
   await p.evaluate(({a,x})=>{
    const e=GameEngine,m=e.state.marriages.find(m=>m.id===a),r=m.outsideRelations.find(r=>r.id===x);
    r.person.deskDisclosePreference=true;e.state.day++;e.saveGame();
   },f);
   await p.locator('#officeDisclose').click();
   assert.match(await p.locator('#officeFeedback').innerText(),/原配已知情/);
   assert.equal(await p.locator('#officePerson option').count(),3);
   await p.locator('#officeProposal').click();
   assert.match(await p.locator('#officePlan').innerText(),/协议离婚/);
   assert.equal(await p.evaluate(({a})=>GameEngine.state.marriages.some(m=>m.id===a),f),true,'proposal must not apply automatically');
   await p.locator('#officeApply').click();
   assert.equal(await p.locator('#divorceCustody select').count(),1);
   await p.locator('#btnCancelDivorce').click();
   assert.equal(await p.evaluate(({a})=>GameEngine.state.marriages.some(m=>m.id===a),f),true,'cancelling a negotiated change still works');
   await p.locator('#officeApply').click();
   await p.locator('#btnConfirmDivorce').click();
   // A later release shows an 已离婚 result dialog after any divorce; acknowledge it before returning to the desk.
   await p.locator('#relationshipEndAck').click();
   await p.locator('#modalOverlay').waitFor({state:'hidden'});
   const resolved=await p.evaluate(({a,xPerson,x,y,z,original})=>{
    const e=GameEngine,h=HouseholdRelations;
    const d=e.state.dating.find(d=>d.female.id===xPerson);
    return {removed:!e.state.marriages.some(m=>m.id===a),newCouple:!!d,
      history:h.secretHistory(d?.female).some(r=>r.id===x),preserved:d?.male.privateContinuations?.some(r=>r.id===y),
      opposite:h.continuations(e.state.members.find(p=>p.id===original)).some(r=>r.id===z)};
   },f);
   assert.deepEqual(resolved,{removed:true,newCouple:true,history:true,preserved:true,opposite:true});
   await p.locator('#officeSearch').fill('');
   await p.locator('#officeScope').selectOption('continued');
   assert.equal(await p.locator('[data-office-case]').count(),2);
   await p.locator('#officeScope').selectOption('all');
   await p.locator(`[data-office-case="${f.o}"]`).click();
   await p.locator('#officeExit').click();
   assert.equal(await p.locator(`[data-office-case="${f.o}"]`).count(),0);
   await p.locator('#officeScope').selectOption('done');
   assert.match(await p.locator('#officeResults').innerText(),/同意退出/);
   assert.match(await p.locator('#officeResults').innerText(),/协议离婚后转入交往/);
   await p.reload();
   await p.locator('[data-tab="manage"]').click();
   assert.equal(await p.locator('#manageTodoPage').isVisible(),true);
   await p.locator('[data-msub="outside"]').click();
   await p.locator('#officeScope').selectOption('done');
   assert.equal(await p.locator('#officeResults .relationship-case').count(),2);
   assert.deepEqual(errs,[]);
   await p.close();
   console.log('PASS',width+'×'+height,'navigation, grouping and filters; negotiation, voluntary transition, retained ties, persistence and no overflow');
  }

  const p=await b.newPage();
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const open=await p.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    GameUI.openSandboxModal();c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0],r=h.sandboxAdd(e,m.id,'male','F','all').row;
    e.state.talkPoints=3;
    h.deskAction(e,r.id,'disclose',{},()=>0);
    m.female.openRelationshipPreference=true;
    const proposed=h.deskAction(e,r.id,'proposal',{},()=>0);
    if(!proposed.success||r.state!=='discovered')throw Error('preview must stay noncommittal');
    const applied=h.deskAction(e,r.id,'apply');
    if(!applied.ok||r.state!=='open'||!e.state.marriages.includes(m))throw Error('open agreement must preserve marriage');
    return true;
  });
  assert.ok(open);
  console.log('PASS independent three-way open agreement');
  const retained=await b.newPage();
  await retained.goto(url,{waitUntil:'domcontentloaded'});
  await retained.evaluate(()=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    GameUI.openSandboxModal();c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.male.orientation='hetero';
    const guest=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
    Object.assign(guest,{age:32,orientation:'hetero',status:'single',needsParentConfirm:false,deskCommitPreference:true});
    e.state.members.push(guest);e.state.talkPoints=15;
    const first=h.inviteSecret(e,m.id,'male',guest.id,'match',()=>0).row;
    const carry=h.sandboxAdd(e,m.id,'female','M','all').row;
    carry.person.deskCommitPreference=true;
    h.deskAction(e,first.id,'disclose',{},()=>0);
    const result=e.adviseDivorce(m.id);
    if(!result.ok)throw Error('fixture divorce');
    const current=h.deskCases(e).find(x=>x.id===carry.id);
    if(current.family||current.owner.status!=='single')throw Error('continuation was lost');
    h.deskAction(e,carry.id,'disclose',{},()=>0);
    const p=h.deskAction(e,carry.id,'proposal',{},()=>0);
    if(!p.success||carry.desk.plan.kind!=='dating')throw Error('proposal for continuing single pair missing');
    const prior=carry.state;
    carry.state='hidden';
    if(h.deskAction(e,carry.id,'apply').ok)throw Error('stale proposal changed a hidden relationship');
    carry.state=prior;
    if(!h.deskAction(e,carry.id,'apply').ok||h.deskCases(e).some(x=>x.id===carry.id))throw Error('requested voluntary continuation did not become a couple');
  });
  console.log('PASS retained relationship can promote two single adults and rejects a stale plan');

 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
