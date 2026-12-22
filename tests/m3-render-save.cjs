'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8768');
    const counts = await page.evaluate(() => {
      const world = GameUI.world;
      const original = window.requestAnimationFrame;
      const draw = world.drawCrispOverlays;
      let frames = 0;
      const start = performance.now();
      try {
        window.requestAnimationFrame = () => 0;
        world.drawCrispOverlays = () => { frames++; };
        GameUI.openModal('<p>测试</p>');
        for (let i = 0; i < 60; i++) world.loop(start + i * 1000 / 60);
        const covered = frames;
        GameUI.closeModal();
        for (let i = 60; i < 65; i++) world.loop(start + i * 1000 / 60);
        return { covered, visible: frames - covered };
      } finally {
        world.drawCrispOverlays = draw;
        window.requestAnimationFrame = original;
      }
    });
    console.log(counts);
    const saved = await page.evaluate(() => {
      const e = GameEngine;
      e.enterSandbox('fresh');
      const key = e.currentSaveKey(), before = localStorage.getItem(key);
      const write = Storage.prototype.setItem;
      try {
        Storage.prototype.setItem = function(k, v) {
          if (k === key) throw new DOMException('full', 'QuotaExceededError');
          return write.call(this, k, v);
        };
        const result = e.sandboxAddCash(2000);
        return { result, unchanged: before === localStorage.getItem(key) };
      } finally {
        Storage.prototype.setItem = write;
      }
    });
    assert.equal(saved.unchanged, true);
    assert.equal(saved.result.ok, false);
    assert.match(saved.result.msg, /未写入/);
    assert.equal(await page.evaluate(() => GameEngine.saveGame()), true);
    assert.ok(counts.covered > 0 && counts.covered <= 10);
    assert.equal(counts.visible, 5);
    console.log('PASS modal rendering, save failure and retry');
  } finally {
    await browser.close();
  }
})();
