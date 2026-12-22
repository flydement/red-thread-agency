'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const generate = require('./fixtures/r4-saves.cjs');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    args: ['--no-sandbox']
  });
  try {
    const errors = [];
    for (const [width, height] of [[390, 844], [1280, 900]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.on('pageerror', e => errors.push(e.message));
      await page.route('https://fonts.googleapis.com/**', r => r.abort());
      await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8768/', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.GameUI?.world && window.R4Domains);

      const mixedRaw = await page.evaluate(generate, 'mixed');
      const beforeReload = await page.evaluate(mixedRaw => {
        const e = GameEngine, d = R4Domains;
        e.importSaveJSON(mixedRaw);

        // 1. All 6 domain facades + legacy compat
        const hasAllDomains = ['agency', 'personal', 'family', 'district', 'render', 'ui'].every(k => d[k] && typeof d[k] === 'object');
        const legacyCompat = d.ui.hasLegacyCompat();
        const agencyOk = d.agency.getMembers(e).length === 2 && d.agency.healthReport(e).length === 0;
        const personalOk = d.personal.anonymousCount(e, 'sampleA', { viewerId: 'sampleA', isMatchmaker: false }) === 3;
        const familyOk = Array.isArray(d.family.getFamilies(e));
        const districtOk = Array.isArray(d.district.listDistricts(e));
        const renderOk = typeof d.render.invalidatePortraitCache === 'function';

        // 2. Repeated mountScope does NOT accumulate event listeners
        const btn = document.createElement('button');
        let fired = 0;
        for (let i = 0; i < 20; i++) {
          d.ui.mountScope('test_panel', on => {
            on(btn, 'click', () => { fired++; });
          });
        }
        const countBeforeDispose = d.ui.scopeListenerCount('test_panel');
        btn.click();
        const firedCount = fired;
        d.ui.disposeScope('test_panel');
        btn.click();
        const countAfterDispose = d.ui.scopeListenerCount('test_panel');

        // 3. Persist per-slot filters across reload
        d.ui.saveFilters('practice', { query: '林', district: '老街片区', page: 2 });
        d.ui.saveFilters('normal', { query: '王', district: '河畔片区', page: 1 });

        return {
          hasAllDomains, legacyCompat, agencyOk, personalOk, familyOk, districtOk, renderOk,
          noAccumulation: countBeforeDispose === 1 && firedCount === 1 && countAfterDispose === 0 && fired === 1
        };
      }, mixedRaw);

      assert.equal(beforeReload.hasAllDomains, true);
      assert.equal(beforeReload.legacyCompat, true);
      assert.equal(beforeReload.agencyOk, true);
      assert.equal(beforeReload.personalOk, true);
      assert.equal(beforeReload.familyOk, true);
      assert.equal(beforeReload.districtOk, true);
      assert.equal(beforeReload.renderOk, true);
      assert.equal(beforeReload.noAccumulation, true);

      // Verify filters survive reload and stay isolated per slot
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.GameUI?.world && window.R4Domains);
      const afterReload = await page.evaluate(() => ({
        practice: R4Domains.ui.loadFilters('practice'),
        normal: R4Domains.ui.loadFilters('normal')
      }));
      assert.deepEqual(afterReload.practice, { query: '林', district: '老街片区', page: 2 });
      assert.deepEqual(afterReload.normal, { query: '王', district: '河畔片区', page: 1 });

      await page.evaluate(() => {
        R4Domains.ui.clearFilters('practice');
        R4Domains.ui.clearFilters('normal');
      });
      await page.close();
    }

    assert.deepEqual(errors, []);
    console.log('PASS R4.9 domain facades, legacy compat, zero listener accumulation, filter persistence, mobile/desktop viewports');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
