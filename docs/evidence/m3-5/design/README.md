# UI-02 · 2A 设计稿与证据

2026-12-12，分支 `codex/m3-5-prototype`。从已推送的 [UI-01 审计](../audit/README.md) 提交 `7c6cb62b348f94a0bb1e515518884216f4553465915c3bbd3f687f9992ee3361` 制作。其父为计划提交 `a535b4c`。[PR #9 暂未合并](../../../M3_5_VALIDATION.md#plan-pr)。本次审阅对象为有独立内容摘要的设计文件，未把父提交标成已经包含原型的提交。

**版本 A 1.0，原交付时未确认，现已[正式批准](../../../M3_5_VALIDATION.md#design-review)。** [两方向及试用步骤](../../../../design/m3-5/README.md) · [直接打开评审页](../../../../design/m3-5/v1.0/review.html) · [交互稿](../../../../design/m3-5/v1.0/index.html) · [B 静态稿](../../../../design/m3-5/v1.0/alternative.html)。

## 固定版本与复跑

- [九个设计文件](SHA256SUMS)的 SHA-256 清单本身摘要为 `ff799af4d84569530fce6a913cede010c535df37c47fde633f5a529f676d71e5`。从仓库根执行 `shasum -a 256 -c docs/evidence/m3-5/design/SHA256SUMS` 再核对清单摘要。用 `git log -1 --format=%H --diff-filter=A -- design/m3-5/v1.0/review.html` 定位交付提交。
- 仅在本机 macOS 15.6（24G84）arm64，Node 24.23.0、npm 11.21.3、Playwright 1.65.2、Chrome 158.0.8127.109 独立离线进程，DPR 1，默认基准文字 14 px。窗口取浏览器内容画布 1040×760 和 680×560，含模拟标题区。与 Electron 实机内容区高度不同，按场景复核，不能作等像素验收。
- 仓库根执行 `node design/m3-5/verify.mjs a1-review-01`。[独立脚本](../../../../design/m3-5/verify.mjs)只打开本地文件，拒绝复用批次，未纳入 CI。复跑换新批次名，按实际 HEAD 存放。该脚本本批 SHA-256 为 `25111d7b9f6edc06730cfec0c081c0e1c1106136be6e5e8abf0831be911a1bbe`。
- 本机根目录为 `test-results/m3-5/M3.5-2A/7c6cb62b348f94a0bb1e515518884216f4553465915c3bbd3f687f9992ee3361/`。最终批次 `a1-review-01/` 内 `run.log`、`manifest.json`（SHA-256 `30e9dd42e82406c6af4d76078b621a460be04618ea3d6ddb5841bba7c3a9b762`）与 [60 张原图校验清单](screens.sha256)对应。原图位于 `visual/design/`，本机 `gallery.html` 将 10 张基线与设计图按场景编排。设计单独打包为 `Hadis-Design-A-1.0.zip`，SHA-256 `de3a393a0d79087d01ac25d6660a96b84719f3b1f45afb83768b99ed00b7a8c7`，解压后打开 review.html。
- 早期设计探索保留 draft-01、draft-02。a1-run-01 的 32 组场景通过，后续 Esc 未退出带查询的命令面板，附件点击超时，整批失败。补上 Esc 退出和断言后 a1-run-02 通过。发现折叠项命名和配置分支定位还需完善，补充可访问名称、别名、色板、键位和窄窗搜索，a1-run-03 通过。额外设计目录静态检查首次有回调返回与按钮类型等 9 个错误，已修正。最终复跑包含上滚和焦点归还，`node_modules/.bin/biome lint design/m3-5 --reporter=summary` 退出 0，仍有 58 条警告和 88 条信息，主要为样式优先级、共享脚本符号及字符串建议，见 design-lint.log。

## 对照与结论

| 编号、原问题 | A 1.0 路径和复核动作 | 证据与结论 |
|---|---|---|
| P01 · UI1-0008，首屏空白 | 首次启动 → 打开示例目录、失效项目重新定位 | start，双语 × 双主题 × 两尺寸 8 组通过 |
| P01、02、03、07 · UI1-0047，长侧栏、连接远离输入框 | 未连接 → 输入草稿、访问设置、返回、连接。另测跨工作区、会话隔离与失败恢复 | offline 8 组通过，另有 model、picker |
| P02、05、11 · UI1-0014、0052、0476，进度与授权分离 | 对话 → 受控文件差异 → 拒绝、重审、允许一次。另测目标已变更、停止、重试、上滚不抢位置及附件 | chat 8 组通过，另有 expired、declined、approved。原生系统弹窗未实测 |
| P08、12 · UI1-0002、0007、0277，分类折叠与来源混排 | 设置 → 搜索默认模型 → 修改、预览、保存。另测 12 分类、继承、冲突两种处理、未保存提示、代理只读、键位冲突和色板 | settings 8 组通过，另有 conflict。1627 个 CFG 编号映射到 997 个可搜索入口，无重复、遗漏 |
| P04、06、09、10、13、14 · 辅助页面 | 会话菜单、工作区工具、文件、终端、资源、MCP、权限及高级运行 | 另测编辑副本、模拟终端、包暂存和批准激活、MCP 隐藏与连接。会话树、导出和高级命令为示意入口，未验证真实功能 |
| UI-07 词语与真实内容 | 日常文案使用 Hadis，兼容模式保留本机权限提示 | 核心画面无独立旧品牌词。附加画面中 3 处为高级运行的原生命令 `pi --mode text --no-mcp`。保留命令及技术键。未复验产品全量动态文案及读屏 |

32 组核心画面与 28 张附加图全部产出。脚本验证本地加载、根视口与主要面板无横向溢出、基础控件名称、关键按钮可达、评审页切换和未尝试外部请求。逐屏自动检查配合人工抽查，不能替代用户设计确认、实体输入法、VoiceOver、H08／P-A11 模型端点、产品源码或独立安装版回归。Intel macOS、Windows x64、DPAPI、远程 CI 对此设计均未验证。

同一批次根目录下的 `checks/status.tsv` 记录 `npm run lint`（145 条 info）、`npm run typecheck`、`npm run test:unit`（35/35）、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability` 均通过。既有追踪只覆盖 M0–M3，2B 才接入界面检查。Markdown 本地引用检查覆盖 19 份文件、527 个引用，全部可定位。原图校验 60/60。
