# R4 优化与玩法

只读查看 `flydement/red-thread-agency` 的 `R4` 分支。查看时的尖端是 `58a2a8d`（R4.43 预览，2026-12-22 18:52 新加坡时间）。没有改代码，也没有打开线上 Pages。

这次没有启动游戏服务器，也没有跑 Playwright。下面的结论来自 R4 的代码、提交记录和分支自己的文档。

## 1. 值得做的优化

按对玩家或维护者的影响排序。每一条都对应本分支上的文件或文档。

### 高影响

**1. 老玩家在 R4 更新后可能继续用旧脚本。**

R4.23 加了缓存刷新，让普通刷新加载和页面匹配的脚本（`docs/r4/22-29/23.md`）。`tests/check-version-sync.cjs` 只在某个文件的 `?v=` 仍是 R4.19 基线（`cb4c6a2`）时才报警。之后只要升过一次版本，再改文件也不会被拦住。

`index.html` 里有 11 个资源，在上次写入当前缓存键之后又改过：

| 资源 | 当前 `?v=` | 之后又改过该文件的提交 |
| --- | --- | --- |
| `js/ui.js` | `r4.30` | R4.31、R4.34、R4.40 |
| `js/n2Town.js` | `m3.211` | R4.40 |
| `js/n2Street.js` | `m3.220` | R4.33 |
| `js/m3Clothing.js` | `m3.220` | R4.33 |
| `js/m3213HeritageTheatre.js` | `r4.32` | R4.34 |
| `js/m3169IndustryStage.js` | `r4.38` | R4.40 |
| `js/m394Theatre.js` | `r4.37` | R4.40 |
| `js/m3PartnerInvites.js` | `r4.39` | R4.40 |
| `js/m3174ProfileHealth.js` | `r4.38` | R4.40 |
| `js/m3SaveRecovery.js` | `r4.31` | R4.33 |
| `js/m3Desk.js` | `r4.33` | R4.34 |

`scripts/bump-assets.cjs` 在 R4.31 加入，如果对照上一版运行，本可以拦住这个问题。版本同步检查仍用 R4.19 基线。已经缓存这些地址的玩家，可能继续用旧的界面、小镇、服装、场所和恢复代码，而角标已经是 R4.43。

**2. 街头活动结算在存档失败后仍可能报成功。**

`js/m3StreetPlay.js` 的 `finish()` 会改好感、履历、精力和次数，然后调用 `N().save()`，不看存档结果就返回成功。

`N2.save()` 在 `GameEngine.saveGame()` 失败时返回 `false`（`js/n2.js`）。其他场所已经把这种情况当成失败并回滚（`js/m3188BathCafe.js`、`js/m3205OldTownStage.js`、`js/m3VenueInvites.js`）。街头活动是 22 个东道主活动的共用路径。`tests/m348-street-play.cjs` 存在，但不在 `tests/r4-phase1.sh` 或 `tests/r4-all.sh` 里。

**3. README 和交接文档还停在 R4.19 / R4.29。**

线上角标是 `R4.43 预览`（`index.html`）。`README.md` 开头仍是 `## R4.19 预览`，并链到 R4.12–19 的交接。书面 R4 说明停在 `docs/r4/22-29/29.md`。R4.30–R4.43 只存在于提交说明里：待办关闭和跳转、页内确认、场所记忆、澡堂小馆 `isShow` 修复，以及相关测试。

`docs/r4/README.md` 仍写「R4.11 未合入」和「后续 M3 的同步独立处理」。后来的提交已经合入 M3.211–M3.220（`e8adff6`）。该文件里的遗留清单仍然是对的，但 R4.11 那句已经过时。

`README.md` 的「核心玩法」仍写八张可走地图。本分支的个人玩法覆盖 22 个街头场景（`js/config.js` 的 `SCENES`，以及 README 的 N2.8）。

**4. 存档隔离已经生效，但配额和复制路径仍容易用错。**

已经生效的隔离：

- 正式档、练习档、检查点都用 R4 专用键（`js/engine.js`、`js/m3SaveRecovery.js`）。
- 第一次打开不会自动迁移 M3（`README.md`）。
- `tests/m3-save-isolation.cjs` 在 R4.1 套件里。

仍在的玩家风险，文档或代码里都能看到：

