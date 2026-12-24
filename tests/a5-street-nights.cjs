'use strict';
// Street affairs (8 places, 3 chapters) and street shows (every scene): entries, limits, counts, money and consent.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 try{
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/');await page.waitForFunction(()=>window.GameUI?.world);
  await page.evaluate(()=>{const e=GameEngine;e.enterSandbox('fresh');CountyChronicle.setAdults(e,true);
   const get=id=>e.instantiateCharacter(GAME_CONFIG.HANDCRAFTED_CHARACTERS.find(x=>x.id===id),true),a=get('c_hemingxuan'),b=get('c_mengshuyi');
   for(const p of [a,b]){p.privateDailyIntimacyPreference=true;p.marital='未婚';}
   e.state.friends=[];e.state.members=[a];e.state.marriages=[];e.state.dating=[];e.state.sceneCandidates={nightclub:[b]};e.state.currentScene='nightclub';
   N2.select(GameUI,a.id);GameUI.closeModal?.();GameUI.renderAll();});
  const shot=n=>process.env.SHOT?page.screenshot({path:process.env.SHOT+n+'.png'}):null;
  const fits=async()=>assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.locator('[data-a5-affair]').click();assert.equal(await page.locator('[data-a5s-place=nightclub]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-a5s-meet]').count(),1);await fits();
  await page.locator('[data-a5s-meet]').click();await page.locator('[data-a5s-go="0"]').click();assert.match(await page.locator('.a5m-result').innerText(),/心动 \+12/);
  assert.equal(await page.locator('.a5m-result svg.a5n-is-club').count(),1);assert.equal(await page.locator('[data-a5s-go]').count(),0,'one chapter per place and day');await fits();await shot(1);
  await page.locator('[data-a5s-place=market]').click();assert.equal(await page.locator('[data-a5s-go]').count(),2);await shot(2);
  await page.locator('[data-m3251-mode=show]').click();await fits();await shot(3);await page.locator('[data-a5w-view=perform]').click();
  await page.locator('[data-a5w-start]').click();for(let i=0;i<3;i++)await page.locator('[data-a5w-play="0"]').click();assert.match(await page.locator('.a5m-result').innerText(),/演对 \d \/ 3 · 打赏/);await fits();
  assert.equal(await page.locator('#a5Show svg.a5n-is-club').count(),1,'the finished show paints its scene once');
  await page.evaluate(()=>{GameUI.closeModal();GameUI.renderAll();});await page.locator('[data-a5-show]').scrollIntoViewIfNeeded();await shot(4);await page.locator('[data-a5-show]').click();assert.equal(await page.locator('#a5Show').count(),1);
  const out=await page.evaluate(()=>{
   const e=GameEngine,A=A5StreetAffairs,W=A5StreetShow,X=A5NightScenes,a=e.state.members[0],id=a.id,o={},f=()=>e.state.m3Flings[0],b=()=>f().stranger,key='fling:'+b().id;
   const n=()=>[id,b().id].map(x=>Number(M3Experience.summary(e,x).total)),go=(p,c=0)=>A.go(e,id,p,key,c).ok;
   b().age=17;o.minor=go('market');b().age=38;b().privateDailyIntimacyPreference=false;o.unwilling=go('market');b().privateDailyIntimacyPreference=true;
   CountyChronicle.setAdults(e,false);o.off=[go('market'),W.watch(e,id,'market').ok];CountyChronicle.setAdults(e,true);
   e.state.day++;f().spark=10;o.low=go('nightclub');f().spark=60;const c0=n();o.two=go('nightclub');const c1=n();e.state.day++;
   const save=e.saveGame,was=JSON.stringify([e.state.m3Affairs,f().spark,n()]);e.saveGame=()=>{throw Error('disk');};try{go('nightclub',1);}catch{}e.saveGame=save;o.rollback=was===JSON.stringify([e.state.m3Affairs,f().spark,n()]);
   o.three=go('nightclub',1);const c2=n();o.count=[c1.join()===c0.join(),c2.map((v,i)=>v-c1[i]).join(),f().nights,e.state.m3Affairs[id].done.nightclub];
   e.state.day++;const cash=()=>N2.balance(id,'personal'),m0=cash();
   o.start=W.start(e,id,'market',key).ok;o.busy=W.watch(e,id,'park').ok;const s0=f().spark=40;let r;for(const q of W.beats(e,id,'market'))r=W.play(e,id,q.good);
   o.perfect=[r.score,cash()-m0,f().spark-s0];o.again=W.start(e,id,'market').ok;o.watch=W.watch(e,id,'park',key).ok;o.ticket=cash()-m0;W.watch(e,id,'ktv');o.cap=W.watch(e,id,'shop').ok;
   o.loaded=e.importSaveJSON(e.exportSaveJSON()).ok&&e.state.m3Affairs[id].done.nightclub===1&&e.state.a5Shows[id].best.market===3;
   const at=A.PLACES.flatMap(p=>p.chapters.flatMap(c=>[c.text,...c.choices.map(q=>q.text)])),st=W.SHOWS.flatMap(s=>[s.open,s.best,s.solo]);
   o.shape=[Object.keys(GAME_CONFIG.SCENES).every(W.has),new Set(W.SHOWS.map(s=>s.id)).size===W.SHOWS.length,A.PLACES.every(p=>p.chapters.length===3&&p.scene in X.SCENES&&p.id in GAME_CONFIG.SCENES),W.SHOWS.every(s=>s.scene in X.SCENES&&!/\{b\}/.test(s.open+s.solo)),[...at,...st].every(t=>!/\{[^ab]\}/.test(t))];
   return o;
  });
  assert.deepEqual(out,{minor:false,unwilling:false,off:[false,false],low:false,two:true,rollback:true,three:true,count:[true,'1,1',1,1],start:true,busy:false,perfect:[3,120,3],again:false,watch:true,ticket:90,cap:false,loaded:true,shape:[true,true,true,true,true]});
  const hint=await page.evaluate(()=>{const e=GameEngine,id=e.state.members[0].id;e.state.day++;A5StreetShow.start(e,id,'station');const q=A5StreetShow.beats(e,id,'station')[0];return A5StreetShow.play(e,id,(q.good+1)%3).text;});
  assert.match(hint,/反应平平。刚才的提示是「.+」，适合「.+」。/);
  assert.deepEqual(errors,[]);console.log('PASS street affairs and street shows');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
