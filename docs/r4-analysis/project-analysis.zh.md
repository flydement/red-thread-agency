# R4 分支分析

只读查看 `flydement/red-thread-agency` 里名为 `R4` 的 git 分支。没有改代码。

## 确认

`R4` 是一条长期 git 分支，不是文件夹、软件包或单独服务。

| 引用 | SHA | 尖端提交 | 时间 |
| --- | --- | --- | --- |
| 本地 `R4`（当前检出） | `58a2a8d0a3636c8762e03defc228ae3f21d8cad4` | R4.43 修复澡堂小馆结算点击 isShow 未定义报错 | 2026-12-22 18:52 新加坡时间 |
| `origin/R4` | 与本地相同 | 相同 | 相同 |
| 默认分支 `origin/main` | `4085d4b5406efe06ae8f2354d715da11d3cfa436` | Unify Pages publishing for main, N2, M3 and R4 | 2026-12-22 14:36 新加坡时间 |

在 `git fetch origin R4 main M3 N2` 之后核对：

- 本地分支 `R4` 存在，并且是当前检出。工作区干净。本地 `R4` 没有配置上游跟踪，但 SHA 与 `origin/R4` 一致。
- 远程分支 `origin/R4` 存在。
- 没有其他本地或远程分支名包含 `R4`、`r4`、`R-4` 或 `R_4`。最接近的长期分支名是 `main`、`N2` 和 `M3`。

本分支显示的游戏版本：**R4.43 预览**。页面标题：`R4 · 红线事务所 · 临江县婚介所`。

## 用途

R4 是 **红线事务所 · 临江县婚介所** 的当前预览线。这是一款浏览器游戏，内容是在虚构的南方县城临江经营一家婚介所。

这条分支保留了更早各线的完整游戏（稳定线 `main`，然后是个人生活玩法 `N2`，再是成人与个人系统 `M3`），并加上架构重写和之后的 R4 玩法与界面修复：

- 独立的 R4 存档槽，预览进度不会覆盖 M3、N2 或 main 的存档。
- 人物与关系索引、存档迁移、可回滚事务、可选 IndexedDB 分区、仅沙盒可用的 NPC 自主开关、Web Worker 计算、领域门面，以及一个 ES 模块汇总入口。
- 之后 R4.12–R4.43 的工作：隐私隔离、结算回滚、场次统计、缓存刷新、页内确认框，以及场所结算问题。

文档中的玩法包括红娘经营（接案、配对、婚后跟进、声望、金钱）和个人模式的小镇模拟。分支 README 和架构计划把成人关系系统算作必须保留的玩法。成人场景由成人内容开关、成年年龄检查和每次行动确认来限制。

架构计划把 R4 基线写成 M3.210（`2f98d2d`）。提交记录显示 R4 后来合入了 M3.211–M3.220（`e8adff6`）。当前 `origin/M3` 是 `origin/R4` 的祖先。

## R4 与默认分支的差别

`main` 和 `R4` 已经分叉。双方都不是对方的祖先。

| 比较 | 结果 |
| --- | --- |
| `origin/main` 与 `origin/R4` 的合并基点 | `2473475`，`v115: batch marriage and relationship actions for friend and dating ledgers` |
| 在 `main` 上、不在 `R4` 上的提交 | 4 |
| 在 `R4` 上、不在 `main` 上的提交 | 317 |
| `R4` 相对 `main` 的文件（`git diff origin/main...origin/R4`） | 628 个文件变更，新增 53,634 行，删除 2,772 行 |
| 跟踪文件数 | R4：825；main：260；M3：758 |
| `js/` 下的 JS 文件 | R4：126；main：47 |
| `tests/` 下的测试文件 | R4：380；main：129 |

`main` 仍是较旧的 **v117** 稳定线。它独有的 4 个提交是：

1. `c6d6dd9` v116：归档后清除孤立的关系账本条目
2. `4e7961c` v117：个人背景偏好，以及需主动开启的关系加成
3. `ca91d46` 保留三个 Pages 入口，并让补丁检查只读
4. `4085d4b` 统一 main、N2、M3 和 R4 的 Pages 发布

