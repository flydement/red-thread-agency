'use strict';
// A dropped script on a weak connection: retried by itself, then explained with a button; saves stay as they were.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']}),url=process.env.BASE_URL||'http://127.0.0.1:8768/';
 try{
  const open=async drop=>{
   const page=await b.newPage({viewport:{width:320,height:700}}),n={loads:0};page.setDefaultTimeout(30000);
   await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='127.0.0.1')return r.abort();if(r.request().isNavigationRequest())n.loads++;return drop(u,n)?r.abort():r.continue();});
   await page.goto(url,{waitUntil:'commit'});return {page,n};
  };
  const ready=page=>page.waitForFunction(()=>window.GameUI?.world);
  // nothing dropped: one load, no note
  const a=await open(()=>false);await ready(a.page);assert.equal(a.n.loads,1);assert.equal(await a.page.locator('#a5LoadNote').count(),0);
  // dropped once: comes back by itself
  const c=await open((u,n)=>u.pathname.endsWith('/js/ui.js')&&n.loads===1);await ready(c.page);assert.equal(c.n.loads,2);assert.equal(await c.page.locator('#a5LoadNote').count(),0);
  assert.equal(await c.page.evaluate(()=>sessionStorage.getItem('a5.load.retry')),'0');
  // still dropped: two retries, then a reason and a button that works once the network is back
  let down=true;const d=await open(u=>down&&u.pathname.endsWith('/js/ui.js')),note=d.page.locator('#a5LoadNote button');
  await note.waitFor();assert.equal(d.n.loads,3);assert.match(await d.page.locator('#a5LoadNote').innerText(),/存档不受影响/);
  assert((await note.boundingBox()).height>=44);await d.page.waitForTimeout(1500);assert.equal(d.n.loads,3,'no endless reloading');
  down=false;await note.click();await ready(d.page);assert.equal(d.n.loads,4);assert.equal(await d.page.locator('#a5LoadNote').count(),0);
  console.log('PASS a5 load retry: clean load, automatic retry, message and button');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
