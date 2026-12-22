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
      const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      p.on('pageerror', e => errors.push(e.message));
      await p.route('https://fonts.googleapis.com/**', r => r.abort());
      await p.goto(process.env.BASE_URL || 'http://127.0.0.1:8768/', { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.GameUI?.world && window.R4Domains);
      return p;
    }

    // =========================================================================
    // Cross-Test 1: Agency <-> Personal role switch: two wallets, commissions,
    // relations, daily todos, and respective knowledge scopes.
    // =========================================================================
    {
      const page = await open();
      const raw = await page.evaluate(generate, 'mixed');
      const ct1 = await page.evaluate(raw => {
        const e = GameEngine, ui = GameUI, ent = R4Entities, idx = R4Index;
        e.importSaveJSON(raw);
        e.state.money = 60000;
        e.state.commissions = [{ id: 'comm1', title: '老街急单', daysLeft: 5, reward: 2000 }];

        // Register a new member C & establish dating (sampleA <-> sampleB) + hidden third-party
        const mk = (id, name, gender) => ({
          ...e.generateRandomCharacter('park', { gender, forceRandom: true, youngAdult: true }),
          id, name, gender, age: 28, status: 'single', district: '老街片区'
        });
        ent.upsertMember(e, mk('roleC', '沈青', 'F'));
        ent.upsertMember(e, mk('roleH', '周川', 'M'));
        ent.upsertMember(e, mk('roleW', '许宁', 'F'));
        const mr = ent.createMarriage(e, 'roleH', 'roleW', { origin: 'agency' });
        const dt = ent.addDating(e, 'sampleA', 'sampleB', { affection: 70 }, { origin: 'agency' });
        ent.addSpecialRelation(e, mr.value.id, 'male', 'roleC', { hidden: true });

        const agencyTodos = e.getDailyTodoData().items.length;
        const profA = N2.profile('sampleA');
        profA.personalBalance = 3500;
        N2.credit(1500, 'sampleA', { source: 'personal' });

        // Switch to Personal Mode (sampleA - bystander to roleH/roleC affair)
        N2.select(ui, 'sampleA');
        const moneyInPersonal = e.state.money;
        const balA = N2.profile('sampleA').personalBalance;
        const aSeesHiddenAffair = idx.getRelationsByType(e, 'third_party').length;
        const aSeesOwnAnon = idx.getAnonymousCount(e, 'sampleA');
        const aSeesOtherAnon = idx.getAnonymousCount(e, 'roleC');

        // Switch to involved third party (roleC)
        N2.select(ui, 'roleC');
        const cSeesHiddenAffair = idx.getRelationsByType(e, 'third_party').length;

        // Return to Matchmaker
        N2.select(ui, '');
        const mmSeesHiddenAffair = idx.getRelationsByType(e, 'third_party').length;
        const mmMoneyUnchanged = e.state.money === 60000;
        const mmCommissionIntact = e.state.commissions.length === 1 && e.state.commissions[0].id === 'comm1';
        const mmTodosAfter = e.getDailyTodoData().items.length;

        return {
          walletsIsolated: moneyInPersonal === 60000 && balA === 5000 && mmMoneyUnchanged,
          datingActive: dt.ok && idx.getRelationsByType(e, 'dating').length === 1,
          knowledgeIsolated: aSeesHiddenAffair === 0 && cSeesHiddenAffair === 1 && mmSeesHiddenAffair === 1 &&
            aSeesOwnAnon === 3 && aSeesOtherAnon === null,
          commissionsAndTodosIntact: mmCommissionIntact && agencyTodos === mmTodosAfter
        };
      }, raw);
      assert.equal(ct1.walletsIsolated, true);
      assert.equal(ct1.datingActive, true);
      assert.equal(ct1.knowledgeIsolated, true);
      assert.equal(ct1.commissionsAndTodosIntact, true);
      await page.close();
    }

    // =========================================================================
    // Cross-Test 2: Complex relationship save across Matchmaker, Involved Party,
    // and Uninformed Spouse/Bystander (profile, desk, search, stats, archive,
    // disclosure & exposure).
    // =========================================================================
    {
      const page = await open();
      const ct2 = await page.evaluate(() => {
        const e = GameEngine, ui = GameUI, idx = R4Index, ent = R4Entities;
        e.enterSandbox('fresh');
        CountyChronicle.setAdults(e, true);
        e.state.members = [];
        e.state.marriages = [];
        e.state.dating = [];
        e.state.friends = [];

        const mk = (id, name, gender) => ({
          ...e.generateRandomCharacter('park', { gender, forceRandom: true, youngAdult: true }),
          id, name, gender, age: 31, status: 'single', district: '河畔片区'
        });
        ent.upsertMember(e, mk('h2', '顾城', 'M'));
        ent.upsertMember(e, mk('w2', '唐岚', 'F'));
        ent.upsertMember(e, mk('t2', '白露', 'F'));
        ent.upsertMember(e, mk('b2', '路人甲', 'M'));

        const mr = ent.createMarriage(e, 'h2', 'w2');
        ent.addSpecialRelation(e, mr.value.id, 'male', 't2', { hidden: true });
        e.state.secretFamilyRecords = [{
          id: 'sf_ct2', status: 'born', exposed: false,
          parentIds: ['h2', 't2'], careIds: ['t2'],
          child: { id: 'sc_ct2', name: '秘密幼子' }
        }];
        e.state.relationshipDeskArchive = [
          { id: 'ar_ct2', ownerId: 'h2', thirdId: 't2', owner: '顾城', third: '白露', reason: '旧识' }
        ];

        // Desk public population/directory must NOT expose hidden third party or secret child
        M3Desk.open('population');
        const deskPopText = document.querySelector('#m3Board [data-content]').innerText;
        M3Desk.open('people');
        const deskDirText = document.querySelector('#m3Board [data-content]').innerText;
        ui.closeModal();

        // Check before disclosure/exposure across 4 observers
        const checkObserver = (viewerId, isMatchmaker) => ({
          relsH: idx.getProfileRelationships(e, 'h2', { viewerId, isMatchmaker }).map(r => r.kind),
          secretFam: !!idx.getFamily(e, 'sf_ct2', { viewerId, isMatchmaker }),
          archive: idx.getRelationshipArchive(e, { viewerId, isMatchmaker }).length,
          parity: idx.compareWithLegacy(e, ui, { viewerId, isMatchmaker }).length === 0
        });
        const beforeMM = checkObserver(null, true);
        const beforeOwner = checkObserver('h2', false);
        const beforeThird = checkObserver('t2', false);
        const beforeSpouse = checkObserver('w2', false);
        const beforeBystander = checkObserver('b2', false);

        // Now expose both outsideRelation and secretFamilyRecord
        e.state.marriages[0].outsideRelations[0].exposed = true;
        e.state.secretFamilyRecords[0].exposed = true;
        const afterSpouse = checkObserver('w2', false);
        const afterBystander = checkObserver('b2', false);

        return {
          deskClean: !deskPopText.includes('秘密幼子') && !deskDirText.includes('秘密幼子'),
          beforeConfidential:
            beforeMM.relsH.includes('third_party') && beforeMM.secretFam && beforeMM.archive === 1 && beforeMM.parity &&
            beforeOwner.relsH.includes('third_party') && beforeOwner.secretFam && beforeOwner.archive === 1 && beforeOwner.parity &&
            beforeThird.secretFam && beforeThird.archive === 1 && beforeThird.parity &&
            !beforeSpouse.relsH.includes('third_party') && !beforeSpouse.secretFam && beforeSpouse.archive === 0 && beforeSpouse.parity &&
            !beforeBystander.relsH.includes('third_party') && !beforeBystander.secretFam && beforeBystander.archive === 0 && beforeBystander.parity,
          afterExposed:
            afterSpouse.relsH.includes('third_party') && afterSpouse.secretFam && afterSpouse.parity &&
            afterBystander.relsH.includes('third_party') && afterBystander.secretFam && afterBystander.parity
        };
      });
      assert.equal(ct2.deskClean, true);
      assert.equal(ct2.beforeConfidential, true);
      assert.equal(ct2.afterExposed, true);
      await page.close();
    }

    // =========================================================================
    // Cross-Test 3: Autonomy x Adult 2x2 matrix + Sandbox UI toggle + copy/resume/
    // exitSandbox lifecycle + personal-mode summary privacy + formal isolation.
    // =========================================================================
    {
      const page = await open();
      const ct3 = await page.evaluate(() => {
        const e = GameEngine, ui = GameUI, sch = R4Scheduler;
        // Formal save baseline
        e.selectSaveSlot('normal');
        e.state.money = 43210;
        e.saveGame();
        const formalRawBefore = localStorage.getItem(e.currentSaveKey());

        // Enter sandbox via 'copy' -> autonomy MUST be off
        e.enterSandbox('copy');
        const copyDefaultOff = sch.getConfig(e).enabled === false;

        // Open Sandbox Modal UI and toggle master switch + social category via real DOM checkboxes!
        ui.openSandboxModal();
        const masterBox = document.getElementById('r4AutonomyEnabled');
        const socialBox = document.querySelector('[data-r4-autonomy-cat="social"]');
        if (!masterBox || !socialBox) throw new Error('Missing #r4AutonomySection UI controls');
        const initiallyDisabledCat = socialBox.disabled === true && masterBox.checked === false;
        masterBox.checked = true;
        masterBox.dispatchEvent(new Event('change'));
        const socialBoxAfter = document.querySelector('[data-r4-autonomy-cat="social"]');
        socialBoxAfter.checked = true;
        socialBoxAfter.dispatchEvent(new Event('change'));
        ui.closeModal();

        // 2x2 matrix: [autonomy, adult]
        const matrixResults = [];
        for (const [autoOn, adultOn] of [[false, false], [false, true], [true, false], [true, true]]) {
          CountyChronicle.setAdults(e, adultOn);
          sch.setEnabled(e, autoOn);
          sch.setCategory(e, 'social', true);
          let ran = false;
          sch.enqueueAutonomyTask(e, {
            category: 'social',
            personId: e.state.members[0]?.id || 'npc1',
            summary: `auto=${autoOn},adult=${adultOn}`,
            hidden: true,
            knownToIds: [e.state.members[0]?.id || 'npc1'],
            commit: () => { ran = true; }
          });
          e.advancePeriod('矩阵测试');
          const adultStill = Boolean(CountyChronicle.data(e.state).adults) === adultOn;
          matrixResults.push({ autoOn, adultOn, ran, adultStill });
        }

        // Personal-mode privacy check on getDailySummary(e) WITHOUT explicit opts
        const targetNpc = e.state.members[0]?.id;
        const otherNpc = e.state.members[1]?.id;
        N2.select(ui, otherNpc);
        const summaryOtherImplicit = sch.getDailySummary(e).length;
        N2.select(ui, targetNpc);
        const summaryOwnerImplicit = sch.getDailySummary(e).length;
        N2.select(ui, '');

        // Exit sandbox cancels pending tasks & keeps formal save untouched; resume restores autonomy
        sch.setEnabled(e, true);
        e.saveGame();
        sch.enqueueAutonomyTask(e, { category: 'social', personId: targetNpc, commit: () => {} });
        const pendingBeforeExit = sch.pendingCount();
        const exited = e.exitSandbox();
        const pendingAfterExit = sch.pendingCount();
        const formalUntouched = localStorage.getItem(e.currentSaveKey()) === formalRawBefore &&
          e.state.money === 43210 && !('r4Autonomy' in e.savePayload());

        const resumed = e.enterSandbox('resume');
        const resumedPreserved = sch.getConfig(e).enabled === true && sch.getConfig(e).categories.social === true;

        return {
          copyDefaultOff,
          initiallyDisabledCat,
          matrixOk: matrixResults.every(r => r.adultStill && r.ran === r.autoOn),
          implicitPrivacyOk: summaryOtherImplicit === 0 && summaryOwnerImplicit >= 1,
          exitAndFormalOk: exited.ok && pendingBeforeExit === 1 && pendingAfterExit === 0 && formalUntouched,
          resumedOk: resumed.ok && resumedPreserved
        };
      });
      assert.equal(ct3.copyDefaultOff, true);
      assert.equal(ct3.initiallyDisabledCat, true);
      assert.equal(ct3.matrixOk, true);
      assert.equal(ct3.implicitPrivacyOk, true);
      assert.equal(ct3.exitAndFormalOk, true);
      assert.equal(ct3.resumedOk, true);
      await page.close();
    }

    // =========================================================================
    // Cross-Test 4 & Audit Regression Checks:
    // - Fixed seed daily advancePeriod vs fastForwardDays common settlement items
    // - Audited bug fixes: R4Tx deferred save/emit, R4Idb cross-tab rev skew,
    //   R4Worker compressSave + fallback cancel code, R4Entities live copy sync
    //   & origin fee accounting, boot-time future schema guard, R4 ESM live getters.
    // =========================================================================
    {
      const page = await open();
      const raw = await page.evaluate(generate, 'agency');
      const ct4 = await page.evaluate(async raw => {
        const e = GameEngine;

        // 4A. Fixed PRNG seed: daily advancePeriod (15 periods = 5 days) vs fastForwardDays(5)
        function runWithSeed(seed, fn) {
          const origRandom = Math.random;
          let s = seed >>> 0;
          Math.random = () => {
            s = (Math.imul(1664525, s) + 1013904223) >>> 0;
            return s / 4294967296;
          };
          try { return fn(); }
          finally { Math.random = origRandom; }
        }

        const dailySummary = runWithSeed(20261221, () => {
          e.importSaveJSON(raw);
          e.state.seenStoryEvents = (window.GAME_CONFIG.STORY_EVENTS || []).map(ev => ev.id);
          for (let i = 0; i < 15; i++) e.advancePeriod('逐日对照');
          return {
            day: e.state.day, month: e.state.month, year: e.state.year,
            period: e.state.period, money: e.state.money,
            health: R4Health.inspect(e.state)
          };
        });

        const fastSummary = runWithSeed(20261221, () => {
          e.importSaveJSON(raw);
          e.state.seenStoryEvents = (window.GAME_CONFIG.STORY_EVENTS || []).map(ev => ev.id);
          e.fastForwardDays(5);
          return {
            day: e.state.day, month: e.state.month, year: e.state.year,
            period: e.state.period, money: e.state.money,
            health: R4Health.inspect(e.state)
          };
        });

        // 4B. R4Tx premature saveGame() & eng.emit() buffering on rollback
        e.importSaveJSON(raw);
        e.state.money = 20000;
        e.saveGame();
        const savedBeforeTx = localStorage.getItem(e.currentSaveKey());
        let prematureToast = false;
        const listener = ev => { if (ev === 'toast') prematureToast = true; };
        e.onChange(listener);
        const failedTx = R4Tx.runCharge({ action: 'audit_premature_save' }, ctx => {
          ctx.state.money = 99999;
          e.saveGame(); // helper tries to save prematurely!
          e.emit('toast', { text: '假成功通知' }); // helper tries to toast prematurely!
          return { ok: false, msg: '后续步骤失败' };
        });
        const li = e.listeners.indexOf(listener);
        if (li >= 0) e.listeners.splice(li, 1);
        const txAuditOk = !failedTx.ok && !prematureToast &&
          e.state.money === 20000 && localStorage.getItem(e.currentSaveKey()) === savedBeforeTx;

        // 4C. R4Idb cross-tab rev skew protection (no checksum_mismatch)
        await R4Idb.clearForTest();
        await R4Idb.migrateFromLegacy('practice', e.exportSaveJSON());
        const r1 = await R4Idb.readSlot('practice');
        // Simulate another writer updating 'relations' partition directly in IDB to rev 2
        const dbReq = indexedDB.open(R4Idb.DB_NAME, 1);
        const db = await new Promise((res, rej) => { dbReq.onsuccess = () => res(dbReq.result); dbReq.onerror = () => rej(dbReq.error); });
        await new Promise((res, rej) => {
          const tx = db.transaction(['meta', 'partitions'], 'readwrite');
          tx.objectStore('partitions').put({
            id: 'practice:relations', slot: 'practice', part: 'relations',
            json: JSON.stringify({ friends: [{ id: 'other_tab_fr' }], dating: [], marriages: [] }),
            updatedAt: Date.now()
          });
          tx.objectStore('meta').put({ ...r1.meta, rev: 2, checksum: null });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        });
        db.close();
        // Now write without expectedRev: stale cache (rev 1 != rev 2) must write all partitions!
        const incAfterOtherTab = await R4Idb.writeIncremental('practice', { ...r1.payload, money: 76543 });
        const readAfterSkew = await R4Idb.readSlot('practice');
        await R4Idb.clearForTest();

        // 4D. R4Worker compressSave (Worker & fallback) + fallback explicit cancel code
        R4Worker.setForceFallback(false);
        const compW = await R4Worker.compressSave(raw).promise;
        R4Worker.setForceFallback(true);
        const compF = await R4Worker.compressSave(raw).promise;
        const cancelJob = R4Worker.computeStats(Array.from({ length: 1000 }, (_, i) => ({ age: 25, gender: 'M', district: '老街' })));
        R4Worker.cancelJob(cancelJob.jobId);
        const cancelOut = await cancelJob.promise;
        R4Worker.setForceFallback(false);
        R4Worker.disposeWorker();

        // 4E. R4Entities live copy sync + autonomous vs agency fee accounting
        e.importSaveJSON(raw);
        const autoMr = R4Entities.createMarriage(e, 'sampleA', 'sampleB', { origin: 'autonomy' });
        R4Entities.upsertMember(e, { id: 'sampleA', name: '改名同步核验' });
        const liveSyncedName = R4Index.getPerson(e, 'sampleA').name;
        const snapOriginalName = e.state.r4Entities.relations[autoMr.value.id].snapshot.a.name;

        // 4F. Boot-time validSaveCore / loadOrNew rejects future schema version without overwriting
        const futureStr = JSON.stringify({ ...JSON.parse(raw), saveSchemaVersion: 88 });
        const futureCoreValid = e.validSaveCore(JSON.parse(futureStr));

        // 4G. ES Module live getters
        const esm = await import('./js/r4.mjs');
        const expectedVersion = new URL(document.querySelector('script[src^="js/main.js?"]').src).searchParams.get('v');
        const badgeVersion = document.getElementById('gameVersion').textContent.trim().match(/^(R4|A5)\.\d+/)?.[0]?.toLowerCase();
        const liveGetterOk = esm.R4.legacy.engine === window.GameEngine && esm.R4.version === expectedVersion &&
          expectedVersion === badgeVersion && /^(r4|a5)\.\d+$/.test(expectedVersion);

        return {
          seedParity: JSON.stringify(dailySummary) === JSON.stringify(fastSummary) && dailySummary.health.length === 0,
          txAuditOk,
          idbSkewSafe: incAfterOtherTab.ok && incAfterOtherTab.writtenPartitions.length === 5 &&
            readAfterSkew.ok && readAfterSkew.payload.money === 76543 && (readAfterSkew.payload.friends || []).length === 0,
          workerCompressOk: compW.ok && compW.workerUsed && compW.result.packed.startsWith('M3Z1:') &&
            compF.ok && !compF.workerUsed && M3Storage.decode(compW.result.packed) === raw &&
            M3Storage.decode(compF.result.packed) === raw &&
            !cancelOut.ok && cancelOut.code === 'cancelled',
          entitiesAuditOk: autoMr.ok && autoMr.value.eligibleForMatchFee === false &&
            liveSyncedName === '改名同步核验' && snapOriginalName === 'sampleA',
          futureCoreRejected: futureCoreValid === false,
          liveGetterOk
        };
      }, raw);

      assert.equal(ct4.seedParity, true);
      assert.equal(ct4.txAuditOk, true);
      assert.equal(ct4.idbSkewSafe, true);
      assert.equal(ct4.workerCompressOk, true);
      assert.equal(ct4.entitiesAuditOk, true);
      assert.equal(ct4.futureCoreRejected, true);
      assert.equal(ct4.liveGetterOk, true);
      await page.close();
    }

    assert.deepEqual(errors, []);
    console.log('PASS R4 cross-tests (1-4) & audited regression fixes');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
