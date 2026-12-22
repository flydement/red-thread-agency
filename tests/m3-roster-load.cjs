'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', error=>errors.push(error.message));
    await page.route('https://fonts.googleapis.com/**', route=>route.abort());
    await page.goto(process.env.BASE_URL);
    await page.evaluate(()=>GameUI.setTab('dossiers'));
    for (const n of [100,500,1000,3000,5000]) {
      const result = await page.evaluate(n=>{
        const e = GameEngine, s = e.state, template = s.members[0];
        s.members = Array.from({length:n},(_,i)=>({
          ...template, id:'bench'+i, name:'会员'+i, starred:false, job:i===n-1?'验收教师':'店员'
        }));
        const bytes = new Blob([JSON.stringify(e.savePayload())]).size;
        const start = performance.now();
        GameUI.renderDossiers();
        return {n,bytes,ms:Math.round(performance.now()-start),rows:document.querySelectorAll('[data-dossier-card]').length};
      },n);
      console.log(result);
      assert.equal(result.rows,20);
    }
    await page.locator('[data-dossier-page="1"]').first().click();
    assert.equal(await page.locator('[data-dossier-card]').first().getAttribute('data-dossier-card'),'bench20');
    await page.fill('#dossierMemberSearch','验收教师');
    assert.equal(await page.locator('[data-dossier-card]').getAttribute('data-dossier-card'),'bench4999');
    await page.evaluate(()=>GameUI.jumpToMember('bench2500'));
    assert.equal(await page.locator('[data-dossier-card="bench2500"]').count(),1);
    const backup = await page.evaluate(async ()=>{
      if (!await M3Backups.checkpoint(GameEngine,'手动')) return false;
      const item = (await M3Backups.list('normal')).find(x=>x.reason==='手动');
      return JSON.parse(item.data).members.length;
    });
    assert.equal(backup,5000);
    assert.equal(await page.evaluate(()=>GameEngine.saveGame()),true);
    await page.reload({timeout:60000});
    assert.deepEqual(await page.evaluate(()=>{
      GameUI.setTab('dossiers');
      const members = GameEngine.state.members;
      return [members.length,members.at(-1).id,document.querySelectorAll('[data-dossier-card]').length];
    }),[5000,'bench4999',20]);
    assert.deepEqual(errors,[]);
    console.log('PASS 5000 members: bounded DOM, full search, jump and IndexedDB snapshot');
  } finally {await browser.close();}
})();
