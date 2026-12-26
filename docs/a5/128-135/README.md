# A5.128–135 改造与验收

从 A5.127（e91448d）开始，按顺序阅读各期说明。存档字段随首次使用建立。原有托管设置由升级后首次写入方案的角色继承。自由模式沿用沙盒与原有资格校验。

| 版本 | 入口或重点 |
| --- | --- |
| [128](128.md) | 托管护理、家具、补贴 |
| [129](129.md) | 双模式开关、同日防重、角色切换 |
| [130](130.md) | 居民上限、来源冲突 |
| [131](131.md) | 个人策略、日报、重大事件 |
| [132](132.md) | 自由模式 → 优先与排除 |
| [133](133.md) | 联络簿 → 批量管理与关系图 |
| [134](134.md) | 韩式整容 → 搜索 F044 |
| [135](135.md) | 挂机性能、进度、停止与保存 |

## 复验

仓库根目录运行 `python3 -m http.server 8768 --bind 127.0.0.1`，另一个终端配置 Playwright、CHROME_BIN 和 BASE_URL 后运行以下命令。

```sh
export BASE_URL=http://127.0.0.1:8768/
node tests/a5-life-upgrade.cjs
node tests/a5-residents.cjs
node tests/a5-free.cjs
node tests/a5-free-play-ui.cjs
node tests/m370-makeover.cjs
node tests/m371-makeover-preview.cjs
node tests/a5-performance.cjs
A5_DAYS=30 node tests/a5-idle-load.cjs
R4_CACHE_BASELINE=e91448d node tests/check-version-sync.cjs
```

A5.132 发现的旧测试问题已在 135 更新。双人场用 duo，十人场准备充足对象，单类型多人互动按实际对象数量验证。新集成用例已加入 r4-all.sh。千人长测独立运行，耗时随机器和人物状态而变化。批量推进中请等到停止且保存后再关闭页面。若保存失败，请先导出本页进度。
