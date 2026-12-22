# R4.9 第九期验收记录

基线为 R4.8（`cf9c605`）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期建立红娘经营、个人生活、家庭关系、街区、绘制与界面六大域门面，完整保留 `GameEngine` 与 `GameUI` 兼容入口，并提供作用域事件绑定与按档位筛选条件持久化。

## 交付内容

- [`js/r4Domains.js`](../js/r4Domains.js)（挂在 `window.R4Domains`），已在 [`index.html`](../index.html) 中 `r4Worker.js` 之后加载：
  - 六大域门面：`agency`（红娘经营）、`personal`（个人生活）、`family`（家庭关系）、`district`（街区）、`render`（绘制）、`ui`（界面）。
  - 兼容入口：`GameEngine` 与 `GameUI` 完整保留，`R4Domains.ui.hasLegacyCompat()` 可检测可用性。
  - 防监听累积：`mountScope` / `bindScoped` / `disposeScope` / `scopeListenerCount`，重复挂载同一作用域时先清理旧监听，防止切换视图导致事件监听器累积。
  - 刷新不丢筛选：`saveFilters` / `loadFilters` / `clearFilters` 按 `practice` / `normal` 档位隔离持久化于 `sessionStorage`。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `node tests/r4-phase9.cjs`：通过（覆盖 `390×844` 手机与 `1280×900` 桌面视口）
  - 验证六大域门面与旧入口兼容可用、重复切换 20 次监听数量保持为 1 且仅触发 1 次、释放后为 0。
  - 验证刷新页面后按档位隔离的筛选条件完整恢复。
- `node tests/r4-phase8.cjs` 至 `tests/r4-phase1.cjs`：全部通过（10/30/50 年沙盒跳年用时 140 / 379 / 559 ms）。
