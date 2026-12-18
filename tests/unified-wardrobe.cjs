const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try {
  for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
   const page=await browser.newPage({viewport});const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:8769',{waitUntil:'domcontentloaded'});
   await page.getByRole('button',{name:'现场与档案',exact:false}).click();
   await page.locator('#pane-dossiers [data-profile-id]').first().click();
   await page.locator('#portraitCloset summary').click();
   const getSrc=()=>page.locator('.profile-modal-portrait img').getAttribute('src');
   await page.waitForFunction(()=>document.querySelector('.profile-modal-portrait img')?.src.startsWith('data:image/jpeg'));
   const original=await getSrc();
   const cloth=page.locator('[data-portrait-style="outfit"]');
   await cloth.selectOption('summer');const summer=await getSrc();
   await cloth.selectOption('daily');const daily=await getSrc();
   await cloth.selectOption('formal');const formal=await getSrc();
   assert.equal(new Set([original,summer,daily,formal]).size,4);
   const style=page.locator('[data-portrait-style="style"]');
   await style.selectOption('playful');
   const playful=await getSrc();assert.notEqual(playful,formal);
   await page.locator('[data-portrait-style="accessory"]').selectOption('camellia_brooch');
   assert.notEqual(await getSrc(),playful);
   await page.locator('#btnSavePortraitStyle').click();
   assert.equal(await page.locator('#portraitClosetStatus').innerText(),'已保存');
   if(process.env.SCREENSHOTS) await page.screenshot({path:`/tmp/rt27-wardrobe-${viewport.width}.png`});
   await page.reload();
   const verified=await page.evaluate(()=>{
    const e=window.GameEngine,p=window.PortraitEngine;
    const ch=e.state.members.find(c=>c.portraitStyling?.outfit==='formal');
    const teen={gender:'F',age:16,look:{templateId:'f_glam_velvet',_v2Resolved:true}};
    return {saved:ch?.portraitStyling,teen:p.resolveLook(teen).templateId,
      visibleToTeen:p.getStylingChoices(teen).style.some(([id])=>id==='glam'),
      count:Object.keys(window.PORTRAIT_ATLAS).length};
   });
   assert.deepEqual(verified,{saved:{style:'playful',outfit:'formal',accessory:'camellia_brooch',garment:'original',hair:'none',color:'auto'},teen:'f_teen_fresh',visibleToTeen:false,count:73});
   assert.deepEqual(errors,[]);
   console.log('PASS wardrobe preview, distinct outfits and accessories, save/reload and minor-safe styles:',viewport.width);
   await page.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
