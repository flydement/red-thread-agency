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
    await page.waitForFunction(() => window.GameUI?.world && window.R4Worker && window.R4Save);

    const mixedRaw = await page.evaluate(generate, 'mixed');
    const res = await page.evaluate(async mixedRaw => {
      const e = GameEngine, w = R4Worker;
      e.importSaveJSON(mixedRaw);
      const snapshot = () => JSON.stringify([e.state, localStorage, sessionStorage]);
      const before = snapshot();

      const members = Array.from({ length: 600 }, (_, i) => ({
        id: 'w_' + i,
        gender: i % 2 ? 'F' : 'M',
        age: 20 + (i % 30),
        district: i % 3 === 0 ? '老街片区' : (i % 3 === 1 ? '河畔片区' : '新城片区')
      }));
      const males = members.filter(m => m.gender === 'M').slice(0, 120);
      const females = members.filter(m => m.gender === 'F').slice(0, 120);

      // 1. Worker path
      w.setForceFallback(false);
      const statsW = await w.computeStats(members).promise;
      const pairsW = await w.scorePairs(males, females, { limit: 15 }).promise;
      const exportW = await w.exportJson({ money: e.state.money, members: members.slice(0, 20) }).promise;

      // 2. Chunked main-thread fallback path (no Worker)
      w.setForceFallback(true);
      const statsF = await w.computeStats(members).promise;
      const pairsF = await w.scorePairs(males, females, { limit: 15 }).promise;
      const exportF = await w.exportJson({ money: e.state.money, members: members.slice(0, 20) }).promise;
      w.setForceFallback(false);

      // 3. Stale result discarded when newer version submitted on same channel
      const jobOld = w.scorePairs(males, females, { limit: 5, channel: 'match' });
      const jobNew = w.scorePairs(males.slice(0, 10), females.slice(0, 10), { limit: 5, channel: 'match' });
      const [resOld, resNew] = await Promise.all([jobOld.promise, jobNew.promise]);

      // 4. Explicit cancellation does not alter state
      const jobCancel = w.scorePairs(males, females, { limit: 5, channel: 'cancel_test' });
      const didCancel = w.cancelJob(jobCancel.jobId);
      const resCancel = await jobCancel.promise;

      const after = snapshot();
      w.disposeWorker();

      return {
        stateUnchanged: before === after,
        workerUsed: statsW.ok && statsW.workerUsed === true && pairsW.workerUsed === true && exportW.workerUsed === true,
        fallbackUsed: statsF.ok && statsF.workerUsed === false && pairsF.workerUsed === false && exportF.workerUsed === false,
        statsMatch: JSON.stringify(statsW.result) === JSON.stringify(statsF.result) && statsW.result.total === 600,
        pairsMatch: JSON.stringify(pairsW.result) === JSON.stringify(pairsF.result) && pairsW.result.length === 15,
        exportMatch: exportW.result.raw === exportF.result.raw,
        staleDiscarded: !resOld.ok && resOld.cancelled === true && resNew.ok === true,
        explicitCancelOk: didCancel && !resCancel.ok && resCancel.cancelled === true
      };
    }, mixedRaw);

    assert.equal(res.stateUnchanged, true);
    assert.equal(res.workerUsed, true);
    assert.equal(res.fallbackUsed, true);
    assert.equal(res.statsMatch, true);
    assert.equal(res.pairsMatch, true);
    assert.equal(res.exportMatch, true);
    assert.equal(res.staleDiscarded, true);
    assert.equal(res.explicitCancelOk, true);

    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS R4.8 Web Worker & chunked fallback parity, versioned stale discard, cancellation, read-only');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
