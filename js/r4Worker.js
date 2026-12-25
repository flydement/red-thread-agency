'use strict';
// Phase 8 background compute layer (Web Worker + cooperative chunked fallback).
// Offloads M3Z1 compression, JSON export, read-only pair scoring, and statistics.
// Uses monotonic per-channel version numbers to discard stale results and supports
// cancellation without ever mutating game state or progress.
(() => {
  let forceFallback = false;
  let seq = 1;
  const channelVersion = new Map(); // channel -> latest version number
  const cancelledJobs = new Set();
  const statsCounters = { runs: 0, cancelled: 0, staleDropped: 0, lastMs: 0, lastUsedWorker: false };

  function resolvePakoUrl() {
    try {
      return new URL('js/vendor/pako-2.1.0.min.js', window.location.href).href;
    } catch {
      return '';
    }
  }

  // The engine supplies the two fully evaluated preferences. Keep the first tie.
  function bestPreference(scores) {
    let index=-1, score=-Infinity;
    for(let i=0;i<scores.length;i++){
      const [a,b]=scores[i];
      const value=((a+b)/2)*0.55+Math.min(a,b)*0.45;
      if(value>score){ index=i; score=value; }
    }
    return {index,score};
  }

  const WORKER_SOURCE = `
    const bestPreference = ${bestPreference.toString()};
    let pakoLoaded = false;
    function ensurePako(url) {
      if (pakoLoaded || typeof pako !== 'undefined') { pakoLoaded = true; return true; }
      if (!url || typeof importScripts !== 'function') return false;
      importScripts(url);
      pakoLoaded = typeof pako !== 'undefined';
      return pakoLoaded;
    }
    function packM3Z1(raw) {
      const limit = 32 * 1024 * 1024;
      const bytes = new TextEncoder().encode(raw);
      if (bytes.length > limit) throw new RangeError('存档超过本机压缩上限');
      const compressed = pako.deflate(bytes, { level: 1 });
      const chunks = [];
      for (let i = 0; i < compressed.length; i += 16384) {
        chunks.push(String.fromCharCode(...compressed.subarray(i, i + 16384)));
      }
      return 'M3Z1:' + btoa(chunks.join(''));
    }
    self.onmessage = function(ev) {
      const { id, task, payload, pakoUrl } = ev.data || {};
      const t0 = performance.now();
      try {
        let result;
        if (task === 'preference') {
          result=bestPreference(payload.scores);
        } else if (task === 'stats') {
          const members = Array.isArray(payload.members) ? payload.members : [];
          const byDistrict = Object.create(null);
          let male = 0, female = 0, other = 0, ageSum = 0, ageCount = 0;
          for (let i = 0; i < members.length; i++) {
            const m = members[i];
            if (!m) continue;
            const d = (typeof m.district === 'string' && m.district.trim()) ? m.district.trim() : '未知';
            byDistrict[d] = (byDistrict[d] || 0) + 1;
            if (m.gender === 'M') male++;
            else if (m.gender === 'F') female++;
            else other++;
            if (Number.isFinite(m.age)) { ageSum += m.age; ageCount++; }
          }
          result = {
            total: members.length,
            male, female, other,
            avgAge: ageCount ? Math.round((ageSum / ageCount) * 10) / 10 : 0,
            byDistrict
          };
        } else if (task === 'scorePairs') {
          const males = Array.isArray(payload.males) ? payload.males : [];
          const females = Array.isArray(payload.females) ? payload.females : [];
          const limit = Number.isInteger(payload.limit) && payload.limit > 0 ? payload.limit : 10;
          const scored = [];
          for (let i = 0; i < males.length; i++) {
            const a = males[i];
            if (!a || !a.id) continue;
            for (let j = 0; j < females.length; j++) {
              const b = females[j];
              if (!b || !b.id || a.id === b.id) continue;
              const ageGap = (Number.isFinite(a.age) && Number.isFinite(b.age)) ? Math.abs(a.age - b.age) : 5;
              const sameDistrict = (a.district && b.district && a.district === b.district) ? 10 : 0;
              const score = Math.max(0, Math.round(100 - ageGap * 3 + sameDistrict));
              scored.push({ maleId: a.id, femaleId: b.id, score });
            }
          }
          scored.sort((x, y) => (y.score - x.score) || (x.maleId < y.maleId ? -1 : x.maleId > y.maleId ? 1 : (x.femaleId < y.femaleId ? -1 : x.femaleId > y.femaleId ? 1 : 0)));
          result = scored.slice(0, limit);
        } else if (task === 'exportJson') {
          const raw = JSON.stringify(payload.data, null, payload.pretty ? 2 : undefined);
          result = { raw, chars: raw.length };
        } else if (task === 'compressSave') {
          if (!ensurePako(pakoUrl)) throw new Error('pako unavailable in worker');
          const raw = typeof payload.raw === 'string' ? payload.raw : JSON.stringify(payload.data);
          const packed = packM3Z1(raw);
          result = { packed, rawChars: raw.length, packedChars: packed.length };
        } else if (task === 'searchPeople') {
          const rows = Array.isArray(payload.people) ? payload.people : [];
          const q = String(payload.query || '').normalize('NFKC').toLowerCase().trim();
          const terms = q ? q.split(/\\s+/) : [];
          const starOnly = Boolean(payload.starOnly);
          const ids = [];
          for (let i = 0; i < rows.length; i++) {
            const p = rows[i];
            if (!p || !p.id) continue;
            if (starOnly && !p.starred) continue;
            if (!terms.length) { ids.push(p.id); continue; }
            const country = String(p.nationality || '').trim() || '中国';
            const text = String([p.name, country, country !== '中国' ? '外籍 外国人' : '', p.ethnicityTag || '', p.job, p.district, p.dossierGroup].join(' ')).normalize('NFKC').toLowerCase();
            let ok = true;
            for (let t = 0; t < terms.length; t++) { if (!text.includes(terms[t])) { ok = false; break; } }
            if (ok) ids.push(p.id);
          }
          result = { ids, total: ids.length };
        } else {
          throw new Error('Unknown task: ' + task);
        }
        self.postMessage({ id, ok: true, result, ms: Math.round(performance.now() - t0) });
      } catch (err) {
        self.postMessage({ id, ok: false, error: err && err.message ? err.message : String(err) });
      }
    };
  `;

  let worker = null;
  let workerUrl = null;
  const inflight = new Map(); // id -> { resolve, channel, version }

  function canUseWorker() {
    return !forceFallback &&
      typeof Worker === 'function' &&
      typeof Blob === 'function' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function';
  }

  function ensureWorker() {
    if (!canUseWorker()) return null;
    if (worker) return worker;
    try {
      const blob = new Blob([WORKER_SOURCE], { type: 'application/javascript' });
      workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      worker.onmessage = ev => {
        const { id, ok, result, error, ms } = ev.data || {};
        const pending = inflight.get(id);
        if (!pending) return;
        inflight.delete(id);
        if (cancelledJobs.has(id)) {
          cancelledJobs.delete(id);
          statsCounters.cancelled++;
          pending.resolve({ ok: false, cancelled: true, code: 'cancelled' });
          return;
        }
        if (channelVersion.get(pending.channel) !== pending.version) {
          statsCounters.staleDropped++;
          pending.resolve({ ok: false, cancelled: true, code: 'stale' });
          return;
        }
        statsCounters.lastMs = ms || 0;
        statsCounters.lastUsedWorker = true;
        if (ok) pending.resolve({ ok: true, result, ms: ms || 0, workerUsed: true, version: pending.version });
        else pending.resolve({ ok: false, code: 'worker_error', error });
      };
      worker.onerror = () => {
        for (const [id, pending] of inflight.entries()) {
          inflight.delete(id);
          pending.resolve({ ok: false, code: 'worker_error', error: 'Worker runtime error' });
        }
        disposeWorker();
      };
      return worker;
    } catch {
      disposeWorker();
      return null;
    }
  }

  function disposeWorker() {
    if (worker) {
      try { worker.terminate(); } catch { /* ignore */ }
      worker = null;
    }
    if (workerUrl) {
      try { URL.revokeObjectURL(workerUrl); } catch { /* ignore */ }
      workerUrl = null;
    }
  }

  function nextVersion(channel) {
    const v = (channelVersion.get(channel) || 0) + 1;
    channelVersion.set(channel, v);
    return v;
  }

  function cancelChannel(channel) {
    nextVersion(channel);
    let count = 0;
    for (const [id, pending] of inflight.entries()) {
      if (pending.channel === channel) {
        cancelledJobs.add(id);
        count++;
      }
    }
    return count;
  }

  function cancelJob(jobId) {
    cancelledJobs.add(jobId);
    const pending = inflight.get(jobId);
    if (pending) {
      inflight.delete(jobId);
      cancelledJobs.delete(jobId);
      statsCounters.cancelled++;
      pending.resolve({ ok: false, cancelled: true, code: 'cancelled' });
      return true;
    }
    return true;
  }

  async function runChunked(items, batchSize, stepFn, { isCancelled = () => false } = {}) {
    const size = Math.max(1, batchSize | 0);
    for (let i = 0; i < items.length; i += size) {
      if (isCancelled()) return { ok: false, cancelled: true, code: 'cancelled' };
      const end = Math.min(items.length, i + size);
      for (let j = i; j < end; j++) stepFn(items[j], j);
      if (end < items.length) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    return { ok: true };
  }

  function finishFallbackAbort(jobId) {
    const wasExplicit = cancelledJobs.has(jobId);
    if (wasExplicit) {
      cancelledJobs.delete(jobId);
      statsCounters.cancelled++;
      return { ok: false, cancelled: true, code: 'cancelled' };
    }
    statsCounters.staleDropped++;
    return { ok: false, cancelled: true, code: 'stale' };
  }

  function mainThreadPackM3Z1(raw) {
    const limit = 32 * 1024 * 1024;
    const bytes = new TextEncoder().encode(raw);
    if (bytes.length > limit) throw new RangeError('存档超过本机压缩上限');
    const compressed = window.pako.deflate(bytes, { level: 1 });
    const chunks = [];
    for (let i = 0; i < compressed.length; i += 16384) {
      chunks.push(String.fromCharCode(...compressed.subarray(i, i + 16384)));
    }
    return 'M3Z1:' + btoa(chunks.join(''));
  }

  async function fallbackExecute(task, payload, channel, version, jobId) {
    const t0 = performance.now();
    const isStale = () => cancelledJobs.has(jobId) || channelVersion.get(channel) !== version;

    if (task === 'preference') {
      if (isStale()) return finishFallbackAbort(jobId);
      return {ok:true,result:bestPreference(payload.scores),workerUsed:false,version};
    }
    if (task === 'stats') {
      const members = Array.isArray(payload.members) ? payload.members : [];
      const byDistrict = Object.create(null);
      let male = 0, female = 0, other = 0, ageSum = 0, ageCount = 0;
      const done = await runChunked(members, 200, m => {
        if (!m) return;
        const d = (typeof m.district === 'string' && m.district.trim()) ? m.district.trim() : '未知';
        byDistrict[d] = (byDistrict[d] || 0) + 1;
        if (m.gender === 'M') male++;
        else if (m.gender === 'F') female++;
        else other++;
        if (Number.isFinite(m.age)) { ageSum += m.age; ageCount++; }
      }, { isCancelled: isStale });
      if (!done.ok) return finishFallbackAbort(jobId);
      const ms = Math.round(performance.now() - t0);
      statsCounters.lastMs = ms;
      statsCounters.lastUsedWorker = false;
      return {
        ok: true, workerUsed: false, ms, version,
        result: {
          total: members.length, male, female, other,
          avgAge: ageCount ? Math.round((ageSum / ageCount) * 10) / 10 : 0,
          byDistrict
        }
      };
    }

    if (task === 'scorePairs') {
      const males = Array.isArray(payload.males) ? payload.males : [];
      const females = Array.isArray(payload.females) ? payload.females : [];
      const limit = Number.isInteger(payload.limit) && payload.limit > 0 ? payload.limit : 10;
      const scored = [];
      const done = await runChunked(males, 50, a => {
        if (!a || !a.id) return;
        for (let j = 0; j < females.length; j++) {
          const b = females[j];
          if (!b || !b.id || a.id === b.id) continue;
          const ageGap = (Number.isFinite(a.age) && Number.isFinite(b.age)) ? Math.abs(a.age - b.age) : 5;
          const sameDistrict = (a.district && b.district && a.district === b.district) ? 10 : 0;
          const score = Math.max(0, Math.round(100 - ageGap * 3 + sameDistrict));
          scored.push({ maleId: a.id, femaleId: b.id, score });
        }
      }, { isCancelled: isStale });
      if (!done.ok) return finishFallbackAbort(jobId);
      scored.sort((x, y) => (y.score - x.score) || (x.maleId < y.maleId ? -1 : x.maleId > y.maleId ? 1 : (x.femaleId < y.femaleId ? -1 : x.femaleId > y.femaleId ? 1 : 0)));
      const ms = Math.round(performance.now() - t0);
      statsCounters.lastMs = ms;
      statsCounters.lastUsedWorker = false;
      return { ok: true, workerUsed: false, ms, version, result: scored.slice(0, limit) };
    }

    if (task === 'exportJson') {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (isStale()) return finishFallbackAbort(jobId);
      const raw = JSON.stringify(payload.data, null, payload.pretty ? 2 : undefined);
      const ms = Math.round(performance.now() - t0);
      statsCounters.lastMs = ms;
      statsCounters.lastUsedWorker = false;
      return { ok: true, workerUsed: false, ms, version, result: { raw, chars: raw.length } };
    }

    if (task === 'compressSave') {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (isStale()) return finishFallbackAbort(jobId);
      const raw = typeof payload.raw === 'string' ? payload.raw : JSON.stringify(payload.data);
      const packed = mainThreadPackM3Z1(raw);
      const ms = Math.round(performance.now() - t0);
      statsCounters.lastMs = ms;
      statsCounters.lastUsedWorker = false;
      return { ok: true, workerUsed: false, ms, version, result: { packed, rawChars: raw.length, packedChars: packed.length } };
    }

    if (task === 'searchPeople') {
      const rows = Array.isArray(payload.people) ? payload.people : [];
      const q = String(payload.query || '').normalize('NFKC').toLowerCase().trim();
      const terms = q ? q.split(/\s+/) : [];
      const starOnly = Boolean(payload.starOnly);
      const ids = [];
      const done = await runChunked(rows, 200, p => {
        if (!p || !p.id) return;
        if (starOnly && !p.starred) return;
        if (!terms.length) { ids.push(p.id); return; }
        const country = String(p.nationality || '').trim() || '中国';
        const text = String([p.name, country, country !== '中国' ? '外籍 外国人' : '', p.ethnicityTag || '', p.job, p.district, p.dossierGroup].join(' ')).normalize('NFKC').toLowerCase();
        if (terms.every(word => text.includes(word))) ids.push(p.id);
      }, { isCancelled: isStale });
      if (!done.ok) return finishFallbackAbort(jobId);
      const ms = Math.round(performance.now() - t0);
      statsCounters.lastMs = ms;
      statsCounters.lastUsedWorker = false;
      return { ok: true, workerUsed: false, ms, version, result: { ids, total: ids.length } };
    }

    return { ok: false, code: 'unknown_task' };
  }

  function dispatch(task, payload, { channel = task } = {}) {
    statsCounters.runs++;
    const version = nextVersion(channel);
    const id = seq++;
    const w = ensureWorker();
    if (!w) {
      return { jobId: id, version, promise: fallbackExecute(task, payload, channel, version, id) };
    }
    const pakoUrl = task === 'compressSave' ? resolvePakoUrl() : '';
    const promise = new Promise(resolve => {
      inflight.set(id, { resolve, channel, version });
      try {
        w.postMessage({ id, task, payload, pakoUrl });
      } catch {
        inflight.delete(id);
        resolve(fallbackExecute(task, payload, channel, version, id));
      }
    });
    return { jobId: id, version, promise };
  }

  const computeStats = (members, opts) =>
    dispatch('stats', { members: (members || []).map(m => ({ district: m?.district, gender: m?.gender, age: m?.age })) }, opts);

  const searchPeople = (people, { query = '', starOnly = false, ...opts } = {}) =>
    dispatch('searchPeople', {
      people: (people || []).map(p => ({ id: p?.id, name: p?.name, nationality: p?.nationality, ethnicityTag: p?.ethnicityTag, job: p?.job, district: p?.district, dossierGroup: p?.dossierGroup, starred: Boolean(p?.starred) })),
      query,
      starOnly
    }, opts);

  const scorePairs = (males, females, { limit = 10, ...opts } = {}) =>
    dispatch('scorePairs', {
      males: (males || []).map(m => ({ id: m?.id, age: m?.age, district: m?.district })),
      females: (females || []).map(f => ({ id: f?.id, age: f?.age, district: f?.district })),
      limit
    }, opts);

  const exportJson = (data, { pretty = false, ...opts } = {}) =>
    dispatch('exportJson', { data, pretty }, opts);

  const compressSave = (rawOrData, opts) =>
    dispatch('compressSave', typeof rawOrData === 'string' ? { raw: rawOrData } : { data: rawOrData }, opts);

  function setForceFallback(flag) {
    forceFallback = Boolean(flag);
    if (forceFallback) disposeWorker();
  }

  function capabilities() {
    return { workerSupported: typeof Worker === 'function', forceFallback, activeWorker: Boolean(worker) };
  }

  function metrics() {
    return { ...statsCounters, inflight: inflight.size };
  }

  window.R4Worker = {
    bestPreference,
    rankPreferences: scores=>dispatch('preference',{scores},{channel:'recommendation'}),
    computeStats,
    searchPeople,
    scorePairs,
    exportJson,
    compressSave,
    runChunked,
    cancelChannel,
    cancelJob,
    setForceFallback,
    capabilities,
    metrics,
    disposeWorker
  };
})();