在 `main` 上、不在 `R4` 上的文件：

- `.github/workflows/pages-shared.yml`：四个入口共用的 GitHub Pages 发布流程
- `tests/archive-ledgers-v116.cjs`

R4 独有的 317 个提交包括整条 N2 预览、直到 M3.220 的整条 M3，以及 M3.220 之后 45 个仅属于 R4 的提交。

### R4 与 M3（最近的玩法祖先）

`origin/M3`（`d3592d4`，M3.220）是 R4 的祖先。R4 领先 45 个提交，落后 0 个。相对 M3 的差异：122 个文件，新增 8,773 行，删除 869 行（新增 67 个，修改 55 个）。

相对 M3，R4 新增的内容包括：

- `js/r4*.js`、`js/r4.mjs`、`js/r4-types.d.ts`
- `docs/r4-architecture-plan.md`、`docs/r4-phase1.md` 至 `docs/r4-phase10.md`、`docs/r4/`
- `tests/r4-*.cjs`、`tests/r4-*.sh`、`tests/check-version-sync.cjs`、`tests/fixtures/r4-saves.cjs`
- `.github/workflows/deploy-r4.yml`
- `scripts/bump-assets.cjs`
- `favicon.ico`

相对 M3 修改过的内容包括 `index.html`、`README.md`、`js/engine.js`、`js/ui.js`、存档与同步模块、若干场所脚本，以及相关测试。

### 相关预览分支（仅作对照）

| 分支 | 尖端 | 版本角标 | 与 R4 的关系 |
| --- | --- | --- | --- |
| `main` | `4085d4b` | v117 | 默认稳定线；在 v115 分叉 |
| `N2` | `00084b1` | M3.69 预览 | 更早的个人生活预览；N2 有 3 个提交不在 R4 上，R4 有 211 个提交不在 N2 上 |
| `M3` | `d3592d4` | M3.220 预览 | 当前 R4 的直接祖先 |
| `R4` | `58a2a8d` | R4.43 预览 | 本次分析对象 |

## 技术栈

没有 `package.json`、锁文件、打包器或编译步骤。游戏是静态站点。

| 层 | 技术 |
| --- | --- |
| 界面 | HTML、CSS、原生 JavaScript（挂在 `window` 上的经典脚本） |
| 可选类型 | `js/r4-types.d.ts`，供以后 `tsc --noEmit --checkJs` 使用；运行不需要 |
| 模块入口 | `js/r4.mjs` 汇总文件；测试会加载，`index.html` 不加载 |
| 渲染 | HTML5 canvas 像素世界（`js/pixelWorld.js`）加 DOM 界面 |
| 持久化 | `localStorage` JSON；可选 `M3Z1:` 压缩，使用内置的 pako 2.1.0；IndexedDB 用于恢复点和可选沙盒分区 |
| 云同步 | `sync-worker/` 里可选的 Cloudflare Worker + D1；`index.html` 的 `r4-sync-api` 为空时关闭 |
| 测试 | Node.js 的 `.cjs` 脚本驱动 Playwright + Chromium |
| 本地服务 | `python3 -m http.server` |
| CI 与托管 | GitHub Actions + GitHub Pages |
| 字体 | Google Fonts 的 Noto Sans SC / Noto Serif SC |

运行时全局对象包括 `GameEngine`、`GameUI`、`N2`，以及 `R4Health` / `R4Index` / `R4Save` / `R4Tx` / `R4Idb` / `R4Entities` / `R4Scheduler` / `R4Worker` / `R4Domains`。

## 本分支目录

`R4` 仓库根目录：

