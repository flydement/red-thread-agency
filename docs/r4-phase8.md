# R4.8 第八期验收记录

基线为 R4.7（`eae2979`）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期新增带版本号的 Web Worker 后台计算与主线程分批回退层，支持取消任务并自动丢弃过期结果，不修改游戏进度。

## 交付内容

- [`js/r4Worker.js`](../js/r4Worker.js)（挂在 `window.R4Worker`），已在 [`index.html`](../index.html) 中 `r4Scheduler.js` 之后加载：
  - 内联 Blob Web Worker 执行只读统计（`computeStats`）、只读牵线评分与确定性排序（`scorePairs`）以及导出 JSON 序列化（`exportJson`）。
  - 无 Worker 环境或手动开启 `setForceFallback(true)` 时，自动走 `runChunked` 分批异步计算路径（每批让出主线程），结果与 Worker 路径严格一致。
  - 按 `channel` 维护单调递增版本号，旧版本结果返回时自动丢弃（`code: 'stale'`）；`cancelJob` / `cancelChannel` 可取消进行中任务且不改动游戏状态。
  - 提供 `capabilities()`、`metrics()` 和 `disposeWorker()` 供诊断与资源释放。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `node tests/r4-phase8.cjs`：通过
  - 600 人样本下 Worker 路径与主线程分批回退路径的统计、评分排序和导出结果完全一致。
  - 验证同通道新任务覆盖旧任务时丢弃过期结果、显式取消任务不改动 `state` 与存储。
- `node tests/r4-phase7.cjs` 至 `tests/r4-phase1.cjs`：全部通过（10/30/50 年沙盒跳年用时 127 / 350 / 534 ms）。
