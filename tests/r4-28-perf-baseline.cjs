'use strict';
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8768/';
const executablePath = process.env.CHROME_BIN || undefined;

const stats = arr => {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return { medianMs: Number(median.toFixed(2)), maxMs: Number(sorted[sorted.length - 1].toFixed(2)) };
};

(async () => {
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const t0 = Date.now();
    await page.goto(`${baseUrl}?save=practice`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.GameEngine?.state?.members?.length && window.GameUI && window.M386ExperienceDetails && window.R4Save));
    const bootMs = Date.now() - t0;

    const metrics = await page.evaluate(() => {
      const e = window.GameEngine;
      const actor = e.state.members.find(x => x.age >= 18) || e.state.members[0];
      const run = fn => {
        fn(); // warmup 1x
        const times = [];
        for (let i = 0; i < 5; i++) {
          const s = performance.now();
          fn();
          times.push(performance.now() - s);
        }
        return times;
      };
      const original = e.state;
      const idx = window.R4Index;
      try {
        return [original.members.length, 120, 1000].map(size => {
          e.state = structuredClone(original);
          const members = e.state.members;
          for (let i = members.length; i < size; i++) {
            members.push({...structuredClone(actor), id: 'bench-' + i, name: '测试' + i});
          }
          const ids = [actor.id, members.at(-1).id];
          const check = [...ids, null, 'unknown-person', actor.id];
          const expected = check.map(id => idx.getPerson(e, id));
          const hits = idx.stats(e).hits;
          const got = idx.getPeople(e, check);
          if (got.length !== expected.length || got.some((p,i) => p !== expected[i]) ||
              !got[1] || idx.stats(e).hits !== hits + 1) throw Error('batch lookup mismatch');
          const raw = R4Save.exportSave(e).raw;
          if (!R4Save.preflight(raw).ok || !R4Save.migrate(raw).ok) throw Error('invalid benchmark save');
          return {
            members: members.length,
            saveBytes: new TextEncoder().encode(raw).byteLength,
            separate: run(() => ids.map(id => idx.getPerson(e,id))),
            batch: run(() => idx.getPeople(e,ids)),
            statsMarkup: run(() => M386ExperienceDetails.statsMarkup(e, actor.id, 10n)),
            exportSave: run(() => R4Save.exportSave(e)),
            preflight: run(() => R4Save.preflight(raw)),
            migrate: run(() => R4Save.migrate(raw))
          };
        });
      } finally {
        e.state = original;
      }
    });

    const samples = metrics.map(({members,saveBytes,...series}) => ({
      members, saveBytes,
      ...Object.fromEntries(Object.entries(series).map(([name, times]) => [name,stats(times)]))
    }));
    console.log(JSON.stringify({bootMs,samples}, null, 2));
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