- R4、M3、N2 和 `main` 共用同一来源的存储配额。清除站点数据会删掉 R4 存档和恢复点（`README.md`）。
- 压缩后的 R4 存档（`M3Z1:`）旧版本读不了（`README.md`、`js/m3Storage.js`）。
- 正式档仍走 localStorage。IndexedDB 分区是可选的沙盒试验，并且仍保留一份 localStorage 预写副本（`docs/r4/14.md`、`js/r4PracticeStore.js`）。
- 复制 M3 或 N2 正式档仍用浏览器原生 `confirm()`（`js/ui.js` 里 `r4CopyM3` / `m3CopyN2` 附近），而 R4.40 已把许多其他确认改成 `#r4ConfirmDialog`。
- 恢复列表覆盖 R4 槽位和 N2 正式档，不列出复制按钮实际读取的 M3 正式键（`js/m3SaveRecovery.js`，以及 `js/engine.js` 的 `copyM3FormalSave`）。

### 中等影响

**5. 架构重写之后文档里写明的遗留项仍未做完。**

`docs/r4/README.md` 仍列出：把剩下的批量结算和被动结算包进事务、减少同步副本占用、扩展沙盒自主行为。

后来的 R4 已经做了这些：

- `R4Tx.runBatch` 已接到非遗剧场、澡堂小馆、夜店、产业舞台和剧场（`js/m3213HeritageTheatre.js`、`js/m3188BathCafe.js`、`js/m389Nightclub.js`、`js/m3169IndustryStage.js`、`js/m394Theatre.js`）。
- 老城非遗解锁有自己的快照和回滚（`js/m3205OldTownStage.js`），没有走 `R4Tx`。
- 街头活动、茶桌、茶叙和霓虹相遇仍通过 `N().save()` 存档（`js/m3StreetPlay.js`、`js/m3TeaTable.js`、`js/m3TeaEvenings.js`、`js/m3NeonMeet.js`）。

沙盒自主行为仍是 R4.15 的第一批：每日休息、每周训练、每月搬迁、朋友联系、约会和婚恋谈话（`js/r4Autonomy.js`、`docs/r4/15.md`）。它不会自行配对、花钱，也不会接红娘的活。

**6. 云同步已经写好，但没有接通；Worker 文档仍写 M3。**

- `index.html` 里是 `<meta name="r4-sync-api" content="" />`。同步按钮保持隐藏。
- 客户端读取 `r4-sync-api`（`js/m3SaveSync.mjs`），并保存 R4 锚点（`rta-r4-sync-anchor:`）。
- `sync-worker/README.md` 仍让操作者设置 `m3-sync-api`，并按 M3 后端来写。
- `README.md` 要求单独部署服务，不要复用 M3 数据库。
- 同步测试 `tests/m3-sync.cjs` 和 `tests/m3-sync-browser.cjs` 不在 R4 部署套件里。阶段 1 说明云端用例使用模拟服务（`docs/r4-phase1.md`）。

在配好独立 Worker 之前，跨设备只能靠 JSON 或 `.m3z` 导出。

**7. 确认框只统一了一部分。**

R4.40–R4.42 加了 `#r4ConfirmDialog`，并为若干场所加了页内的低健康确认。仍使用原生 `confirm()` / `window.confirm()` 的路径包括：

- 存档导入、清空、恢复，以及 M3/N2 复制（`js/ui.js`）。
- 结束关系和放下县域合作（`js/ui.js`）。
- 通过 `M3174ProfileHealth.checkWear(..., {confirmLow:true})` 做的低健康结算（`js/m3174ProfileHealth.js`）。调用方仍包括剧场、产业舞台、澡堂小馆、夜店、匿名账本、典当和比赛类街头动作、邻里事务、私密履历，以及配偶亲密。
- 其中一些场所会先打开 `confirmLowWearDialog`，再走 `preConfirm`，顺利路径上会跳过原生提示（`js/m394Theatre.js`、`js/m3188BathCafe.js`）。其他调用方仍直接打到 `window.confirm`。

在手机上，原生确认更容易被漏掉，也和 R4 其余弹窗样式不一致。

**8. 部署仍依赖 `main`，只改工作流不会发布。**

