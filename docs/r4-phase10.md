# R4.10 第十期验收与发布说明

基线为 R4.9（`06108d7`）。[完整保留范围及十期总览](r4-architecture-plan.md)。本期完成 ES Module 统一入口、类型契约、全量回归脚本以及部署/维护/回退说明，不破坏既有静态站点子路径部署与 `GameEngine` / `GameUI` 兼容入口。

## 交付内容

- [`js/r4.mjs`](../js/r4.mjs)：ES Module 聚合入口（使用相对路径，兼容任意静态子路径部署），导出 `R4_MODULES`、`getR4()`、`checkR4Ready()`、`R4`，统一暴露 `health`、`index`、`save`、`tx`、`idb`、`entities`、`scheduler`、`worker`、`domains` 及 `legacy` 兼容入口。
- [`js/r4-types.d.ts`](../js/r4-types.d.ts)：为存档预检、健康检查、人物摘要、关系边、事务状态与领域门面提供 TypeScript 声明契约，支持后续按需启用 `tsc --noEmit --checkJs`，无需为静态站引入强制构建步骤。
- [`tests/r4-phase10.cjs`](../tests/r4-phase10.cjs)：验证相对路径 ES Module 动态导入、九个 R4 模块就绪检查、端到端导入/健康检查/导出预检/事务提交/后台统计与旧入口兼容。
- [`tests/r4-all.sh`](../tests/r4-all.sh)：一键执行第 1–10 期全部验证用例。

## 部署、维护与回退说明

1. **静态站点子路径与缓存升级**：R4 全部新增脚本与 ES Module 均采用相对路径引用（`js/r4*.js`、`./js/r4.mjs`），在根目录或 `/R4/` 子路径下均可直接托管，并沿用 `.github/workflows/deploy-r4.yml` 合并部署。升级时通过查询参数版本号刷新缓存，不改动玩家浏览器已有存档键。
2. **存档与导出恢复**：玩家存档带 `saveSchemaVersion = 2`；导入旧档前自动写入迁移前备份（`red_thread_agency_r4_premigrate_v1:<slot>`），未知更高版本存档自动进入只读保护，不会被降级或覆盖。
3. **可选云同步与 IndexedDB 试用**：可选云同步仍沿用独立加密通道；`R4Idb`（`red-thread-r4-store`）优先在沙盒测试档启用，正式档保留原存储与导出快照。
4. **安全回退**：回退至旧版（如 M3）前，务必先通过 `R4Save.exportSave`（或界面导出按钮）保存最新 JSON；若启用了 `R4Idb`，先调用 `R4Idb.rollbackToLegacy(slot)` 导出最新快照再切换写入端。确认所有旧调用方迁移完毕前，保留 `window.GameEngine`、`window.GameUI` 与兼容数组。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `bash tests/r4-all.sh`：**ALL R4 PHASE 1-10 CHECKS PASSED**（第 1–10 期全部通过；10/30/50 年沙盒跳年用时 197 / 425 / 584 ms）。
