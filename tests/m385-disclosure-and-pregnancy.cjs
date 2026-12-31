'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
   await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8925/M3/',{waitUntil:'domcontentloaded'});
   const ids=await page.evaluate(()=>{
    const e=GameEngine,C=CountyChronicle;e.enterSandbox('fresh');C.setAdults(e,true);C.sandboxStory(e,'family');C.sandboxStory(e,'family');
    const [m,n]=e.state.marriages;
    for(const p of [m.male,m.female,n.male,n.female])Object.assign(p,{age:30,relationshipConcern:'easy',isUnmarriedPregnant:false,
      orientation:'bisexual',orientationChosen:true,childPlanPreference:true,countyHouseholdPressure:false});
    m.forced=n.forced=false;m.children=[];
    const a=m.female.id,b=m.male.id,x=n.male.id;
    const r={id:'m385-neighbor',status:'secret',participantIds:[a,x],affection:90,deepCount:7,safeCount:99,
      originals:[{id:a,spouseId:b,marriageId:m.id},{id:x,spouseId:n.female.id,marriageId:n.id}]};
    e.state.neighborAffairs=[r,{...r,id:'m385-neighbor-disclosed'}];
    e.state.relationshipDisclosures=[{kind:'neighbor',incident:'m385-neighbor-disclosed',actorId:a,partnerId:b,pairId:m.id,quantity:1,day:e.state.day}];
    e.state.privateCompanionThreads=[{id:'m385-private',participantIds:[a,x],intimateCount:12,
      originalLinks:[{who:a,partner:b,id:m.id,kind:'marriages'}]}];
    const third={...n.female,id:'m385-owned-peer',name:'登记对象甲',status:'single'};
    e.state.members.push(third);
    m.outsideRelations=[{id:'m385-owned-third',lead:'female',person:third,state:'hidden',interactionCount:4}];
    n.outsideRelations=[{id:'m385-actor-as-third',lead:'male',person:{...m.female},state:'hidden',interactionCount:9}];
    e.state.relationshipDeskArchive=[{id:'m385-old-name-only',owner:m.female.name,third:'旧名'},
      {id:'m385-archive',ownerId:a,thirdId:'former-third-id',owner:m.female.name,third:'已登记旧对象'}];
    e.state.n2ThirdPartyPairCounts={[['former-third-id',a].sort().join('::')]:6};
    if(RelationshipDisclosure.list(e,b).options.some(o=>o.kind==='outside'))throw Error('Unrelated disclosure shown');
    e.state.anonymousCounts={[a]:9};e.state.monasticAnonymousBaselines={[a]:2};
    const stale={id:'m385-stale',kind:'neighbor_birth',neighborId:r.id,parentIds:[a,x],parentNames:['旧档','旧档'],status:'pending'};
    e.state.secretFamilyRecords=[stale];
    e.state.detachedSpousePregnancies=[{motherId:a,fatherId:b}];
    if(NeighborAffairs.deepOptions(e,r.id).pregnancyReason)throw Error('Malformed save blocks availability.');
    // An actual in-flight plan, even if due today, must still block a duplicate.
    e.state.anonymousPregnancies=[{motherId:a,dueDay:e.state.day}];
    if(!NeighborAffairs.deepOptions(e,r.id).pregnancyReason.includes('重叠'))throw Error('Overlap not enforced.');
    N2.select(GameUI,a);GameUI.manageSubTab='neighbors';GameUI.setTab('manage');
    return {a,b,x,id:r.id};
   });
   const row=page.locator('[data-neighbor-affair-thread]').filter({has:page.locator('[data-neighbor-relationship="'+ids.id+'"]')});
   await row.locator('[data-neighbor-relationship]').click();
   const deep=page.locator('#neighborRelationshipDetail [data-neighbor-extra=deep]');
   // Later versions nest 活动分类/性交内容描述 folds inside the deep panel; open only its own summary.
   await deep.locator(':scope > summary').click();
   await deep.locator('[data-neighbor-consent-person="0"]').click();
   assert.match(await deep.locator('#neighborPregnancyUnavailable').innerText(),/怀孕选项不可选.*重叠/);
   assert.equal(await deep.locator('[data-neighbor-pregnancy-consent]').first().isEnabled(),false);
   await deep.locator('[data-neighbor-deep-consent]').first().check();
   await deep.locator('[data-neighbor-consent-person="1"]').click();
   await deep.locator('[data-neighbor-deep-consent]').last().check();
   assert.equal(await deep.locator('#neighborDeepConfirm').isEnabled(),true);
   assert.match(await deep.locator('#neighborDeepConfirm').innerText(),/不触发怀孕/);
   await page.locator('#neighborRelationshipBack').click();
   await page.evaluate(()=>{GameUI.setTab('matchboard');GameUI.renderAll();});
   await page.locator('[data-m3-marriage]').click();
   // M3.122 (0fcc869) replaced the single incident <select> with a multi-select checkbox list.
   const choices=page.locator('.m3122-disclosure-grid label');
   const labels=await choices.allInnerTexts();
   assert.equal(labels.length,6);
   assert.equal(labels[0],'匿名经历（7 次）');
   assert.match(labels[1],/第三者关系（互动 4 次）.*登记对象甲/);
   assert.match(labels[2],/第三者关系（互动 9 次）/);
   assert.match(labels[3],/第三者关系（互动 6 次）.*已登记旧对象/);
   assert.deepEqual(labels.slice(4),['友邻关系（深入交流 7 次）','私密伴侣（私密沟通 12 次）']);
   await page.locator('[data-m3122-incident="2"]').check();
   await page.locator('[data-m3-confess=plain]').click();
   await page.waitForFunction(()=>document.querySelectorAll('.m3122-disclosure-grid label').length===5);
   assert.equal(await choices.count(),5);
   assert.equal((await choices.allInnerTexts()).includes(labels[2]),false);
   assert.deepEqual(await page.evaluate(({a,b,x})=>{
    const e=GameEngine;
    const received=RelationshipDisclosure.list(e,b).received.filter(r=>r.kind==='outside');
    const src=e.state.marriages[1].outsideRelations[0];
    const duplicate=N2Relations.discloseThirdPartyToNewPartner(x);
    return [received[0]?.actorId,received[0]?.incident,src.state,duplicate.ok,received.length];
   },ids),[ids.a,'m385-actor-as-third','hidden',false,1]);
   assert.equal(await choices.first().innerText(),labels[0]);
   await page.locator('[data-m3122-incident="0"]').check();
   await page.locator('[data-m3-confess=plain]').click();
   await page.waitForFunction(()=>document.querySelectorAll('.m3122-disclosure-grid label').length===4);
   assert.equal((await choices.allInnerTexts()).includes(labels[0]),false);
   await page.locator('#m3MarriageClose').click();
   await page.evaluate(a=>{GameEngine.state.anonymousCounts[a]++;},ids.a);
   await page.locator('[data-m3-marriage]').click();
   assert.equal(await choices.first().innerText(),'匿名经历（8 次）');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'real vs malformed pregnancy reservations, no-pregnancy option, disclosure counts and re-notification');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