- `.github/workflows/deploy-r4.yml` 会跑 `r4-phase1.sh` 和 `r4-all.sh`，然后调用 `pages-shared.yml@main`。这个共享文件在 `main` 上，不在 R4 的文件树里。
- `deploy-r4.yml` 忽略 `.github/workflows/**`，所以 R4 上只改工作流不会开始一次发布。
- `docs/r4-phase1.md` 已经提醒：旧的 `main` / N2 / M3 发布流程可能漏掉 `/R4/`。`main` 后来加了四入口共享发布，R4 仍没有这份文件。
- 文档中的玩家地址：`https://flydement.github.io/red-thread-agency/R4/`。

**9. CI 只覆盖 376 个 `.cjs` 测试里的一部分。**

`tests/r4-phase1.sh`、`tests/m3-regression.sh` 和 `tests/r4-all.sh` 一共跑 56 个点名的 `.cjs` 文件。`tests/` 里大约还有 320 个测试不在这些套件里，包括：

- 全部 `tests/n2-*.cjs` 个人小镇脚本。
- `tests/m348-street-play.cjs`、`tests/m349-save-recovery.cjs`（后者需要旁边的 `/v348/`）。
- `tests/r4-28-perf-baseline.cjs`，R4.28 加入，从未放进 `r4-all.sh`。
- `tests/ledger-batch-v115.cjs`，R4.42 为页内确认框更新过，仍在 CI 之外。
- 上面点名的同步测试。

`docs/r4-phase1.md` 已经写明，抽查测试不能证明每条剧情分支都被覆盖。`docs/r4-architecture-plan.md` 列出的后续覆盖仍然偏薄：完整的接案到退款、员工和装修、邻里与开放关系协商、出家生活、外观和音频，以及身份切换时的可见性。

R4.43 的澡堂小馆 `isShow` 修复没有单独的回归文件。只有现有澡堂脚本点到那个控件时，CI 才会碰到它。

**10. `main` 的 v116 / v117 没有进入 R4。**

`origin/main` 和 `origin/R4` 在 v115 分开。之后 `main` 加了归档后清理孤立关系账本（v116），以及个人背景偏好加成（v117）。R4 没有 `tests/archive-ledgers-v116.cjs`。这是谱系缺口，不是要把 R4 合进 `main`。

### 影响较低，但确实存在

**11. 图标文件在，页面没有引用。**

R4.29 记录过 `/favicon.ico` 的 404。R4.34 加入了 `favicon.ico`。`index.html` 仍没有 `<link rel="icon">`。`tests/r4-31-34-smoke.cjs` 在根路径静态服务器上断言零个 404，包括图标。在文档中的 `/R4/` Pages 路径上，除非页面链接相对图标，浏览器仍会去请求来源根上的 `/favicon.ico`。

**12. 线上页面没有加载阶段 10 的模块入口。**

`docs/r4-phase10.md` 把 `js/r4.mjs` 写成 ES 模块入口。`index.html` 仍加载经典的 `js/r4*.js` 脚本。测试直接导入 `r4.mjs`（`tests/r4-phase10.cjs`、`tests/r4-31-34-smoke.cjs`）。除非以后让页面改用模块入口，这主要是维护上的缺口。

**13. 交接文档里的端口不一致。**

`README.md` 和 CI 使用 `python3 -m http.server 8768`。`docs/r4/README.md` 让下一个人用端口 `8875`。只要 `BASE_URL` 对得上，两边都能用；这个不一致容易绊人。

**14. 引擎和界面仍是兼容运行时。**

`js/engine.js` 有 9564 行，`js/ui.js` 有 7030 行。领域门面只是包住它们（`js/r4Domains.js`）。以后的重构仍有很大的回归面。`js/r4-types.d.ts` 里的 TypeScript 约定没有用作构建门槛。

**15. 健康检查的范围是刻意收窄的。**

`js/r4Health.js` 报告核心名单、日历、财务、成员编号、年龄、配对板引用，以及公开配对是否完整。阶段 1 写明它不检查历史快照或秘密关系，也不会自动修复（`docs/r4-phase1.md`）。适合先看一眼，不是完整的存档医生。

## 2. 已经能玩的内容，以及贴合现有系统的玩法

本分支把成人系统算在玩法范围内，并由成人开关、成年年龄检查和每次行动确认来限制（`docs/r4-architecture-plan.md`、`docs/r4/README.md`）。下面只写模式、场所和循环。

### R4 上已经能玩

