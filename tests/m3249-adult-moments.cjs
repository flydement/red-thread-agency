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
  const tab=id=>page.locator('[data-a5m-part='+id+']').click();
  await page.locator('#m3249Enable').click();
  await page.locator('[data-m3249-act=dance]').click();
  assert.match(await page.locator('.a5m-result').innerText(),/感情度 \+2（当前 64）/);
  assert(await page.locator('[data-m3249-act=dance]').isDisabled());
  await tab('night');assert(await page.locator('[data-m3249-act=night]').isDisabled());await tab('story');
  await page.locator('[data-m3249-story=meng][data-choice="0"]').click();
  assert.match(await page.locator('.a5m-result').innerText(),/何明轩的手背/);
  await tab('flirt');await page.locator('[data-m3249-act=wine]').click();
  for(const id of ['flirt','night','story']){await tab(id);assert.equal(await page.locator('[data-m3249-act]:not([disabled]),[data-m3249-story]:not([disabled])').count(),0);}
  assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const out=await page.evaluate(()=>{
   const e=GameEngine,M=M3AdultMoments,d=e.state.dating[0],o={};let d2;const go=(k='action',x='kiss',c=0)=>M.perform(e,'dating:d1',k,x,c);
   o.cap=go().ok;e.state.day++;
   o.repeat=go('story','meng').ok;
   d.male.privateDailyIntimacyPreference=false;o.unwilling=go().ok;delete d.male.privateDailyIntimacyPreference;
   d.female.age=17;o.minor=[go().ok,M.pairs(e).length];d.female.age=38;
   const job=d.female.job;d.female.age=18;d.female.job='县中复读青年';o.pupil=[go().ok,M.pairs(e).length];d.female.age=38;d.female.job=job;
   d.male.countyHouseholdPressure=true;o.pressure=go().ok;d.male.countyHouseholdPressure=false;
   CountyChronicle.setAdults(e,false);o.off=go().ok;CountyChronicle.setAdults(e,true);
   const before=d.affection,save=e.saveGame;e.saveGame=()=>{throw Error('disk');};
   try{o.failed=go().ok;}catch{o.failed=false;}e.saveGame=save;o.rollback=[e.state.dating[0].affection===before,e.state.m3Moments['dating:d1'].day===e.state.day];
   o.ok=go().ok;
   o.loaded=e.importSaveJSON(e.exportSaveJSON()).ok&&e.state.m3Moments['dating:d1'].count===4;
   // 小游戏：当天题目固定、逐回合存档、一天一局；重开页面不能重来
   const id='dating:d1',G=M3AdultMoments,view=()=>G.gameView(e,G.pairs(e)[0],'truth');
   const first=JSON.stringify(view().rounds),gb=e.state.dating[0].affection;
   const p1=G.play(e,id,'truth',view().rounds[0].good);e.importSaveJSON(e.exportSaveJSON());
   o.game=[p1.right,p1.over,view().answers.length===1,JSON.stringify(view().rounds)===first,G.play(e,id,'blind',0).ok];
   G.play(e,id,'truth',view().rounds[1].good);const p3=G.play(e,id,'truth',view().rounds[2].good);
   o.game.push(p3.over,p3.score,e.state.dating[0].affection-gb,G.play(e,id,'truth',0).ok);
   e.state.day++;o.nextDay=G.play(e,id,'blind',0).ok;
   o.content=[M.ACTIONS.length,M.GAMES.length,M.ACTIONS.every(a=>a.text.length>=2&&a.text.every(t=>!/\{p\}/.test(t))),M.GAMES.every(g=>g.rounds.length===6&&g.rounds.every(r=>new Set(r.options).size===3))];
   // 性爱互动：双方账本各 +1；普通互动不计；存盘失败时次数一起回滚；健康不足时不进行
   e.state.day++;d2=e.state.dating[0];d2.affection=100;const n=()=>[d2.male,d2.female].map(p=>Number(M3Experience.summary(e,p.id).total));
   for(const p of [d2.male,d2.female])p.privateDailyIntimacyPreference=true;
   const c0=n();go('action','kiss');const c1=n();const love=go('action','love');const c2=n();
   o.sex=[c1.every((x,i)=>x===c0[i]),love.ok,c2.map((x,i)=>x-c1[i]).join()];
   e.saveGame=()=>{throw Error('disk');};try{go('action','again');}catch{}e.saveGame=save;d2=e.state.dating[0];o.sexRollback=n().join()===c2.join();
   o.pregnant=[d2.male,d2.female].some(p=>p.isUnmarriedPregnant);
   // 每段文字都没有遗漏的占位符
   o.text=M.STORIES.every(s=>s.choices.length===2&&
     [s.text,...s.choices.map(c=>c.text)].every(t=>s.who?!/\{[ab]\}/.test(t):!/\{p\}/.test(t))&&(!s.who||GAME_CONFIG.HANDCRAFTED_CHARACTERS.some(p=>p.id===s.who&&p.age>=18)));
   return o;
  });
  assert.deepEqual(out,{cap:false,repeat:false,unwilling:false,minor:[false,0],pupil:[false,0],pressure:false,off:false,failed:false,rollback:[true,false],ok:true,loaded:true,game:[true,false,true,true,false,true,3,5,false],nextDay:true,content:[20,3,true,true],sex:[true,true,'1,1'],sexRollback:true,pregnant:false,text:true});
  assert.deepEqual(errors,[]);console.log('PASS m3249 adult moments');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
