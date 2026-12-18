const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:8769';
const formal = 'red_thread_agency_save_v1', legacy = 'red_thread_agency_practice_v1';
const oldCheckpoint = 'red_thread_agency_practice_checkpoint_v1';
const keys = [formal, legacy, oldCheckpoint];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox'] });
  try {
    for (const width of [320, 390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: width < 900 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      let accept = false, lastDialog = '';
      page.on('dialog', d => { lastDialog = d.message(); return accept ? d.accept() : d.dismiss(); });
      const stored = () => page.evaluate(keys => keys.map(k => localStorage.getItem(k)), keys);
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      const initial = await stored();
      await page.locator('#openDebugBtn').click();
      assert.match(await page.locator('#rtaSandboxSaveNotice').innerText(), /写入正式档/);
      assert.equal(await page.locator('#rtaPracticeCopy').count(), 0);
      assert.equal(await page.locator('#rtaPracticeResume').count(), 0);
      assert.deepEqual(await stored(), initial, 'opening does not modify or copy progress');
      await page.locator('#rtaPracticeCheckpoint').click();
      await page.locator('#sbAdd2k').click();
      let live = await stored();
      assert.equal(JSON.parse(live[0]).money, JSON.parse(initial[0]).money + 2000);
      assert.deepEqual(live.slice(1), [null, null], 'direct tools create no separate play save');
      await page.getByText('⏩ 时间快进', { exact: true }).click();
      await page.locator('#sbFast7').click();
      assert.match(lastDialog, /快进.*正式/);
      assert.deepEqual(await stored(), live, 'canceling fast forward preserves progress');
      await page.reload();
      assert.equal(await page.locator('#rtSaveMode').isVisible(), false);
      assert.equal((await stored())[0], live[0], 'refresh retains tool changes in formal slot');
      await page.locator('#openInboxBtn').click();
      await page.locator('#countyPractice').click();
      await page.locator('#rtaPracticeAdult').check();
      await page.locator('#rtaPracticeFamily').click();
      await page.locator('#outsideTestMode').selectOption('all');
      await page.locator('#outsideTestInvite').click();
      const count = await page.evaluate(() => GameEngine.state.marriages[0].outsideRelations.length);
      assert.equal(count, 1);
      live = await stored();
      assert.equal(JSON.parse(live[0]).marriages[0].outsideRelations.length, 1);
      accept = true;
      await page.locator('#rtaPracticeRestore').click();
      const restored = JSON.parse((await stored())[0]);
      assert.equal(restored.money, JSON.parse(initial[0]).money);
      assert.deepEqual(restored.marriages, JSON.parse(initial[0]).marriages);
      // Seed an old installation and prove neither slot nor its snapshot is silently overwritten.
      await page.evaluate(() => {
        if (!GameEngine.enterSandbox('copy').ok) throw Error('legacy fixture');
        GameEngine.sandboxAddCash(7654);
        GameEngine.sandboxCheckpoint();
        if (!GameEngine.exitSandbox().ok) throw Error('return to formal');
      });
      const prior = await stored();
      await page.locator('#openDebugBtn').click();
      await page.locator('#sbAdd2k').click();
      assert.deepEqual((await stored()).slice(1), prior.slice(1));
      await page.getByText('旧沙盒存档', { exact: true }).click();
      await page.locator('#rtaPracticeResume').click();
      assert.equal(await page.locator('#rtSaveMode').isVisible(), true);
      assert.match(await page.locator('#rtaSandboxSaveNotice').innerText(), /不会影响正式档/);
      const formalBeforeExit = (await stored())[0];
      await page.locator('#sbAdd2k').click();
      await page.locator('#rtaPracticeExit').click();
      assert.equal(await page.locator('#rtSaveMode').isVisible(), false);
      assert.equal((await stored())[0], formalBeforeExit);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS', width, 'direct tools, reload, snapshot, household and legacy slots');
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
