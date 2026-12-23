'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    args: ['--no-sandbox']
  });
  try {
    for (const [width, height] of [[320, 760], [390, 844], [1280, 900]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      const notFound = [];
      page.setDefaultTimeout(10000);
      page.on('pageerror', err => errors.push(err.message));
      page.on('response', r => { if (r.status() === 404) notFound.push(r.url()); });
      await page.route('https://fonts.googleapis.com/**', route => route.abort());
      await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8768/');

      await page.evaluate(() => {
        GameEngine.enterSandbox('fresh');
        M3Desk.open('fortune');
      });

      const board = page.locator('#m3Board');
      await board.locator('#m3dfDrawBtn').waitFor();
      assert.equal(await board.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, `overflow before draw at ${width}`);

      // Rollback on save failure
      const rolled = await page.evaluate(() => {
        const before = GameEngine.state.money;
        const orig = GameEngine.saveGame;
        GameEngine.saveGame = () => false;
        const res = M3DailyFortune.drawToday(GameEngine);
        GameEngine.saveGame = orig;
        return { ok: res.ok, moneyAfter: GameEngine.state.money, before, drawn: M3DailyFortune.getToday(GameEngine).drawn };
      });
      assert.deepEqual(rolled, { ok: false, moneyAfter: rolled.before, before: rolled.before, drawn: false });

      // Normal draw via UI + duplicate draw guard
      const moneyBefore = await page.evaluate(() => GameEngine.state.money);
      await board.locator('#m3dfDrawBtn').click();
      await board.locator('.m3df-verse').waitFor();
      const afterDraw = await page.evaluate(() => ({
        money: GameEngine.state.money,
        today: M3DailyFortune.getToday(GameEngine),
        dup: M3DailyFortune.drawToday(GameEngine).ok
      }));
      assert.equal(afterDraw.today.drawn, true);
      assert.equal(afterDraw.dup, false);
      assert.ok(afterDraw.money > moneyBefore);

      // Claim draw_fortune goal
      await board.locator('[data-m3df-claim="draw_fortune"]').click();
      const afterClaim = await page.evaluate(() => ({
        money: GameEngine.state.money,
        claimed: M3DailyFortune.getToday(GameEngine).claimed
      }));
      assert.equal(afterClaim.money, afterDraw.money + 200);
      assert.ok(afterClaim.claimed.includes('draw_fortune'));

      assert.equal(await board.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, `overflow after draw at ${width}`);

      // Personal mode check
      const personalOk = await page.evaluate(() => {
        const a = GameEngine.state.members.find(m => m.age >= 18);
        if (!a) return true;
        N2.select(GameUI, a.id);
        M3Desk.open('fortune');
        const hasTab = Boolean(document.querySelector('[data-view-id="fortune"]'));
        const hasSpotlight = Boolean(document.getElementById('m3dfSendMatchboard'));
        return hasTab && !hasSpotlight;
      });
      assert.equal(personalOk, true, 'Personal mode should show 锦囊 tab without agency spotlight');

      assert.deepEqual(notFound, [], `Unexpected 404s: ${notFound.join(', ')}`);
      assert.deepEqual(errors, [], `Unexpected errors: ${errors.join('; ')}`);
      await page.close();
      console.log(`PASS m3222-daily-fortune ${width}x${height}`);
    }
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
