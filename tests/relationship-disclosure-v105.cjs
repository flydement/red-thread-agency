'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9034',{waitUntil:'domcontentloaded'});
   const ids=await p.evaluate(()=>{
    const e=GameEngine,c=CountyChronicle;e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');c.sandboxStory(e,'family');
    const [m,n]=e.state.marriages;
    for(const x of [m.male,m.female,n.male,n.female]){
      x.age=30;x.relationshipConcern='auto';x.isUnmarriedPregnant=false;
    }
    e.state.money=25000;
    e.state.anonymousCounts={[m.female.id]:4,[n.female.id]:3};
    e.state.anonymousPregnancies=[{motherId:m.female.id,dueDay:e.state.day+2}];
    GameUI.renderAll();GameUI.setTab('marriages');return {mid:m.id,nid:n.id,a:m.male.id,b:m.female.id,c:n.male.id,d:n.female.id};
   });
   const open=async (mid,role)=>{
    await p.locator(`.married-avatar-wrap[data-profile-married="${mid}:${role}"]`).click();
    const fold=p.locator('#profileDisclosure');await fold.locator('summary').click();return fold;
   };
   let fold=await open(ids.mid,'male');
   await fold.locator('#profileConcernSelect').selectOption('easy');
   await fold.locator('#profileConcernSave').click();
   assert.match(await fold.locator('[role=status]').innerText(),/毫不介意/);
   await p.locator('#btnCloseProfile').click();
   fold=await open(ids.mid,'female');
   const before=await p.evaluate(mid=>{
    const m=GameEngine.state.marriages.find(x=>x.id===mid);return [m.satisfaction,m.compatibility,m.male.trust,m.female.trust];
   },ids.mid);
   await fold.locator('[data-profile-disclose=paid]').click();
   assert.match(await fold.locator('[role=status]').innerText(),/毫不介意.*孕期/);
   assert.equal(await p.evaluate(()=>GameEngine.state.money),15000);
   assert.equal(await fold.locator('[data-profile-disclose]').count(),0);
   assert.deepEqual(await p.evaluate(mid=>{
    const m=GameEngine.state.marriages.find(x=>x.id===mid);return [m.satisfaction,m.compatibility,m.male.trust,m.female.trust];
   },ids.mid),before);
   await p.locator('#btnCloseProfile').click();
   fold=await open(ids.mid,'male');
   assert.match(await fold.innerText(),/关联孕期.*生父未知/);
   await p.locator('#btnCloseProfile').click();
   const checks=await p.evaluate(({mid,nid,c,d,a,b})=>{
    const e=GameEngine,x=RelationshipDisclosure,[m,n]=e.state.marriages;
    n.male.relationshipConcern='strict';
    const discovered=AnonymousLedger.settleExposure(e,{rng:()=>0});
    const pending=Boolean(MarriageReconciliation.pending(e,n));
    if(!pending||MarriageReconciliation.resolve(e,nid,'plead',()=>0).ok)throw Error('strict pending cannot be reconciled');
    if(!MarriageReconciliation.resolve(e,nid,'divorce').ok)throw Error('strict divorce choice');
    const still=e.state.marriages.some(x=>x.id===mid),split=!e.state.marriages.some(x=>x.id===nid);
    e.state.day+=2;AnonymousLedger.settle(e);
    const facts=x.linkedFacts(e,x.list(e,a).received[0]);
    const child=facts.find(f=>f.child)?.child;
    const care=x.offerCare(e,a,child?.id);
    const noExternal=x.list(e,c).received.length===0;
    return {discovered,still,split,care:care.ok,careIds:child?.householdCareIds,parents:child?.householdParentIds,noExternal};
   },ids);
   assert.deepEqual(checks,{discovered:1,still:true,split:true,care:true,careIds:[ids.a],parents:[ids.b],noExternal:true});
   const privacy=await p.evaluate(({mid,a,b})=>{
    const e=GameEngine,x=RelationshipDisclosure,m=e.state.marriages.find(x=>x.id===mid);
    CountyChronicle.sandboxStory(e,'family');
    const n=e.state.marriages.find(y=>y.id!==mid),actor=m.female,recipient=m.male;
    const other=n.male,otherRecipient=n.female;
    for(const p of [other,otherRecipient])p.age=30;
    const t={id:'private_test_exact',participantIds:[actor.id,other.id],intimateCount:3,
      originalLinks:[{id:m.id,who:actor.id,partner:recipient.id,kind:'marriages'},
        {id:n.id,who:other.id,partner:otherRecipient.id,kind:'marriages'}]};
    e.state.privateCompanionThreads=[t];
    const r={id:'neighbor_test_exact',status:'secret',participantIds:[actor.id,other.id],
      originals:[{id:actor.id,spouseId:recipient.id,marriageId:m.id},
        {id:other.id,spouseId:otherRecipient.id,marriageId:n.id}]};
    e.state.neighborAffairs=[r];
    const first=x.disclose(e,actor.id,'private',t.id,'plain',()=>0);
    const second=x.disclose(e,actor.id,'neighbor',r.id,'plead',()=>0);
    const repeated=x.disclose(e,actor.id,'neighbor',r.id,'plead',()=>0);
    return {first:first.ok,second:second.ok,repeated:repeated.ok,privatePublic:t.discovered===true,
      neighborPublic:r.status!=='secret',mine:x.list(e,recipient.id).received.length,other:x.list(e,otherRecipient.id).received.length};
   },ids);
   assert.deepEqual(privacy,{first:true,second:true,repeated:false,privatePublic:false,neighborPublic:false,mine:3,other:0});
   assert.deepEqual(errors,[]);await p.close();
   console.log('PASS',width,height,'self profile, paid disclosure, unaffected scores, strict divorce, linked pregnancy and care');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
