# R4.7 第七期验收记录

基线为 R4.6（`9b18770`）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期新增统一时间调度器与仅限沙盒的人物自主行为总开关（默认关闭，正式档不启用、不写入）。

## 交付内容

- [`js/r4Scheduler.js`](../js/r4Scheduler.js)（挂在 `window.R4Scheduler`），已在 [`index.html`](../index.html) 中 `r4Entities.js` 之后加载：
  - 统一调度顺序：`period → day → week → month → year → appointment`，同一档位/天数/时段/阶段通过 `tickKey` 去重，防止重复事件。
  - 沙盒总开关与分项开关：`social`、`romanceFamily`、`career`、`relocation`、`daily`，新档、复制档、缺字段旧档均默认关闭；与成人模式相互独立。
  - 正式档保护：`setEnabled` 在正式档直接拒绝；[`js/engine.js`](../js/engine.js) 的 `savePayload()` 调用 `stripForFormalSave`，确保正式档永不写入 `r4Autonomy` 或 `r4AutonomySummary`。
  - 任务取消与防串写：关闭总开关或退出沙盒立即递增 `epoch` 并作废所有未提交任务；重新开启从当前天数开始，不补算关闭期间选择；提交前重新校验档位、`state` 引用、`epoch`、天数/时段、总开关和分项开关。
  - 玩家与红娘保护：`canActFor` 拒绝接管当前玩家角色、拒绝代替红娘执行业务操作、拒绝抢占等待玩家确认的事项。
  - 按日摘要可见性：`getDailySummary` 按观察者身份过滤隐藏项，仅向红娘或 `knownToIds` 展示。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `node tests/r4-phase7.cjs`：通过
  - 验证正式档拒绝启用及保存剥离、沙盒默认关闭、与成人模式独立、玩家/红娘/待确认保护。
  - 验证调度顺序与同刻去重、摘要按身份过滤、关闭即取消未提交任务、重开不补算、退出沙盒清空任务及过期时段任务拦截。
- `node tests/r4-phase6.cjs` 至 `tests/r4-phase1.cjs`：全部通过（10/30/50 年沙盒跳年用时 114 / 394 / 568 ms）。
