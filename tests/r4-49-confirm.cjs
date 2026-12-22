'use strict';
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto((process.env.BASE_URL||'http://127.0.0.1:8768/')+'?save=practice',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.GameUI?.confirmDialog && window.GameEngine?.state);
    const results=await page.evaluate(async()=>{
      const ask=host=>GameUI.confirmDialog({host});
      const dialog=()=>document.getElementById('r4ConfirmDialog');
      const a=ask(), stale=dialog().querySelector('[data-r4-ok]'), b=ask();
      stale.click();
      const yes=dialog().querySelector('[data-r4-ok]');
      yes.click(); yes.click();
      const host=document.createElement('section');
      document.body.append(host);
      const c=ask(host);
      host.remove();
      await Promise.resolve();
      const d=ask();
      dialog().close();
      return Promise.race([Promise.all([a,b,c,d]),new Promise(r=>setTimeout(()=>r('pending'),1500))]);
    });
    assert.deepEqual(results,[false,true,false,false]);
    assert.equal(await page.locator('#r4ConfirmDialog').count(),0);
    console.log('PASS replacement, stale button, double click, host removal and external close');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
