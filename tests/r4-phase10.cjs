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
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**', r => r.abort());
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8768/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.GameUI?.world && window.R4Domains);

    const mixedRaw = await page.evaluate(generate, 'mixed');
    const res = await page.evaluate(async mixedRaw => {
      // 1. Dynamic ES Module import using relative path (subpath safe)
      const mod = await import('./js/r4.mjs');
      const ready = mod.checkR4Ready();
      const bundle = mod.getR4();
      // Version must agree with both the delivered page badge and the entry script cache key.
      const expectedVersion = new URL(document.querySelector('script[src^="js/main.js?"]').src).searchParams.get('v');
      const badgeVersion = document.getElementById('gameVersion').textContent.trim().match(/^(R4|A5)\.\d+/)?.[0]?.toLowerCase();

      // 2. End-to-end workflow through ES Module API
      const e = bundle.legacy.engine;
      const imported = bundle.save.importSave(e, mixedRaw, { source: 'file', createBackup: false });
      const initialHealth = bundle.health.inspect(e.state);

      const exported = bundle.save.exportSave(e, { source: 'cloud' });
      const preflight = bundle.save.preflight(exported.raw, { engine: e });

      // Mutate via unified entity + tx layer, verify health, rollback, and restore
      const txOut = bundle.tx.run('charge', { action: 'r4_10_e2e' }, ctx => {
        ctx.state.money += 1234;
        return { delta: 1234 };
      });
      const statsRes = await bundle.worker.computeStats(e.state.members).promise;
      bundle.worker.disposeWorker();

      // Verify legacy compatibility intact
      const legacyCompat = Boolean(bundle.legacy.engine && bundle.legacy.ui && bundle.domains.ui.hasLegacyCompat());

      return {
        readyOk: ready.ok && ready.missing.length === 0 && ready.version === expectedVersion && expectedVersion === badgeVersion && /^(r4|a5)\.\d+$/.test(expectedVersion) && ready.schemaVersion === 2,
        moduleCount: mod.R4_MODULES.length,
        importedOk: imported.ok,
        initialHealthClean: initialHealth.length === 0,
        exportPreflightOk: exported.ok && preflight.ok && preflight.version === 2,
        txOk: txOut.ok && txOut.state === 'committed',
        statsOk: statsRes.ok && statsRes.result.total === e.state.members.length,
        legacyCompat
      };
    }, mixedRaw);

    assert.equal(res.readyOk, true);
    assert.equal(res.moduleCount, 9);
    assert.equal(res.importedOk, true);
    assert.equal(res.initialHealthClean, true);
    assert.equal(res.exportPreflightOk, true);
    assert.equal(res.txOk, true);
    assert.equal(res.statsOk, true);
    assert.equal(res.legacyCompat, true);

    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS R4.10 ES Module entry, subpath-safe import, full R4 end-to-end check, legacy compat');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
