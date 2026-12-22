'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8768/';
const executablePath = process.env.CHROME_BIN || undefined;

async function setupAndOpen(page, mode) {
  await page.goto(`${baseUrl}?save=practice`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.GameEngine?.state?.members?.length && window.GameUI && window.M3213HeritageTheatre && window.PrivateHistory));
  return page.evaluate((m) => {
    const e = window.GameEngine;
    window.CountyChronicle.setAdults(e, true);
    const actor = e.state.members.find(x => x.age >= 18 && x.gender === 'F') || e.state.members.find(x => x.age >= 18);
    for (const row of e.state.members) {
      delete row.intimacyStatus; delete row.intimacyConfirmed; delete row.sexualHistoryLocked;
      for (const copy of window.FamilyLife?.roster?.(e)?.get?.(row.id) || []) {
        delete copy.intimacyStatus; delete copy.intimacyConfirmed; delete copy.sexualHistoryLocked;
      }
    }
    window.N2.profile(actor.id);
    e.state.n2.actorId = actor.id;
    e.state.currentScene = 'old_town_lane';
    window.N2.profile(actor.id).energy = 100;
    window.N2.profile(actor.id).personalBalance = 5000;
    delete window.N2.profile(actor.id).heritage3213;
    e.state.m36Experience = {};
    window.N2.save();

    const orig = window.M386ExperienceDetails;
    if (m === 'all_blocked') {
      window.M386ExperienceDetails = Object.freeze({ ...orig, healthBlock: () => 'blocked-all' });
    } else if (m === 'one_blocked') {
      let blockedId = null;
      window.M386ExperienceDetails = Object.freeze({
        ...orig,
        healthBlock: (eng, people, opts) => {
          if (opts?.activity === 'old_town_heritage') {
            const other = people.find(x => x?.id !== actor.id);
            if (other && !blockedId) blockedId = other.id;
            if (other?.id === blockedId) return 'blocked-first';
          }
          return orig.healthBlock(eng, people, opts);
        }
      });
    }
    window.M3213HeritageTheatre.open(window.GameUI, () => {});
    return actor.id;
  }, mode);
}

async function driveAct1TwoPeers(page) {
  await page.evaluate(() => {
    const pick = document.getElementById('m3213Count');
    if (pick) { pick.value = '2'; pick.dispatchEvent(new Event('change')); }
    document.getElementById('m3213Random')?.click();
  });
  await page.locator('#m3215AgreeAll').click();
  await page.locator('#m3213Self').check();
  await page.locator('#m3213Start').click();
  while (await page.locator('[data-step]:not([disabled])').count() > 0) {
    await page.locator('[data-step]:not([disabled])').first().click();
  }
  await page.locator('#m3213NextAct').click();
  while (await page.locator('[data-step]:not([disabled])').count() > 0) {
    await page.locator('[data-step]:not([disabled])').first().click();
  }
  while (await page.locator('[data-invite][data-choice="接受协作"]').count() > 0) {
    await page.locator('[data-invite][data-choice="接受协作"]').first().click();
  }
  await page.locator('[data-private-offer="batch"]').click();
  const pb = page.locator('[data-private-peer]');
  const nPeers = await pb.count();
  for (let i = 0; i < nPeers; i++) await pb.nth(i).check();
  const tb = page.locator('[data-private-type]');
  const nTypes = await tb.count();
  for (let i = 0; i < nTypes; i++) await tb.nth(i).check();
  await page.locator('[data-private-self]').check();
  await page.locator('[data-private-safe]').check();
  await page.locator('[data-private-finish="batch"]').click();
  return { nPeers, snap: await captureSnapshot(page) };
}

function captureSnapshot(page) {
  return page.evaluate(() => {
    const e = window.GameEngine, actor = window.N2.actor();
    const s = row => ({
      hasStatus: Object.hasOwn(row, 'intimacyStatus'), status: row.intimacyStatus,
      hasConfirmed: Object.hasOwn(row, 'intimacyConfirmed'), confirmed: row.intimacyConfirmed,
      hasLocked: Object.hasOwn(row, 'sexualHistoryLocked'), locked: row.sexualHistoryLocked
    });
    const peers = e.state.members.filter(x => x.id !== actor.id && x.age >= 18);
    return {
      exp: JSON.parse(JSON.stringify(e.state.m36Experience || {})),
      balance: window.N2.balance(actor.id, 'personal'),
      energy: window.N2.getEnergy(actor.id),
      shows: window.M3213HeritageTheatre.summary(e, actor.id).shows,
      hasHeritage: Object.hasOwn(window.N2.profile(actor.id), 'heritage3213'),
      people: Object.fromEntries([actor, ...peers].map(x => [x.id, s(x)]))
    };
  });
}

function getCounts(page, actorId) {
  return page.evaluate(id => {
    const det = window.GameEngine.state.m36Experience?.['p:' + id]?.details386 || {};
    return {
      groups: Number(det.groups || 0),
      pair: Number(det.pairSessions || 0),
      multi: Number(det.multiSessions || 0),
      trio: Number(det.trioSessions || 0)
    };
  }, actorId);
}

(async () => {
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));

    const aid1 = await setupAndOpen(page, 'both');
    const r1 = await driveAct1TwoPeers(page);
    await page.locator('#m3213Exit').click();
    assert.equal(r1.nPeers, 2);
    assert.deepEqual(await getCounts(page, aid1), { groups: 1, pair: 0, multi: 1, trio: 1 });

    const aid2 = await setupAndOpen(page, 'one_blocked');
    const r2 = await driveAct1TwoPeers(page);
    await page.locator('#m3213Exit').click();
    assert.equal(r2.nPeers, 2);
    assert.deepEqual(await getCounts(page, aid2), { groups: 1, pair: 1, multi: 0, trio: 0 });

    const aid3 = await setupAndOpen(page, 'all_blocked');
    const r3 = await driveAct1TwoPeers(page);
    await page.locator('#m3213Exit').click();
    assert.equal(r3.nPeers, 2);
    assert.deepEqual(await getCounts(page, aid3), { groups: 0, pair: 0, multi: 0, trio: 0 });

    await setupAndOpen(page, 'both');
    const r4 = await driveAct1TwoPeers(page);
    assert.equal(r4.nPeers, 2);
    await page.evaluate(() => { window.__r422OrigSave = window.N2.save; window.N2.save = () => false; });
    await page.locator('#m3213Exit').click();
    assert.deepEqual(await captureSnapshot(page), r4.snap);

    await page.evaluate(() => { window.N2.save = () => { throw new Error('disk-full'); }; });
    await page.locator('#m3213Exit').click();
    assert.deepEqual(await captureSnapshot(page), r4.snap);

    await page.evaluate(() => { window.N2.save = window.__r422OrigSave; });
    await page.locator('#m3213Exit').click();
    const afterRetry = await captureSnapshot(page);
    assert.equal(afterRetry.shows, 1);

    assert.equal(errors.length, 0, errors.join('; '));
    console.log('PASS r4-22-heritage-rollback: trio/pair/zero counts, save false/throw full rollback, missing-field restore, and retry idempotency');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
