'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});await p.route('https://fonts.googleapis.com/**',r=>r.abort());await p.goto(process.env.BASE_URL,{waitUntil:'domcontentloaded'});
  const out=await p.evaluate(async()=>{
   const e=GameEngine,button=()=>document.querySelector('#r4ConfirmDialog [data-r4-ok]');
   const ask=()=>GameUI.confirmDialog({title:'测试确认'});
   const a=ask();e.state.day++;button().click();
   const b=ask();const slot=e.saveSlot;e.saveSlot=slot==='normal'?'practice':'normal';button().click();e.saveSlot=slot;
   const c=ask(),old=button();GameUI.openModal('<h2>新窗口</h2>');old.click();
   const d=ask();GameUI.closeModal();
   const f=ask();button().click();
   return Promise.all([a,b,c,d,f]);
  });
  assert.deepEqual(out,[false,false,false,false,true]);console.log('PASS stale day, slot, modal replacement and close; current confirmation works');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