| 路径 | 作用 |
| --- | --- |
| `index.html` | 游戏外壳；用带缓存刷新参数的地址加载 CSS 和 JS |
| `portraits-summer.html` | 肖像馆页面 |
| `styles.css` 和 `styles-*.css` | 界面、小镇、账本、场所、手机样式 |
| `js/` | 游戏引擎、界面、N2/M3 功能模块、R4 架构模块、内置 pako |
| `assets/` | 肖像、目录与物品图、画廊图片 |
| `docs/` | R4 架构计划、阶段记录、之后的 R4 说明 |
| `tests/` | Playwright/Node 回归和 R4 阶段测试 |
| `scripts/bump-assets.cjs` | 更新缓存键和版本角标 |
| `sync-worker/` | 可选的加密存档同步 Worker（其 README 仍按 M3 来写） |
| `tools/calibrate-portrait-fit.py` | 肖像校准辅助脚本 |
| `.github/workflows/` | 部署和补丁流程；R4 使用 `deploy-r4.yml` |

### 主要运行模块

- `js/config.js`：大量静态游戏数据
- `js/engine.js`（约 9500 行）：模拟、存档、时间
- `js/ui.js`（约 7000 行）：DOM 界面
- `js/main.js`：启动
- `js/n2*.js`：个人身份、小镇、街道、工作、交谈
- `js/m3*.js` 和带编号的 `m3xxx*.js`：M3/R4 场所、衣橱、结算、存档
- 关系与家庭模块：账本、同伴、家庭、婚姻、披露

### R4 架构模块

| 文件 | 作用 |
| --- | --- |
| `js/r4Health.js` | 只读存档健康报告 |
| `js/r4Index.js` | 人物、片区、家庭、关系索引 |
| `js/r4Save.js` | 统一的存档解码、迁移和预检；模式版本 2 |
| `js/r4Tx.js` | 带回滚和批量辅助的事务协调 |
| `js/r4Idb.js` | IndexedDB `red-thread-r4-store` 分区 |
| `js/r4PracticeStore.js` | 可选沙盒分区存储 |
| `js/r4Entities.js` | 统一的人物与关系写入 |
| `js/r4Scheduler.js` | 时间阶段和沙盒自主开关 |
| `js/r4Autonomy.js` | 沙盒 NPC 任务生成 |
| `js/r4Worker.js` | 压缩、导出、评分、统计的 Worker 或分块回退 |
| `js/r4Domains.js` | 事务所、个人、家庭、片区、渲染、界面门面 |
| `js/r4.mjs` | ES 模块汇总，版本 `r4.43` |
| `js/r4-types.d.ts` | 类型约定 |

本分支的存档键是 R4 专用的，包括正式档 `red_thread_agency_r4_save_v1` 和沙盒档 `red_thread_agency_r4_practice_v1`。README 写明第一次打开不会自动迁移 M3 存档；玩家可以从同一浏览器、同一站点复制一份 M3 正式档。

## 如何运行和测试

见 `README.md` 和 `docs/r4/README.md`。没有安装或构建步骤。

在分支根目录本地运行：

```bash
python3 -m http.server 8768 --bind 127.0.0.1
```

然后打开 `http://127.0.0.1:8768/`。部分 R4 交接步骤的文档也使用端口 `8875`。

回归测试需要 Node.js、Playwright 和 Chromium：

```bash
export BASE_URL=http://127.0.0.1:8768/
export CHROME_BIN=/usr/bin/chromium   # 或其他 Chrome/Chromium 路径
bash tests/r4-phase1.sh
bash tests/r4-all.sh
```

- `tests/r4-phase1.sh` 会跑 `tests/m3-regression.sh`，再加上一组 R4 和玩法脚本。
- `tests/r4-all.sh` 先做 JS 语法检查，再跑 `tests/check-version-sync.cjs`，然后按 R4 阶段 10 到 1、交叉测试、现场测试、隐私审计，以及 R4.22/24/27 的脚本执行。
- 历史存档测试 `tests/m349-save-recovery.cjs` 需要旁边有一份 M3.48 的 `/v348/` 副本。

