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
        M3Desk.open('riddles');
      });

      const board = page.locator('#m3Board');
      await board.locator('[data-riddle-id]').first().waitFor();
      assert.equal(await board.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, `overflow at ${width}`);

      // Rollback on save failure
      const rb = await page.evaluate(() => {
        const before = GameEngine.state.money;
        const first = M3TeaRiddles.getToday(GameEngine).set[0];
        const orig = GameEngine.saveGame;
        GameEngine.saveGame = () => false;
        const res = M3TeaRiddles.answerRiddle(first.id, first.ans, GameEngine);
        GameEngine.saveGame = orig;
        return { ok: res.ok, moneyAfter: GameEngine.state.money, before, answered: M3TeaRiddles.getToday(GameEngine).answeredCount };
      });
      assert.deepEqual(rb, { ok: false, moneyAfter: rb.before, before: rb.before, answered: 0 });

      // Answer all 3 correctly via UI -> +120*3 + 240 bonus = +600
      const startMoney = await page.evaluate(() => GameEngine.state.money);
      const set = await page.evaluate(() => M3TeaRiddles.getToday(GameEngine).set.map(r => ({ id: r.id, ans: r.ans })));
      for (const r of set) {
        await board.locator(`[data-m3tr-id="${r.id}"][data-m3tr-pick="${r.ans}"]`).click();
      }
      const after = await page.evaluate(() => ({
        money: GameEngine.state.money,
        today: M3TeaRiddles.getToday(GameEngine)
      }));
      assert.equal(after.money, startMoney + 600);
      assert.equal(after.today.correctCount, 3);
      assert.equal(after.today.bonusClaimed, true);
      assert.equal(after.today.streak, 3);
      assert.equal(await board.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, `overflow after answers at ${width}`);

      assert.deepEqual(notFound, [], `Unexpected 404s: ${notFound.join(', ')}`);
      assert.deepEqual(errors, [], `Unexpected errors: ${errors.join('; ')}`);
      await page.close();
      console.log(`PASS m3223-tea-riddles ${width}x${height}`);
    }
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
