'use strict';
// Phase 7 unified time scheduler & sandbox-only NPC autonomy master switch.
// Preserves legacy phase execution order (period -> day -> week -> month -> year -> appointments).
// Autonomy switch defaults OFF, applies strictly to practice/sandbox saves (never written to
// formal saves), cancels uncommitted tasks on disable/exit/reload, never takes over the player
// or matchmaker agency actions, and validates save/epoch/day/switch before committing any task.
(() => {
  const PHASES = Object.freeze(['period', 'day', 'week', 'month', 'year', 'appointment']);
  const CATEGORIES = Object.freeze(['social', 'romanceFamily', 'career', 'relocation', 'daily', 'work', 'invite', 'marry', 'loving', 'children']);

  let epoch = 1;
  const pendingTasks = []; // { id, epoch, slot, stateRef, day, period, category, run, commit, cancelled }
  // A rolled-back day may run again. Never reuse the abandoned state's ticks.
  let histories = new WeakMap();
  let taskSeq = 1;

  function defaultConfig() {
    return {
      enabled: false,
      intervalDays: 1,
      categories: {
        social: false,
        romanceFamily: false,
        career: false,
        relocation: false,
        daily: false,
        work: false,
        invite: false,
        marry: false,
        loving: false,
        children: false
      },
      lastEnabledDay: null,
      lastEnabledPeriod: null
    };
  }

  function isSandbox(eng) {
    return Boolean(eng?.isSandbox?.() ?? (eng?.saveSlot === 'practice'));
  }

  function getConfig(eng) {
    const target = eng || window.GameEngine;
    if (!isSandbox(target) || !target?.state) return defaultConfig();
    const raw = target.state.r4Autonomy;
    if (!raw || typeof raw !== 'object') return defaultConfig();
    const cats = {};
    for (const c of CATEGORIES) cats[c] = Boolean(raw.categories?.[c]);
    return {
      enabled: raw.enabled === true,
      intervalDays: [1,3,7].includes(raw.intervalDays) ? raw.intervalDays : 1,
      categories: cats,
      lastEnabledDay: Number.isSafeInteger(raw.lastEnabledDay) ? raw.lastEnabledDay : null,
      lastEnabledPeriod: Number.isSafeInteger(raw.lastEnabledPeriod) ? raw.lastEnabledPeriod : null
    };
  }

  function cancelPendingTasks(reason = 'cancelled') {
    if (['load_save','new_game','exit_sandbox','enter_sandbox','import_save'].includes(reason)) resetTickHistory();
    epoch++;
    let cancelledCount = 0;
    while (pendingTasks.length) {
      const t = pendingTasks.pop();
      if (!t.cancelled) {
        t.cancelled = true;
        t.cancelReason = reason;
        cancelledCount++;
      }
    }
    return cancelledCount;
  }

  function setEnabled(eng, enabled, { reason = 'toggle' } = {}) {
    const target = eng || window.GameEngine;
    if (!target?.state) return { ok: false, code: 'no_state', msg: '游戏尚未初始化。' };
    if (!isSandbox(target)) {
      return {
        ok: false, code: 'sandbox_only',
        msg: '人物自主行为开关仅限沙盒测试档使用，正式档不会启用或写入该设置。'
      };
    }
    const next = Boolean(enabled);
    if (!target.state.r4Autonomy || typeof target.state.r4Autonomy !== 'object') {
      target.state.r4Autonomy = defaultConfig();
    }
    const cfg = target.state.r4Autonomy;
    cfg.enabled = next;
    let cancelled = 0;
    if (!next) {
      cancelled = cancelPendingTasks(reason);
    } else {
      // Starting from current day/period; never backfill skipped periods.
      cfg.lastEnabledDay = Number.isSafeInteger(target.state.day) ? target.state.day : 1;
      cfg.lastEnabledPeriod = Number.isSafeInteger(target.state.period) ? target.state.period : 0;
      epoch++;
    }
    return {
      ok: true, enabled: next, cancelled, epoch,
      lastEnabledDay: cfg.lastEnabledDay, lastEnabledPeriod: cfg.lastEnabledPeriod
    };
  }

  function setIntervalDays(eng, days) {
    if (!eng?.state || !isSandbox(eng)) return {ok:false,code:'sandbox_only'};
    if (![1,3,7].includes(days)) return {ok:false,code:'invalid_interval'};
    eng.state.r4Autonomy = {...getConfig(eng), intervalDays:days, lastEnabledDay:eng.state.day};
    cancelPendingTasks('frequency_change');
    return {ok:true};
  }

  function setCategory(eng, category, enabled) {
    const target = eng || window.GameEngine;
    if (!CATEGORIES.includes(category)) {
      return { ok: false, code: 'invalid_category', msg: '未知的自主行为分项。' };
    }
    if (!isSandbox(target) || !target?.state) {
      return { ok: false, code: 'sandbox_only', msg: '分项开关仅限沙盒测试档使用。' };
    }
    if (!target.state.r4Autonomy || typeof target.state.r4Autonomy !== 'object') {
      target.state.r4Autonomy = defaultConfig();
    }
    target.state.r4Autonomy.categories = getConfig(target).categories;
    target.state.r4Autonomy.categories[category] = Boolean(enabled);
    if (!enabled) {
      for (const task of pendingTasks) if (task.category === category) task.cancelled = true;
    }
    return { ok: true, category, enabled: Boolean(enabled) };
  }

  function onExitSandbox() {
    const cancelled = cancelPendingTasks('exit_sandbox');
    return { ok: true, cancelled, epoch };
  }

  // Guards against taking over player actor, matchmaker agency ops, or awaiting confirmation.
  function canActFor(eng, personId, { awaitsPlayerConfirm = false, isAgencyOp = false } = {}) {
    if (isAgencyOp || awaitsPlayerConfirm) return false;
    const actorId = window.N2?.actor?.()?.id || null;
    if (actorId && personId === actorId) return false;
    return true;
  }

  function enqueueAutonomyTask(eng, task) {
    const target = eng || window.GameEngine;
    if (!isSandbox(target)) return { ok: false, code: 'sandbox_only' };
    const cfg = getConfig(target);
    if (!cfg.enabled) return { ok: false, code: 'autonomy_disabled' };
    if (task.category && !CATEGORIES.includes(task.category)) {
      return { ok: false, code: 'invalid_category' };
    }
    if (task.category && !cfg.categories[task.category]) {
      return { ok: false, code: 'category_disabled' };
    }
    if (!canActFor(target, task.personId, {
      awaitsPlayerConfirm: Boolean(task.awaitsPlayerConfirm),
      isAgencyOp: Boolean(task.isAgencyOp)
    })) {
      return { ok: false, code: 'player_protected' };
    }
    const entry = {
      id: `auto_${taskSeq++}`,
      epoch,
      slot: target.saveSlot,
      stateRef: target.state,
      day: target.state.day,
      period: target.state.period,
      category: task.category || 'daily',
      personId: task.personId || null,
      summary: task.summary || '',
      hidden: Boolean(task.hidden),
      knownToIds: Array.isArray(task.knownToIds) ? [...task.knownToIds] : [],
      commit: task.commit,
      cancelled: false
    };
    pendingTasks.push(entry);
    return { ok: true, id: entry.id, epoch: entry.epoch };
  }

  function recordDailySummary(eng, entry) {
    const target = eng || window.GameEngine;
    if (!target?.state) return;
    if (!Array.isArray(target.state.r4AutonomySummary)) {
      target.state.r4AutonomySummary = [];
    }
    const rows=target.state.r4AutonomySummary;
    if (rows.length>=150) rows.splice(0,rows.length-149);
    target.state.r4AutonomySummary.push({
      id: entry.id,
      day: target.state.day,
      period: target.state.period,
      category: entry.category,
      personId: entry.personId,
      summary: entry.summary,
      hidden: Boolean(entry.hidden),
      knownToIds: [...(entry.knownToIds || [])]
    });
  }

  function resolveViewer(opts = {}) {
    if (typeof opts.isMatchmaker === 'boolean') {
      return { viewerId: opts.viewerId ?? null, isMatchmaker: opts.isMatchmaker };
    }
    if (opts.viewerId !== undefined) {
      return { viewerId: opts.viewerId, isMatchmaker: !opts.viewerId };
    }
    const actorId = window.N2?.actor?.()?.id || null;
    const isMatchmaker = !window.N2?.selectedId?.();
    return { viewerId: actorId, isMatchmaker };
  }

  function getDailySummary(eng, opts = {}) {
    const target = eng || window.GameEngine;
    const { day } = opts;
    const { viewerId, isMatchmaker } = resolveViewer(opts);
    const rows = Array.isArray(target?.state?.r4AutonomySummary) ? target.state.r4AutonomySummary : [];
    return rows.filter(r => {
      if (day !== undefined && r.day !== day) return false;
      if (r.hidden && !isMatchmaker && (!viewerId || !r.knownToIds.includes(viewerId))) return false;
      return true;
    });
  }

  // Re-check slot, stateRef, epoch, day/period, master switch, and category before committing.
  function flushPendingTasks(eng) {
    const target = eng || window.GameEngine;
    const results = [];
    const batch = pendingTasks.splice(0, pendingTasks.length);
    for (const task of batch) {
      if (task.cancelled) {
        results.push({ id: task.id, ok: false, code: 'cancelled' });
        continue;
      }
      if (!isSandbox(target) || task.slot !== target.saveSlot || task.stateRef !== target.state) {
        results.push({ id: task.id, ok: false, code: 'stale_save' });
        continue;
      }
      if (task.epoch !== epoch) {
        results.push({ id: task.id, ok: false, code: 'stale_epoch' });
        continue;
      }
      const cfg = getConfig(target);
      if (!cfg.enabled || !cfg.categories[task.category]) {
        results.push({ id: task.id, ok: false, code: 'autonomy_disabled' });
        continue;
      }
      if (task.day !== target.state.day || task.period !== target.state.period) {
        results.push({ id: task.id, ok: false, code: 'stale_tick' });
        continue;
      }
      if (!canActFor(target, task.personId)) {
        results.push({ id: task.id, ok: false, code: 'player_protected' });
        continue;
      }
      if (typeof task.commit === 'function') {
        const out = task.commit(target.state);
        if (out && out.ok === false) {
          results.push({ id: task.id, ok: false, code: 'commit_rejected', msg: out.msg });
          continue;
        }
      }
      if (task.summary) recordDailySummary(target, task);
      results.push({ id: task.id, ok: true });
    }
    return results;
  }

  // Unified tick execution order: period -> day -> week -> month -> year -> appointment.
  // Deduplicates handlers per tick key so no duplicate events fire on the same day/period.
  function runTick(eng, {
    day = eng?.state?.day ?? 1,
    period = eng?.state?.period ?? 0,
    isWeekBoundary = false,
    isMonthBoundary = false,
    isYearBoundary = false,
    handlers = {}
  } = {}) {
    const target = eng || window.GameEngine;
    const executed = [];
    let executedKeys=histories.get(target.state);
    if(!executedKeys){
      executedKeys=new Set();
      histories.set(target.state,executedKeys);
    }
    const activePhases = ['period'];
    if (handlers.day) activePhases.push('day');
    if (isWeekBoundary) activePhases.push('week');
    if (isMonthBoundary) activePhases.push('month');
    if (isYearBoundary) activePhases.push('year');
    activePhases.push('appointment');

    for (const phase of activePhases) {
      const tickKey = `${target.saveSlot}:${day}:${period}:${phase}`;
      if (executedKeys.has(tickKey)) continue;
      if (executedKeys.size>=2048) executedKeys.delete(executedKeys.values().next().value);
      executedKeys.add(tickKey);
      if (typeof handlers[phase] === 'function') {
        handlers[phase](target.state, { phase, day, period });
      }
      executed.push(phase);
    }

    // Flush autonomous tasks only when in sandbox AND master switch enabled.
    const autonomyResults = (isSandbox(target) && getConfig(target).enabled)
      ? flushPendingTasks(target)
      : [];

    return { ok: true, executed, autonomyResults };
  }

  function resetTickHistory() {
    histories=new WeakMap();
  }

  function pendingCount() {
    return pendingTasks.length;
  }

  function getEpoch() {
    return epoch;
  }

  // Defensive strip for formal saves (never persist r4Autonomy into normal slot).
  function stripForFormalSave(payload) {
    if (!payload || typeof payload !== 'object') return payload;
    if (payload.saveMode !== 'practice') {
      delete payload.r4Autonomy;
      delete payload.r4AutonomySummary;
    }
    return payload;
  }

  window.R4Scheduler = {
    PHASES,
    CATEGORIES,
    defaultConfig,
    getConfig,
    setEnabled,
    setCategory, setIntervalDays,
    onExitSandbox,
    cancelPendingTasks,
    canActFor,
    enqueueAutonomyTask,
    flushPendingTasks,
    getDailySummary,
    runTick,
    resetTickHistory,
    pendingCount,
    getEpoch,
    stripForFormalSave
  };
})();
