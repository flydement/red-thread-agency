'use strict';
// Starting a venue round while another is open must lead to the open one, which can then be cancelled.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 try{
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  const started=await page.evaluate(()=>{const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const a=e.instantiateCharacter(GAME_CONFIG.HANDCRAFTED_CHARACTERS.find(x=>x.id==='c_hemingxuan'),true);a.privateDailyIntimacyPreference=true;
   e.state.members=[a];e.state.currentScene='nightmarket';N2.select(GameUI,a.id);GameUI.closeModal?.();GameUI.renderAll();return A5PlayRounds.start('park');});
  assert.equal(started.ok,true,started.msg);
  await page.evaluate(()=>GameUI.renderAll());await page.locator('.n2-board-buttons [data-n2-here]').click();
  const button=page.locator('#a5VenueRound');assert.equal(await button.innerText(),'继续未结束的回合');await button.click();
  assert.equal(await page.locator('#modalSheet').isVisible(),false);assert.equal(await page.locator('.a5-now').isVisible(),true);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT});
  assert.equal(await page.evaluate(()=>A5PlayRounds.openRound().kind),'park');
  await page.locator('[data-a5-round=cancel],[data-a5-round=leave]').first().click();assert.equal(await page.evaluate(()=>A5PlayRounds.openRound()),null);
  assert.deepEqual(errors,[]);console.log('PASS an unfinished round is reachable and can be ended');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
