# R4.2 第二期验收记录

基线为 R4.1（`0a8b44b`）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期只新增只读查询与索引层，旧数据结构仍负责全部写入，不改写存档格式或玩家数据。

## 交付内容

- [`js/r4Index.js`](../js/r4Index.js)（挂在 `window.R4Index`），已在 [`index.html`](../index.html) 中 `r4Health.js` 之后加载。
- 统一索引（按 `state` 引用缓存，通过轻量签名自动失效，也支持显式 `invalidate()` / `rebuild()` 和 `stats()`）：
  - `byId` / `byIdAll`：沿用 `FamilyLife.roster` 优先级（在婚 → 交往 → 会员 → 第三者 → 朋友 → 上门 → 延续副本），不按姓名合并不同编号人物。
  - `byDistrict`：按人物主副本 `district` 分组，提供 `listDistricts`、`getByDistrict`。
  - `byFamily`：覆盖在婚、归档婚姻和秘密家庭记录（按 `exposed` 和观察者权限控制可见性）。
  - `byRelationType`：`marriage`、`marriage_archived`、`dating`、`friend`（含匿名待转正朋友）、`third_party`、`private_companion`（兼容 `participantIds` 与 `discovered`）。
- 可见性与对照接口：
  - `getProfileRelationships(eng, id, opts)` 与现有 `GameUI.currentProfileRelationships` 对齐，提供 `compareWithLegacy(eng, ui, opts)` 用于新旧对照。
  - `getAnonymousCount(eng, personId, opts)` 在个人模式下仅返回本人次数，红娘模式下可查看全部。
  - `getRelationshipArchive(eng, opts)` 仅按稳定编号（`ownerId` / `thirdId`）匹配个人可见记录，不按姓名推断归属。

## 验证结果

运行环境：本地 `python3 -m http.server 8768` + Chromium 1255 + Playwright。

- `node tests/r4-phase2.cjs`：通过
  - `agency`、`adult`、`mixed` 三套样例只读性校验（检查前后 `state`、`localStorage`、`sessionStorage` 完全一致）、缓存命中与重建计数、新旧关系对照零差异。
  - 覆盖同名不合并、改名、换装、片区迁移自动失效、结婚、离婚归档、切换身份（`N2.select`）、秘密第三者与秘密家庭权限、匿名次数隔离、曝光后可见性恢复及档案可见范围。
- `node tests/r4-phase1.cjs`：通过（含 10/30/50 年沙盒跳年健康检查，用时 165 / 392 / 558 ms）。
