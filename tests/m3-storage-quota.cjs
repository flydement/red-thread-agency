'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    const ctx = await browser.newContext();
    await ctx.route('https://fonts.googleapis.com/**', route => route.abort());
    const page = await ctx.newPage(), stale = await ctx.newPage();
    const errors = [];
    for (const p of [page,stale]) {
      p.on('pageerror', e=>errors.push(e.message));
      await p.goto(process.env.BASE_URL);
    }
    // A second writer may commit after the plain JSON fails but before compression finishes.
    const race = await page.evaluate(()=>{
      const key='test-race', write=Storage.prototype.setItem;
      localStorage.setItem(key,'old');
      try {
        Storage.prototype.setItem=function(k,v) {
          if (k !== key) return write.call(this,k,v);
          write.call(this,key,'other tab');
          throw new DOMException('full','QuotaExceededError');
        };
        M3Storage.write(key,'a'.repeat(1024*1024));
        return false;
      } catch (err) {
        return err.saveConflict === true && localStorage.getItem(key) === 'other tab';
      } finally {
        Storage.prototype.setItem=write;
        localStorage.removeItem(key);
      }
    });
    assert.equal(race,true);
    const sizes = await page.evaluate(()=>{
      const e=GameEngine, key=e.currentSaveKey();
      const normal=localStorage.getItem(key);
      const records=Array.from({length:90000},(_,i)=>({id:i,name:'街坊🍵'+i,detail:'临江县 / 红线事务所 / 会员记录 '+i}));
      const imported=e.importSaveJSON(JSON.stringify({...e.savePayload(),historyForTest:records}));
      if(!imported.ok)throw Error(imported.msg);
      const raw=e.saveBaseline.get(key);
      return {ordinary:JSON.parse(normal).day, chars:raw.length,bytes:new Blob([raw]).size,
        stored:M3Storage.packedSize(key),matches:raw===M3Storage.read(key)};
    });
    console.log(sizes);
    assert.ok(sizes.ordinary && sizes.chars>5242880 && sizes.stored>0 && sizes.stored<sizes.chars && sizes.matches);
    assert.equal(await stale.evaluate(()=>GameEngine.saveGame()),false);
    await stale.locator('#m349SaveWarning').waitFor();
    await page.reload();
    const roundTrip = await page.evaluate(()=>{
      const e=GameEngine, key=e.currentSaveKey(), before=localStorage.getItem(key);
      const tail=JSON.parse(e.exportSaveJSON()).historyForTest.at(-1);
      const copied=e.enterSandbox('copy');
      if(!copied.ok) throw Error(copied.msg);
      const saved=e.sandboxCheckpoint();
      e.state.historyForTest[0].name='临时';
      const restored=e.sandboxCheckpoint(true);
      const first=e.state.historyForTest[0].name;
      const exit=e.exitSandbox();
      return {tail,first,saved:saved.ok,restored:restored.ok,exit:exit.ok,unchanged:before===localStorage.getItem(key)};
    });
    assert.deepEqual(roundTrip,{tail:{id:89999,name:'街坊🍵89999',detail:'临江县 / 红线事务所 / 会员记录 89999'},
      first:'街坊🍵0',saved:true,restored:true,exit:true,unchanged:true});
    await page.evaluate(()=>M3Desk.open('saves'));
    assert.match(await page.locator('#m3Board').innerText(),/本机已压缩/);
    const key=await page.evaluate(()=>GameEngine.currentSaveKey());
    await page.goto(new URL('?recovery=1',process.env.BASE_URL).href);
    assert.match(await page.locator('#m349-'+key).innerText(),/尝试打开此档/);
    const length=await page.evaluate(key=>{
      const bad=localStorage.getItem(key).slice(0,-12);
      localStorage.setItem(key,bad);
      return bad.length;
    },key);
    await page.goto(process.env.BASE_URL);
    await page.locator('#m349Recovery').waitFor();
    assert.equal(await page.evaluate(key=>localStorage.getItem(key).length,key),length);
    assert.deepEqual(errors,[]);
    console.log('PASS real quota fallback, JSON export, reload, conflict, sandbox, checkpoints and damaged data');
  } finally { await browser.close(); }
})();
