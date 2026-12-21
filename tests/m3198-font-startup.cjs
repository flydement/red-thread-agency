'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const base=process.env.BASE_URL||'http://127.0.0.1:9582/';
 try{
  for(const [width,height] of [[320,760],[390,844],[1280,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   let requestStarted=false,applied=false;
   await page.route('https://fonts.googleapis.com/**',async route=>{
    requestStarted=true;
    await new Promise(resolve=>setTimeout(resolve,4500));
    applied=true;
    await route.fulfill({status:200,contentType:'text/css',body:':root { --test-delayed-font-css: loaded; }'});
   });
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:12000});
   assert.equal(requestStarted,true);
   assert.equal(applied,false);
   const state=await page.evaluate(()=>({
    world:!!GameUI.world,
    font:getComputedStyle(document.body).fontFamily,
    fallbackCss:getComputedStyle(document.documentElement).getPropertyValue('--test-delayed-font-css').trim(),
    heading:document.querySelector('header')?.innerText||document.getElementById('appFrame').innerText.slice(0,100)
   }));
   assert.equal(state.world,true);
   assert.match(state.font,/sans-serif/);
   assert.equal(state.fallbackCss,'');
   assert.match(state.heading,/红线事务所/);
   await page.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--test-delayed-font-css').trim()==='loaded');
   assert.equal(await page.locator('link[href^="https://fonts.googleapis.com/css2"]').getAttribute('media'),'all');
   await page.close();
   const failed=await browser.newPage({viewport:{width,height}});
   await failed.route('https://fonts.googleapis.com/**',route=>route.abort('failed'));
   await failed.goto(base,{waitUntil:'domcontentloaded'});
   assert.equal(await failed.evaluate(()=>!!GameUI.world),true);
   assert.match(await failed.locator('#appFrame').innerText(),/红线事务所/);
   await failed.close();console.log('PASS deferred font stylesheet and offline-font fallback',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
