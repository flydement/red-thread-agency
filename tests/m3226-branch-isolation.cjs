'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const m3=process.env.BASE_URL||'http://127.0.0.1:8768/',cross=process.env.R4_URL,legacyUrl=process.env.LEGACY_URL;
  for(const [width,height] of [[390,844],[1280,900]]){
   const ctx=await browser.newContext({viewport:{width,height}});await ctx.route('https://fonts.googleapis.com/**',r=>r.abort());await ctx.route('https://*.chatgpt.site/**',r=>r.abort());
   if(legacyUrl){const old=await ctx.newPage();await old.goto(legacyUrl,{waitUntil:'domcontentloaded'});await old.waitForFunction(()=>window.GameEngine?.state);await old.evaluate(()=>{const e=GameEngine;e.state.day=9;e.state.money=9234;if(!e.saveGame())throw Error('legacy save failed');});await old.close();}
   const p=await ctx.newPage();await p.goto(m3,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.GameEngine?.state&&window.GameUI);
   if(legacyUrl){assert.deepEqual(await p.evaluate(()=>[GameEngine.state.day,GameEngine.state.money,GameEngine.currentSaveKey()]),[9,9234,'red_thread_agency_m3_save_v1']);}
   const seed=await p.evaluate(()=>{
    const e=GameEngine,raw=JSON.parse(e.exportSaveJSON());
    const formal='red_thread_agency_m3_save_v1',practice='red_thread_agency_m3_practice_v1',rFormal='red_thread_agency_r4_save_v1',rPractice='red_thread_agency_r4_practice_v1';
    const legacy={...raw,day:11,money:12345,saveMode:'normal'};delete legacy.saveSchemaVersion;
    localStorage.setItem(formal,JSON.stringify(legacy));localStorage.setItem(rFormal,JSON.stringify({...raw,day:22,money:23456,saveMode:'normal'}));
    localStorage.setItem(practice,JSON.stringify({...raw,day:33,money:34567,saveMode:'practice'}));
    localStorage.setItem(rPractice,JSON.stringify({...raw,day:44,money:45678,saveMode:'practice'}));
    localStorage.setItem('r4.practice.partitions','on');sessionStorage.setItem('red_thread_agency_r4_active_slot','practice');
    return {formal,practice,rFormal,rPractice,r4:[localStorage.getItem(rFormal),localStorage.getItem(rPractice)]};
   });
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.GameEngine?.state);
   const result=await p.evaluate(({formal,practice,rFormal,rPractice,r4})=>{
    const e=GameEngine,assert=(v,m)=>{if(!v)throw Error(m)};
    assert(e.currentSaveKey()===formal&&e.state.day===11&&e.state.money===12345,'legacy M3 formal');
    assert(R4Idb.DB_NAME==='red-thread-m3-store'&&!R4PracticeStore.enabled(),'DB and practice flag isolation');
    e.state.money+=1;assert(e.saveGame(),'save');
    assert(localStorage.getItem(rFormal)===r4[0]&&localStorage.getItem(rPractice)===r4[1],'R4 untouched by M3 save');
    assert(e.enterSandbox('resume').ok&&e.currentSaveKey()===practice&&e.state.day===33,'M3 practice');
    e.state.money+=1;assert(e.saveGame()&&e.sandboxCheckpoint(false).ok,'save practice checkpoint');
    assert(localStorage.getItem('red_thread_agency_m3_practice_checkpoint_v1')!==null&&localStorage.getItem('red_thread_agency_r4_practice_checkpoint_v1')===null,'checkpoint independent');
    assert(e.exitSandbox().ok&&e.state.money===12346,'M3 formal unaffected');
    const info=e.inspectR4FormalSave();assert(info.ok&&info.day===22,'explicit read-only R4 source');
    assert(e.copyR4FormalSave({expectedSource:info.source}).ok&&e.state.day===22,'explicit one-time copy');
    e.state.money+=10;assert(e.saveGame(),'save copied M3');
    assert(localStorage.getItem(rFormal)===r4[0]&&localStorage.getItem(rPractice)===r4[1],'copy and subsequent writes did not alter R4');
    return {m3:localStorage.getItem(formal),r4:localStorage.getItem(rFormal)};
   },seed);
   assert.notEqual(result.m3,result.r4);
   if(cross){
    await p.evaluate(()=>{if(localStorage.getItem('r4.practice.partitions')!=='on')throw Error('M3 touched R4 partition preference');localStorage.removeItem('r4.practice.partitions');});
    const r=await ctx.newPage();await r.goto(cross,{waitUntil:'domcontentloaded'});await r.waitForFunction(()=>window.GameEngine?.state&&window.GameUI);
    await r.evaluate(({formal,rFormal,m3})=>{
     const e=GameEngine;if(e.isSandbox()||e.currentSaveKey()!==rFormal||e.state.day!==22)throw Error('R4 own save');
     e.state.money+=33;if(!e.saveGame()||localStorage.getItem(formal)!==m3)throw Error('R4 write altered M3');
    },{...seed,m3:result.m3});await r.close();
   }
   await p.evaluate(({formal,practice})=>{localStorage.removeItem(formal);localStorage.removeItem(practice);},seed);
   await p.reload({waitUntil:'domcontentloaded'});await p.locator('#m349Recovery').waitFor({state:'visible'});
   assert.match(await p.locator('#m349Recovery').innerText(),/此前共用/);
   assert(await p.evaluate(({formal,practice,rFormal})=>localStorage.getItem(formal)===null&&localStorage.getItem(practice)===null&&localStorage.getItem(rFormal)!==null,seed));
   await p.getByText('另开空白 M3 正式档（保留原档）',{exact:true}).click();await p.waitForFunction(()=>window.GameEngine?.state);
   assert.equal(await p.evaluate(()=>GameEngine.currentSaveKey()),seed.formal);
   await ctx.close();console.log('PASS M3.226 branch isolation',width,height,cross?'same-origin two live branches':'M3 recovery guard and R4 bytes unchanged');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
