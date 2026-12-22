# R4.4 第四期验收记录

基线为 R4.3（`6feb429`）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期新增事务与提交后事件协调层，确保写入成功、失败、等待和冲突状态明确可见，数据提交成功后再发通知与刷新，杜绝单边关系、重复扣款和假成功。

## 交付内容

- [`js/r4Tx.js`](../js/r4Tx.js)（挂在 `window.R4Tx`），已在 [`index.html`](../index.html) 中 `r4Save.js` 之后加载：
  - 统一生命周期状态：`idle` / `pending` / `committed` / `failed` / `conflict`，通过 `R4Tx.status()` 查询并派发 `r4-tx-state` 事件。
  - 防重入与幂等：`inFlight` 锁阻止重复点击（`duplicate_in_flight`）；可选 `dedupeKey` 阻止已完成操作重复扣款或发奖（`duplicate_committed`）。
  - 原子提交流程：`快照 → 执行修改 → 内置及自定义校验 → 持久化写入（writeLiveSave） → 失效索引 → 派发事件与刷新`。
  - 内置一致性校验：`validateFinance`（防 `NaN` / `Infinity` 账目异常）与 `validateTwoSidedPairs`（防活跃 `friends` / `dating` / `marriages` 出现单边关系或双方同号）。
  - 失败与并发回滚：修改抛错、返回 `{ ok: false }`、校验失败、配额不足（`QuotaExceededError`）或跨标签页冲突（`saveConflict`）时，完整回滚 `state` 与 `uid`，不触发业务事件与回调，并保留 `m349-save-state` 警告事件。
  - 预留七类领域入口：`order`（接单）、`charge`（收费）、`match`（牵线）、`marriage`（结婚）、`divorce`（离婚）、`relation`（关系变更）、`birth`（生育）。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `node tests/r4-phase4.cjs`：通过
  - 验证写入先于 `onCommit` 通知执行、七类领域入口可用、生命周期状态流转。
  - 模拟重复点击锁、已提交 `dedupeKey` 去重、单边关系回滚、异常金额回滚、配额不足断写回滚（零业务事件）、跨标签页冲突回滚（不覆盖其他标签页存档）与主动拒绝回滚。
- `node tests/r4-phase3.cjs`：通过。
- `node tests/r4-phase2.cjs`：通过。
- `node tests/r4-phase1.cjs`：通过（10/30/50 年沙盒跳年用时 192 / 407 / 569 ms）。
