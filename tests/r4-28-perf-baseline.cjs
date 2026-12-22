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
      const exportRaw = window.R4Save.exportSave(e).raw;
      const statsMarkupTimes = run(() => window.M386ExperienceDetails.statsMarkup(e, actor.id, 10n));
      const exportTimes = run(() => window.R4Save.exportSave(e));
      const preflightTimes = run(() => window.R4Save.preflight(exportRaw));
      const migrateTimes = run(() => window.R4Save.migrate(exportRaw));
      return {
        members: e.state.members.length,
        saveBytes: exportRaw.length,
        statsMarkupTimes,
        exportTimes,
        preflightTimes,
        migrateTimes
      };
    });

    console.log(JSON.stringify({
      bootMs,
      members: metrics.members,
      saveBytes: metrics.saveBytes,
      statsMarkup: stats(metrics.statsMarkupTimes),
      exportSave: stats(metrics.exportTimes),
      preflight: stats(metrics.preflightTimes),
      migrate: stats(metrics.migrateTimes)
    }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