CI：推送到 `R4` 会运行 `.github/workflows/deploy-r4.yml`。它安装 Playwright 1.56.1，启动站点，跑上述两个 bash 套件，然后调用 `pages-shared.yml@main`，把 `/R4/` 和其他入口一起发布。文档中的玩家地址：`https://flydement.github.io/red-thread-agency/R4/`。

版本更新辅助命令：`node scripts/bump-assets.cjs r4.XX`。

这次查看没有启动服务器，也没有跑这些套件。

## 当前状态

R4 是一条仍在更新、可以游玩的预览线，版本 **R4.43**，最后一次提交是 2026-12-22 18:52 新加坡时间。十个阶段的架构计划记录为已交付。后续批次 R4.12–19 和 R4.22–29 在 `docs/r4/` 里标为已提交。提交一直延续到 R4.43，内容是界面、结算、确认框和回归修复。

工作区干净。本地和远程的 R4 尖端一致。

分支自己的文档里关于完成度的说明：

- 阶段 1 记录过：抽查测试不能证明每条剧情分支都被覆盖。
- 正式档仍走原来的 localStorage 路径；IndexedDB 分区是可选的沙盒试验。
- 云同步在客户端和 Worker 代码里已经实现，但没有接通（`r4-sync-api` 为空）。文档要求不要复用 M3 数据库。
- `GameEngine` / `GameUI` 仍是兼容运行时；领域门面包住它们，没有替换这两个大文件。
- TypeScript 是可选的，没有用作构建门槛。

## 缺口和风险

1. **与默认分支 `main` 已经分叉。** R4 没有 `main` 的 v116 账本清理、v117 背景偏好，也没有 `pages-shared.yml`。把 R4 合进 `main` 会是一次很大的谱系合并，不是小补丁。
2. **文档落后于分支。** README 开头仍写「R4.19 预览」。书面 R4 说明停在 R4.29。R4.30–R4.43 只存在于提交说明里。
3. **R4.11 从未合入。** `docs/r4/README.md` 写明 R4.11 被留下。后来的合并带入了 M3.211–M3.220，但那里列出的后续项仍未完成：把剩下的批量和被动结算包进事务、减少同步副本占用、扩展沙盒自主行为。
4. **部署有耦合。** R4 上的 `deploy-r4.yml` 调用 `pages-shared.yml@main`。这份共享流程文件在 `main` 上，不在 R4 的文件树里。旧的 `main` / `N2` / `M3` 部署流程如果不用共享发布，可能漏掉 `/R4/`。
5. **`index.html` 不加载 `js/r4.mjs`。** 阶段 10 把该文件写成 ES 模块入口；线上页面仍加载经典的 `r4*.js` 脚本。测试直接导入 `r4.mjs`。
6. **存档隔离和配额。** R4、M3 和其他预览共用同一来源的存储配额。清除站点数据会删掉 R4 存档和恢复点。压缩后的 R4 存档旧版本读不了。
7. **同步 Worker 文档仍写 M3。** `sync-worker/README.md` 提到 `m3-sync-api`；R4 页面使用 `r4-sync-api`。
8. **单文件体积。** `engine.js` 和 `ui.js` 仍是数千行，之后的重构仍有很大的回归面。
9. **这个环境不能直接跑文档中的 Node Playwright 套件。** 有 Node 22 和 Google Chrome；本地没有安装 `playwright` 包。CI 会安装它。

## 比较直接的下一步

如果目标是继续推进这条预览线：留在 `R4`，对着本地静态服务器运行 `bash tests/r4-phase1.sh && bash tests/r4-all.sh`，然后把下一处改动定为一次针对性的 R4.44 修复，或文档里的某项遗留（剩下的结算事务、自主行为扩展，或存档与同步存储）。在没有明确谱系决定之前，不要把 R4 合进 `main`：`main` 仍是 v117，R4 是另一条有 317 个提交的预览历史。

如果只是想看线上预览，使用文档中的 `/R4/` Pages 路径，并确认角标是 `R4.43 预览`。本报告没有核对线上站点。
