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
    await page.waitForFunction(() => window.GameUI?.world && window.R4Entities && window.R4Index && window.R4Save && window.R4Tx);

    const mixedRaw = await page.evaluate(generate, 'mixed');
    const res = await page.evaluate(mixedRaw => {
      const e = GameEngine, ui = GameUI, ent = R4Entities, idx = R4Index, save = R4Save;
      e.enterSandbox('fresh');
      CountyChronicle.setAdults(e, true);
      e.state.members = [];
      e.state.friends = [];
      e.state.dating = [];
      e.state.marriages = [];
      e.state.relationshipDeskArchive = [];
      e.state.day = 10;
      e.saveGame();

      const mk = (id, name, gender, district) => ({
        ...e.generateRandomCharacter('park', { gender, forceRandom: true, youngAdult: true }),
        id, name, gender, age: 30, status: 'single', district
      });

      // 1. Unified member writes
      const mA = ent.upsertMember(e, mk('pA', '陈明', 'M', '老街片区'));
      const mB = ent.upsertMember(e, mk('pB', '林雪', 'F', '河畔片区'));
      const mC = ent.upsertMember(e, mk('pC', '周宁', 'F', '老街片区'));

      // 2. Coexisting relationships involving the same people
      const fr = ent.addFriend(e, 'pA', 'pC', { familiarity: 72 });
      const dt = ent.addDating(e, 'pA', 'pC', { affection: 65 });
      const mr = ent.createMarriage(e, 'pA', 'pB', { metrics: { satisfaction: 88 } });
      const child = ent.addChildToFamily(e, mr.value.id, { id: 'kid1', name: '陈小雪', age: 1 }, {
        parentIds: ['pA', 'pB'], careIds: ['pB'], biologicalToHusband: true
      });
      const sp = ent.addSpecialRelation(e, mr.value.id, 'male', 'pC', {
        hidden: true, metrics: { affection: 80, exposureRisk: 20 }
      });

      // 3. Rename person A AFTER relations created -> historical snapshots stay intact!
      e.state.day = 25;
      ent.upsertMember(e, { id: 'pA', name: '陈远' });
      const snapName = e.state.r4Entities.relations[mr.value.id].snapshot.a.name;
      const currentName = e.state.r4Entities.persons['pA'].name;
      const memberName = e.state.members.find(m => m.id === 'pA').name;

      // 4. Privacy & visibility parity across roles
      const hiddenToSpouse = idx.getRelationsByType(e, 'third_party', { viewerId: 'pB', isMatchmaker: false }).length;
      const visibleToOwner = idx.getRelationsByType(e, 'third_party', { viewerId: 'pA', isMatchmaker: false }).length;
      const parityMatchmaker = idx.compareWithLegacy(e, ui, { viewerId: null, isMatchmaker: true });
      const paritySpouse = idx.compareWithLegacy(e, ui, { viewerId: 'pB', isMatchmaker: false });

      // 5. End ONLY third_party -> friend, dating, marriage stay intact!
      const endSp = ent.endRelation(e, sp.value.id, { reason: '协商结束' });
      const sumAfterEndSp = ent.summarize(e);
      const spEdge = e.state.r4Entities.relations[sp.value.id];
      const archivedDeskCount = e.state.relationshipDeskArchive.length;

      // 6. End marriage (divorce) -> archive preserves child lineage & custody
      e.state.day = 40;
      const endMr = ent.endRelation(e, mr.value.id, { domain: 'divorce', reason: '和平分手' });
      const famArchived = e.state.marriages.find(x => x.id === mr.value.id);
      const childPreserved = famArchived?.archived === true &&
        famArchived.children.length === 1 &&
        famArchived.children[0].householdParentIds.includes('pA') &&
        famArchived.children[0].householdCareIds.includes('pB') &&
        famArchived.children[0].biologicalToHusband === true;

      // 7. Save & reload via R4Save preserves everything
      const sumBeforeReload = ent.summarize(e);
      const exported = save.exportSave(e, { source: 'snapshot' });
      const reimported = save.importSave(e, exported.raw, { source: 'snapshot', createBackup: false });
      const sumAfterReload = ent.summarize(e);

      // 8. Legacy save (without r4Entities) continues working seamlessly
      save.importSave(e, mixedRaw, { source: 'json', createBackup: false });
      const legacyFriend = ent.addFriend(e, 'sampleA', 'sampleB', { familiarity: 60 });

      return {
        createdOk: mA.ok && mB.ok && mC.ok && fr.ok && dt.ok && mr.ok && child.ok && sp.ok,
        snapshotPreserved: snapName === '陈明' && currentName === '陈远' && memberName === '陈远',
        privacyOk: hiddenToSpouse === 0 && visibleToOwner === 1 && parityMatchmaker.length === 0 && paritySpouse.length === 0,
        coexistEndIsolated: endSp.ok &&
          sumAfterEndSp.friends === 1 &&
          sumAfterEndSp.dating === 1 &&
          sumAfterEndSp.activeMarriages === 1 &&
          sumAfterEndSp.outsideActive === 0 &&
          spEdge.active === false && spEdge.startedDay === 10 && spEdge.endedDay === 25 &&
          spEdge.direction === 'directed' &&
          archivedDeskCount === 1,
        divorcePreserved: endMr.ok && childPreserved,
        reloadMatch: reimported.ok && JSON.stringify(sumAfterReload) === JSON.stringify(sumBeforeReload) &&
          sumAfterReload.archivedMarriages === 1 && sumAfterReload.children === 1 && sumAfterReload.endedNormalizedEdges === 2,
        legacyContinueOk: legacyFriend.ok
      };
    }, mixedRaw);

    assert.equal(res.createdOk, true);
    assert.equal(res.snapshotPreserved, true);
    assert.equal(res.privacyOk, true);
    assert.equal(res.coexistEndIsolated, true);
    assert.equal(res.divorcePreserved, true);
    assert.equal(res.reloadMatch, true);
    assert.equal(res.legacyContinueOk, true);

    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS R4.6 unified entity/relation writes, stable IDs, snapshots, privacy, coexistence, lineage, legacy continue');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
