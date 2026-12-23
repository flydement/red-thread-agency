'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const out=await p.evaluate(()=>{
    const e=GameEngine;e.selectSaveSlot('normal');e.saveGame();
    const key='red_thread_agency_r4_save_v1',base=e.savePayload(),raw=JSON.stringify({...base,saveMode:'normal'}),dest=e.currentSaveKey();
    localStorage.setItem(key,raw);const info=e.inspectR4FormalSave(),before=localStorage.getItem(dest);
    localStorage.setItem(key,raw+' ');const stale=e.copyR4FormalSave({expectedSource:info.source});
    const unchanged=localStorage.getItem(dest)===before;
    localStorage.setItem(key,'broken');const bad=e.inspectR4FormalSave();
    localStorage.setItem(key,raw);const copied=e.copyR4FormalSave({expectedSource:raw});
    return {read:info.ok,stale:stale.ok,unchanged,bad:bad.ok,copied:copied.ok,source:localStorage.getItem(key)===raw};
  });
  assert.deepEqual(out,{read:true,stale:false,unchanged:true,bad:false,copied:true,source:true});
  await p.goto(process.env.BASE_URL+'?recovery=1',{waitUntil:'domcontentloaded'});
  assert.match(await p.locator('#m349-red_thread_agency_r4_save_v1').innerText(),/R4 \/ 此前共用正式档（只读）/);
  assert.equal(await p.locator('#m349-red_thread_agency_r4_save_v1').getByText('尝试打开此档').count(),0);
  console.log('PASS R4 read-only recovery, validated copy and stale source protection');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
