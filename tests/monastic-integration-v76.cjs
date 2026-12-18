const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900});
   const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.error(e.stack);});
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:8980');
   const f=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);const s=e.state;
    CountyChronicle.sandboxStory(e,'family');
    const m=s.marriages[0],p=m.male,w=m.female;
    Object.assign(p,{name:'历练初始人物',age:37,gender:'M',relationshipHistory:[{id:'bad-one',kind:'unfaithful',label:'背叛者'}]});
    Object.assign(w,{name:'家庭照护人',age:35,gender:'F'});
    const child={id:'kid_monastic_test',nickname:'小桐',gender:'f',age:1,birthYear:0,birthMonth:1,birthDay:1,
      householdParentIds:[p.id,w.id],householdParentLabels:[p.name,w.name],biologicalToHusband:true};
    m.children=[child];
    const future=Object.assign(e.generateRandomCharacter('park',{gender:'F',forceRandom:true,youngAdult:true}),{
      name:'未婚怀孕测试人',age:27,status:'single',isUnmarriedPregnant:true,pregnancyDueDay:s.day+1,marital:'未婚',gender:'F'});
    s.members.push(future);
    s.privateCompanionThreads=[{id:'private_companion_9990',participantIds:[p.id,future.id],chatCount:2,count:2,affinity:70,history:[]}];
    s.neighborAffairs=[{id:'neighbor_9991',participantIds:[p.id,future.id],status:'neighbor',affection:50,note:'旧友邻。'}];
    const reference=PortraitEngine.resolveLook(p).templateId;
    e.saveGame();GameUI.manageSubTab='monastic';GameUI.setTab('manage');
    return {pid:p.id,wid:w.id,mid:m.id,child:child.id,fid:future.id,reference};
   });
   const desk=p.locator('#monasticDesk');
   await desk.locator('#monasticCandidate').selectOption(f.pid);
   await desk.locator('#monasticEnter').click();
   await p.locator('#monasticConfirm').click();
   const row=desk.locator('[data-monastic-row]').first(), action=key=>row.locator(`[data-monastic-action="${key}"]`);
   assert.match(await row.innerText(),/历练初始人物.*修行中/s);
   const afterEntry=await p.evaluate(f=>{
    const e=GameEngine,s=e.state,child=FamilyLife.view(e,f.child,f.wid);
    return {noMarriage:!s.marriages.some(m=>m.id===f.mid),noMember:!s.members.some(p=>p.id===f.pid),
      noTarget:!e.findCharacterTarget(f.pid),noPrivate:PrivateCompanion.snapshot(e).threads.length===0,
      noNeighbor:NeighborAffairs.snapshot(e).threads.length===0,child:child?.child?.custodianId};
   },f);
   assert.deepEqual(afterEntry,{noMarriage:true,noMember:true,noTarget:true,noPrivate:true,noNeighbor:true,child:f.wid});
   await action('details').locator('img').click();
   assert.match(await p.locator('#modalSheet').innerText(),/出家档案（只读）.*历练初始人物/s);
   await p.locator('#monasticDialogBack').click();
   const day=await p.evaluate(()=>GameEngine.state.day);
   for(const kind of ['chant','chant','teach','teach']){
    const prior=await p.evaluate(()=>GameEngine.state.monasticLives[0].points);
    await action(kind).click();
    assert.equal(await action(kind).isEnabled(),true);
    const after=await p.evaluate(()=>({
      points:GameEngine.state.monasticLives[0].points,day:GameEngine.state.day
    }));
    assert.equal(after.day,day);
    const delta=after.points-prior;
    assert.ok(kind==='chant'?delta>=8&&delta<=22:delta>=13&&delta<=28,'each practice must still roll its original per-action award');
   }
   const saved=await p.evaluate(()=>GameEngine.state.monasticLives[0].points);
   await p.reload();
   await p.evaluate(()=>{GameUI.manageSubTab='monastic';GameUI.setTab('manage');});
   assert.equal(await p.evaluate(()=>GameEngine.state.monasticLives[0].points),saved);
   assert.equal(await p.evaluate(()=>GameEngine.state.day),day);
   await action('chant').click();
   assert.ok(await p.evaluate(()=>GameEngine.state.monasticLives[0].points)>saved);
   // Advance the legacy maternity fixture to its due date after same-day practice checks.
   await p.evaluate(()=>{GameEngine.state.day++;GameEngine.state.monasticLives[0].points=100;GameUI.renderManage();});
   await action('cleanse').click();await p.locator('#monasticConfirm').click();
   assert.equal(await p.evaluate(()=>GameEngine.state.monasticLives[0].person.relationshipHistory.some(r=>r.kind==='unfaithful')),false);
   await p.evaluate(()=>{GameEngine.state.monasticLives[0].points=1000;GameUI.renderManage();});
   await action('rebirth').click();await p.locator('#monasticConfirm').click();
   assert.match(await row.innerText(),/已重生/);
   await action('details').locator('strong').click();
   assert.match(await p.locator('#modalSheet').innerText(),/出家档案（只读）.*已重生/s);
   assert.equal(await p.locator('#modalSheet #btnSavePortraitStyle').count(),0);
   await p.locator('#monasticDialogBack').click();
   const afterRebirth=await p.evaluate(f=>{
    const e=GameEngine,s=e.state,r=s.monasticLives.find(x=>x.person.id===f.pid),fresh=s.members.find(p=>p.id===r.rebornId);
    const ctx=FamilyLife.view(e,f.child,f.wid);
    return {oldHidden:!e.findCharacterTarget(f.pid),young:fresh.age>=18,identity:fresh.id!==f.pid,template:PortraitEngine.resolveLook(fresh).templateId,
      childLinks:FamilyLife.forParent(e,fresh.id).length,masked:MonasticKin.maskParents(e,ctx.parents).map(x=>x.name),
      raw:ctx.parents.map(x=>x.id),custody:ctx.child.custodianId};
   },f);
   assert.deepEqual(afterRebirth,{oldHidden:true,young:true,identity:true,template:f.reference,childLinks:0,masked:['涅槃者','家庭照护人'],raw:[f.pid,f.wid],custody:f.wid});
   await p.evaluate(f=>GameUI.openChildLife(f.child,f.wid),f);
   assert.match(await p.locator('#modalSheet').innerText(),/亲生父母：涅槃者、家庭照护人/);
   assert.ok(!(await p.locator('#modalSheet').innerText()).includes('历练初始人物'));
   await p.evaluate(f=>{
    const e=GameEngine;
    GameUI.closeModal();
    const out=MonasticLife.enter(e,f.fid,{confirmed:true});if(!out.ok)throw Error(out.msg);
    FamilyLife.settlePregnancies(e);
    const r=e.state.monasticLives.find(x=>x.id===out.id);
    r.points=500;
    const ret=MonasticLife.milestone(e,r.id,'return',{confirmed:true});if(!ret.ok)throw Error(ret.msg);
   },f);
   await p.reload();
   const ret=await p.evaluate(f=>{
    const s=GameEngine.state,m=s.members.find(x=>x.id===f.fid);
    return {single:m?.status,kid:FamilyLife.forParent(GameEngine,f.fid).length,monastic:s.monasticLives.find(r=>r.person.id===f.fid).stage};
   },f);
   assert.deepEqual(ret,{single:'single',kid:1,monastic:'returned'});
   assert.deepEqual(errs,[]);
   console.log(`PASS ${width}×${height} actual ordination, separation, ledger exclusion, custody, rituals, cleanse, rebirth alias, pregnancy continuity, return and reload`);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
