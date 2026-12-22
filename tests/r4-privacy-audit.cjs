'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8768/';
const executablePath = process.env.CHROME_BIN || undefined;

(async () => {
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(`${baseUrl}?save=practice`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.GameEngine?.state?.members?.length && window.GameUI && window.M3213HeritageTheatre && window.M393PerformanceStats));

    const result = await page.evaluate(() => {
      const e = window.GameEngine;
      const actor = e.state.members.find(m => m.age >= 18 && m.gender === 'F') || e.state.members.find(m => m.age >= 18);
      const other = e.state.members.find(m => m.id !== actor.id && m.age >= 18);
      const prof = window.N2.profile(actor.id);
      e.state.n2.actorId = actor.id;
      prof.heritage3213 = {
        shows: 2, acts: 5, complete: 1, privateTransitions: 3,
        privateByAct: { 0: 2, 1: 1 },
        clubActCounts: { hand: 2, oral: 1 }
      };

      // Adult OFF: no private transition stats, no other-actor leakage
      window.CountyChronicle.setAdults(e, false);
      const storyOff = window.M393PerformanceStats.storyOnlyMarkup(e, actor.id);
      const storyOther = window.M393PerformanceStats.storyOnlyMarkup(e, other.id);
      const heritageOff = window.M3213HeritageTheatre.profileMarkup(e, actor.id);

      // Adult ON: private transition stats allowed for active actor
      window.CountyChronicle.setAdults(e, true);
      const heritageOn = window.M3213HeritageTheatre.profileMarkup(e, actor.id);

      // Heritage wear exclusion contract: no pelvic wear from private transitions
      const pelvisBefore = window.M3174ProfileHealth.read(e, actor.id).parts.find(p => p.id === 'pelvis');
      window.PrivateHistory.recordMany(e, [actor, other], {
        activity: 'old_town_heritage',
        clubActCounts: { vaginal: 1 },
        occurrences: 1,
        sessionPeers: { id: actor.id, count: 1 }
      });
      const pelvisAfter = window.M3174ProfileHealth.read(e, actor.id).parts.find(p => p.id === 'pelvis');

      // Modal close deduplication check
      window.GameUI.openModal('<section><header class="m390-club-head"><h2>后门表演</h2><button id="m394Back">返回</button></header></section>');
      const theatreExtraClose = Boolean(document.querySelector('.m321810-modal-close-bar'));
      window.GameUI.openModal('<section><h2>测试</h2><div><button type="button">关闭</button></div></section>');
      const bodyCloseExtra = Boolean(document.querySelector('.m321810-modal-close-bar'));
      window.GameUI.openModal('<section><h2>纯内容</h2><p>正文</p></section>');
      const plainHasClose = Boolean(document.querySelector('.m321810-modal-close-bar'));
      window.GameUI.closeModal();

      return {
        storyOffHasShows: storyOff.includes('古城故事汇 · 2 场'),
        storyOffLeaksPrivate: storyOff.includes('自愿亲密转场') || storyOff.includes('分幕亲密转场统计'),
        storyOtherEmpty: storyOther === '',
        heritageOffLeaksPrivate: heritageOff.includes('自愿亲密转场') || heritageOff.includes('分幕亲密转场统计'),
        heritageOnShowsPrivate: heritageOn.includes('自愿亲密转场 3 次') && heritageOn.includes('分幕亲密转场统计'),
        heritageNoExtraPelvisWear: pelvisBefore.value === pelvisAfter.value && pelvisBefore.cleanliness === pelvisAfter.cleanliness,
        theatreExtraClose,
        bodyCloseExtra,
        plainHasClose
      };
    });

    assert.equal(errors.length, 0, `Page errors: ${errors.join('; ')}`);
    assert.equal(result.storyOffHasShows, true);
    assert.equal(result.storyOffLeaksPrivate, false);
    assert.equal(result.storyOtherEmpty, true);
    assert.equal(result.heritageOffLeaksPrivate, false);
    assert.equal(result.heritageOnShowsPrivate, true);
    assert.equal(result.heritageNoExtraPelvisWear, true);
    assert.equal(result.theatreExtraClose, false);
    assert.equal(result.bodyCloseExtra, false);
    assert.equal(result.plainHasClose, true);
    console.log('PASS r4-privacy-audit: adult gating, viewer isolation, heritage wear contract, and modal close dedup');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
