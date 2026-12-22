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
    async function open() {
      const p = await browser.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**', r => r.abort());
      await p.goto(process.env.BASE_URL || 'http://127.0.0.1:8768/', { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.GameUI?.world && window.R4Save && window.R4Index);
      return p;
    }

    const page = await open();
    const mixedRaw = await page.evaluate(generate, 'mixed');

    const res = await page.evaluate(mixedRaw => {
      const e = GameEngine, save = R4Save;
      const base = JSON.parse(mixedRaw);

      // 1. Seed a baseline state in sandbox
      e.enterSandbox('fresh');
      e.state.money = 12345;
      e.saveGame();
      const snapshot = () => JSON.stringify([e.state, localStorage, sessionStorage]);

      // 2. Legacy M3.48-style save (no saveSchemaVersion, no saveMode, missing optional arrays)
      const legacy = {
        ...base,
        money: 88888
      };
      delete legacy.saveSchemaVersion;
      delete legacy.saveMode;
      delete legacy.walkIns;
      delete legacy.staff;
      delete legacy.alliances;
      delete legacy.stats;
      delete legacy.sceneCandidates;
      const legacyRaw = JSON.stringify(legacy);

      // Read-only preflight must not mutate state or storage
      const beforePreflight = snapshot();
      const legacyPreflight = save.preflight(legacyRaw, { engine: e });
      const preflightReadOnly = snapshot() === beforePreflight;

      // Idempotent migration check
      const mig1 = save.migrate(legacyRaw);
      const mig2 = save.migrate(mig1.data);
      const idempotent = mig1.ok && mig2.ok &&
        mig1.steps.join(',') === '0->1,1->2' &&
        mig2.steps.length === 0 &&
        mig1.raw === mig2.raw &&
        mig2.data.saveSchemaVersion === save.SCHEMA_VERSION;

      // Import legacy save with pre-migration backup
      const legacyImport = save.importSave(e, legacyRaw, { source: 'file', createBackup: true });
      const moneyAfterLegacy = e.state.money;
      const hasBackup = !!save.readPreMigrationBackup(e.saveSlot);

      // Restore pre-migration backup
      const restored = save.restorePreMigrationBackup(e);
      const moneyAfterRestore = e.state.money;

      // 3. Compressed M3Z1 save round-trip
      const packKey = 'red_thread_agency_r4_test_pack';
      const bigRaw = JSON.stringify({ ...base, money: 54321, saveSchemaVersion: save.SCHEMA_VERSION, padding: 'P'.repeat(6100000) });
      M3Storage.write(packKey, bigRaw);
      const packed = localStorage.getItem(packKey);
      const compressedDecoded = save.decode(packed);
      const compressedImport = save.importSave(e, packed, { source: 'compressed', createBackup: false });
      const moneyAfterCompressed = e.state.money;
      localStorage.removeItem(packKey);

      // 4. Complex family save preserves marriages, archived marriages, outside relations, children, secret family, private companions
      const complex = {
        ...base,
        saveSchemaVersion: 0,
        money: 77777,
        marriages: [
          {
            id: 'cm1',
            male: base.members[0],
            female: base.members[1],
            children: [{ id: 'child1', name: '子一', age: 2 }],
            outsideRelations: [{ id: 'out1', lead: 'male', state: 'hidden', exposed: false, person: { ...base.members[1], id: 'third1', name: '第三者' } }]
          },
          { id: 'cm_old', archived: true, male: base.members[0], female: base.members[1], children: [] }
        ],
        secretFamilyRecords: [
          { id: 'sf1', status: 'born', exposed: false, parentIds: ['sampleA', 'third1'], child: { id: 'sc1', name: '私密子' } }
        ]
      };
      const complexMig = save.migrate(complex);
      const complexImport = save.importSave(e, complexMig.raw, { source: 'cloud', createBackup: false });
      const complexPreserved = complexImport.ok &&
        e.state.marriages.length === 2 &&
        e.state.marriages[0].children.length === 1 &&
        e.state.marriages[0].outsideRelations[0].state === 'hidden' &&
        e.state.marriages[0].outsideRelations[0].exposed === false &&
        e.state.secretFamilyRecords[0].exposed === false &&
        e.state.privateCompanionThreads.length === base.privateCompanionThreads.length;

      // 5. Unknown future version read-only protection
      const futureRaw = JSON.stringify({ ...base, saveSchemaVersion: 99, money: 999999 });
      const beforeFuture = snapshot();
      const futurePreflight = save.preflight(futureRaw, { engine: e });
      const futureMig = save.migrate(futureRaw);
      const futureUnifiedImport = save.importSave(e, futureRaw, { source: 'file' });
      const futureDirectImport = e.importSaveJSON(futureRaw);
      const futureUntouched = snapshot() === beforeFuture && e.state.money === 77777;

      // 6. Export versioned JSON and verify zero migration on re-import
      const exported = save.exportSave(e, { source: 'snapshot' });
      const exportedParsed = JSON.parse(exported.raw);
      const reimport = save.importSave(e, exported.raw, { source: 'snapshot', createBackup: false });

      // 7. Invalid inputs
      const badJson = save.importSave(e, '{not json', { source: 'json' });
      const badSource = save.importSave(e, exported.raw, { source: 'bogus' });

      // 8. Slot mismatch protection (normal slot rejects practice save)
      e.selectSaveSlot('normal');
      const practiceOnly = JSON.stringify({ ...base, saveMode: 'practice', saveSchemaVersion: save.SCHEMA_VERSION });
      const mismatch = save.importSave(e, practiceOnly, { source: 'file' });
      e.selectSaveSlot('practice');

      return {
        legacyPreflightOk: legacyPreflight.ok && legacyPreflight.needsMigration && legacyPreflight.version === 0,
        preflightReadOnly,
        idempotent,
        legacyImportOk: legacyImport.ok && legacyImport.fromVersion === 0 && legacyImport.toVersion === save.SCHEMA_VERSION,
        moneyAfterLegacy,
        hasBackup,
        restoredOk: restored.ok,
        moneyAfterRestore,
        compressedOk: packed?.startsWith('M3Z1:') && compressedDecoded.format === 'compressed' && compressedImport.ok && moneyAfterCompressed === 54321,
        complexPreserved,
        futureBlocked: !futurePreflight.ok && futurePreflight.readonly && futurePreflight.code === 'future_version' &&
          !futureMig.ok && futureMig.readonly &&
          !futureUnifiedImport.ok && futureUnifiedImport.readonly &&
          !futureDirectImport.ok && futureDirectImport.readonly &&
          futureUntouched,
        exportedVersion: exportedParsed.saveSchemaVersion,
        reimportNoSteps: reimport.ok && reimport.steps.length === 0,
        badJsonRejected: !badJson.ok && badJson.code === 'decode_error',
        badSourceRejected: !badSource.ok && badSource.code === 'invalid_source',
        slotMismatchBlocked: !mismatch.ok && mismatch.code === 'slot_mismatch'
      };
    }, mixedRaw);

    assert.equal(res.legacyPreflightOk, true);
    assert.equal(res.preflightReadOnly, true);
    assert.equal(res.idempotent, true);
    assert.equal(res.legacyImportOk, true);
    assert.equal(res.moneyAfterLegacy, 88888);
    assert.equal(res.hasBackup, true);
    assert.equal(res.restoredOk, true);
    assert.equal(res.moneyAfterRestore, 12345);
    assert.equal(res.compressedOk, true);
    assert.equal(res.complexPreserved, true);
    assert.equal(res.futureBlocked, true);
    assert.equal(res.exportedVersion, 2);
    assert.equal(res.reimportNoSteps, true);
    assert.equal(res.badJsonRejected, true);
    assert.equal(res.badSourceRejected, true);
    assert.equal(res.slotMismatchBlocked, true);

    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS R4.3 unified save, idempotent migration, legacy/compressed/complex reload, pre-migration backup, future-version read-only guard');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
