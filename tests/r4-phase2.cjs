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
      await p.waitForFunction(() => window.GameUI?.world && window.R4Index);
      return p;
    }

    // 1. Fixture parity, read-only guarantee, and cache stats
    for (const kind of ['agency', 'adult', 'mixed']) {
      const page = await open();
      const raw = await page.evaluate(generate, kind);
      const res = await page.evaluate(raw => {
        const e = GameEngine, ui = GameUI, idx = R4Index;
        if (!e.importSaveJSON(raw).ok) throw Error('import failed: ' + kind);
        const snapshot = () => JSON.stringify([e.state, localStorage, sessionStorage]);
        const before = snapshot();
        idx.invalidate(e);
        const s0 = idx.stats(e);
        const mAgency = idx.compareWithLegacy(e, ui, { viewerId: null, isMatchmaker: true });
        const s1 = idx.stats(e);
        const mRepeat = idx.compareWithLegacy(e, ui, { viewerId: null, isMatchmaker: true });
        const s2 = idx.stats(e);
        const mA = idx.compareWithLegacy(e, ui, { viewerId: 'sampleA', isMatchmaker: false });
        const after = snapshot();
        const threadsAgency = idx.getRelationsByType(e, 'private_companion', { viewerId: null, isMatchmaker: true }).length;
        const threadsA = idx.getRelationsByType(e, 'private_companion', { viewerId: 'sampleA', isMatchmaker: false }).length;
        const threadsOther = idx.getRelationsByType(e, 'private_companion', { viewerId: 'stranger', isMatchmaker: false }).length;
        const anonSelf = idx.getAnonymousCount(e, 'sampleA', { viewerId: 'sampleA', isMatchmaker: false });
        const anonOther = idx.getAnonymousCount(e, 'sampleA', { viewerId: 'sampleB', isMatchmaker: false });
        const anonAgency = idx.getAnonymousCount(e, 'sampleA', { viewerId: null, isMatchmaker: true });
        return {
          unchanged: before === after,
          mAgency, mRepeat, mA,
          buildsAfterFirst: s1.builds,
          hitsAfterSecond: s2.hits - s1.hits,
          initialBuilds: s0.builds,
          threadsAgency, threadsA, threadsOther,
          anonSelf, anonOther, anonAgency
        };
      }, raw);
      assert.equal(res.unchanged, true, `${kind}: index must be strictly read-only`);
      assert.deepEqual(res.mAgency, [], `${kind}: agency parity`);
      assert.deepEqual(res.mRepeat, [], `${kind}: repeat parity`);
      assert.deepEqual(res.mA, [], `${kind}: personal parity`);
      assert.equal(res.initialBuilds, 0);
      assert.equal(res.buildsAfterFirst, 1);
      assert.ok(res.hitsAfterSecond > 0, `${kind}: cache hit expected`);
      assert.equal(res.threadsAgency, kind === 'agency' ? 0 : 1);
      assert.equal(res.threadsA, kind === 'agency' ? 0 : 1);
      assert.equal(res.threadsOther, 0, `${kind}: stranger must not see private companion thread`);
      assert.equal(res.anonSelf, kind === 'agency' ? 0 : 3);
      assert.equal(res.anonOther, null, `${kind}: other user must not see anonymous count`);
      assert.equal(res.anonAgency, kind === 'agency' ? 0 : 3);
      await page.close();
    }

    // 2. Rename, outfit change, district change, same-name non-merge, marriage, divorce,
    //    identity switch, hidden third-party visibility, exposure, secret family, archive
    const page = await open();
    const scenario = await page.evaluate(() => {
      const e = GameEngine, ui = GameUI, idx = R4Index;
      e.enterSandbox('fresh');
      CountyChronicle.setAdults(e, true);
      const s = e.state;
      const mk = (id, name, gender, district) => ({
        ...e.generateRandomCharacter('park', { gender, forceRandom: true, youngAdult: true }),
        id, name, gender, age: 30, status: 'single', district,
        portraitStyling: { outfit: 'casual' }
      });
      const husband = mk('h1', '林一', 'M', '老街片区');
      const wife = mk('w1', '苏晚', 'F', '河畔片区');
      const third = mk('t1', '陈瑶', 'F', '老街片区');
      const stranger = mk('s1', '林一', 'M', '国际文化街'); // intentionally same name as husband
      s.members = [husband, wife, third, stranger];
      s.marriages = [];
      s.dating = [];
      s.friends = [];
      s.anonymousCounts = { h1: 4, t1: 19 };
      s.relationshipDeskArchive = [
        { id: 'arch1', ownerId: 'h1', thirdId: 't1', owner: '林一', third: '陈瑶', reason: '结案' },
        { id: 'arch2', owner: '林一', third: '无ID旧档', reason: '结案' }
      ];
      s.secretFamilyRecords = [
        { id: 'sf1', status: 'born', exposed: false, parentIds: ['h1', 't1'], careIds: ['t1'], child: { id: 'sc1', name: '隐秘孩子' } }
      ];

      // Same-name people must never be merged
      const sameNameDistinct = idx.getPerson(e, 'h1').id !== idx.getPerson(e, 's1').id &&
        idx.getByDistrict(e, '国际文化街').some(p => p.id === 's1') &&
        !idx.getByDistrict(e, '国际文化街').some(p => p.id === 'h1');

      // Rename + outfit + district mutation -> auto-invalidation
      const b0 = idx.stats(e).builds;
      husband.name = '林远';
      husband.portraitStyling = { outfit: 'formal' };
      husband.district = '新城片区';
      const renamed = idx.getPerson(e, 'h1');
      const b1 = idx.stats(e).builds;
      const movedDistrict = idx.getByDistrict(e, '新城片区').some(p => p.id === 'h1') &&
        !idx.getByDistrict(e, '老街片区').some(p => p.id === 'h1');

      // Marriage + hidden third party
      const m = {
        id: 'm1', male: { ...husband }, female: { ...wife }, children: [],
        outsideRelations: [
          { id: 'out1', lead: 'male', state: 'hidden', exposed: false, person: { ...third } }
        ]
      };
      s.marriages = [m];
      const marriedFam = idx.getFamily(e, 'm1', { viewerId: null, isMatchmaker: true });
      const activeMarriagesCount = idx.getRelationsByType(e, 'marriage').length;
      const hiddenChecks = {
        matchmaker: idx.getRelationsByType(e, 'third_party', { viewerId: null, isMatchmaker: true }).length,
        owner: idx.getRelationsByType(e, 'third_party', { viewerId: 'h1', isMatchmaker: false }).length,
        third: idx.getRelationsByType(e, 'third_party', { viewerId: 't1', isMatchmaker: false }).length,
        spouse: idx.getRelationsByType(e, 'third_party', { viewerId: 'w1', isMatchmaker: false }).length,
        stranger: idx.getRelationsByType(e, 'third_party', { viewerId: 's1', isMatchmaker: false }).length
      };
      const secretFamChecks = {
        matchmaker: !!idx.getFamily(e, 'sf1', { viewerId: null, isMatchmaker: true }),
        owner: !!idx.getFamily(e, 'sf1', { viewerId: 'h1', isMatchmaker: false }),
        spouse: !!idx.getFamily(e, 'sf1', { viewerId: 'w1', isMatchmaker: false }),
        stranger: !!idx.getFamily(e, 'sf1', { viewerId: 's1', isMatchmaker: false })
      };
      const archiveChecks = {
        matchmaker: idx.getRelationshipArchive(e, { viewerId: null, isMatchmaker: true }).length,
        owner: idx.getRelationshipArchive(e, { viewerId: 'h1', isMatchmaker: false }).length,
        stranger: idx.getRelationshipArchive(e, { viewerId: 's1', isMatchmaker: false }).length
      };
      const parityBeforeExpose = [
        idx.compareWithLegacy(e, ui, { viewerId: null, isMatchmaker: true }),
        idx.compareWithLegacy(e, ui, { viewerId: 'h1', isMatchmaker: false }),
        idx.compareWithLegacy(e, ui, { viewerId: 't1', isMatchmaker: false }),
        idx.compareWithLegacy(e, ui, { viewerId: 'w1', isMatchmaker: false }),
        idx.compareWithLegacy(e, ui, { viewerId: 's1', isMatchmaker: false })
      ];

      // Identity switch via N2.select (default viewer resolution)
      N2.select(ui, 'w1');
      const switchedSpouseSeesHidden = idx.getRelationsByType(e, 'third_party').length;
      N2.select(ui, 't1');
      const switchedThirdSeesHidden = idx.getRelationsByType(e, 'third_party').length;
      N2.select(ui, '');

      // Exposure / disclosure
      m.outsideRelations[0].exposed = true;
      s.secretFamilyRecords[0].exposed = true;
      const exposedChecks = {
        spouseThird: idx.getRelationsByType(e, 'third_party', { viewerId: 'w1', isMatchmaker: false }).length,
        strangerThird: idx.getRelationsByType(e, 'third_party', { viewerId: 's1', isMatchmaker: false }).length,
        strangerSecretFam: !!idx.getFamily(e, 'sf1', { viewerId: 's1', isMatchmaker: false })
      };
      const parityAfterExpose = [
        idx.compareWithLegacy(e, ui, { viewerId: 'w1', isMatchmaker: false }),
        idx.compareWithLegacy(e, ui, { viewerId: 's1', isMatchmaker: false })
      ];

      // Divorce (archive marriage)
      m.archived = true;
      const divorced = {
        activeMarriages: idx.getRelationsByType(e, 'marriage').length,
        archivedMarriages: idx.getRelationsByType(e, 'marriage_archived').length,
        activeFamilies: idx.getFamilies(e, { archived: false, viewerId: null, isMatchmaker: true }).filter(f => f.type === 'marriage').length,
        archivedFamilies: idx.getFamilies(e, { archived: true, viewerId: null, isMatchmaker: true }).length
      };
      const parityAfterDivorce = idx.compareWithLegacy(e, ui, { viewerId: null, isMatchmaker: true });

      // Explicit rebuild increments build count
      const bBeforeRebuild = idx.stats(e).builds;
      idx.rebuild(e);
      const bAfterRebuild = idx.stats(e).builds;

      return {
        sameNameDistinct,
        renamedName: renamed?.name,
        renamedOutfit: renamed?.portraitStyling?.outfit,
        invalidatedOnMutate: b1 > b0,
        movedDistrict,
        marriedFamId: marriedFam?.id,
        activeMarriagesCount,
        hiddenChecks,
        secretFamChecks,
        archiveChecks,
        parityBeforeExpose,
        switchedSpouseSeesHidden,
        switchedThirdSeesHidden,
        exposedChecks,
        parityAfterExpose,
        divorced,
        parityAfterDivorce,
        rebuiltExplicitly: bAfterRebuild > bBeforeRebuild
      };
    });

    assert.equal(scenario.sameNameDistinct, true);
    assert.equal(scenario.renamedName, '林远');
    assert.equal(scenario.renamedOutfit, 'formal');
    assert.equal(scenario.invalidatedOnMutate, true);
    assert.equal(scenario.movedDistrict, true);
    assert.equal(scenario.marriedFamId, 'm1');
    assert.equal(scenario.activeMarriagesCount, 1);
    assert.deepEqual(scenario.hiddenChecks, { matchmaker: 1, owner: 1, third: 1, spouse: 0, stranger: 0 });
    assert.deepEqual(scenario.secretFamChecks, { matchmaker: true, owner: true, spouse: false, stranger: false });
    assert.deepEqual(scenario.archiveChecks, { matchmaker: 2, owner: 1, stranger: 0 });
    assert.deepEqual(scenario.parityBeforeExpose, [[], [], [], [], []]);
    assert.equal(scenario.switchedSpouseSeesHidden, 0);
    assert.equal(scenario.switchedThirdSeesHidden, 1);
    assert.deepEqual(scenario.exposedChecks, { spouseThird: 1, strangerThird: 1, strangerSecretFam: true });
    assert.deepEqual(scenario.parityAfterExpose, [[], []]);
    assert.deepEqual(scenario.divorced, { activeMarriages: 0, archivedMarriages: 1, activeFamilies: 0, archivedFamilies: 1 });
    assert.deepEqual(scenario.parityAfterDivorce, []);
    assert.equal(scenario.rebuiltExplicitly, true);

    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS R4.2 read-only index, parity, invalidation, rename, outfit, district, marriage, divorce, role switch, anonymity, exposure');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
