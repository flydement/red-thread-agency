'use strict';
const assert = require('assert');
const { chromium } = require('playwright');

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8768/';
const CHROME_BIN = process.env.CHROME_BIN || undefined;

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME_BIN,
    args: ['--no-sandbox']
  });
  const errors = [];
  const notFound = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', err => errors.push(`pageerror: ${err.message || err}`));
    page.on('response', r => {
      if (r.status() === 404) notFound.push(r.url());
    });

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    // Version and R4 module
    const verText = await page.locator('#gameVersion').innerText();
    const r4Ver = await page.evaluate(async () => {
      const m = await import('./js/r4.mjs');
      return m.R4?.version;
    });
    assert(/^(R4|A5)\.\d+/.test(verText), `Unexpected #gameVersion: ${verText}`);
    assert(/^(r4|a5)\.\d+$/.test(r4Ver || ''), `Unexpected R4.version: ${r4Ver}`);

    // Annual report newAdults / newlyMatchable
    const annual = await page.evaluate(() => {
      const st = window.GameEngine.state;
      const oldBase = st.annualBase, oldReports = st.annualReports, oldMembers = st.members;
      st.annualBase = { totalIncome: 0, totalExpense: 0, totalDeals: 0, divorces: 0, births: 0, adultCount: 0, matchableCount: 0 };
      st.annualReports = [];
      st.members = [{ id: 'sm1', name: '甲', age: 20, status: 'single' }, { id: 'sm2', name: '乙', age: 16, status: 'single' }];
      window.M3Desk.recordYear(st, { rankTitle: '测试', prize: 0 });
      const rep = st.annualReports[0];
      window.M3Desk.open('annual');
      const txt = document.getElementById('m3Board')?.innerText || '';
      window.GameUI.closeModal();
      st.annualBase = oldBase; st.annualReports = oldReports; st.members = oldMembers;
      return { newAdults: rep.newAdults, newlyMatchable: rep.newlyMatchable, hasLabels: txt.includes('新增成年') && txt.includes('新可相亲') };
    });
    assert.strictEqual(annual.newAdults, 1);
    assert.strictEqual(annual.newlyMatchable, 1);
    assert.strictEqual(annual.hasLabels, true);

    // Workshop 12 pieces incl. bottom + reaction API
    const ws = await page.evaluate(() => ({
      count: window.M3Clothing.workshop.length,
      hasBottom: window.M3Clothing.workshop.some(x => x.part === 'bottom'),
      hasRx: typeof window.M3Clothing.workshopReaction === 'function'
    }));
    assert.strictEqual(ws.count, 12);
    assert.strictEqual(ws.hasBottom, true);
    assert.strictEqual(ws.hasRx, true);

    // Sandbox autonomy log hidden in formal mode + saves diagnostic button present
    const desk = await page.evaluate(() => {
      const isSb = window.GameEngine.isSandbox();
      window.M3Desk.open('tasks');
      const hasAuto = !!document.getElementById('r4AutonomyLog');
      window.GameUI.closeModal();
      window.M3Desk.open('saves');
      const hasDiag = !!document.querySelector('#m3Board [data-diag]');
      window.GameUI.closeModal();
      return { isSb, hasAuto, hasDiag };
    });
    assert.strictEqual(desk.isSb, desk.hasAuto);
    assert.strictEqual(desk.hasDiag, true);

    // R4Worker.searchPeople + scorePairs
    const worker = await page.evaluate(async () => {
      const people = [
        { id: '1', name: '张明', job: '教师', district: '城东', dossierGroup: '优先', starred: true, age: 28 },
        { id: '2', name: '李华', job: '医生', district: '城西', dossierGroup: '', starred: false, age: 29 }
      ];
      const sr = await window.R4Worker.searchPeople(people, { query: '城东 教师', starOnly: true, channel: 'smSearch' }).promise;
      const sp = await window.R4Worker.scorePairs([people[0]], [people[1]], { limit: 5, channel: 'smPairs' }).promise;
      return { sOk: sr.ok, sIds: sr.result?.ids, pOk: sp.ok, pLen: sp.result?.length };
    });
    assert.strictEqual(worker.sOk, true);
    assert.deepStrictEqual(worker.sIds, ['1']);
    assert.strictEqual(worker.pOk, true);
    assert.strictEqual(worker.pLen, 1);

    // Recovery diagnostic button
    await page.goto(`${BASE_URL}?recovery=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const recText = await page.locator('#m349Diagnostic button').innerText();
    assert(recText.includes('复制脱敏诊断信息'), `Missing diagnostic button: ${recText}`);

    // Zero 404s (including favicon.ico) and zero page errors
    assert.deepStrictEqual(notFound, [], `Unexpected 404s: ${notFound.join(', ')}`);
    assert.deepStrictEqual(errors, [], `Unexpected page errors: ${errors.join('; ')}`);
    console.log('PASS r4-31-34-smoke');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
