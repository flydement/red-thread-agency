'use strict';
const {chromium}=require('playwright'), assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,760],[844,390],[1280,900]]){
      const page=await browser.newPage({viewport:{width,height}}), errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      await page.route('https://fonts.googleapis.com/**',r=>r.abort());
      await page.goto(process.env.BASE_URL||'http://127.0.0.1:9317',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>GameUI?.world);
      assert.match(await page.locator('#gameVersion').innerText(),/(R4|A5)\.\d+ 预览/);
      const fixture=await page.evaluate(()=>{
        const e=GameEngine, a=N2.people()[0];
        const normalKey=e.currentSaveKey();
        const practiceKey='red_thread_agency_r4_practice_v1';
        const n2='red_thread_agency_n2_save_v1', n2p='red_thread_agency_n2_practice_v1';
        const payload=JSON.parse(e.exportSaveJSON());
        payload.money=65432;
        payload.n2={...(payload.n2||{}),actorId:a.id,actorName:a.name};
        const n2Json=JSON.stringify(payload);
        localStorage.setItem(n2,n2Json);
        localStorage.setItem(n2p,JSON.stringify({...payload,saveMode:'practice',money:2222}));
        sessionStorage.setItem('red_thread_agency_n2_active_slot','practice');
        e.enterSandbox('copy');e.state.money=12345;e.exitSandbox();
        return {normalKey,practiceKey,n2,n2p,n2Json,n2Practice:localStorage.getItem(n2p),practice:localStorage.getItem(practiceKey),actor:a.id};
      });
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>GameUI?.world);
      assert.equal(await page.evaluate(()=>GameEngine.isSandbox()),false);
      assert.notEqual(await page.evaluate(()=>GameEngine.state.money),65432);
      const open=async()=>{
        if(await page.locator('#utilityMoreBtn').isVisible())await page.locator('#utilityMoreBtn').click();
        await page.locator('#openFormalSaveBtn').click();
      };
      await open();
      await page.locator('#m3CopyN2').click();
      await page.locator('#r4ConfirmDialog [data-r4-cancel]').click();
      assert.notEqual(await page.evaluate(()=>GameEngine.state.money),65432);
      await page.locator('#m3CopyN2').click();
      await page.locator('#r4ConfirmDialog [data-r4-ok]').click();
      await page.waitForFunction(()=>GameEngine.state.money===65432);
      assert.equal(await page.evaluate(()=>N2.selectedId()),fixture.actor);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>GameUI?.world);
      assert.equal(await page.evaluate(()=>GameEngine.state.money),65432);
      assert.deepEqual(await page.evaluate(f=>[localStorage.getItem(f.n2),localStorage.getItem(f.n2p),localStorage.getItem(f.practiceKey)],fixture),
        [fixture.n2Json,fixture.n2Practice,fixture.practice]);
      const invalid=await page.evaluate(f=>{
        localStorage.setItem(f.n2,'{"bad":true}');
        const result=GameEngine.copyN2FormalSave({confirmed:true});
        return [result.ok, GameEngine.state.money, JSON.parse(localStorage.getItem(f.normalKey)).money];
      },fixture);
      assert.deepEqual(invalid,[false,65432,65432]);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,height,'explicit N2 copy, cancel, invalid, reload and sandbox isolation');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
