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
    await page.waitForFunction(() => window.GameUI?.world && window.R4Tx && window.R4Save && window.R4Index);

    const mixedRaw = await page.evaluate(generate, 'mixed');
    const res = await page.evaluate(mixedRaw => {
      const e = GameEngine, tx = R4Tx;
      tx.clearCommittedKeys();
      if (!e.importSaveJSON(mixedRaw).ok) throw Error('import failed');
      e.state.money = 50000;
      e.state.marriages = [];
      e.state.friends = [];
      e.state.dating = [];
      e.saveGame();

      const transitions = [];
      const onTx = ev => transitions.push(ev.detail.state);
      window.addEventListener('r4-tx-state', onTx);

      const saveWarnings = [];
      const onSave = ev => { if (ev.detail && !ev.detail.ok) saveWarnings.push(ev.detail.reason); };
      window.addEventListener('m349-save-state', onSave);

      // 1. Order of commit vs post-commit event emission
      const timeline = [];
      const origWrite = e.writeLiveSave.bind(e);
      e.writeLiveSave = function(val) {
        timeline.push('write');
        return origWrite(val);
      };
      const charge1 = tx.runCharge({
        action: 'charge_fee',
        dedupeKey: 'fee:order-1',
        onCommit: () => timeline.push('onCommit')
      }, ctx => {
        ctx.state.money -= 1000;
        ctx.emit('r4_test_event', { ok: true });
        return { charged: 1000 };
      });
      e.writeLiveSave = origWrite;

      // 2. Duplicate committed dedupeKey (no double charge)
      const chargeDup = tx.runCharge({ action: 'charge_fee', dedupeKey: 'fee:order-1' }, ctx => {
        ctx.state.money -= 1000;
      });

      // 3. Re-entrant / double-click lock
      let nestedResult = null;
      const lockedRun = tx.runOrder({ lockKey: 'order:btn-1' }, () => {
        nestedResult = tx.runOrder({ lockKey: 'order:btn-1' }, ctx => { ctx.state.money -= 9999; });
        return { ok: true };
      });

      // 4. All 7 domain helpers run cleanly
      const domainResults = {};
      for (const [name, fn] of [
        ['order', tx.runOrder], ['charge', tx.runCharge], ['match', tx.runMatch],
        ['marriage', tx.runMarriage], ['divorce', tx.runDivorce],
        ['relation', tx.runRelation], ['birth', tx.runBirth]
      ]) {
        domainResults[name] = fn({ action: 'smoke:' + name }, () => ({ ok: true })).ok;
      }

      // 5. One-sided relation validation rollback
      const moneyBeforeBadPair = e.state.money;
      let badPairCommitted = false;
      const badPair = tx.runMatch({
        action: 'bad_pair',
        onCommit: () => { badPairCommitted = true; }
      }, ctx => {
        ctx.state.money += 5000;
        ctx.state.friends.push({ id: 'f_bad', male: { id: 'sampleA' }, female: { id: 'sampleA' } });
      });
      const badPairRolledBack = !badPair.ok && badPair.rolledBack && !badPairCommitted &&
        e.state.friends.length === 0 && e.state.money === moneyBeforeBadPair;

      // 6. Finance NaN validation rollback
      const badFinance = tx.runCharge({ action: 'bad_fin' }, ctx => {
        ctx.state.money = NaN;
      });
      const badFinanceRolledBack = !badFinance.ok && badFinance.rolledBack && e.state.money === moneyBeforeBadPair;

      // 7. Simulated QuotaExceededError / write failure -> rollback & zero business events (no fake success)
      let quotaCommitted = false;
      let quotaEventFired = false;
      const origQuotaHandler = ev => { if (ev === 'r4_quota_event') quotaEventFired = true; };
      e.onChange(origQuotaHandler);
      e.writeLiveSave = function() {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      };
      const quotaRes = tx.runMarriage({
        action: 'quota_marriage',
        events: [['r4_quota_event']],
        onCommit: () => { quotaCommitted = true; }
      }, ctx => {
        ctx.state.money += 3000;
        ctx.state.marriages.push({ id: 'm_quota', male: { id: 'sampleA' }, female: { id: 'sampleB' } });
      });
      e.writeLiveSave = origWrite;
      const idxHandler = e.listeners.indexOf(origQuotaHandler);
      if (idxHandler >= 0) e.listeners.splice(idxHandler, 1);
      const quotaRolledBack = !quotaRes.ok && quotaRes.state === 'failed' && quotaRes.rolledBack &&
        !quotaCommitted && !quotaEventFired && e.state.marriages.length === 0 && e.state.money === moneyBeforeBadPair;

      // 8. Simulated concurrent tab conflict -> rollback, no overwrite, conflict state
      const key = e.currentSaveKey();
      const otherTabRaw = JSON.stringify({ ...e.savePayload(), money: 11111 });
      localStorage.setItem(key, otherTabRaw);
      let conflictCommitted = false;
      const conflictRes = tx.runDivorce({
        action: 'conflict_divorce',
        onCommit: () => { conflictCommitted = true; }
      }, ctx => {
        ctx.state.money += 2000;
      });
      const otherTabPreserved = localStorage.getItem(key) === otherTabRaw;
      const conflictRolledBack = !conflictRes.ok && conflictRes.state === 'conflict' &&
        conflictRes.code === 'conflict' && conflictRes.rolledBack &&
        !conflictCommitted && e.state.money === moneyBeforeBadPair && otherTabPreserved;

      // 9. Mutation throwing error / returning ok:false -> rollback
      const rejectRes = tx.runRelation({ action: 'reject_rel' }, ctx => {
        ctx.state.money += 777;
        return { ok: false, msg: '拒绝操作' };
      });
      const rejectRolledBack = !rejectRes.ok && rejectRes.rolledBack && e.state.money === moneyBeforeBadPair;

      window.removeEventListener('r4-tx-state', onTx);
      window.removeEventListener('m349-save-state', onSave);

      return {
        charge1Ok: charge1.ok && e.state.money === 49000,
        commitBeforeNotify: timeline.join(',') === 'write,onCommit',
        dedupeBlocked: !chargeDup.ok && chargeDup.code === 'duplicate_committed' && e.state.money === 49000,
        doubleClickBlocked: lockedRun.ok && !nestedResult.ok && nestedResult.code === 'duplicate_in_flight' && e.state.money === 49000,
        allDomainsOk: Object.values(domainResults).every(Boolean),
        badPairRolledBack,
        badFinanceRolledBack,
        quotaRolledBack,
        conflictRolledBack,
        rejectRolledBack,
        sawPendingAndCommitted: transitions.includes('pending') && transitions.includes('committed'),
        sawStorageAndConflictWarnings: saveWarnings.includes('storage') && saveWarnings.includes('conflict')
      };
    }, mixedRaw);

    assert.equal(res.charge1Ok, true);
    assert.equal(res.commitBeforeNotify, true);
    assert.equal(res.dedupeBlocked, true);
    assert.equal(res.doubleClickBlocked, true);
    assert.equal(res.allDomainsOk, true);
    assert.equal(res.badPairRolledBack, true);
    assert.equal(res.badFinanceRolledBack, true);
    assert.equal(res.quotaRolledBack, true);
    assert.equal(res.conflictRolledBack, true);
    assert.equal(res.rejectRolledBack, true);
    assert.equal(res.sawPendingAndCommitted, true);
    assert.equal(res.sawStorageAndConflictWarnings, true);

    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS R4.4 transaction atomicity, commit-before-notify, dedupe, double-click lock, rollback on quota/conflict/invalid pair');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
