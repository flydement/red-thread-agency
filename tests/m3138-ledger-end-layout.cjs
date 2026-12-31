'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox']});try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const p=await browser.newPage({viewport:{width,height}});
  p.setDefaultTimeout(12000);
  await p.route('https://fonts.googleapis.com/**',r=>r.abort());
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:9468/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>GameEngine.state?.members?.length&&GameUI.world);
  await p.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const make=(id,name,gender,status='single')=>({...e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),id,name,gender,age:30,status,privateCompanionPreference:true});
   const a=make('qa-current','当前人物','F','household_other'),b=make('qa-contact','当前私密伴侣','M'),
    c=make('qa-owner','第三者关系发起方','M','married'),d=make('qa-spouse','原家庭配偶','F','married'),f=make('qa-candidate','候选人全名用于手机布局试验','M'),g=make('qa-incumbent','现任交往对象','M','dating');
   e.state.members=[b,f];e.state.dating=[{id:'qa-dating',male:g,female:{...a,status:'dating'},affection:75}];e.state.friends=[];
   e.state.marriages=[{id:'qa-marriage',male:c,female:d,satisfaction:70,children:[],outsideRelations:[{id:'qa-outside',state:'hidden',lead:'male',person:a,consent:{lead:true,third:true}}]}];
   e.state.privateCompanionThreads=[{id:'qa-thread',participantIds:[a.id,b.id],originalPeople:[a,b],affinity:90,intimateCount:9}];
   N2.select(GameUI,a.id);GameUI.showPrivateCompanionDesk({actorId:a.id});
  });
  const ledger=p.locator('#privateCompanionDesk');
  assert.equal(await ledger.locator('#pcActor').count(),0);
  assert.match(await ledger.locator('.pc-locked-actor').innerText(),/当前人物/);
  await ledger.locator('#pcTarget').selectOption('qa-candidate');
  const preview=ledger.locator('#pcSelectedPreview');
  const y=sel=>preview.locator(sel).evaluate(e=>e.getBoundingClientRect().top);
  assert.ok(await y('#pcSocialStatus')<await y('[data-pc-fold=social-topic]'));
  assert.ok(await y('[data-pc-fold=social-gift]')<await y('#pcConfirm'));
  assert.ok(await y('#pcConfirm')<await y('#pcStart'));
  assert.ok(await preview.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await ledger.locator('[data-pc-thread=qa-thread]').click();
  await ledger.locator('#pcEndRelationship').click();await p.locator('#pcEndCancel').click();
  await p.evaluate(()=>{GameEngine.state.dating=[];GameUI.renderAll();});
  assert.equal(await ledger.locator('#pcTarget').count(),0);
  assert.equal(await p.evaluate(()=>Boolean(GameEngine.state.privateCompanionThreads[0].endedDay)),false);
  await ledger.locator('#pcEndRelationship').click();await p.locator('#pcEndConfirm').click();
  assert.match(await ledger.locator('#pcNotice').innerText(),/已结束/);
  assert.equal(await ledger.locator('[data-pc-thread-row=qa-thread]').count(),0);
  assert.equal(await ledger.locator('[data-pc-list-mode=all][aria-pressed]').innerText(),'全部 0');
  assert.equal(await ledger.locator('[data-pc-list-mode=ended][aria-pressed]').innerText(),'已结束 1');
  await ledger.locator('[data-pc-list-mode=ended][aria-pressed]').click(); // A5.166 KPI strip reuses data-pc-list-mode
  assert.match(await ledger.locator('[data-pc-thread-row=qa-thread]').innerText(),/已结束/);
  assert.equal(await ledger.locator('#pcEndRelationship').count(),0);
  assert.deepEqual(await p.evaluate(()=>[GameEngine.state.privateCompanionThreads[0].intimateCount,
      GameEngine.state.marriages.length,GameEngine.state.marriages[0].outsideRelations.length]),[9,1,1]);
  await p.evaluate(()=>{GameUI.manageSubTab='outside';GameUI.setTab('manage');});
  const outside=p.locator('#relationshipDesk');
  assert.ok(await outside.locator('#officeSearch').evaluate(e=>e.getBoundingClientRect().top)<
    await outside.locator('#officeGroup').evaluate(e=>e.getBoundingClientRect().top));
  const actions=outside.locator('.m3138-case-buttons button');
  const [x,y2]=await Promise.all([actions.first().boundingBox(),actions.last().boundingBox()]);
  assert.ok(Math.abs(x.width-y2.width)<1&&Math.abs(x.y-y2.y)<1);
  await outside.locator('[data-office-case=qa-outside]').click();
  const modal=p.locator('#m3138OfficeCase');
  assert.match(await modal.locator('.m3138-case-status').innerText(),/未公开/);
  assert.ok(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await modal.locator('#officeEndRelationship').click();await p.locator('#officeEndCancel').click();
  assert.equal(await p.evaluate(()=>GameEngine.state.marriages[0].outsideRelations.length),1);
  await modal.locator('#officeEndRelationship').click();await p.locator('#officeEndConfirm').click();
  assert.equal(await modal.isVisible(),false);
  await outside.locator('#officeScope').selectOption('done');
  assert.match(await outside.locator('#officeResults').innerText(),/当事人主动结束往来/);
  assert.deepEqual(await p.evaluate(()=>[GameEngine.state.marriages.length,GameEngine.state.marriages[0].outsideRelations.length,
   GameEngine.state.privateCompanionThreads[0].intimateCount]),[1,0,9]);
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>N2.selectedId()==='qa-current');
  assert.deepEqual(await p.evaluate(()=>[Boolean(GameEngine.state.privateCompanionThreads[0].endedDay),
   GameEngine.state.relationshipDeskArchive.some(r=>r.id==='qa-outside')]),[true,true]);
  await p.close();console.log('PASS',width,height);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
