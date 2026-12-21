# M3 私有同步单用户后端

GitHub Pages 照常托管游戏。Worker 只保存经浏览器加密的正式档与测试档。
未配置 index.html 的 m3-sync-api 时，游戏不显示入口，也不会连接或上传。

1. 创建仅自己管理的 Cloudflare D1 数据库，用 wrangler.toml.example 建立本地配置并运行远程迁移。
2. 在可信设备运行 `node sync-worker/setup.mjs`，保管输出的 32 位同步密码。只把 AUTH_SHA256 用 Wrangler secret 配置到 Worker，不要把同步密码或 secret 提交到 GitHub。
3. 部署 Worker 后验证匿名读写被拒绝，再把 HTTPS Worker 根地址写到 index.html 的 m3-sync-api。勿把密码或 token 写进游戏。
4. 两台设备通过游戏「更多 → 云存档同步」输入同一密码。首次明确选择上传本机或取回云端。关掉游戏页会锁定，重新打开时需再次解锁。
5. 同步不会合并两份游戏进度。两个设备修改同一个版本时由服务器原子拒绝过期写入；由玩家选择保留哪份。云端覆盖前保留本地备份，可在同步窗口下载。如果浏览器写不下备份，不导入。

本地：`node --test tests/m3-sync.cjs`（Node 22.13+，需 Web Crypto 与 node:sqlite）。
替换部署或遗失密码前应先导出 JSON；云端无法替用户找回或重置旧存档的加密密码。
