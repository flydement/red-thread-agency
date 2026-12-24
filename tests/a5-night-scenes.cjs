'use strict';
// Animated scenes, four-chapter serials, daily dice and the album; same consent and age rules as the other moments.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 try{
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  await page.evaluate(()=>{const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const get=id=>e.instantiateCharacter(GAME_CONFIG.HANDCRAFTED_CHARACTERS.find(x=>x.id===id),true),a=get('c_hemingxuan'),b=get('c_mengshuyi');
   for(const p of [a,b])p.privateDailyIntimacyPreference=true;
   e.state.members=[];e.state.marriages=[];e.state.dating=[{id:'d1',male:a,female:b,affection:62,compatibility:70,dates:0}];M3Desk.open('moments');});
  const shot=n=>process.env.SHOT?page.screenshot({path:process.env.SHOT+n+'.png'}):null,tab=id=>page.locator('[data-a5m-part='+id+']').click();
  const fits=async()=>assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.locator('[data-m3249-act=dance]').click();assert.equal(await page.locator('.a5m-result svg.a5n-is-dance').count(),1);await fits();await shot(1);
  await tab('serial');assert.equal(await page.locator('[data-a5n-serial]').count(),3);await fits();
  await page.locator('[data-a5n-read=suite][data-choice="0"]').click();assert.match(await page.locator('.a5m-result').innerText(),/感情度 \+4/);
  assert.equal(await page.locator('[data-a5n-read]').count(),0,'one chapter a day');
  await tab('game');await page.locator('[data-a5n-dice=again]').click();assert(await page.locator('[data-a5n-dice=again]').isDisabled());await fits();await shot(2);
  await page.locator('[data-a5n-dice=do]').click();assert.match(await page.locator('.a5m-result').innerText(),/感情度 \+3/);assert.equal(await page.locator('[data-a5n-dice]').count(),0);
  await tab('album');assert(await page.locator('[data-a5n-scene]').count()>=2);await page.locator('[data-a5n-scene]').first().click();await fits();
  await page.evaluate(()=>GameEngine.state.day++);await tab('serial');await fits();await page.waitForTimeout(300);await shot(3);
  const out=await page.evaluate(()=>{
   const e=GameEngine,X=A5NightScenes,M=M3AdultMoments,id='dating:d1',o={},d=()=>e.state.dating[0],n=()=>[d().male,d().female].map(p=>Number(M3Experience.summary(e,p.id).total));
   d().female.age=17;o.minor=[X.read(e,id,'suite',0).ok,X.roll(e,id,'do').ok];d().female.age=38;
   d().male.privateDailyIntimacyPreference=false;o.unwilling=[X.read(e,id,'suite',0).ok,X.roll(e,id,'do').ok];d().male.privateDailyIntimacyPreference=true;
   CountyChronicle.setAdults(e,false);o.off=X.read(e,id,'suite',0).ok;CountyChronicle.setAdults(e,true);
   const save=e.saveGame,was=JSON.stringify([e.state.m3Moments,d().affection]);e.saveGame=()=>{throw Error('disk');};try{X.read(e,id,'suite',1);}catch{}e.saveGame=save;o.rollback=was===JSON.stringify([e.state.m3Moments,d().affection]);
   const c0=n();X.read(e,id,'suite',1);e.state.day++;X.read(e,id,'suite',1);const c1=n();e.state.day++;const end=X.read(e,id,'suite',1),c2=n();
   o.count=[c1.join()===c0.join(),c2.map((v,i)=>v-c1[i]).join(),/请勿打扰/.test(end.text)];
   o.loaded=e.importSaveJSON(e.exportSaveJSON()).ok&&X.serialView(e,M.pairs(e)[0],'suite').over;
   const texts=X.SERIALS.flatMap(s=>[...s.ends,...s.chapters.flatMap(c=>[c.text,...c.choices.map(q=>q.text)])]);
   o.shape=[X.SERIALS.every(s=>s.chapters.length===4&&s.ends.length===3&&s.chapters.every(c=>c.scene in X.SCENES)),texts.every(t=>!/\{[^ab]\}/.test(t)),M.ACTIONS.every(a=>X.sceneFor(a.id) in X.SCENES),X.DICE.place.every(p=>p[2] in X.SCENES)];
   return o;
  });
  assert.deepEqual(out,{minor:[false,false],unwilling:[false,false],off:false,rollback:true,count:[true,'1,1',true],loaded:true,shape:[true,true,true,true]});
  await page.emulateMedia({reducedMotion:'reduce'});await tab('album');
  assert.equal(await page.locator('.a5n-flicker,.a5n-twinkle').first().evaluate(x=>getComputedStyle(x).animationName),'none');
  assert.deepEqual(errors,[]);console.log('PASS night scenes, serials, dice and album');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
