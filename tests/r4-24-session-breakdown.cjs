'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8768/';
const executablePath = process.env.CHROME_BIN || undefined;

(async () => {
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(`${baseUrl}?save=practice`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.GameEngine?.state?.members?.length && window.M386ExperienceDetails));

    const res = await page.evaluate(() => {
      const e = window.GameEngine;
      window.CountyChronicle.setAdults(e, true);
      const actor = e.state.members.find(x => x.age >= 18 && x.gender === 'F') || e.state.members.find(x => x.age >= 18);
      const peers = e.state.members.filter(x => x.id !== actor.id && x.age >= 18).slice(0, 9);
      const pKey = 'p:' + actor.id;
      const D = window.M386ExperienceDetails;

      // 1. Same peer x3 in 1 session, then another peer x1 in 1 session
      e.state.m36Experience = {};
      e.state.m36Experience[pKey] = { details386: D.settled(e, [actor, peers[0]], 3, 3, 'club', [], { hand: 3 }, null, { id: actor.id, count: 1 }).get(actor.id) };
      const c1 = D.report(e, actor.id, 3n);
      const c1People = D.peopleCount(e, actor.id);
      e.state.m36Experience[pKey] = { details386: D.settled(e, [actor, peers[1]], 1, 1, 'club', [], { hand: 1 }, null, { id: actor.id, count: 1 }).get(actor.id) };
      const c1b = D.report(e, actor.id, 4n);
      const c1bPeople = D.peopleCount(e, actor.id);

      // 2. Total 2, 3, 4, 5, 9, 10 people (1, 2, 3, 4, 8, 9 peers)
      e.state.m36Experience = {};
      for (const peerCount of [1, 2, 3, 4, 8, 9]) {
        const det = D.settled(e, [actor, peers[0]], 1, 1, 'club', [], { hand: 1 }, null, { id: actor.id, count: peerCount }).get(actor.id);
        e.state.m36Experience[pKey] = { details386: det };
      }
      const c2 = D.report(e, actor.id, 6n);

      // 3. Legacy 2 unsized largeSessions + 1 new four-person session
      e.state.m36Experience = { [pKey]: { details386: { groups: '2', pairSessions: '0', multiSessions: '2', largeSessions: '2' } } };
      e.state.m36Experience[pKey] = { details386: D.settled(e, [actor, peers[0]], 1, 1, 'club', [], { hand: 1 }, null, { id: actor.id, count: 3 }).get(actor.id) };
      const c3 = D.report(e, actor.id, 3n);

      // 4. 320px width overflow check
      const host = document.createElement('div');
      host.style.width = '320px';
      host.style.boxSizing = 'border-box';
      host.innerHTML = D.statsMarkup(e, actor.id, 6n);
      document.body.appendChild(host);
      host.querySelectorAll('details').forEach(el => { el.open = true; });
      const overflow = host.scrollWidth > host.clientWidth + 1;
      const text = host.innerText;
      host.remove();

      const str = v => v.toString();
      return {
        c1: { groups: str(c1.groups), pair: str(c1.pairSessions), people: str(c1People), repeat: c1.repeatPeerCount },
        c1b: { groups: str(c1b.groups), pair: str(c1b.pairSessions), people: str(c1bPeople), repeat: c1b.repeatPeerCount },
        c2: {
          groups: str(c2.groups), pair: str(c2.pairSessions), multi: str(c2.multiSessions),
          trio: str(c2.trioSessions), large: str(c2.largeSessions),
          four: str(c2.fourSessions), medium: str(c2.mediumSessions), tenPlus: str(c2.tenPlusSessions),
          unsizedLarge: str(c2.unsizedLarge)
        },
        c3: { large: str(c3.largeSessions), four: str(c3.fourSessions), unsizedLarge: str(c3.unsizedLarge) },
        overflow,
        hasLabels: text.includes('四人场') && text.includes('五至九人场') && text.includes('十人及以上') && text.includes('人数未细分')
      };
    });

    assert.equal(errors.length, 0, errors.join('; '));
    assert.deepEqual(res.c1, { groups: '1', pair: '1', people: '1', repeat: 1 });
    assert.deepEqual(res.c1b, { groups: '2', pair: '2', people: '2', repeat: 1 });
    assert.deepEqual(res.c2, { groups: '6', pair: '1', multi: '5', trio: '1', large: '4', four: '1', medium: '2', tenPlus: '1', unsizedLarge: '0' });
    assert.deepEqual(res.c3, { large: '3', four: '1', unsizedLarge: '2' });
    assert.equal(res.overflow, false);
    assert.equal(res.hasLabels, true);
    console.log('PASS r4-24-session-breakdown: 2/3/4/5-9/10+ buckets, legacy unsizedLarge, repeat peers, and 320px layout');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
