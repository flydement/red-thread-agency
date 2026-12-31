const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 const page=await b.newPage({viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try {
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.PortraitEngine?.ready);
  const report=await page.evaluate(()=>{
    const e=window.GameEngine,p=window.PortraitEngine,cfg=window.GAME_CONFIG;
    // A5 (a3204a3) saves under its own key; use the engine's current slot instead of the old v1 key.
    const key=e.currentSaveKey();
    if(!localStorage.getItem(key))e.saveGame();
    const state=()=>JSON.parse(localStorage.getItem(key));
    const prior=state();
    e.state.money=45678;
    const fake=e.exportSaveJSON();
    const malformed=JSON.parse(fake);malformed.marriages={};
    e.saveGame();
    const saved=localStorage.getItem(key);
    const rejected=e.importSaveJSON(JSON.stringify(malformed));
    const retained=!rejected.ok&&e.state.money===45678&&localStorage.getItem(key)===saved;
    const intl=e.instantiateCharacter(cfg.HANDCRAFTED_CHARACTERS.find(c=>c.id==='hc_intl_emily'),true);
    const orig=intl.look.templateId;
    intl.job='国际诊所医师';
    e.syncCharacterPortrait(intl,{preferOccupation:true});
    const keptIdentity=intl.look.templateId===orig;
    // Import a legitimate old backup whose surviving random ID is well above its roster size.
    const legacy=Object.assign(prior,{money:45678});
    delete legacy.nextUid;
    legacy.members.push({...intl,id:'char_7654'});
    legacy.pairBonds['char_7900|char_7654']={};
    const restored=e.importSaveJSON(JSON.stringify(legacy));
    const spawned=e.generateRandomCharacter('intl_district',{forceRandom:true,forceInternational:true,gender:'F'});
    const idMonotonic=restored.ok&&e.state.money===45678&&Number(spawned.id.slice(5))>7900;
    return {retained,keptIdentity,idMonotonic};
  });
  // Slow down a not-yet-viewed photo while a conversation's current feedback remains on screen.
  await page.route('**/unified/africa.webp*',async route=>{await new Promise(r=>setTimeout(r,850)); await route.continue();});
  await page.evaluate(()=>{
    const e=window.GameEngine,u=window.GameUI;
    const g=window.GAME_CONFIG.HANDCRAFTED_CHARACTERS.find(x=>x.preferredTemplateId==='f_intl_black_twists');
    const ch=e.instantiateCharacter(g,true);
    u.openEncounter({type:'member_visit',char:ch,x:15,y:15});
    document.querySelector('#encounterSpeech').textContent='刚刚完成的探问结果';
    document.querySelector('[data-tea-topic="heart"]').focus();
  });
  await page.waitForFunction(()=>document.querySelector('#encounterPortrait img')?.src.startsWith('data:image/jpeg'));
  report.feedbackPreserved=await page.evaluate(()=>document.querySelector('#encounterSpeech').textContent==='刚刚完成的探问结果'&&document.activeElement?.dataset.teaTopic==='heart');
  report.matchboard=await page.locator('#pane-matchboard').innerText().then(x=>x.trim().length>50&&!x.includes('NaN'));
  report.pageErrors=errors;
  console.log(JSON.stringify(report,null,2));
  assert.deepEqual(report,{retained:true,keptIdentity:true,idMonotonic:true,feedbackPreserved:true,matchboard:true,pageErrors:[]});
 } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
