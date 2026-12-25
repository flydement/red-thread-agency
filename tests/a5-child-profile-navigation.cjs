'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
  const page=await b.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world&&window.FamilyLife&&window.N2);
  const fixture=await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');
   if(!CountyChronicle.sandboxStory(e,'family').ok)throw Error('ordinary family fixture failed');
   const m=e.state.marriages[0],child=m.children[0];
   N2.select(GameUI,m.female.id);N2.openOwnProfile(GameUI);
   return {id:child.id,viewer:m.female.id,other:m.male.id};
  });
  const child=page.locator('[data-n2-child-life="'+fixture.id+'"]');
  await child.locator('xpath=ancestor::details[1]/summary').click();await child.click();
  assert(await page.locator('#childLifeAgeTest').isVisible());
  assert.equal(await page.locator('#childLifeLeave').count(),0);
  await page.locator('#childLifeAgeTest summary').click();
  await page.locator('#childLifeAgeEnabled').check();
  await page.locator('#childLifeAgeValue').fill('18');await page.locator('#childLifeAgeSave').click();
  assert(await page.locator('#childLifeLeave').isVisible());
  await page.locator('#childLifeBack').click();
  assert(await page.locator('#n2CloseProfile').isVisible());
  // Also navigate through the other parent's profile as the original viewer.
  await page.evaluate(f=>N2.openPeerProfile(GameUI,f.other),fixture);
  await child.locator('xpath=ancestor::details[1]/summary').click();await child.click();
  await page.locator('#childLifeLeave').click();
  assert.match(await page.locator('#childLifeFeedback').innerText(),/已独立/);
  assert(await page.locator('#childLifeProfile').isVisible());
  assert.equal(await page.evaluate(f=>GameEngine.state.independentChildren.filter(r=>r.key===f.id).length,fixture),1);
  await page.locator('#childLifeBack').click();
  assert(await page.locator('#n2ClosePeerProfile').isVisible());
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameUI?.world&&window.FamilyLife);
  assert.equal(await page.evaluate(f=>Boolean(FamilyLife.byKey(GameEngine,f.id)),fixture),true);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'own and family profile, age gate, independence, return and reload');await page.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
