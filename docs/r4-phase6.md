# R4.6 第六期验收记录

基线为 R4.5（`960ac0f`）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期新增统一人物与关系写入层，基于 `R4Tx` 事务提交，以稳定编号引用人物，保留历史快照、知情范围、时间段、独立数值、子女血缘与照护，并允许同一对人物的多段关系共存与独立结束。

## 交付内容

- [`js/r4Entities.js`](../js/r4Entities.js)（挂在 `window.R4Entities`），已在 [`index.html`](../index.html) 中 `r4Idb.js` 之后加载：
  - 统一写入接口：`upsertMember`、`addFriend`、`addDating`、`createMarriage`、`addChildToFamily`、`addSpecialRelation`、`endRelation`、`summarize`。
  - 在 `state.r4Entities` 中维护规范化 `persons` 与 `relations`（含 `fromId`、`toId`、`direction`、`startedDay`、`endedDay`、`active`、`hidden`、`exposed`、`knownToIds`、`metrics`、`snapshot`），并同步写入既有兼容数组以保障旧流程与读档续玩。
  - 改名仅更新当前档案与 `r4Entities.persons`，已建立关系的历史快照保持不变。
  - `endRelation` 仅按关系编号结束目标关系（婚姻原地归档保留子女血缘与照护，第三者归档至 `relationshipDeskArchive`），不影响同人物其他共存关系。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `node tests/r4-phase6.cjs`：通过
  - 覆盖会员、朋友、交往、婚姻、子女血缘/照护、特殊关系统一写入。
  - 验证改名后历史快照保留、隐藏第三者按角色隔离、多段关系共存时单独结束第三者不影响朋友/交往/婚姻、离婚归档保留子女血缘与照护。
  - 验证 `R4Save` 导出重载一致以及无 `r4Entities` 的旧档可无缝续玩。
- `node tests/r4-phase5.cjs`：通过。
- `node tests/r4-phase4.cjs`：通过。
- `node tests/r4-phase3.cjs`：通过。
- `node tests/r4-phase2.cjs`：通过。
- `node tests/r4-phase1.cjs`：通过（10/30/50 年沙盒跳年用时 106 / 266 / 430 ms）。
