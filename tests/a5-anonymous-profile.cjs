'use strict';
// The profile button on an anonymous venue opens the person being talked to; the lead has a separate button.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 try{for(const personal of [false,true]){
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  const ids=await page.evaluate(personal=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const mk=(name,gender)=>Object.assign(e.generateRandomCharacter('park',{forceRandom:true,youngAdult:true,gender}),{name,age:28,gender,status:'single',marital:'未婚',isUnmarriedPregnant:false,orientation:'hetero',needsParentConfirm:false,anonymousPreference:true});
   const lead=mk('主角甲','M'),other=mk('对象乙','F');e.state.members=[lead,other];
   N2.select(GameUI,personal?lead.id:'');GameUI.manageSubTab='anonymous';GameUI.setTab('manage');
   return [lead.id,other.id];
  },personal);
  const selects=page.locator('[data-anonymous-person]');
  for(let i=0;i<2;i++)if(await selects.nth(i).inputValue()!==ids[i]&&await selects.nth(i).isEnabled())await selects.nth(i).selectOption(ids[i]);
  if(!personal)await page.locator('[data-anonymous-scene-person="'+ids[0]+'"]').click();
  await page.locator('#anonymousSceneTarget').selectOption(ids[1]);
  const open=page.locator('[data-anonymous-scene-action="profile"]');
  assert.equal(await open.innerText(),'查看对象乙的资料');await open.click();
  const text=await page.locator('#modalSheet').innerText();assert.match(text.slice(0,400),/对象乙/);assert.doesNotMatch(text.slice(0,120),/主角甲/);
  await page.evaluate(()=>GameUI.closeModal());
  await page.locator('[data-anonymous-scene-action="lead-profile"]').click();
  assert.match((await page.locator('#modalSheet').innerText()).slice(0,400),/主角甲/);
  assert.deepEqual(errors,[]);await page.close();
 }console.log('PASS anonymous venue profiles');}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
