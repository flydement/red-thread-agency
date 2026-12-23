'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.GameUI?.world);
  await page.evaluate(()=>{
   const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,false);
   const get=id=>e.instantiateCharacter(GAME_CONFIG.HANDCRAFTED_CHARACTERS.find(x=>x.id===id),true);
   const a=get('c_hemingxuan'),b=get('c_mengshuyi');e.state.members=[];e.state.marriages=[];
   e.state.dating=[{id:'d1',male:a,female:b,affection:62,compatibility:70,dates:0}];M3Desk.open('moments');
  });
  await page.locator('#m3249Enable').click();
  await page.locator('[data-m3249-act=dance]').click();
  assert.match(await page.locator('.m3249-result').innerText(),/感情度 \+2（当前 64）/);
  assert(await page.locator('[data-m3249-act=dance]').isDisabled());
  assert(await page.locator('[data-m3249-act=night]').isDisabled());
  await page.locator('[data-m3249-story=meng][data-choice="0"]').click();
  assert.match(await page.locator('.m3249-result').innerText(),/何明轩的手背/);
  assert.equal(await page.locator('[data-m3249-act]:not([disabled]),[data-m3249-story]:not([disabled])').count(),0);
  assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const out=await page.evaluate(()=>{
   const e=GameEngine,M=M3AdultMoments,d=e.state.dating[0],o={},go=(k='action',x='kiss',c=0)=>M.perform(e,'dating:d1',k,x,c);
   o.cap=go().ok;e.state.day++;
   o.repeat=go('story','meng').ok;
   d.male.privateDailyIntimacyPreference=false;o.unwilling=go().ok;delete d.male.privateDailyIntimacyPreference;
   d.female.age=17;o.minor=[go().ok,M.pairs(e).length];d.female.age=38;
   d.male.countyHouseholdPressure=true;o.pressure=go().ok;d.male.countyHouseholdPressure=false;
   CountyChronicle.setAdults(e,false);o.off=go().ok;CountyChronicle.setAdults(e,true);
   const before=d.affection,save=e.saveGame;e.saveGame=()=>{throw Error('disk');};
   try{o.failed=go().ok;}catch{o.failed=false;}e.saveGame=save;o.rollback=[e.state.dating[0].affection===before,e.state.m3Moments['dating:d1'].day===e.state.day];
   o.ok=go().ok;
   o.loaded=e.importSaveJSON(e.exportSaveJSON()).ok&&e.state.m3Moments['dating:d1'].count===3;
   // 每段文字都没有遗漏的占位符
   o.text=M.STORIES.every(s=>s.choices.length===2&&
     [s.text,...s.choices.map(c=>c.text)].every(t=>s.who?!/\{[ab]\}/.test(t):!/\{p\}/.test(t))&&(!s.who||GAME_CONFIG.HANDCRAFTED_CHARACTERS.some(p=>p.id===s.who&&p.age>=18)));
   return o;
  });
  assert.deepEqual(out,{cap:false,repeat:false,unwilling:false,minor:[false,0],pressure:false,off:false,failed:false,rollback:[true,false],ok:true,loaded:true,text:true});
  assert.deepEqual(errors,[]);console.log('PASS m3249 adult moments');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
