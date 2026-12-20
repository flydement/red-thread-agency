const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8886/M3/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   page.setDefaultTimeout(8000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const f=await page.evaluate(()=>{
    const e=GameEngine;e.enterSandbox('fresh');const s=e.state;
    CountyChronicle.setAdults(e,true);CountyChronicle.sandboxStory(e,'family');
    const household=s.marriages[0];
    const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{gender,forceRandom:true,youngAdult:true}),{
      name,gender,age:31,marital:'未婚',status:'single',anonymousPreference:true,anonymousPregnancyPreference:false
    });
    const a=mk('个人台账甲','M'),b=mk('个人台账乙','M'),person=mk('私下第三者','F');
    household.outsideRelations=[{id:'test_anon_hidden',person,state:'hidden',lead:'male',consent:{lead:true,third:true},decisions:[]}];
    s.members.push(a,b);s.anonymousCounts={[a.id]:2,[person.id]:317};
    window.openAnonymousTestRole=id=>{
     N2.select(GameUI,id);GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
    };
    window.openAnonymousTestRole(a.id);
    return {a:a.id,b:b.id,person:person.id};
   });
   const picks=page.locator('[data-anonymous-person]');
   const option=()=>picks.nth(1).locator('option[value="'+f.person+'"]');
   const card=page.locator('[data-anonymous-profile="'+f.person+'"]');
   const personalCount=page.locator('#anonymousPersonalCount');
   const badge=page.locator('#pane-manage [data-msub=anonymous]');
   assert.equal(await badge.innerText(),'匿名者 (2)');
   assert.equal(await personalCount.innerText(),'本人已登记 2 次');
   assert.equal(await picks.first().inputValue(),f.a);
   assert.equal(await picks.first().isDisabled(),true);
   assert.equal(await option().getAttribute('data-person-status'),'single');
   assert.doesNotMatch(await option().innerText(),/· 第三者/);
   await picks.nth(1).selectOption(f.person);
   assert.equal(await page.locator('#anonymousPickerCount').innerText(),'2/5');
   assert.doesNotMatch(await card.innerText(),/未曝光|317/);
   await card.click();
   assert.match(await page.locator('#anonymousPublicProfile').innerText(),/私下第三者/);
   assert.equal(await page.locator('#profilePrivateHistory,#profileAnonymousCount').count(),0);
   await page.locator('#anonymousPublicBack').click();
   await page.locator('#anonymousWilling').check();
   await page.locator('[data-anonymous-mode=safe]').click();
   assert.equal(await personalCount.innerText(),'本人已登记 3 次');
   assert.equal(await badge.innerText(),'匿名者 (3)');
   await page.locator('#anonymousVenueSelect').selectOption('courtyard_inn');
   await page.evaluate(id=>window.openAnonymousTestRole(id),f.b);
   assert.equal(await personalCount.innerText(),'本人已登记 0 次');
   assert.equal(await badge.innerText(),'匿名者 (0)');
   assert.equal(await page.locator('#anonymousPickerCount').innerText(),'1/5');
   assert.notEqual(await page.locator('#anonymousVenueSelect').inputValue(),'courtyard_inn');
   await page.evaluate(()=>window.openAnonymousTestRole(''));
   assert.equal(await personalCount.count(),0);
   assert.equal(await option().getAttribute('data-person-status'),'other');
   assert.equal(await page.evaluate(id=>GameEngine.state.anonymousCounts[id],f.person),318);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'own count, hidden status, public candidate, role switch, agency');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
