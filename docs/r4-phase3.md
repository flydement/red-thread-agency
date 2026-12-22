# R4.3 第三期验收记录

基线为 R4.2（`985cd1c`）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期新增统一存档与幂等迁移层，不改变既有玩法规则，不自动删除或合并历史关系与隐私字段。

## 交付内容

- [`js/r4Save.js`](../js/r4Save.js)（挂在 `window.R4Save`），已在 [`index.html`](../index.html) 中 `r4Index.js` 之后加载：
  - 存档结构版本号 `SCHEMA_VERSION = 2`（无版本号的旧档按 `0` 处理）。
  - 统一解码与格式识别：`decode(input)` 支持普通 JSON、`M3Z1:` 压缩档与对象输入。
  - 只读预检：`preflight(input)` 检查格式、版本、槽位、核心字段（复用 `validSaveCore`）和 `R4Health.inspect`，不改动输入或存储。
  - 分步幂等迁移：`migrate(input)` 提供 `0->1`、`1->2` 纯函数迁移，不写入时间戳，确保重复迁移结果一致；不合并、不删除人物、关系、隐私字段和历史快照。
  - 迁移前备份与恢复：`writePreMigrationBackup` / `readPreMigrationBackup` / `restorePreMigrationBackup`，在迁移导入前保留原档副本。
  - 统一导入导出入口：`importSave` / `exportSave` 覆盖 `json`、`compressed`、`snapshot`、`file`、`cloud` 五类来源。
  - 未知新版本只读保护：`saveSchemaVersion > SCHEMA_VERSION` 时，预检、迁移、统一导入及底层 `GameEngine.importSaveJSON` 均拒绝写入或降级，原进度与存储保持不变。
- [`js/engine.js`](../js/engine.js)：
  - `savePayload()` 写入 `saveSchemaVersion`。
  - `importSaveJSON()` 增加未知新版本只读保护检查。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `node tests/r4-phase3.cjs`：通过
  - 只读预检零副作用、旧版 M3.48 风格存档迁移（`0->1->2`）与幂等性、迁移前备份与恢复。
  - `M3Z1:` 压缩档解码与导入重载、复杂家庭档（在婚、归档婚姻、隐藏第三者、子女、秘密家庭、私密伴侣）完整保留。
  - 未知新版本（`saveSchemaVersion: 99`）在预检、迁移、统一导入及直接 `importSaveJSON` 下均触发只读保护且不改写进度。
  - 正式槽拒收沙盒档、非法 JSON 与未知来源拦截。
- `node tests/r4-phase2.cjs`：通过。
- `node tests/r4-phase1.cjs`：通过（10/30/50 年沙盒跳年用时 130 / 364 / 598 ms）。
