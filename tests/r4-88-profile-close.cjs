'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,760],[390,844],[844,390],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://fonts.googleapis.com/**',r=>r.abort());
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8768/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.GameEngine?.state&&window.N2&&window.GameUI);
   await page.evaluate(()=>{N2.select(GameUI,GameEngine.state.members.find(p=>N2.playable(p)).id)});
   await page.locator('#n2OwnProfileBtn').click();
   const close=page.locator('#modalSheet.n2-own-profile [data-standard-modal-close]');assert(await close.isVisible());
   const geometry=await page.locator('#modalSheet').evaluate(sheet=>{
     const area=sheet.querySelector('[data-r4-scroll-region]'),button=sheet.querySelector('[data-standard-modal-close]'),before=button.getBoundingClientRect();
     const box=sheet.getBoundingClientRect();area.scrollTop=area.scrollHeight;const after=button.getBoundingClientRect();
     return {visible:after.top>=box.top&&after.right<=box.right+1&&after.bottom<=box.bottom,stable:Math.abs(before.top-after.top)<1&&Math.abs(before.right-after.right)<1,scrolled:area.scrollTop>0,hit:after.height>=44,within:area.scrollWidth<=area.clientWidth+2};
   });
   assert.deepEqual(geometry,{visible:true,stable:true,scrolled:true,hit:true,within:true});
   const id=await page.evaluate(()=>N2.selectedId());await close.click();
   assert(await page.locator('#modalOverlay').evaluate(el=>el.classList.contains('is-hidden')));assert.equal(await page.evaluate(()=>N2.selectedId()),id);
   await page.locator('#n2OwnProfileBtn').click();assert(await close.isVisible());await page.locator('#n2CloseProfile').click();
   assert(await page.locator('#modalOverlay').evaluate(el=>el.classList.contains('is-hidden')));assert.deepEqual(errors,[]);
   await page.close();console.log('PASS profile fixed top-right close and bottom close',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
