'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
  try {
    const ctx=await browser.newContext();
    const open=async()=>{
      const p=await ctx.newPage();
      await p.goto((process.env.BASE_URL||'http://127.0.0.1:8768/'),{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.GameEngine?.state && window.M3Backups);
      return p;
    };
    const a=await open();
    assert.equal(await a.evaluate(()=>{GameEngine.state.money=12345;return GameEngine.saveGame();}),true);
    const b=await open();
    const prior=await b.evaluate(()=>GameEngine.saveBaseline.get(GameEngine.currentSaveKey()));
    assert.equal(JSON.parse(prior).money,12345);
    assert.equal(await a.evaluate(()=>{GameEngine.state.money=23456;return GameEngine.saveGame();}),true);
    await b.waitForSelector('#m349SaveWarning');
    assert.equal(await b.evaluate(()=>{GameEngine.state.money=11111;return GameEngine.saveGame();}),false);
    await b.waitForFunction(async()=> (await M3Backups.list('normal')).some(x=>x.reason==='冲突前'));
    const result=await b.evaluate(async prior=>{
      const rows=(await M3Backups.list('normal')).filter(x=>x.reason==='冲突前');
      const key=GameEngine.currentSaveKey();
      let blocked=false;
      try { M3Storage.write(key,'stale','wrong'); } catch(err){blocked=err.saveConflict;}
      return [rows.map(x=>x.data===prior),JSON.parse(M3Storage.read(key)).money,blocked,
        (await M3Backups.list('practice')).length];
    },prior);
    assert.deepEqual(result,[[true],23456,true,0]);
    console.log('PASS two tabs, isolated conflict checkpoint, stale plain write blocked');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
