'use strict';
// Every scene's host offers "watch" and "perform"; watchers may pick a willing adult and meet them afterwards.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 try{
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  const missing=await page.evaluate(()=>{const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const get=id=>e.instantiateCharacter(GAME_CONFIG.HANDCRAFTED_CHARACTERS.find(x=>x.id===id),true),a=get('c_hemingxuan'),b=get('c_mengshuyi'),kid=get('c_xuzhaolin'),no=get('c_luqinghe');
   for(const p of [a,b,kid]){p.privateDailyIntimacyPreference=true;p.marital='未婚';}kid.age=17;no.privateDailyIntimacyPreference=false;
   e.state.friends=[];e.state.marriages=[];e.state.dating=[];e.state.members=[a];N2.select(GameUI,a.id);
   const bad=[];
   for(const id of Object.keys(GAME_CONFIG.SCENES)){e.state.currentScene=id;e.state.period=1;GameUI.closeModal();GameUI.renderAll();N2Gossip.open(GameUI,N2Town.host(GAME_CONFIG.SCENES[id]).id);
    const t=[...document.querySelectorAll('#n2GossipVisit button')].map(x=>x.textContent);if(!t.some(x=>x.startsWith('只观看 · '))||!t.some(x=>x.startsWith('申请登台 · ')))bad.push(id);}
   e.state.currentScene='nightmarket';e.state.sceneCandidates={nightmarket:[b,kid,no]};GameUI.closeModal();GameUI.renderAll();N2Gossip.open(GameUI,N2Town.host(GAME_CONFIG.SCENES.nightmarket).id);
   return bad;});
  assert.deepEqual(missing,[]);
  const shot=n=>process.env.SHOT?page.screenshot({path:process.env.SHOT+n+'.png'}):null,fits=async()=>assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.locator('#a5ShowWatch').scrollIntoViewIfNeeded();await fits();await shot(1);
  await page.locator('#a5ShowPerform').click();assert.equal(await page.locator('[data-a5w-start]').count(),1);await fits();await page.locator('[data-a5w-back]').click();
  await page.locator('#a5ShowWatch').click();assert.equal(await page.locator('[data-a5w-star]').count(),1,'minors and unwilling people never perform');
  await page.locator('[data-a5w-star]').click();await page.locator('[data-a5w-watch]').scrollIntoViewIfNeeded();await fits();await shot(2);
  await page.locator('[data-a5w-watch]').click();assert.match(await page.locator('.a5m-result').innerText(),/孟书仪/);await fits();await shot(3);
  await page.locator('[data-a5w-meet]').click();assert.match(await page.locator('.a5m-result').innerText(),/心动/);
  const out=await page.evaluate(()=>{const e=GameEngine,id=N2.selectedId();return [e.state.m3Flings.map(f=>f.stranger.id),A5StreetShow.watch(e,id,'market','','c_xuzhaolin').ok,N2.balance(id,'personal')];});
  assert.deepEqual(out.slice(0,2),[['c_mengshuyi'],false]);
  await page.evaluate(()=>{const e=GameEngine;CountyChronicle.setAdults(e,false);GameUI.closeModal();N2Gossip.open(GameUI,N2Town.host(GAME_CONFIG.SCENES.nightmarket).id);});
  assert.equal(await page.locator('#a5ShowWatch').count(),0,'hidden while adult stories are off');
  assert.deepEqual(errors,[]);console.log('PASS every scene host offers a show');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
