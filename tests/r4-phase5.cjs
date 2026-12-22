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
    await page.waitForFunction(() => window.GameUI?.world && window.R4Idb && window.R4Save);

    const mixedRaw = await page.evaluate(generate, 'mixed');
    const res = await page.evaluate(async mixedRaw => {
      const e = GameEngine, idb = R4Idb;
      await idb.clearForTest();
      e.importSaveJSON(mixedRaw);
      const legacySnapshot = e.exportSaveJSON();

      // 1. Copy -> verify -> switch on practice slot; normal slot stays isolated
      const mig = await idb.migrateFromLegacy('practice', legacySnapshot, { sourceKey: e.currentSaveKey() });
      const normalMeta = await idb.getMeta('normal');
      const read1 = await idb.readSlot('practice');

      // 2. Incremental write (only money changes -> only 'core' partition written)
      const updatedPayload = { ...read1.payload, money: 99887 };
      const inc = await idb.writeIncremental('practice', updatedPayload, read1.meta.rev);

      // 3. Cross-tab rev conflict (stale expectedRev = 1 rejected, rev 2 preserved)
      const conflictPayload = { ...updatedPayload, money: 111 };
      const conflict = await idb.writeIncremental('practice', conflictPayload, 1);
      const afterConflict = await idb.readSlot('practice');

      // 4. Interrupted migration recovery
      const interrupted = await idb.migrateFromLegacy('normal', legacySnapshot, { simulateInterrupt: true });
      const blockedRead = await idb.readSlot('normal');
      const recovered = await idb.recoverInterrupted('normal');
      const normalReadAfterRecover = await idb.readSlot('normal');

      // 5. Unavailable IndexedDB guard (explicit error, no silent stale fallback)
      idb.setForceUnavailable(true);
      const unavailRead = await idb.readSlot('practice');
      const unavailWrite = await idb.writeIncremental('practice', updatedPayload, afterConflict.meta.rev);
      idb.setForceUnavailable(false);

      // 6. Rollback path exports latest progress so nothing is lost
      const rollback = await idb.rollbackToLegacy('practice');
      const readAfterRollback = await idb.readSlot('practice');
      const reimported = rollback.ok ? e.importSaveJSON(rollback.latestSnapshot) : { ok: false };
      const moneyAfterRollbackImport = e.state.money;

      await idb.clearForTest();

      return {
        migOk: mig.ok && mig.rev === 1 && mig.meta.writer === 'idb' && mig.meta.status === 'active',
        normalIsolated: normalMeta.ok && normalMeta.meta === null,
        readMatches: read1.ok && read1.payload.money === JSON.parse(legacySnapshot).money &&
          read1.payload.privateCompanionThreads.length === JSON.parse(legacySnapshot).privateCompanionThreads.length,
        incrementalOnlyCore: inc.ok && inc.rev === 2 &&
          inc.writtenPartitions.length === 1 && inc.writtenPartitions[0] === 'core' &&
          inc.skippedPartitions.includes('members') && inc.skippedPartitions.includes('relations'),
        conflictDetected: !conflict.ok && conflict.code === 'conflict' &&
          afterConflict.ok && afterConflict.payload.money === 99887 && afterConflict.meta.rev === 2,
        interruptRecovered: !interrupted.ok && interrupted.code === 'migration_interrupted' &&
          !blockedRead.ok && blockedRead.code === 'migration_interrupted' &&
          recovered.ok && normalReadAfterRecover.ok && normalReadAfterRecover.meta.status === 'active',
        unavailExplicit: !unavailRead.ok && unavailRead.code === 'idb_unavailable' &&
          !unavailWrite.ok && unavailWrite.code === 'idb_unavailable',
        rollbackPreservesProgress: rollback.ok && !readAfterRollback.ok && readAfterRollback.code === 'rolled_back' &&
          reimported.ok && moneyAfterRollbackImport === 99887
      };
    }, mixedRaw);

    assert.equal(res.migOk, true);
    assert.equal(res.normalIsolated, true);
    assert.equal(res.readMatches, true);
    assert.equal(res.incrementalOnlyCore, true);
    assert.equal(res.conflictDetected, true);
    assert.equal(res.interruptRecovered, true);
    assert.equal(res.unavailExplicit, true);
    assert.equal(res.rollbackPreservesProgress, true);

    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS R4.5 IndexedDB partitioned storage, incremental write, conflict check, interrupt recovery, unavailable guard, rollback');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
