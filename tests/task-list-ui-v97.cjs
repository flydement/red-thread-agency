'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox'] });
  try {
    for (const [width, height] of [[320,760], [390,844], [844,390], [1280,900]]) {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 900 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://fonts.googleapis.com/**', route => route.abort());
      await page.goto(process.env.BASE_URL || 'http://127.0.0.1:9031', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => {
        const e = GameEngine;
        e.enterSandbox('fresh');
        e.state.commissions = [{id:'test_urgent', title:'测试急件', desc:'为街坊办理长期未完成的一件重要委托，看看小屏是否能完整展示。', daysLeft:1, rewardMoney:89, rule:'test'}];
        CountyChronicle.setAdults(e,true);
        CountyChronicle.sandboxStory(e,'family');
        GameUI.manageSubTab = 'todo';
        GameUI.todoCollapsed = false;
        GameUI.setTab('manage');
      });
      const todo = page.locator('#manageTodoPage .task-list-panel');
      const fits = section => section.evaluate(el => el.scrollWidth <= el.clientWidth + 1);
      assert.equal(await todo.locator('.task-list-title').innerText(), '今日待办');
      assert.ok(Number(await todo.locator('.task-list-count').innerText()) >= 1);
      await todo.locator('[data-todo-search]').fill('测试急件');
      assert.equal(await todo.locator('.task-list-row').count(), 1);
      assert.equal(await fits(todo), true);
      if (width < 641) assert.ok((await todo.locator('[data-todo-act=commission_tab]').boundingBox()).height >= 44);
      await todo.locator('[data-todo-act=commission_tab]').click();

      const urgent = page.locator('#commissionList');
      assert.equal(await urgent.locator('.task-list-count').innerText(), '1');
      assert.equal(await urgent.locator('[data-commission-card=test_urgent] .task-list-status').innerText(), '剩 1 天');
      await urgent.locator('[data-commission-card=test_urgent].jump-highlight-pulse').waitFor();
      assert.equal(await fits(urgent), true);

      await page.locator('[data-tab=matchboard]').click();
      const weekly = page.locator('.weekly-goal-strip.task-list-panel');
      assert.match(await weekly.locator('.task-list-count').innerText(), /^\d+\/\d+$/);
      assert.ok(await weekly.locator('.task-list-row .task-list-status').count());
      assert.equal(await fits(weekly), true);

      await page.locator('[data-tab=manage]').click();
      await page.locator('[data-msub=inbox]').click();
      const mail = page.locator('#county-inbox.task-list-panel');
      assert.equal(await mail.locator('.task-list-count').innerText(), '1');
      assert.equal(await mail.locator('[data-county-filter=all] .task-list-status').innerText(), '1');
      assert.equal(await fits(mail), true);
      await mail.locator('[data-county-choice][data-idx="-1"]').click();
      assert.equal(await mail.locator('.task-list-count').innerText(), '0');
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}×${height} task headings, badges, mobile touch action, search, targeted navigation and mailbox updates`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
