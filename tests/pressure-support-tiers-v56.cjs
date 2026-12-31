const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,hidden] of [[320,760,true],[390,850,false],[844,390,true],[1280,900,false]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   const f=await p.evaluate(hidden=>{
    const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
    e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.male.orientation='hetero';e.state.money=10000;
    let result;
    if(hidden){
     const ch=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
     Object.assign(ch,{age:28,orientation:'hetero',status:'single',needsParentConfirm:false});e.state.members.push(ch);
     result=h.inviteSecret(e,m.id,'male',ch.id,'force');
     GameUI.manageSubTab='outside';GameUI.setTab('manage');
    }else {
     result=h.inviteOpen(e,m.id,'male','F',{force:true});
     GameUI.setTab('marriages');
    }
    if(!result.ok)throw Error(result.msg);
    e.state.money=3200;e.saveGame();
    return {mid:m.id,id:result.row.id,day:e.state.day,expense:e.state.stats.totalExpense};
   },hidden);
   const scope=hidden?'office':'family';
   const select=p.locator('#'+scope+'SupportChoice'),btn=p.locator(hidden?'#officePressureSupport':'#familySupportButton');
   const feedback=p.locator(hidden?'#officeFeedback':'#outsideChildResult');
   const reason=p.locator('#'+scope+'SupportReason'),preview=p.locator('#'+scope+'SupportPreview');
   const open=()=>hidden?p.locator('[data-office-case="'+f.id+'"]').click():p.locator('#pane-marriages [data-outside-id="'+f.id+'"]').click();
   await open();
   assert.equal(await select.locator('option').count(),4);
   const items=[['basic',600,hidden?22:40],['followup',1500,hidden?30:50],['monthly',3200,hidden?40:60],['extended',6200,hidden?45:65]];
   for(const [key,cost,percent] of items){
    await select.selectOption(key);
    assert.ok((await btn.innerText()).includes('¥'+cost.toLocaleString()));
    assert.ok((await preview.innerText()).includes('相对降低 '+percent+'%'));
   }
   assert.match(await reason.innerText(),/现金不足 ¥6,200/);
   assert.equal(await btn.isDisabled(),true);
   await select.selectOption('monthly');await btn.click();
   assert.match(await feedback.innerText(),/¥3,200.*30 天.*不会改为自愿/);
   assert.equal(await btn.isDisabled(),true);
   assert.equal(await select.isDisabled(),true);
   assert.equal(await select.inputValue(),'monthly');
   assert.match(await reason.innerText(),/月度支持.*到期后可续办/);
   assert.equal(await p.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.reload();
   if(hidden){
    await p.locator('[data-tab="manage"]').click();await p.locator('[data-msub="outside"]').click();
   }else await p.locator('[data-tab="marriages"]').click();
   await open();
   assert.equal(await select.inputValue(),'monthly');
   assert.equal(await btn.isDisabled(),true);
   const state=await p.evaluate(f=>{
    const e=GameEngine,h=HouseholdRelations,m=e.state.marriages.find(x=>x.id===f.mid),r=m.outsideRelations[0];
    const duplicate=h.payPressureSupport(e,m.id,r.id,'extended');
    const invalid=h.payPressureSupport(e,m.id,r.id,'__proto__');
    const cash=e.state.money;
    e.state.day=f.day+31;e.state.money=600;
    const expired=h.pressureSupportStatus(e,m,r,'basic');
    return {state:r.state,tier:r.supportTier,until:r.supportUntil,active:expired.active,canRenew:!expired.reason,duplicate:duplicate.ok,invalid:invalid.ok,
     consent:r.consent,cash,expense:e.state.stats.totalExpense,history:r.person.pressureSupportReceived,visible:h.getVisible(e,m).length};
   },f);
   assert.deepEqual(state,{state:hidden?'hidden':'pressured',tier:'monthly',until:f.day+30,active:false,canRenew:true,duplicate:false,invalid:false,
    consent:{lead:true,partner:false,third:false},cash:0,expense:f.expense+3200,history:3200,visible:hidden?0:1});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'four tiers, selected preview, funds, expiry, save and consent');
   await p.close();
  }
  const p=await browser.newPage();await p.goto(url);
  const sample=await p.evaluate(()=>{
   const e=GameEngine,h=HouseholdRelations,c=CountyChronicle;
   e.enterSandbox('fresh'); c.setAdults(e,true);
   function sample(kind,tier){
    e.state.marriages=[];e.state.dating=[];e.state.money=30000;c.sandboxStory(e,'family');
    const m=e.state.marriages[0];m.male.orientation='hetero';m.satisfaction=0;
    let r;
    if(kind==='hidden'){
     const ch=e.generateRandomCharacter('park',{forceRandom:true,gender:'F'});
     Object.assign(ch,{age:28,orientation:'hetero',status:'single',needsParentConfirm:false});e.state.members.push(ch);
     r=h.inviteSecret(e,m.id,'male',ch.id,'force').row;
    }else r=h.inviteOpen(e,m.id,'male','F',{force:true}).row;
    if(!r)throw Error('fixture missing');
    if(!h.payPressureSupport(e,m.id,r.id,tier==='legacy'?'basic':tier).ok)throw Error('fixture purchase');
    if(tier==='legacy')delete r.supportTier;
    e.state.day+=kind==='hidden'?1:7;
    const dice=kind==='hidden'?[0,.55]:[.30];h.weekly(e,()=>dice.shift()??.99);
    // c6c1fcf: an exposure that would end the marriage now waits for a 县城来信 choice; take 立刻离婚.
    const pending=Boolean(MarriageReconciliation.pending(e,m));
    if(pending&&!MarriageReconciliation.resolve(e,m.id,'divorce').ok)throw Error('reconciliation divorce failed');
    return {stillMarried:e.state.marriages.some(x=>x.id===m.id),state:r.state,pending};
   }
   return [sample('public','legacy'),sample('public','extended'),sample('hidden','basic'),sample('hidden','extended')];
  });
  assert.deepEqual(sample,[{stillMarried:false,state:'pressured',pending:false},{stillMarried:true,state:'pressured',pending:false},
   {stillMarried:false,state:'discovered',pending:true},{stillMarried:true,state:'discovered',pending:false}]);
  console.log('PASS deterministic risk differences, legacy fallback and secret exposure unchanged');
  await p.close();
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
