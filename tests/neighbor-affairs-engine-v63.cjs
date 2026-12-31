const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8777';

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  const f=await p.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle,n=NeighborAffairs;
   if(n.snapshot(e).enabled)throw Error('adult mode defaulted on');
   e.enterSandbox('fresh');c.setAdults(e,true);c.sandboxStory(e,'family');
   const first=e.state.marriages[0];
   c.sandboxStory(e,'family');
   const second=e.state.marriages[0];
   const a=first.male,b=second.female,s=e.state;
   Object.assign(a,{name:'安先生',age:39,neighborAffairPreference:true,neighborDivorcePreference:false});
   Object.assign(b,{name:'白女士',age:36,neighborAffairPreference:true,neighborDivorcePreference:true});
   first.female.name='第一位原配';second.male.name='第二位原配';
   if(n.interact(e,a.id,first.female.id).ok)throw Error('same family was accepted');
   b.age=17;if(n.interact(e,a.id,b.id).ok)throw Error('minor was accepted');b.age=36;
   s.money=5000;const expense=s.stats.totalExpense;
   const firstChat=n.interact(e,a.id,b.id,'tea');
   if(!firstChat.ok)throw Error(firstChat.msg);
   const id=firstChat.id;
   if(n.start(e,id,()=>0).ok)throw Error('below threshold was accepted');
   for(let i=0;i<3;i++)if(!n.interact(e,b.id,a.id,'chat').ok)throw Error('conversation failed');
   if(n.count(e)!==1||n.snapshot(e).threads[0].affection!==72)throw Error('pair ordering split the same liaison');
   b.neighborAffairPreference=false;
   if(n.start(e,id,()=>0).ok)throw Error('friendship turned into an affair against explicit veto');
   b.neighborAffairPreference=true;
   if(!n.start(e,id).ok)throw Error('could not start adult affair');
   if([a,b].some(p=>HouseholdRelations.secretHistory(p).some(x=>x.source==='neighbor')))throw Error('secret leaked into public trait');
   if(!n.keepSecret(e,id).ok||n.keepSecret(e,id).ok)throw Error('could postpone discovery by repeated actions');
   if(n.askDivorce(e,id,a.id,()=>0).ok)throw Error('explicit divorce refusal overridden');
   if(n.weekly(e,()=>0))throw Error('discovered before initial review');
   s.day+=4;
   if(n.weekly(e,()=>.99))throw Error('discovery ignored dice');
   if(s.money!==4920||s.stats.totalExpense!==expense+80)throw Error('wrong interaction accounting');
   a.neighborDivorcePreference=true;
   if(!n.askDivorce(e,id,a.id).ok)throw Error('could not divorce by request');
   if(s.marriages.some(m=>m.id===first.id)||!s.marriages.some(m=>m.id===second.id))throw Error('divorce hit wrong household');
   const own=e.findCharacterTarget(a.id).char;
   const later=Object.assign(e.generateRandomCharacter('park',{gender:'F',forceRandom:true}),{
     name:'后来配偶',age:36,status:'single',needsParentConfirm:false,isUnmarriedPregnant:false});
   s.members=[own,later,...s.members.filter(p=>p.id!==own.id&&p.id!==later.id)];
   const next=e.sandboxInstantMarry();
   if(!next.ok)throw Error(next.msg);
   if(n.askDivorce(e,id,a.id).ok)throw Error('old file targeted a subsequent spouse');
   e.saveGame();
   return {id,a:a.id,b:b.id,first:first.id,second:second.id,newMid:next.marriage.id};
  });
  await p.reload();
  const report=await p.evaluate(f=>{
   const e=GameEngine,n=NeighborAffairs,s=e.state;
   const before=n.snapshot(e).threads.find(x=>x.id===f.id);
   if(before.status!=='secret'||!before.kept)throw Error('hidden status was lost');
   s.day+=7;
   const found=n.weekly(e,()=>0);
   const dup=n.weekly(e,()=>0);
   // c6c1fcf / README「曝光后若将导致离婚，县城来信提供立刻离婚…」: the betrayed spouse now decides via a county letter.
   const pendingSecond=Boolean(MarriageReconciliation.pending(e,s.marriages.find(m=>m.id===f.second)));
   const resolved=MarriageReconciliation.resolve(e,f.second,'divorce').ok;
   const a=e.findCharacterTarget(f.a).char,b=e.findCharacterTarget(f.b).char;
   const history=[a,b].map(x=>HouseholdRelations.secretHistory(x).filter(x=>x.id===f.id).map(x=>[x.label,x.kind,x.otherName]));
   return {found,dup,pendingSecond,resolved,status:n.snapshot(e).threads.find(x=>x.id===f.id).status,
    first:s.marriages.some(m=>m.id===f.first),second:s.marriages.some(m=>m.id===f.second),
    new:s.marriages.some(m=>m.id===f.newMid),history};
  },f);
  assert.deepEqual(report,{found:1,dup:0,pendingSecond:true,resolved:true,status:'exposed',first:false,second:false,new:true,
   history:[[['背叛者','unfaithful','白女士']],[['背叛者','unfaithful','安先生']]]});
  await p.reload();
  await p.locator('[data-tab="dossiers"]').click();
  await p.locator('#pane-dossiers [data-profile-id="'+f.b+'"]').click();
  assert.match(await p.locator('#profileRelationshipHistory').innerText(),/背叛者.*安先生/s);
  assert.deepEqual(errors,[]);
  console.log('PASS threshold, adult+distinct households, expense, prior refusal, review dice, separate original divorces, no later spouse mixup, exposure history and reload');
  await p.close();
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
