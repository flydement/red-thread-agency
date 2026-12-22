'use strict';
// Phase 5 IndexedDB partitioned storage (sandbox trial first).
// Isolates practice vs normal slots, supports incremental partition writes,
// copy->verify->switch migration with interruption recovery, cross-tab rev
// conflict detection, explicit unavailable-DB errors (no silent stale fallback),
// and safe rollback exporting the latest snapshot before reverting.
(() => {
  const DB_NAME = 'red-thread-r4-store';
  const DB_VERSION = 1;
  const PARTITION_KEYS = Object.freeze(['core', 'members', 'relations', 'private', 'logs']);
  const RELATION_FIELDS = ['friends', 'dating', 'marriages', 'platonicFriends', 'independentChildren', 'childLifeArchive'];
  const PRIVATE_FIELDS = [
    'anonymousCounts', 'anonymousShared144', 'anonymousPrefs151', 'anonymousVenueHistory',
    'privateCompanionSocial', 'privateCompanionThreads', 'secretFamilyRecords',
    'relationshipDeskArchive', 'monasticLife', 'monastic', 'n2'
  ];
  const LOG_FIELDS = ['history', 'letters', 'mail', 'logs', 'chronicle', 'events', 'achievements'];

  const lastPartitions = new Map(); // slot -> Map<partKey, jsonString>
  let dbPromise = null;
  let forceUnavailable = false; // diagnostic/test hook

  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function validSlot(slot) {
    return slot === 'practice' || slot === 'normal';
  }

  function unavailableError(detail = '') {
    return {
      ok: false,
      code: 'idb_unavailable',
      msg: `IndexedDB 不可用${detail ? '（' + detail + '）' : ''}，已禁止无提示加载过期副本。请检查浏览器权限或先导出备份。`
    };
  }

  function openDb() {
    if (forceUnavailable || typeof indexedDB === 'undefined' || !indexedDB) {
      return Promise.reject(new Error('idb_unavailable'));
    }
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        let req;
        try {
          req = indexedDB.open(DB_NAME, DB_VERSION);
        } catch (err) {
          reject(err);
          return;
        }
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'slot' });
          if (!db.objectStoreNames.contains('partitions')) db.createObjectStore('partitions', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('snapshots')) db.createObjectStore('snapshots', { keyPath: 'id' });
        };
        req.onerror = () => reject(req.error || new Error('open_failed'));
        req.onblocked = () => reject(new Error('blocked'));
        req.onsuccess = () => resolve(req.result);
      }).catch(err => {
        dbPromise = null;
        throw err;
      });
    }
    return dbPromise;
  }

  function splitPayload(payload) {
    const core = {};
    const members = {};
    const relations = {};
    const priv = {};
    const logs = {};

    const relSet = new Set(RELATION_FIELDS);
    const privSet = new Set(PRIVATE_FIELDS);
    const logSet = new Set(LOG_FIELDS);

    for (const [k, v] of Object.entries(payload || {})) {
      if (k === 'members' || k === 'walkIns' || k === 'sceneCandidates') {
        members[k] = v;
      } else if (relSet.has(k)) {
        relations[k] = v;
      } else if (privSet.has(k)) {
        priv[k] = v;
      } else if (logSet.has(k)) {
        logs[k] = v;
      } else {
        core[k] = v;
      }
    }
    return { core, members, relations, private: priv, logs };
  }

  function joinPartitions(parts) {
    const merged = {};
    for (const key of PARTITION_KEYS) {
      const slice = parts[key];
      if (slice && typeof slice === 'object') Object.assign(merged, slice);
    }
    return merged;
  }

  function partitionId(slot, key) {
    return `${slot}:${key}`;
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error || new Error('tx_aborted'));
      tx.onerror = () => reject(tx.error || new Error('tx_error'));
    });
  }

  function reqPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('req_error'));
    });
  }

  async function getMeta(slot) {
    if (!validSlot(slot)) return { ok: false, code: 'invalid_slot', msg: '无效档位' };
    let db;
    try { db = await openDb(); }
    catch (err) { return unavailableError(err?.message); }
    const tx = db.transaction('meta', 'readonly');
    const meta = await reqPromise(tx.objectStore('meta').get(slot));
    return { ok: true, meta: meta || null };
  }

  async function readSlot(slot) {
    if (!validSlot(slot)) return { ok: false, code: 'invalid_slot', msg: '无效档位' };
    let db;
    try { db = await openDb(); }
    catch (err) { return unavailableError(err?.message); }

    const tx = db.transaction(['meta', 'partitions', 'snapshots'], 'readonly');
    const meta = await reqPromise(tx.objectStore('meta').get(slot));
    if (!meta) return { ok: false, code: 'absent', msg: '新库中尚无该档位数据。' };
    if (meta.status === 'migrating') {
      return {
        ok: false, code: 'migration_interrupted', meta,
        msg: '检测到上次迁移未完成，已停止读取残缺数据，请执行中断恢复。'
      };
    }
    if (meta.status === 'rolled_back') {
      return {
        ok: false, code: 'rolled_back', meta,
        msg: '该档位已回退至旧存储，请从旧存储或导出快照继续。'
      };
    }

    const parts = {};
    const cache = new Map();
    const store = tx.objectStore('partitions');
    for (const key of PARTITION_KEYS) {
      const row = await reqPromise(store.get(partitionId(slot, key)));
      const json = row?.json ?? '{}';
      parts[key] = JSON.parse(json);
      cache.set(key, json);
    }
    const payload = joinPartitions(parts);
    const fullRaw = JSON.stringify(payload);
    const checksum = fnv1a(fullRaw);
    if (meta.checksum && checksum !== meta.checksum) {
      return {
        ok: false, code: 'checksum_mismatch', meta,
        msg: '数据库分区校验不一致，已拒绝加载并建议从快照恢复。'
      };
    }
    lastPartitions.set(slot, { rev: meta.rev, map: cache });
    return { ok: true, meta, payload, raw: fullRaw, checksum };
  }

  async function migrateFromLegacy(slot, rawOrPacked, { sourceKey = '', simulateInterrupt = false } = {}) {
    if (!validSlot(slot)) return { ok: false, code: 'invalid_slot', msg: '无效档位' };
    const decoded = window.R4Save?.decode ? window.R4Save.decode(rawOrPacked) : { ok: true, raw: String(rawOrPacked), parsed: JSON.parse(rawOrPacked) };
    if (!decoded.ok) return { ok: false, code: 'decode_error', msg: decoded.error || '旧档解码失败' };

    let db;
    try { db = await openDb(); }
    catch (err) { return unavailableError(err?.message); }

    const parsed = decoded.parsed;
    const parts = splitPayload(parsed);
    const canonicalRaw = JSON.stringify(joinPartitions(parts));
    const checksum = fnv1a(canonicalRaw);
    const now = Date.now();

    // Step 1: mark migrating + persist pre_migration backup (original untouched string)
    {
      const tx = db.transaction(['meta', 'snapshots'], 'readwrite');
      tx.objectStore('meta').put({
        slot, status: 'migrating', rev: 0, updatedAt: now,
        schemaVersion: parsed.saveSchemaVersion ?? 2,
        sourceKey, checksum: null, partitions: [...PARTITION_KEYS], writer: 'legacy'
      });
      tx.objectStore('snapshots').put({
        id: `${slot}:pre_migration`, slot, time: now, raw: decoded.raw
      });
      await txDone(tx);
    }

    if (simulateInterrupt) {
      return { ok: false, code: 'migration_interrupted', msg: '模拟迁移中断，状态停留在 migrating。' };
    }

    // Step 2: write all partitions + latest snapshot
    const cache = new Map();
    {
      const tx = db.transaction(['partitions', 'snapshots'], 'readwrite');
      const pStore = tx.objectStore('partitions');
      for (const key of PARTITION_KEYS) {
        const json = JSON.stringify(parts[key]);
        cache.set(key, json);
        pStore.put({ id: partitionId(slot, key), slot, part: key, json, updatedAt: now });
      }
      tx.objectStore('snapshots').put({
        id: `${slot}:latest`, slot, time: now, raw: canonicalRaw
      });
      await txDone(tx);
    }

    // Step 3: re-read & verify checksum before switching writer to idb
    {
      const tx = db.transaction('partitions', 'readonly');
      const pStore = tx.objectStore('partitions');
      const verified = {};
      for (const key of PARTITION_KEYS) {
        const row = await reqPromise(pStore.get(partitionId(slot, key)));
        verified[key] = JSON.parse(row?.json ?? '{}');
      }
      const verifiedChecksum = fnv1a(JSON.stringify(joinPartitions(verified)));
      if (verifiedChecksum !== checksum) {
        return { ok: false, code: 'verify_failed', msg: '迁移校验失败，未切换写入端。' };
      }
    }

    // Step 4: switch active writer to idb
    const meta = {
      slot, status: 'active', rev: 1, updatedAt: now,
      schemaVersion: parsed.saveSchemaVersion ?? 2,
      sourceKey, checksum, partitions: [...PARTITION_KEYS], writer: 'idb'
    };
    {
      const tx = db.transaction('meta', 'readwrite');
      tx.objectStore('meta').put(meta);
      await txDone(tx);
    }
    lastPartitions.set(slot, { rev: 1, map: cache });
    return { ok: true, slot, rev: 1, checksum, meta, msg: '已复制旧档到 IndexedDB 并通过校验，已切换至新库写入。' };
  }

  async function recoverInterrupted(slot) {
    if (!validSlot(slot)) return { ok: false, code: 'invalid_slot', msg: '无效档位' };
    let db;
    try { db = await openDb(); }
    catch (err) { return unavailableError(err?.message); }

    const tx = db.transaction('snapshots', 'readonly');
    const pre = await reqPromise(tx.objectStore('snapshots').get(`${slot}:pre_migration`));
    if (!pre?.raw) {
      return { ok: false, code: 'no_backup', msg: '未找到迁移前快照，无法自动恢复。' };
    }
    return migrateFromLegacy(slot, pre.raw, { sourceKey: 'recovered_pre_migration' });
  }

  async function writeIncremental(slot, payload, expectedRev) {
    if (!validSlot(slot)) return { ok: false, code: 'invalid_slot', msg: '无效档位' };
    let db;
    try { db = await openDb(); }
    catch (err) { return unavailableError(err?.message); }

    const parts = splitPayload(payload);
    const prevEntry = lastPartitions.get(slot) || null;
    const serialized = {};
    for (const key of PARTITION_KEYS) {
      serialized[key] = JSON.stringify(parts[key]);
    }

    const canonicalRaw = JSON.stringify(joinPartitions(parts));
    const checksum = fnv1a(canonicalRaw);
    const now = Date.now();

    let conflict = false;
    let currentRev = null;

    const tx = db.transaction(['meta', 'partitions', 'snapshots'], 'readwrite');
    const metaStore = tx.objectStore('meta');
    const existingMeta = await reqPromise(metaStore.get(slot));
    if (!existingMeta || existingMeta.status !== 'active') {
      tx.abort();
      await txDone(tx).catch(() => {});
      return { ok: false, code: 'not_active', msg: '该档位尚未启用 IndexedDB 主存储。' };
    }
    currentRev = existingMeta.rev;
    if (expectedRev !== undefined && currentRev !== expectedRev) {
      conflict = true;
      tx.abort();
      await txDone(tx).catch(() => {});
      return {
        ok: false, code: 'conflict', currentRev, expectedRev,
        msg: '数据库存档已在其他页面更新，本页未覆盖。请先导出本页进度。'
      };
    }

    // Only skip unchanged partitions if local cache matches the exact DB revision.
    const canDiff = Boolean(prevEntry && prevEntry.rev === currentRev);
    const writtenPartitions = [];
    const skippedPartitions = [];
    for (const key of PARTITION_KEYS) {
      if (canDiff && prevEntry.map.get(key) === serialized[key]) skippedPartitions.push(key);
      else writtenPartitions.push(key);
    }

    const pStore = tx.objectStore('partitions');
    for (const key of writtenPartitions) {
      pStore.put({ id: partitionId(slot, key), slot, part: key, json: serialized[key], updatedAt: now });
    }
    const nextRev = currentRev + 1;
    const nextMeta = {
      ...existingMeta,
      rev: nextRev,
      updatedAt: now,
      schemaVersion: payload.saveSchemaVersion ?? existingMeta.schemaVersion,
      checksum
    };
    metaStore.put(nextMeta);
    tx.objectStore('snapshots').put({ id: `${slot}:latest`, slot, time: now, raw: canonicalRaw });
    await txDone(tx);

    const nextCache = new Map();
    for (const key of PARTITION_KEYS) nextCache.set(key, serialized[key]);
    lastPartitions.set(slot, { rev: nextRev, map: nextCache });

    return { ok: true, slot, rev: nextRev, writtenPartitions, skippedPartitions, checksum, conflict };
  }

  async function exportLatestSnapshot(slot) {
    if (!validSlot(slot)) return { ok: false, code: 'invalid_slot', msg: '无效档位' };
    let db;
    try { db = await openDb(); }
    catch (err) { return unavailableError(err?.message); }

    const tx = db.transaction('snapshots', 'readonly');
    const row = await reqPromise(tx.objectStore('snapshots').get(`${slot}:latest`));
    if (!row?.raw) return { ok: false, code: 'absent', msg: '尚无最新快照。' };
    return { ok: true, slot, time: row.time, raw: row.raw };
  }

  async function rollbackToLegacy(slot) {
    if (!validSlot(slot)) return { ok: false, code: 'invalid_slot', msg: '无效档位' };
    let db;
    try { db = await openDb(); }
    catch (err) { return unavailableError(err?.message); }

    const snap = await exportLatestSnapshot(slot);
    if (!snap.ok) return snap;

    const tx = db.transaction('meta', 'readwrite');
    const metaStore = tx.objectStore('meta');
    const meta = await reqPromise(metaStore.get(slot));
    if (meta) {
      meta.status = 'rolled_back';
      meta.writer = 'legacy';
      meta.updatedAt = Date.now();
      metaStore.put(meta);
    }
    await txDone(tx);
    lastPartitions.delete(slot);
    return {
      ok: true, slot, latestSnapshot: snap.raw,
      msg: '已导出最新进度快照并标记回退至旧存储，新进度不会丢失。'
    };
  }

  function setForceUnavailable(flag) {
    forceUnavailable = Boolean(flag);
    if (forceUnavailable) dbPromise = null;
  }

  async function clearForTest() {
    lastPartitions.clear();
    if (dbPromise) {
      try { (await dbPromise).close(); } catch { /* ignore */ }
      dbPromise = null;
    }
    if (typeof indexedDB !== 'undefined' && indexedDB?.deleteDatabase) {
      await new Promise(resolve => {
        const req = indexedDB.deleteDatabase(DB_NAME);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    }
  }

  window.R4Idb = {
    matches(raw, canonical) {
      return JSON.stringify(joinPartitions(splitPayload(JSON.parse(raw)))) === canonical;
    },
    DB_NAME,
    PARTITION_KEYS,
    getMeta,
    readSlot,
    migrateFromLegacy,
    recoverInterrupted,
    writeIncremental,
    exportLatestSnapshot,
    rollbackToLegacy,
    setForceUnavailable,
    clearForTest
  };
})();
