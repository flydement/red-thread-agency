'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const generate = require('./fixtures/r4-saves.cjs');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    args: ['--no-sandbox']
  });
  try {
    const errors = [];
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**', r => r.abort());
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8768/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.GameUI?.world && window.R4Scheduler && window.R4Save);

    const mixedRaw = await page.evaluate(generate, 'mixed');
    const res = await page.evaluate(mixedRaw => {
      const e = GameEngine, ui = GameUI, sch = R4Scheduler;
      sch.resetTickHistory();
      sch.cancelPendingTasks('test_reset');

      // 1. Formal save refuses enabling & strips autonomy on savePayload
      e.selectSaveSlot('normal');
      const formalRefused = sch.setEnabled(e, true);
      e.state.r4Autonomy = { enabled: true };
      const formalPayload = e.savePayload();
      const formalStripped = !('r4Autonomy' in formalPayload);

      // 2. Sandbox defaults OFF (legacy/copied save missing field)
      e.enterSandbox('fresh');
      e.importSaveJSON(mixedRaw);
      const defaultOff = sch.getConfig(e).enabled === false &&
        Object.values(sch.getConfig(e).categories).every(v => v === false);

      // 3. Adult mode independence
      const adultBefore = CountyChronicle.adults ? CountyChronicle.adults(e) : true;
      sch.setEnabled(e, true);
      sch.setCategory(e, 'social', true);
      const adultAfter = CountyChronicle.adults ? CountyChronicle.adults(e) : true;

      // 4. Player / agency / awaiting-confirm protections
      N2.select(ui, 'sampleA');
      const playerBlocked = sch.enqueueAutonomyTask(e, { category: 'social', personId: 'sampleA', commit: () => {} });
      const agencyBlocked = sch.enqueueAutonomyTask(e, { category: 'social', personId: 'sampleB', isAgencyOp: true, commit: () => {} });
      const confirmBlocked = sch.enqueueAutonomyTask(e, { category: 'social', personId: 'sampleB', awaitsPlayerConfirm: true, commit: () => {} });
      N2.select(ui, '');

      // 5. Commit valid task + visibility-filtered daily summary
      let committedCount = 0;
      const enq1 = sch.enqueueAutonomyTask(e, {
        category: 'social',
        personId: 'sampleB',
        summary: '私密偶遇',
        hidden: true,
        knownToIds: ['sampleB'],
        commit: () => { committedCount++; }
      });
      const order = [];
      const tick1 = sch.runTick(e, {
        day: e.state.day,
        period: e.state.period,
        isWeekBoundary: true,
        isMonthBoundary: true,
        isYearBoundary: true,
        handlers: {
          period: () => order.push('period'),
          day: () => order.push('day'),
          week: () => order.push('week'),
          month: () => order.push('month'),
          year: () => order.push('year'),
          appointment: () => order.push('appointment')
        }
      });
      // Duplicate tick must NOT re-execute same handlers
      const tickDup = sch.runTick(e, {
        day: e.state.day,
        period: e.state.period,
        isWeekBoundary: true,
        isMonthBoundary: true,
        isYearBoundary: true,
        handlers: { period: () => order.push('DUP') }
      });

      const summaryMatchmaker = sch.getDailySummary(e, { viewerId: null, isMatchmaker: true }).length;
      const summaryOwner = sch.getDailySummary(e, { viewerId: 'sampleB', isMatchmaker: false }).length;
      const summaryStranger = sch.getDailySummary(e, { viewerId: 'stranger', isMatchmaker: false }).length;

      // 6. Toggle OFF cancels pending uncommitted tasks; committed count preserved
      let cancelledRan = false;
      sch.enqueueAutonomyTask(e, { category: 'social', personId: 'sampleB', commit: () => { cancelledRan = true; } });
      const offRes = sch.setEnabled(e, false);
      const flushAfterOff = sch.flushPendingTasks(e);

      // 7. Re-enable starts at current day (no backfill)
      e.state.day += 5;
      const reEnable = sch.setEnabled(e, true);

      // 8. Exit sandbox cancels pending tasks immediately
      sch.enqueueAutonomyTask(e, { category: 'social', personId: 'sampleB', commit: () => {} });
      const exitRes = sch.onExitSandbox();

      // 9. Stale tick cannot commit after day advances
      sch.setEnabled(e, true);
      sch.enqueueAutonomyTask(e, { category: 'social', personId: 'sampleB', commit: () => {} });
      e.state.day += 1;
      const staleFlush = sch.flushPendingTasks(e);

      // Cleanup
      sch.setEnabled(e, false);
      sch.resetTickHistory();

      return {
        formalGuard: !formalRefused.ok && formalRefused.code === 'sandbox_only' && formalStripped,
        defaultOff,
        independentFromAdult: adultBefore === adultAfter,
        protectionsOk: !playerBlocked.ok && playerBlocked.code === 'player_protected' &&
          !agencyBlocked.ok && agencyBlocked.code === 'player_protected' &&
          !confirmBlocked.ok && confirmBlocked.code === 'player_protected',
        taskCommitted: enq1.ok && committedCount === 1 && tick1.autonomyResults[0]?.ok === true,
        tickOrderExact: order.join(',') === 'period,day,week,month,year,appointment' && tickDup.executed.length === 0,
        summaryVisibilityOk: summaryMatchmaker === 1 && summaryOwner === 1 && summaryStranger === 0,
        disableCancelsOk: offRes.ok && offRes.cancelled === 1 && !cancelledRan && flushAfterOff.length === 0 && committedCount === 1,
        reEnableNoBackfill: reEnable.ok && reEnable.lastEnabledDay === e.state.day - 1,
        exitCancelsOk: exitRes.ok && exitRes.cancelled === 1 && sch.pendingCount() === 0,
        staleTickRejected: staleFlush.length === 1 && !staleFlush[0].ok && staleFlush[0].code === 'stale_tick'
      };
    }, mixedRaw);

    assert.equal(res.formalGuard, true);
    assert.equal(res.defaultOff, true);
    assert.equal(res.independentFromAdult, true);
    assert.equal(res.protectionsOk, true);
    assert.equal(res.taskCommitted, true);
    assert.equal(res.tickOrderExact, true);
    assert.equal(res.summaryVisibilityOk, true);
    assert.equal(res.disableCancelsOk, true);
    assert.equal(res.reEnableNoBackfill, true);
    assert.equal(res.exitCancelsOk, true);
    assert.equal(res.staleTickRejected, true);

    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS R4.7 scheduler order, dedupe, sandbox autonomy switch, cancellation, player/agency guard, summary visibility');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
