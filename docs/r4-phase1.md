# R4.1 第一期验收记录

基线为 M3.210（2f98d2d）。[完整保留范围及后续十期计划](r4-architecture-plan.md)。本期保留原结算和玩法。人物自主留到第七期，只在沙盒提供独立开关，默认关闭。原有随机剧情、日常结算和跨年事件照常运行。

## 功能对照与测试

下表列出主要流程。测试列省略 tests/ 和 .cjs。入口以当前身份有权看到的内容为准。

| 身份和入口 | 前置条件及操作结果 | 重点字段 | 用例 |
| --- | --- | --- | --- |
| 红娘，会员册和牵线板 | 有会员后筛选、选人、推荐和批量配对，校验取向与过期选中项 | members、selectedMaleId、selectedFemaleId、dating | dossier-search-v112、same-sex-pool-v112、m3-match-index、batch-match-v112 |
| 红娘，管理和县城总览 | 有经营事项时跳转待办，查看人口、年度账目和关系 | stats、money、friends、dating、marriages | daily-todo-all-v113、m3-desk、m3202-age-distribution |
| 个人，社区委托 | 接单后完成路线，跨周结算并校验余额上限 | n2.profiles、personalBalance、day、period | m3197-commission-rollover |
| 个人设置和匿名者 | 成人开关及意愿满足后逐次确认，拒绝不扣款，按身份显示次数及告知记录 | anonymousCounts、anonymousShared144、anonymousPrefs151 | m378-anonymous-visibility、m3144-anonymous-disclosure、m3150-anonymous-refusal、m3151-anonymous-preferences |
| 个人及红娘，第三者 | 已有特殊关系，切换身份核对在册和结案范围，验证关系转变 | outsideRelations、relationshipDeskArchive | m378-outside-visibility、m3195-third-party-promotion |
| 个人，私密伴侣 | 满足意愿及关系条件后邀约，拒绝后重邀，确认后核对累计次数及隐私生育 | privateCompanionSocial、privateCompanionThreads、secretFamilyRecords | m3196-companion-reinvite、private-companion-birth-v97 |
| 个人，老城和浴场 | 成年角色满足条件后确认或取消，核对收支、经历和重复操作 | n2.profiles、m36Experience | m3205-old-town、m3201-bath-scrub |
| 红娘，婚姻家庭 | 已婚家庭离婚，逐个安排子女照护，重载后核对亲属 | marriages、children | divorce-custody-v57 |
| 正式档及沙盒，存档管理 | 独立读写、复制、恢复、失败重试、快进与跳年 | saveMode、day、year、nextUid | r4-phase1、m3-save-isolation、m3-storage-quota、m3197-fast-forward-save、m3197-year-skip-timers |

## 复测和边界

按 README 启动服务器。运行 `bash tests/r4-phase1.sh`，包含 17 组原回归和 14 组专项。另在同站点相邻路径 v348/ 提供 M3.48 后运行 `node tests/m349-save-recovery.cjs`。历史测试已适配当前分行徽标、个人设置弹窗及两次确认后的累计记录。独立云服务尚未接入，云端用例采用模拟服务。

在全新 Playwright 上下文调用 `page.evaluate(require('./fixtures/r4-saves.cjs'),kind)` 返回合成 JSON。agency 保留选人，adult 含匿名计数和私密往来，mixed 同时包含两类状态。生成器会新建测试档，仅用于隔离上下文。

红娘的「检查」只读取内存中的核心列表、日期、财务、会员编号及年龄、牵线板引用和公开关系双方。三份样例导入后均无报告项。注入日期越界、非数值金额、重复编号、失效选人及双方同号各报告一项。检查前后状态及本地和会话存储一致。个人模式隐藏入口。检查不追溯历史快照或秘密关系，不自动修复。

## 本地 Chromium 单轮基线

| 合成会员数 | 存档字节 | 会员册渲染耗时（毫秒） | 页面卡片数 |
| ---: | ---: | ---: | ---: |
| 100 | 300326 | 159 | 20 |
| 500 | 1022326 | 4 | 20 |
| 1000 | 1924826 | 8 | 20 |
| 3000 | 5538826 | 64 | 20 |
| 5000 | 9152826 | 6 | 20 |

混合小档连续调用沙盒跳年，10、30、50 年累计用时 97、225、387 毫秒，三次检查无异常。跳年采用简化规则。首次渲染、随机数据和机器负载会影响结果，单次耗时仅作参考。

后续补测全套接待到退费、员工与装修、友邻和开放关系协商、出家、外观音效、身份切换后全部消息与图谱可见性、固定种子逐日与快进对照。当前抽样不能证明每条剧情分支均已覆盖。

R4 发布工作流仅在 R4 运行，合并主站、N2、最近成功发布的 M3 和 R4 四个目录。其他分支原发布流程没有 R4 目录，后续若重新发布可能覆盖 R4 路径。回退前先导出 R4 新档，切回 M3 可继续使用原有进度。
