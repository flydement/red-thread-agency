# R4.44–47 查询、存档与回归

基线为远端 R4.43（58a2a8d）。每期实施与验证见分期记录。

| 期次 | 主要变化 | 验证入口 |
|---|---|---|
| [44](44.md) | 统一档案统计，兼容新旧记录 | m3202-age-distribution |
| [45](45.md) | 迁移前核对原档及备份 | r4-27-save-migration |
| [46](46.md) | 关系双方批量查找与千人样例 | r4-28-perf-baseline |
| [47](47.md) | 发布前缓存检查及自动回归 | r4-47-cache-check |

## 续做方法

先检查 git status -sb 和 git log -8 --oneline，按分期记录核对最后通过的命令。正式档和自主沙盒继续隔离。红娘、个人模式、成人开关、匿名、第三者、私密伴侣和逐次确认沿用原有规则。测试使用临时浏览器，不导入玩家原档。

用 Node.js 22、Playwright 和 Chromium，从仓库根目录启动 python3 -m http.server 18844 --bind 127.0.0.1。在另一终端执行下列命令。复测本轮时保留基线 58a2a8d，以后的发布使用对应的推送前提交。

```bash
export BASE_URL=http://127.0.0.1:18844/ CHROME_BIN=/usr/bin/chromium
export R4_CACHE_BASELINE=58a2a8d
bash tests/r4-phase1.sh && bash tests/r4-all.sh
```

检查提交号与远端分支是否一致，再核对同一提交的 GitHub Actions 记录。本地通过与线上发布分别记录。需要回退时先导出并验证备份，按期次倒序回退，避免覆盖正式档。