**红娘事务所。** 打开事务所，接待上门的人，看茶、建档，并在红线板上配对。约会辅导、红娘道具、婚后跟进、调解、离婚余波、声望、员工和店铺等级是核心循环（`README.md` 核心玩法，`index.html` 的案头页签）。节日会改变当月：春节返乡、七夕公园人流、中秋茶会、年末订婚（`js/config.js` 的 `FESTIVALS`）。县域总览有档案、待办、年报、存档工具和只读健康检查（`README.md`）。

**个人小镇。** 切换成居民，走 22 个街头场景，和东道主交谈、集章、接邻里工作、学习、购物，并保留个人钱包（`README.md` N2.8，`js/config.js`）。每个东道主有普通活动、可选的私人预约，以及街头故事（`js/m3StreetPlay.js`，README M3.48–M3.54）。四条街有每日手作谜题：茶馆故事排序、夜市装餐、码头台球、片场字幕时机（`js/m3StreetCraft.js`）。每条街已经写了支线「转折」玩法（`js/m3StreetPlay.js` 的 `sidePaths`）。

**场所和收集。** 衣橱和工坊服装、肖像馆（`portraits-summer.html`）、艺术委托和展览、茶桌和茶叙、夜市霓虹相遇、澡堂小馆、剧场、工厂舞台、老城非遗演出、街头市集，以及邻里请求。成套服装已经接到剧场约会（R4.33–R4.34 的提交）。

**沙盒。** 复制一份练习档，快进，并在换年、出生或离婚时暂停，也可以打开 NPC 自主行为（`README.md`，`js/ui.js` 的沙盒面板）。自主行为是一层很轻的「看县城」：休息、训练、搬家，以及已有关系的联系。它不会替玩家做红娘的工作。

**两种身份的循环。** 一个人可以被事务所配对，然后再作为居民来玩。个人婚姻不算事务所的成交（`README.md` N2.8）。闲话、信件、披露和家庭账本，会让小镇记住红娘做过的事。

### 贴合现有系统的想法

这些想法复用现有模式、日历、场所和存档，不需要重写。

1. **节日红娘周。** 日历已经会改变上门人数、公园人流和约会加成。案头可以每周出一张卡片，指向当月节日目标：一月车站高峰、七月公园联谊、中秋茶馆介绍。待办和年报已经能用来记录。

2. **二十二街步行。** 把集章、东道主故事和四个手作谜题合成一条个人模式路线：每个游戏日走一个片区，只做普通活动。街头故事已经会在第二天解锁第二段（README M3.51）。

3. **服装与舞台巡演。** 工坊单品、场所记忆，以及剧场和工厂的确认流程都已经有了。个人挑战可以是：穿齐一套、在三个舞台演出或观看，并留下回执。在成人开关打开之前，保持在外观和社交层面。

4. **沙盒看县城。** 打开自主行为，快进一个季节，再读每日摘要。现在的五种行为很小；文档里的遗留项是在不让 NPC 接手玩家或红娘行动的前提下扩展它们（`docs/r4/README.md`、`docs/r4/15.md`）。

5. **先做红娘，再做居民。** 配对成功后，切换到其中一位新人，过后续日子：工作、邻里请求、茶叙、婚姻约定。双钱包和身份规则已经支持这样做。

6. **用年报做年鉴。** R4.33 给年报加了新成年等字段。面向玩家的年鉴可以收集存档里已有的成交、节日、街头印章和服装里程碑。

7. **东道主邀约链。** 场所邀约、茶叙和伴侣约会已经要求逐人确认。一条非成人的链可以是：在东道主处见面、约茶，再去公园散步，并记进出游笔记（README N2.8）。

8. **肖像和画廊收集。** 夏日肖像、画廊筛选和展览委托已经存在。一本只记录见过的肖像和完成的委托的收集册，可以直接用现有目录数据。

成人场所可以继续作为可选、单独确认的玩法。要让小镇循环更丰富，不必新写更露骨的场景。

## 建议的下一刀 R4.44

如果下一处改动要先帮到玩家：更新那 11 个过期的缓存键，让 `check-version-sync.cjs` 对照上一版 R4，并让街头活动的 `finish()` 在存档返回 false 时失败并回滚。然后把 README 和 `docs/r4/` 补到 R4.43。云同步、正式档改用 IndexedDB、扩展自主行为，留作分开的、兼容存档的后续。
