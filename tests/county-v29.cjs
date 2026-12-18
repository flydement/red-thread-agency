const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.BASE_URL||'http://127.0.0.1:8769';
const formalKey='red_thread_agency_save_v1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport});const errors=[];
  page.on('dialog',d=>d.accept());page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#openInboxBtn').click();
  await page.locator('#county-inbox').waitFor();
  assert.equal(await page.locator('[data-county-filter="love"]').count(),0,'adult filter hidden until enabled');
  await page.evaluate(()=>{GameUI.handleSlotSwitch(GameEngine.enterSandbox('fresh'));GameUI.showCountyTab('inbox');});
  await page.locator('#countyPractice').click();
  assert.equal(await page.locator('#rtSaveMode').isVisible(),true);
  await page.locator('#practiceStorySection').waitFor();
  const original=await page.evaluate(k=>localStorage.getItem(k),formalKey);
  await page.locator('#rtaPracticeAdult').check();
  await page.locator('#rtaPracticeCouple').click();
  await page.locator('#closeSbBtn').click();
  await page.locator('#openInboxBtn').click();
  await page.locator('[data-county-filter="town"]').click();
  assert.equal(await page.locator('#county-inbox .county-private').count(),0);
  await page.locator('[data-county-filter="love"]').click();
  assert.equal(await page.locator('#county-inbox .county-private').count(),1);
  await page.locator('#openCountyBtn').click();
  await page.locator('[data-county-collab="river"]').click();
  assert.equal(await page.locator('#countyCollabClaim').isDisabled(),true);
  const forecast=await page.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle,p=c.programs.find(x=>x.id==='park');
   e.state.scenes.park.familiarity=42;e.state.skills.planning=65;
   return {access:c.forecast(e,p,{price:'access'},false),premium:c.forecast(e,p,{price:'premium'},false),open:c.forecast(e,p,{},true),backup:c.forecast(e,p,{backup:true},true)};
  });
  assert.ok(forecast.access.ticket<forecast.premium.ticket&&forecast.access.turnout>forecast.premium.turnout);
  assert.ok(forecast.backup.turnout>=forecast.open.turnout&&forecast.backup.capCount===8);
  await page.locator('#countyPrice').selectOption('access');
  await page.locator('#countyPromo').selectOption('members');
  await page.locator('#countyBackup').check();
  assert.match(await page.locator('[data-county-program="park"]').innerText(),/235/);
  await page.locator('[data-county-program="park"]').click();
  const scheduled=await page.evaluate(()=>CountyChronicle.data(GameEngine.state).program);
  assert.deepEqual({price:scheduled.price,promo:scheduled.promo,prepaid:scheduled.prepaid,ticket:scheduled.ticket,backup:scheduled.backup},{price:'access',promo:'members',prepaid:235,ticket:18,backup:true});
  await page.reload();await page.locator('#rtSaveMode').waitFor();
  await page.locator('#openCountyBtn').click();
  assert.match(await page.locator('#county-agenda .county-plan').first().innerText(),/235/);
  const result=await page.evaluate(()=>{
   const e=GameEngine,c=CountyChronicle,s=e.state;
   s.weather='rainy';s.day++;
   const old=Math.random; Math.random=()=>.5;try{c.settle(e);}finally{Math.random=old;}
   e.saveGame();GameUI.renderAll();
   const b=c.data(s), r=b.programLog[0], joint=c.collabView(e);
   return {income:r.income,count:r.count,net:r.net,sheltered:r.sheltered,projectHeadcount:joint.active.best};
  });
  assert.ok(result.count>=6&&result.count<=8&&result.income===result.count*18&&result.net===result.income-235&&result.sheltered&&result.projectHeadcount===result.count);
  // First target was met by an actual settlement. Real venue follow-up + a scene visit supply the other target.
  await page.locator('[data-county-followup][data-task="round"]').click();
  assert.equal(await page.locator('[data-county-followup][data-task="round"]').count(),0);
  await page.evaluate(()=>{
   const e=GameEngine;
   e.state.scenes.park.familiarity+=3;
   e.saveGame();GameUI.renderAll();
  });
  const before=await page.evaluate(()=>GameEngine.state.money);
  await page.locator('#countyCollabClaim').click();
  assert.equal(await page.evaluate(()=>GameEngine.state.money),before+780);
  assert.equal(await page.evaluate(()=>CountyChronicle.finishCollab(GameEngine,'claim').ok),false,'cannot double claim');
  const integrity=await page.evaluate(k=>{
   const e=GameEngine,c=CountyChronicle,s=e.state;
   if(!c.collabStart(e,'culture').ok)throw Error('start second partner');
   const foreign=e.generateRandomCharacter('intl_district',{forceInternational:true,forceRandom:true});
   const cash=s.money;
   e.registerMember(foreign);e.registerMember(foreign);
   const honestCount=c.collabView(e).progress;
   if(s.money!==cash+s.regFee||honestCount!==1)throw Error('duplicate registration was paid or counted');
   const joint=c.collabView(e);
   s.day=joint.active.due+1;
   c.settle(e);
   return {formal:localStorage.getItem(k), expired:c.data(s).collabLog[0].result, open:Boolean(c.collabView(e))};
  },formalKey);
  assert.deepEqual(integrity,{formal:original,expired:'已到期',open:false});
  await page.evaluate(()=>GameUI.goToPropShop());
  await page.locator('#propShopSection').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS',viewport.width,'quick entry, sandbox isolation, ticket/promotion/rain, prepaid save, one-shot follow-up, collaboration and deadlines');
  await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
