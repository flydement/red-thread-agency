'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const p=await browser.newPage({viewport:{width,height}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://fonts.googleapis.com/**',r=>r.abort());
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:9017',{waitUntil:'domcontentloaded'});
   const {a,b,c,d,first,second}=await p.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
    const mk=(gender,name)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true}),{
      id:'rt97_'+name,gender,name,age:29,status:'single',isUnmarriedPregnant:false,childPlanPreference:undefined,
      privateCompanionIntimacyPreference:undefined,privateCompanionPreference:true,needsParentConfirm:false});
    const [a,b,c,d]=[mk('M','男甲'),mk('F','女乙'),mk('M','男丙'),mk('F','女丁')];
    e.state.members.push(a,b,c,d);e.state.privateCompanionSocial=[
      {ids:[a.id,b.id],affinity:85},{ids:[c.id,d.id],affinity:85}
    ];
    const [first,second]=[[a,b],[c,d]].map(([x,y])=>PrivateCompanion.start(e,x.id,y.id,{confirmed:true}).id);
    GameUI.showPrivateCompanionDesk({actorId:a.id});
    return {a:a.id,b:b.id,c:c.id,d:d.id,first,second};
   });
   const dialog=p.locator('#pcIntimateDialog');const person=id=>dialog.locator(`[data-pc-intimate-person="${id}"]`);
   await p.locator(`[data-pc-thread="${first}"]`).first().click();
   await p.locator('[data-pc-fold=intimate]>summary').click();
   await p.locator('[data-pc-intimate-mode=risk]').click();
   await person(a).click();
   assert.equal(await p.evaluate(()=>GameEngine.state.secretFamilyRecords?.length||0),0);
   await dialog.locator('#pcIntimateCancel').click();
   await p.locator('[data-pc-intimate-mode=risk]').click();
   await person(a).click();
   await p.evaluate(()=>{window.savedRT97Random=Math.random;Math.random=()=>.99;});
   await person(b).click();
   await p.evaluate(()=>{Math.random=window.savedRT97Random;});
   assert.match(await p.locator('[data-pc-fold=intimate] [role=status]').innerText(),/未开始孕期/);
   assert.equal(await p.evaluate(()=>GameEngine.state.secretFamilyRecords?.length||0),0);
   await p.locator('[data-pc-intimate-mode=risk]').click();
   await person(b).click();
   await p.evaluate(()=>{window.savedRT97Random=Math.random;Math.random=()=>0;});
   await person(a).click();
   await p.evaluate(()=>{Math.random=window.savedRT97Random;});
   assert.match(await p.locator('[data-pc-fold=intimate] [role=status]').innerText(),/预产期/);
   assert.equal(await p.locator('[data-pc-intimate-mode=risk]').isDisabled(),true);
   assert.equal(await p.locator('[data-pc-intimate-mode=plan]').isDisabled(),true);
   assert.match(await p.locator('#pcHistory').innerText(),/累计 2 次/);
   assert.equal(await p.locator('#pcActive').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   await p.locator(`[data-pc-thread="${second}"]`).first().click();
   await p.locator('[data-pc-fold=intimate]>summary').click();
   await p.locator('[data-pc-intimate-mode=plan]').click();
   await person(c).click();await person(d).click();
   assert.match(await p.locator('[data-pc-fold=intimate] [role=status]').innerText(),/已登记孕期/);
   assert.match(await p.locator('#pcHistory').innerText(),/累计 0 次/);
   await p.reload({waitUntil:'domcontentloaded'});
   const settled=await p.evaluate(({a,b,c,d,first,second})=>{
    const e=GameEngine,s=e.state;
    const plans=s.secretFamilyRecords, adult=e.findCharacterTarget(b)?.char;
    const eligibleBefore=FamilyLife.pregnancyOccupied(e,b,adult);
    const before=s.stats.births||0;
    s.day=plans[0].dueDay;
    SecretFamily.settle(e);const pending=plans.every(r=>r.status==='pending');
    SecretFamily.settleNeighbors(e);SecretFamily.settleNeighbors(e);
    return {ids:plans.map(r=>r.parentIds),unique:new Set(plans.map(r=>r.child?.id)).size,
      status:plans.map(r=>r.status),hidden:plans.every(r=>!r.exposed),
      eligibleBefore,births:(s.stats.births||0)-before,pending,counts:s.privateCompanionThreads.map(t=>t.intimateCount)};
   },{a,b,c,d,first,second});
   assert.deepEqual(settled,{ids:[[b,a],[d,c]],unique:2,status:['born','born'],hidden:true,eligibleBefore:true,births:0,pending:true,counts:[0,2]});
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS',width,height,'private risk roll, independent plan, dual confirmation, daily count, save and birth');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
