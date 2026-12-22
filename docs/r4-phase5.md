# R4.5 第五期验收记录

基线为 R4.4（`545d12f`）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期新增独立 IndexedDB 分区主存储层，先在测试档试用，正式档与测试档严格隔离，保留原档及可导出的最新快照与安全回退路径。

## 交付内容

- [`js/r4Idb.js`](../js/r4Idb.js)（挂在 `window.R4Idb`），已在 [`index.html`](../index.html) 中 `r4Tx.js` 之后加载：
  - 独立数据库 `red-thread-r4-store`（v1），与 `M3Backups` 使用的 `red-thread-r4-recovery` 分离。
  - 三张表：`meta`（按 `slot` 记录状态 `migrating`/`active`/`rolled_back`、版本号 `rev`、校验和 `checksum` 与唯一写入端 `writer`）、`partitions`（按 `slot:part` 分区：`core` / `members` / `relations` / `private` / `logs`）、`snapshots`（保存 `pre_migration` 原档备份和 `latest` 可导出快照）。
  - 迁移流程：`标记 migrating 并保存 pre_migration → 写入全部分区与 latest → 重读校验 checksum → 校验通过后切换 active`。
  - 中断恢复：`readSlot` 遇到 `migrating` 状态拒绝读取残缺数据（`migration_interrupted`）；`recoverInterrupted` 从 `pre_migration` 备份重新完成迁移。
  - 增量写入与跨页冲突：`writeIncremental` 仅写入变化的分区，并在单事务内比对 `expectedRev`；版本不一致时中止事务并返回 `conflict`，不覆盖最新进度。
  - 数据库不可用保护：IndexedDB 缺失、被阻止或抛错时明确返回 `idb_unavailable`，禁止无提示加载可能过期的本地副本。
  - 安全回退路径：`rollbackToLegacy` 先导出 `latest` 快照再标记 `rolled_back`，确保新进度不丢失且可导入旧存储。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `node tests/r4-phase5.cjs`：通过
  - 测试档迁移校验并切换唯一写入端，正式档保持隔离。
  - 仅修改 `money` 时增量写入仅更新 `core` 分区（跳过 `members`、`relations` 等）。
  - 跨页 `rev` 冲突检测、迁移中断拦截与自动恢复、IndexedDB 不可用明确提示、回退导出最新快照并重载保留新进度。
- `node tests/r4-phase4.cjs`：通过。
- `node tests/r4-phase3.cjs`：通过。
- `node tests/r4-phase2.cjs`：通过。
- `node tests/r4-phase1.cjs`：通过（10/30/50 年沙盒跳年用时 187 / 394 / 569 ms）。
