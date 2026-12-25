# A5 第二轮开发

以 d41c339 为起点。每项单独提交到 dev/a5-65-80，整轮验收后再进入 A5。保留旧档，不默认开启正式档自主变化。

- A5.65 回归基线与缺陷修复
- A5.66 本机自动恢复点
- A5.67 移动端县城手账
- A5.68 自由模式分项结算
- A5.69 正式档自主开关
- A5.70 职业收入
- A5.71 社交与邀约
- A5.72 长期记忆
- A5.73 关系网络
- A5.74 县城新闻与事件
- A5.75 多套投资房与租金
- A5.76 员工培养与连锁
- A5.77 家庭成长与传承
- A5.78 新增目的地与旅途中可选的成年伴侣互动
- A5.79 目标与多结局
- A5.80 性能与回归、忍者休息恢复

- A5.81 快速学习与院士
- A5.82 学科与多学历
- A5.83 性教育课程与评分保底
- A5.84 钱包流水
- A5.85 回归、交接并触发发布

## 实施记录

- A5.65 回归基线与缺陷修复 · js/a5Trip.js、tests/phase-trip.cjs。版本、缓存与 Node 分步回归通过。

- A5.66 本机自动恢复点 · js/m3Backups.js。版本、缓存与 Node 分步回归通过。

- A5.67 移动端县城手账 · js/a5County.js、styles-a5-county.css、js/r4DailyPanel.js。版本、缓存与 Node 分步回归通过。

- A5.68 自由模式分项结算 · js/a5Free.js。版本、缓存与 Node 分步回归通过。

- A5.69 正式档自主开关 · js/a5County.js、js/a5Ninja.js、tests/phase-county.cjs。版本、缓存与 Node 分步回归通过。

- A5.70 职业收入 · js/a5County.js、tests/phase-county.cjs。版本、缓存与 Node 分步回归通过。

- A5.71 社交与邀约 · js/a5County.js、js/n2Life.js、tests/phase-county.cjs。版本、缓存与 Node 分步回归通过。

- A5.72 长期记忆 · js/a5Memory.js、js/a5County.js。版本、缓存与 Node 分步回归通过。

- A5.73 关系网络 · js/a5County.js、js/a5Free.js。版本、缓存与 Node 分步回归通过。

- A5.74 县城新闻与事件 · js/a5County.js、docs/a5/rental.md。版本、缓存与 Node 分步回归通过。

- A5.75 多套投资房与租金 · js/a5Rental.js、js/r4Housing.js、js/r4DailyPanel.js、tests/phase-rent.cjs。版本、缓存与 Node 分步回归通过。

- A5.76 员工培养与连锁 · js/a5County.js、js/r4Enterprise.js、js/r4DailyPanel.js。版本、缓存与 Node 分步回归通过。

- A5.77 家庭成长与传承 · js/a5County.js。版本、缓存与 Node 分步回归通过。

- A5.78 新增目的地与旅途中可选的成年伴侣互动 · js/a5Trip.js、tests/phase-trip.cjs、tests/a5-trip.cjs。版本、缓存与 Node 分步回归通过。

- A5.79 目标与多结局 · js/a5County.js、tests/phase-county.cjs。版本、缓存与 Node 分步回归通过。

- A5.80 性能与回归、忍者休息恢复 · js/a5County.js、js/a5Ninja.js、js/r4DailyPanel.js、tests/phase-ninja.cjs。版本、缓存与 Node 分步回归通过。

- A5.81 快速学习与院士晋升。已检查脚本语法、资源版本和分步测试。

- A5.82 分学科学历、重复进修与证书档案。已检查脚本语法、资源版本和分步测试。

- A5.83 性教育学科、指数奖励和等级评分。已检查脚本语法、资源版本和分步测试。

- A5.84 钱包逐笔归因和跨月收支核对。已检查脚本语法、资源版本和分步测试。

- A5.85 发布检查与交接。已检查脚本语法、资源版本和分步测试。

- fix(A5.85): 重逢时保留问候和帮忙回忆，兼容原重逢回归用例。
