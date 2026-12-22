'use strict';
// Phase 3 unified save interface & idempotent migration layer.
// Handles plain JSON, M3Z1 compressed slots, sandbox snapshots, files, and cloud sync
// with schema versioning, pre-migration backup, read-only preflight, future-version
// read-only protection, and rollback on failure.
(() => {
  const SCHEMA_VERSION = 2;
  const PRE_MIGRATE_PREFIX = 'red_thread_agency_a5_premigrate_v1:';
  const SOURCES = Object.freeze(['json', 'compressed', 'snapshot', 'file', 'cloud']);

  const clone = value => JSON.parse(JSON.stringify(value));
  const isPlainObj = v => Boolean(v && typeof v === 'object' && !Array.isArray(v));

  function detectVersion(parsed) {
    if (!isPlainObj(parsed)) return NaN;
    if (parsed.saveSchemaVersion === undefined || parsed.saveSchemaVersion === null) return 0;
    const v = Number(parsed.saveSchemaVersion);
    return Number.isInteger(v) && v >= 0 ? v : NaN;
  }

  function decode(input) {
    if (isPlainObj(input)) {
      try {
        const raw = JSON.stringify(input);
        const parsed = JSON.parse(raw);
        return { ok: true, format: 'object', raw, parsed, version: detectVersion(parsed) };
      } catch (error) {
        return { ok: false, format: 'object', error: error?.message || '存档对象无法序列化' };
      }
    }
    if (typeof input !== 'string' || !input.length) {
      return { ok: false, format: 'unknown', error: '存档内容为空或格式不正确' };
    }
    const isCompressed = input.startsWith('M3Z1:');
    const format = isCompressed ? 'compressed' : 'json';
    let raw = input;
    if (isCompressed) {
      try {
        if (!window.M3Storage?.decode) throw new Error('压缩解码器不可用');
        raw = window.M3Storage.decode(input);
      } catch (error) {
        return { ok: false, format, error: error?.message || '压缩存档不完整' };
      }
    }
    try {
      const parsed = JSON.parse(raw);
      if (!isPlainObj(parsed)) {
        return { ok: false, format, error: '存档顶层必须是 JSON 对象' };
      }
      return { ok: true, format, raw, parsed, version: detectVersion(parsed) };
    } catch (error) {
      return { ok: false, format, error: error?.message || '存档 JSON 解析失败' };
    }
  }

  // Step-by-step, pure, idempotent migrations.
  // Never merge or delete relationships, private fields, snapshots, or person records.
  // Never embed timestamps or non-deterministic fields so migrate(migrate(x)) === migrate(x).
  const MIGRATIONS = {
    0: data => {
      if (!Array.isArray(data.members)) data.members = [];
      if (!Array.isArray(data.walkIns)) data.walkIns = [];
      if (!Array.isArray(data.friends)) data.friends = [];
      if (!Array.isArray(data.dating)) data.dating = [];
      if (!Array.isArray(data.marriages)) data.marriages = [];
      if (!isPlainObj(data.sceneCandidates)) data.sceneCandidates = {};
      if (!Array.isArray(data.staff)) data.staff = [];
      if (!Array.isArray(data.alliances)) data.alliances = [];
      if (!isPlainObj(data.reputation)) data.reputation = {};
      if (!isPlainObj(data.stats)) data.stats = {};
      data.saveSchemaVersion = 1;
      return data;
    },
    1: data => {
      if (data.saveMode !== 'practice' && data.saveMode !== 'normal') {
        data.saveMode = 'normal';
      }
      if (!Number.isSafeInteger(data.nextUid) || data.nextUid < 1) {
        data.nextUid = 1;
      }
      data.saveSchemaVersion = 2;
      return data;
    }
  };

  function isFutureVersion(version) {
    return Number.isInteger(version) && version > SCHEMA_VERSION;
  }

  function preflight(input, opts = {}) {
    const eng = opts.engine || window.GameEngine;
    const decoded = decode(input);
    if (!decoded.ok) {
      return {
        ok: false, readonly: false, format: decoded.format,
        version: null, targetVersion: SCHEMA_VERSION,
        slot: null, needsMigration: false, coreValid: false, health: [],
        code: 'decode_error', msg: decoded.error
      };
    }
    const { format, parsed, version } = decoded;
    if (Number.isNaN(version)) {
      return {
        ok: false, readonly: true, format,
        version: parsed.saveSchemaVersion, targetVersion: SCHEMA_VERSION,
        slot: parsed.saveMode || null, needsMigration: false, coreValid: false, health: [],
        code: 'invalid_version', msg: '存档版本号无效，已启用只读保护。'
      };
    }
    if (isFutureVersion(version)) {
      return {
        ok: false, readonly: true, format,
        version, targetVersion: SCHEMA_VERSION,
        slot: parsed.saveMode || null, needsMigration: false, coreValid: false, health: [],
        code: 'future_version',
        msg: `存档版本 (${version}) 高于当前支持版本 (${SCHEMA_VERSION})，已启用只读保护，未改动或覆盖原档。`
      };
    }
    const coreValid = typeof eng?.validSaveCore === 'function' ? Boolean(eng.validSaveCore(parsed)) : true;
    const health = window.R4Health?.inspect ? window.R4Health.inspect(parsed) : [];
    const slot = parsed.saveMode === 'practice' ? 'practice' : 'normal';
    if (!coreValid) {
      return {
        ok: false, readonly: false, format,
        version, targetVersion: SCHEMA_VERSION,
        slot, needsMigration: version < SCHEMA_VERSION, coreValid: false, health,
        code: 'invalid_core', msg: '存档核心字段不完整或格式异常，已停止导入。'
      };
    }
    const negErr = validateExperienceCounters(parsed);
    if (negErr) {
      return {
        ok: false, readonly: false, format,
        version, targetVersion: SCHEMA_VERSION,
        slot, needsMigration: version < SCHEMA_VERSION, coreValid: false, health,
        code: 'invalid_counter', msg: negErr
      };
    }
    return {
      ok: true, readonly: false, format,
      version, targetVersion: SCHEMA_VERSION,
      slot, needsMigration: version < SCHEMA_VERSION, coreValid: true, health,
      code: 'ok', msg: version < SCHEMA_VERSION ? `可从 v${version} 迁移至 v${SCHEMA_VERSION}` : '存档校验通过'
    };
  }

  function validateExperienceCounters(parsed) {
    const exp = parsed?.m36Experience;
    if (!isPlainObj(exp)) return null;
    const isValidCount = v => v === undefined || v === null ||
      (typeof v === 'string' && /^\d+$/.test(v)) ||
      (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0);
    for (const [pk, entry] of Object.entries(exp)) {
      if (!isPlainObj(entry)) continue;
      for (const k of ['actual335', 'count', 'rankEvents335', 'unprotected343']) {
        if (!isValidCount(entry[k])) return `经历计数异常（${pk}.${k}），已停止导入以保护原档。`;
      }
      const det = entry.details386;
      if (!isPlainObj(det)) continue;
      for (const k of ['groups', 'pairSessions', 'multiSessions', 'trioSessions', 'largeSessions', 'fourSessions', 'mediumSessions', 'tenPlusSessions']) {
        if (!isValidCount(det[k])) return `场次计数异常（${pk}.details386.${k}），已停止导入以保护原档。`;
      }
    }
    return null;
  }

  function migrate(input, opts = {}) {
    const decoded = decode(input);
    if (!decoded.ok) {
      return { ok: false, readonly: false, code: 'decode_error', msg: decoded.error, data: null, steps: [] };
    }
    const version = decoded.version;
    if (Number.isNaN(version)) {
      return {
        ok: false, readonly: true, code: 'invalid_version',
        msg: '存档版本号无效，未执行迁移。', data: null, steps: []
      };
    }
    if (isFutureVersion(version)) {
      return {
        ok: false, readonly: true, code: 'future_version',
        msg: `存档版本 (${version}) 高于当前支持版本 (${SCHEMA_VERSION})，已启用只读保护，拒绝降级迁移。`,
        data: null, steps: []
      };
    }
    const data = clone(decoded.parsed);
    const steps = [];
    let current = version;
    while (current < SCHEMA_VERSION) {
      const stepFn = MIGRATIONS[current];
      if (typeof stepFn !== 'function') {
        return {
          ok: false, readonly: true, code: 'missing_migration',
          msg: `缺少从 v${current} 到 v${current + 1} 的迁移步骤。`, data: null, steps
        };
      }
      stepFn(data);
      steps.push(`${current}->${current + 1}`);
      current++;
    }
    return {
      ok: true, readonly: false,
      fromVersion: version, toVersion: current,
      steps, data, raw: JSON.stringify(data)
    };
  }

  function backupKey(slot) {
    return PRE_MIGRATE_PREFIX + (slot === 'practice' ? 'practice' : 'normal');
  }

  function writePreMigrationBackup(slot, raw) {
    const key = backupKey(slot);
    try {
      if (typeof raw !== 'string' || !raw.length) return { ok: false, key };
      if (window.M3Storage?.write) window.M3Storage.write(key, raw);
      else localStorage.setItem(key, raw);
      return { ok: readPreMigrationBackup(slot) === raw, key };
    } catch {
      return { ok: false, key };
    }
  }

  function readPreMigrationBackup(slot) {
    const key = backupKey(slot);
    try {
      if (window.M3Storage?.read) return window.M3Storage.read(key);
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function exportSave(eng, { pretty = false, source = 'file' } = {}) {
    const target = eng || window.GameEngine;
    const payload = { ...target.savePayload(), saveSchemaVersion: SCHEMA_VERSION };
    const raw = JSON.stringify(payload, null, pretty ? 2 : undefined);
    return { ok: true, source, version: SCHEMA_VERSION, slot: target.saveSlot, raw };
  }

  // Unified read/preflight/backup/migrate/import entry for json, compressed, snapshot, file, cloud.
  function importSave(eng, input, { source = 'file', createBackup = true } = {}) {
    const target = eng || window.GameEngine;
    if (!SOURCES.includes(source)) {
      return { ok: false, code: 'invalid_source', msg: `未知存档来源：${source}` };
    }
    const check = preflight(input, { engine: target });
    if (!check.ok) {
      return { ok: false, readonly: check.readonly, code: check.code, msg: check.msg, preflight: check };
    }
    if (!target.isSandbox() && check.slot === 'practice') {
      return { ok: false, code: 'slot_mismatch', msg: '这是沙盒备份，请进入独立沙盒再导入。', preflight: check };
    }

    const migrated = migrate(input);
    if (!migrated.ok) {
      return { ok: false, readonly: migrated.readonly, code: migrated.code, msg: migrated.msg, preflight: check };
    }

    let backup = { ok: false, skipped: true };
    if (createBackup && migrated.steps.length > 0) {
      const failure = {ok:false,code:'backup_failed',msg:'迁移前无法核实原档或备份，已停止导入。'};
      try {
        const prevKey = target.currentSaveKey();
        const prevRaw = localStorage.getItem(prevKey);
        if (prevRaw !== null) {
          const decoded = window.M3Storage?.decode ? window.M3Storage.decode(prevRaw) : prevRaw;
          backup = writePreMigrationBackup(target.saveSlot, decoded);
          if (!backup.ok) return failure;
        }
        // Another tab may have advanced the slot while the backup was being written.
        if (localStorage.getItem(prevKey) !== prevRaw) {
          return {ok:false,code:'slot_changed',msg:'存档已在其他窗口更新，请重新读取后再导入。'};
        }
      } catch {
        return failure;
      }
    }

    const result = target.applyCheckedSave(migrated.raw);
    if (!result.ok) {
      return {
        ok: false, code: 'import_failed', msg: result.msg,
        preflight: check, steps: migrated.steps, backup
      };
    }
    return {
      ok: true, source,
      fromVersion: migrated.fromVersion,
      toVersion: migrated.toVersion,
      steps: migrated.steps,
      backup,
      preflight: check,
      msg: result.msg
    };
  }

  function restorePreMigrationBackup(eng, slot) {
    const target = eng || window.GameEngine;
    const targetSlot = slot || target.saveSlot;
    const raw = readPreMigrationBackup(targetSlot);
    if (!raw) return { ok: false, msg: '没有可恢复的迁移前备份。' };
    return target.importSaveJSON(raw);
  }

  window.R4Save = {
    SCHEMA_VERSION,
    SOURCES,
    decode,
    detectVersion,
    isFutureVersion,
    preflight,
    migrate,
    exportSave,
    importSave,
    writePreMigrationBackup,
    readPreMigrationBackup,
    restorePreMigrationBackup
  };
})();
