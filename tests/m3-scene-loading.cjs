'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    let release;
    const delay = new Promise(resolve => { release = resolve; });
    await page.route('**/assets/scenes/*.jpg', async route => {
      const file = route.request().url().split('/').pop();
      requests.push(file);
      if (file === 'teachers.jpg') await delay;
      if (file === 'station.jpg' && requests.filter(x => x === file).length === 1) {
        return route.abort();
      }
      return route.continue();
    });
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8768');
    assert.equal(await page.evaluate(() => GameUI.world.sceneId), 'shop');
    assert.deepEqual(requests, []);

    const fallback = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.id = 'dialogueTest';
      canvas.width = 640;
      canvas.height = 360;
      document.body.append(canvas);
      GameUI.world.setMode('scene', 'teachers');
      N2Talk.paintScene(canvas, 'teachers');
      return canvas.getContext('2d').getImageData(0, 0, 1, 1).data[3];
    });
    assert.equal(fallback, 255);
    release();
    await page.waitForFunction(() => SceneArt.getPhoto('teachers'));
    assert.equal(await page.evaluate(() => {
      const canvas = document.getElementById('dialogueTest');
      const expected = canvas.cloneNode();
      N2Talk.paintScene(expected, 'teachers');
      return canvas.toDataURL() === expected.toDataURL();
    }), true);
    assert.deepEqual(requests, ['teachers.jpg']);

    assert.equal(await page.evaluate(async () => {
      GameUI.world.setMode('scene', 'station');
      return await SceneArt.loadPhoto('station');
    }), null);
    await page.evaluate(() => {
      GameUI.world.setMode('scene', 'teachers');
      GameUI.world.setMode('scene', 'station');
    });
    await page.waitForFunction(() => SceneArt.getPhoto('station'));
    assert.deepEqual(requests, ['teachers.jpg', 'station.jpg', 'station.jpg']);
    assert.equal(await page.evaluate(() => {
      GameEngine.state.currentScene = 'industrial';
      return GameEngine.saveGame();
    }), true);
    requests.length = 0;
    await page.reload();
    await page.waitForFunction(() => GameUI.world.sceneId === 'industrial' && SceneArt.getPhoto('industrial'));
    assert.deepEqual(requests, ['industrial.jpg']);
    assert.deepEqual(errors, []);
    console.log('PASS shop startup, shared dialogue request, fallback, retry, cache and saved scene');
  } finally {
    await browser.close();
  }
})();
