'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const results=await p.evaluate(()=>{
   const e=GameEngine;
   const fixture=(otherDiscovered,source)=>{
    e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const m=e.state.marriages[0];
    Object.assign(m.male,{age:32,orientation:'hetero',isForeign:false,favorsCrossBorderMarriage:false,exes:[]});
    Object.assign(m.female,{age:31,orientation:'hetero'});
    const person=(id,name)=>({...e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender:'F'}),id,name,
      age:29,gender:'F',status:'single',orientation:'hetero',isForeign:false,favorsCrossBorderMarriage:false});
    const actor=person('audit-promotion-a','选择发起人');
    const alt=person('audit-promotion-b','其他关系');
    e.state.members=[actor,alt];e.state.dating=[];e.state.friends=[];
    const chosen={id:'promotion-choice',lead:'male',person:{...actor,name:'旧快照不应覆盖本人'},state:'open',publicInvite:true,
      consent:{lead:true,third:true},affection:90,startDay:4};
    const alternate={id:'not-promoted',lead:'male',person:alt,state:otherDiscovered?'discovered':'hidden',
      ...(otherDiscovered?{revealedOn:e.state.day}:{}),consent:{lead:true,third:true},affection:80,startDay:1};
    m.outsideRelations=[alternate,chosen];
    N2.select(GameUI,actor.id);N2.profile(actor.id).personalBalance=25000;
    N2.profile(actor.id).walletSource=source;N2.profile(m.female.id).personalBalance=12000;
    e.state.money=80000;e.state.selectedMaleId=m.male.id;e.state.selectedFemaleId=actor.id;
    N2.save();
    return {m,actor,alt,chosen,alternate};
   };
   const snapshot=()=>JSON.stringify(e.savePayload());
   const validate=(f,result)=>({
    ok:result.ok,msg:result.msg,didDivorce:!e.state.marriages.some(r=>r.id===f.m.id),
    placements:e.state.dating.filter(r=>[r.male.id,r.female.id].includes(f.m.male.id)).map(d=>[
      d.male.id,d.female.id,d.male.status,d.female.status,d.affection,d.source]),
    otherPlacement:e.state.dating.some(r=>[r.male.id,r.female.id].includes(f.alt.id)),
    outsideIds:(N2.lookup(f.m.male.id)?.privateContinuations||[]).map(r=>r.id),
    leadExes:N2.lookup(f.m.male.id)?.exes?.map(p=>p.id),
    spouseExes:N2.lookup(f.m.female.id)?.exes?.map(p=>p.id),
    singlePool:f.m.male.id&&[f.m.male.id,f.actor.id,f.m.female.id].map(id=>e.state.members.filter(p=>p.id===id).length),
    actorName:N2.lookup(f.actor.id)?.name,
    wallets:[e.state.money,N2.balance(f.actor.id,'personal'),N2.balance(f.m.female.id,'personal')],
    ids:[f.m.male.id,f.actor.id,f.m.female.id],
    profileCopies:FamilyLife.roster(e).get(f.m.male.id).length
   });
   const attempt=(method,f,rng)=>method==='pay'?N2Relations.paySpouseLeave(f.m.id,f.m.male.id):
      N2Relations.demandDivorceAndDate(f.m.id,f.m.male.id,{rng:()=>rng});
   const failedSave=(method,f,rng)=>{
    const before=snapshot(),save=e.saveGame;
    let writes=0,out;e.saveGame=()=>{writes++;return false;};
    try{out=attempt(method,f,rng);}finally{e.saveGame=save;}
    return {ok:out.ok,error:out.msg,unchanged:before===snapshot(),writes};
   };
   const successWrites=(method,f,rng)=>{
    const save=e.saveGame;
    let writes=0,out;e.saveGame=(...args)=>{writes++;return save.apply(e,args);};
    try{out=attempt(method,f,rng);}finally{e.saveGame=save;}
    return {writeCount:writes,out};
   };
   let f=fixture(true,'shared');
   const payRoll=failedSave('pay',f),paid=successWrites('pay',f),pay=validate(f,paid.out),payReplay=attempt('pay',f);
   f=fixture(false,'personal');
   const noRoll=failedSave('demand',f,1),no=attempt('demand',f,1);
   const demandRoll=failedSave('demand',f,0),requested=successWrites('demand',f,0),request=validate(f,requested.out);
   f=fixture(false,'personal');
   e.state.dating=[{id:'already-dating',male:{...f.alt,id:'audit-other-person',gender:'M'},female:f.actor,affection:50}];
   let before=snapshot();const conflict=attempt('pay',f);
   return {payRoll,pay,payWrites:paid.writeCount,payReplay:payReplay.ok,demandRoll,noRoll,no:{ok:no.ok,divorced:no.divorced},
    request,requestWrites:requested.writeCount,conflict,conflictUnchanged:before===snapshot()};
  });
  for(const rollback of [results.payRoll,results.demandRoll,results.noRoll]){
   assert.equal(rollback.ok,false);assert.match(rollback.error,/存档未写入/);
   assert.equal(rollback.unchanged,true);assert.equal(rollback.writes,1);
  }
  assert.deepEqual(results.no,{ok:true,divorced:false});
  for(const [method,report] of Object.entries({pay:results.pay,request:results.request})){
   const [lead,actor,spouse]=report.ids;
   assert.equal(report.ok,true,report.msg);assert.equal(report.didDivorce,true);
   assert.deepEqual(report.placements,[[lead,actor,'dating','dating',method==='pay'?90:84,
      method==='pay'?'third_party_paid_leave':'third_party_promoted']]);
   assert.deepEqual(report.leadExes,[spouse]);assert(report.spouseExes.includes(lead));
   assert.equal(report.otherPlacement,false);assert.deepEqual(report.outsideIds,['not-promoted']);
   assert.deepEqual(report.singlePool,[0,0,1]);assert.equal(report.profileCopies,1);
   assert.equal(report.actorName,'选择发起人');
  }
  assert.deepEqual(results.pay.wallets,[75000,25000,17000]);
  assert.deepEqual(results.request.wallets,[80000,25000,12000]);
  assert.equal(results.payReplay,false);assert.equal(results.payWrites,1);assert.equal(results.requestWrites,1);
  assert.equal(results.conflict.ok,false);assert.equal(results.conflictUnchanged,true);assert.deepEqual(errors,[]);
  await p.close();console.log('PASS canonical promotion, alternate relationships, ex history, atomic save',width,height);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
