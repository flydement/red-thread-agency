'use strict';
// Phase 4 transaction & post-commit event coordinator.
// Guarantees atomic state transition -> validation -> durable commit -> event/refresh
// with rollback on mutation error, validation failure, quota error, or tab conflict,
// plus in-flight and idempotency guards against duplicate clicks/charges/rewards.
(() => {
  const TX_DOMAINS = Object.freeze([
    'order', 'charge', 'match', 'marriage', 'divorce', 'relation', 'birth'
  ]);
  const MAX_DEDUPE_KEYS = 500;

  let txState = 'idle'; // 'idle' | 'pending' | 'committed' | 'failed' | 'conflict'
  let lastAction = '';
  let lastError = null;
  const inFlight = new Set();
  // Draft objects are transient. Keep completed/cancelled drafts out of saves.
  const phases = new WeakMap();
  const phaseOf = draft => phases.get(draft) || 'draft';
  function cancelDraft(draft) {
    if (!draft || !['draft','failed'].includes(phaseOf(draft))) return false;
    phases.set(draft,'cancelled');
    return true;
  }
  const committedKeys = new Set();
  const committedOrder = [];

  function setStatus(next, action, error = null) {
    txState = next;
    lastAction = action || '';
    lastError = error;
    try {
      window.dispatchEvent(new CustomEvent('r4-tx-state', {
        detail: { state: txState, action: lastAction, error: lastError, inFlightCount: inFlight.size }
      }));
    } catch { /* non-browser or listener error must not break tx return */ }
  }

  function status() {
    return {
      state: txState,
      lastAction,
      lastError,
      inFlightCount: inFlight.size
    };
  }

  function rememberCommittedKey(key) {
    if (!key || committedKeys.has(key)) return;
    committedKeys.add(key);
    committedOrder.push(key);
    if (committedOrder.length > MAX_DEDUPE_KEYS) {
      committedKeys.delete(committedOrder.shift());
    }
  }

  function clearCommittedKeys() {
    committedKeys.clear();
    committedOrder.length = 0;
  }

  const validId = id => typeof id === 'string' ? id.trim().length > 0 : Number.isSafeInteger(id);

  function validateFinance(state) {
    if (!Number.isFinite(state?.money)) {
      return { ok: false, msg: '账目余额异常，已回滚本次操作。' };
    }
    if (state.stats) {
      if (state.stats.totalIncome !== undefined && !Number.isFinite(state.stats.totalIncome)) {
        return { ok: false, msg: '累计收入异常，已回滚本次操作。' };
      }
      if (state.stats.totalExpense !== undefined && !Number.isFinite(state.stats.totalExpense)) {
        return { ok: false, msg: '累计支出异常，已回滚本次操作。' };
      }
    }
    return { ok: true };
  }

  function validateTwoSidedPairs(state) {
    for (const key of ['friends', 'dating', 'marriages']) {
      const list = state?.[key];
      if (!Array.isArray(list)) continue;
      for (const row of list) {
        if (!row || row.archived) continue;
        const a = row.male?.id;
        const b = row.female?.id;
        if (!validId(a) || !validId(b) || a === b) {
          return { ok: false, msg: '关系双方数据不完整或指向同一人，已回滚本次操作。' };
        }
      }
    }
    return { ok: true };
  }

  function restoreSnapshot(eng, prevStateJson, prevUid) {
    eng.state = JSON.parse(prevStateJson);
    eng.uid = prevUid;
    window.R4Index?.invalidate?.(eng);
  }

  function run(domain, optsOrMutate, maybeMutate) {
    const opts = typeof optsOrMutate === 'function' ? {} : (optsOrMutate || {});
    const mutate = typeof optsOrMutate === 'function' ? optsOrMutate : maybeMutate;
    const eng = opts.engine || window.GameEngine;
    const actionName = String(opts.action || domain || 'tx');
    const lockKey = String(opts.lockKey || actionName);
    const dedupeKey = opts.dedupeKey ? String(opts.dedupeKey) : '';

    if (typeof mutate !== 'function') {
      return { ok: false, state: 'failed', code: 'invalid_mutate', msg: '缺少事务操作函数。' };
    }
    if (!eng?.state) {
      return { ok: false, state: 'failed', code: 'no_state', msg: '游戏尚未初始化。' };
    }
    if (inFlight.has(lockKey)) {
      return {
        ok: false, state: 'pending', code: 'duplicate_in_flight',
        msg: '操作正在处理中，请勿重复提交。'
      };
    }
    if (dedupeKey && committedKeys.has(dedupeKey)) {
      return {
        ok: false, state: 'committed', code: 'duplicate_committed',
        msg: '该操作已完成，未重复执行。'
      };
    }

    inFlight.add(lockKey);
    setStatus('pending', actionName, null);

    const prevUid = eng.uid;
    let prevStateJson;
    try {
      prevStateJson = JSON.stringify(eng.state);
    } catch (error) {
      inFlight.delete(lockKey);
      setStatus('failed', actionName, error?.message || 'snapshot_error');
      return { ok: false, state: 'failed', code: 'snapshot_error', msg: '无法创建事务回滚快照。' };
    }

    let committed = false, value;
    const queuedEvents = [];
    const bufferedEngineEmits = [];
    const prevDefer = Boolean(eng.deferBatchSave);
    const hasOwnEmit = Object.prototype.hasOwnProperty.call(eng, 'emit');
    const origEmit = eng.emit;
    const ctx = {
      engine: eng,
      state: eng.state,
      emit(event, payload) {
        queuedEvents.push([event, payload]);
      }
    };

    const restoreHooks = () => {
      eng.deferBatchSave = prevDefer;
      if (hasOwnEmit) eng.emit = origEmit;
      else delete eng.emit;
    };

    try {
      eng.deferBatchSave = true;
      eng.emit = function(eventType, payload) {
        bufferedEngineEmits.push([eventType, payload]);
      };

      value = mutate(ctx);
      if (value && typeof value === 'object' && value.ok === false) {
        restoreHooks();
        restoreSnapshot(eng, prevStateJson, prevUid);
        setStatus('failed', actionName, value.msg || 'rejected');
        return { ...value, ok: false, state: 'failed', rolledBack: true, eventsEmitted: 0 };
      }

      // Built-in domain safety checks (finance + no one-sided active pairs)
      const fin = validateFinance(eng.state);
      if (!fin.ok) {
        restoreHooks();
        restoreSnapshot(eng, prevStateJson, prevUid);
        setStatus('failed', actionName, fin.msg);
        return { ok: false, state: 'failed', code: 'validation_failed', rolledBack: true, msg: fin.msg, eventsEmitted: 0 };
      }
      const pairs = validateTwoSidedPairs(eng.state);
      if (!pairs.ok) {
        restoreHooks();
        restoreSnapshot(eng, prevStateJson, prevUid);
        setStatus('failed', actionName, pairs.msg);
        return { ok: false, state: 'failed', code: 'validation_failed', rolledBack: true, msg: pairs.msg, eventsEmitted: 0 };
      }
      if (typeof opts.validate === 'function') {
        const custom = opts.validate(eng.state, value);
        if (custom === false || (custom && custom.ok === false)) {
          const msg = (custom && custom.msg) || '业务校验未通过，已回滚本次操作。';
          restoreHooks();
          restoreSnapshot(eng, prevStateJson, prevUid);
          setStatus('failed', actionName, msg);
          return { ok: false, state: 'failed', code: 'validation_failed', rolledBack: true, msg, eventsEmitted: 0 };
        }
      }

      restoreHooks();

      // Durable commit BEFORE any notification or UI refresh
      if (!eng.fastForwarding && !eng.deferBatchSave) {
        if(opts.stageProgress){
          // Advancing the calendar also stages budget, wallet, town week and growth.
          if(!eng.saveGame({throwOnError:true}))throw new Error('本次进度未能保存。');
        }else{
          const serialized = JSON.stringify(eng.savePayload());
          eng.writeLiveSave(serialized);
        }
      }

      committed = true;
      if (dedupeKey) rememberCommittedKey(dedupeKey);
      window.R4Index?.invalidate?.(eng);

      // Post-commit events & callbacks only after durable commit succeeded
      let eventsEmitted = 0;
      for (const [ev, payload] of bufferedEngineEmits) {
        eng.emit?.(ev, payload);
        eventsEmitted++;
      }
      if (Array.isArray(opts.events)) {
        for (const [ev, payload] of opts.events) {
          eng.emit?.(ev, payload === undefined ? eng.state : payload);
          eventsEmitted++;
        }
      }
      for (const [ev, payload] of queuedEvents) {
        eng.emit?.(ev, payload === undefined ? eng.state : payload);
        eventsEmitted++;
      }
      if (typeof opts.onCommit === 'function') {
        opts.onCommit(value, eng.state);
      }

      setStatus('committed', actionName, null);
      return { ok: true, state: 'committed', domain, value, eventsEmitted };
    } catch (error) {
      // A failing observer cannot undo an already durable save.
      if (committed) {
        setStatus('committed', actionName, error.message);
        return {ok:true, state:'committed', domain, value, notificationError:error.message};
      }
      restoreHooks();
      restoreSnapshot(eng, prevStateJson, prevUid);
      const isConflict = Boolean(error?.saveConflict);
      const code = isConflict ? 'conflict' : 'storage';
      const nextState = isConflict ? 'conflict' : 'failed';
      const msg = error?.message || '写入失败，已回滚本次操作。';
      try {
        window.dispatchEvent(new CustomEvent('m349-save-state', {
          detail: { ok: false, reason: isConflict ? 'conflict' : 'storage' }
        }));
      } catch { /* ignore */ }
      setStatus(nextState, actionName, msg);
      return { ok: false, state: nextState, code, rolledBack: true, msg, eventsEmitted: 0 };
    } finally {
      restoreHooks();
      inFlight.delete(lockKey);
    }
  }

  // Domain helpers for order, charge, match, marriage, divorce, relation, birth
  const runOrder = (opts, fn) => run('order', opts, fn);
  const runCharge = (opts, fn) => run('charge', opts, fn);
  const runMatch = (opts, fn) => run('match', opts, fn);
  const runMarriage = (opts, fn) => run('marriage', opts, fn);
  const runDivorce = (opts, fn) => run('divorce', opts, fn);
  const runRelation = (opts, fn) => run('relation', opts, fn);
  const runBirth = (opts, fn) => run('birth', opts, fn);

  function captureFields(targets) {
    const entries = [];
    for (const [obj, fields] of targets || []) {
      if (!obj) continue;
      for (const field of fields || []) {
        entries.push([obj, field, Object.hasOwn(obj, field), obj[field]]);
      }
    }
    return entries;
  }

  function restoreFields(entries) {
    for (const [obj, field, had, value] of entries || []) {
      if (!obj) continue;
      if (had) obj[field] = value;
      else delete obj[field];
    }
  }

  // Unified batch settlement coordinator for venues with independent rules:
  // lockKey guard -> capture snapshot -> apply -> save() -> rollback on failure/throw -> onCommit.
  function runBatch(venue, opts = {}) {
    const lockKey = String(opts.lockKey || `batch:${venue || 'venue'}`);
    if (inFlight.has(lockKey)) {
      return { ok: false, state: 'pending', code: 'duplicate_in_flight', msg: '正在结算中，请勿重复提交。' };
    }
    const draft = opts.draft;
    if (draft && !['draft','failed'].includes(phaseOf(draft))) {
      return {ok:false, code:'inactive_draft', msg:'本场正在处理、已取消或已完成。'};
    }
    const save = opts.save ?? window.N2?.save?.bind(window.N2);
    if (typeof save !== 'function' || typeof opts.apply !== 'function') {
      return { ok:false, code:'missing_handler', msg:'结算或存档功能暂不可用，未执行本场操作。' };
    }
    const snap = captureFields(opts.snapshotTargets);
    const fail = (code, msg, result) => {
      if (draft) phases.set(draft, 'failed');
      restoreFields(snap);
      try { opts.onRollback?.(); }
      catch {
        setStatus('failed', lockKey, '恢复未完成，请重新读档。');
        return { ok:false, code:'rollback_failed', rolledBack:false, msg:'恢复未完成，请重新读档。' };
      }
      setStatus('failed', lockKey, msg);
      return { ...result, ok:false, rolledBack:true, code, msg };
    };
    if (draft) phases.set(draft,'pending');
    inFlight.add(lockKey);
    setStatus('pending', lockKey, null);
    try {
      let result, saved;
      try {
        result = opts.apply({ captureFields, restoreFields });
      } catch (err) {
        return fail('apply_throw', opts.errorMsg?.(err) || '结算异常，已恢复原状态。');
      }
      if (!result || result.ok === false) {
        return fail(result?.code || 'apply_failed', result?.msg || '结算未完成，已恢复原状态。', result);
      }
      try {
        saved = save();
      } catch (err) {
        return fail('save_throw', opts.errorMsg?.(err) || '存档未成功，已恢复原状态。');
      }
      if (saved !== true && saved?.ok !== true) {
        return fail('save_false', opts.failMsg || '存档未成功，已恢复原状态。');
      }
      if (draft) phases.set(draft,'committed');
      // A committed write cannot be undone by restoring in-memory fields.
      setStatus('committed', lockKey, null);
      try {
        opts.onCommit?.(result);
      } catch {
        return { ...result, ok:true, code:'post_commit_error', msg:'结算已保存，界面刷新失败，请重新读档，勿重复提交。' };
      }
      return { ...result, ok:true };
    } finally {
      inFlight.delete(lockKey);
    }
  }

  // Test/diagnostic helper to inspect active locks
  const isLocked = key => inFlight.has(String(key));

  window.R4Tx = {
    TX_DOMAINS,
    status,
    isLocked,
    clearCommittedKeys,
    validateFinance,
    validateTwoSidedPairs,
    captureFields,
    restoreFields,
    phaseOf, cancelDraft, runBatch,
    run,
    runOrder,
    runCharge,
    runMatch,
    runMarriage,
    runDivorce,
    runRelation,
    runBirth
  };
})();
