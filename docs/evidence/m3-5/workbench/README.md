# UI-03 · 工作台产品迁移

2026-12-13 用户接受 M3.5-2B，按 A 1.0「纸白与松绿」实施。开发前核对起点 `81de1be`，设计清单 9/9，追踪 0/2710。初查日志 `test-results/m3-5/M3.5-3/work/baseline.log`。冻结 [UI-01](../audit/README.md) 的源位置及关联不改。下表的数字均指 UI1 编号，不以清点、路由或原型计通过。

| 范围 | 本次实施及实测目标 | 交叉项与边界 |
|---|---|---|
| P01 · 34 | 0008–0009、0443–0452。欢迎页和工作区切换器，目录失效、重定位与移出，资源与权限预览，配置来源、选择、取消与应用 | 0461–0473、0479–0480、0484–0486、0490–0492、0547 保留原生菜单、授权、选择器及命令入口，系统交互与专业页按 UI-05/06/07/08 补证 |
| P03 · 26 | 0012–0015、0030–0032、0353–0366。新建三类会话、导入、独立历史、重命名、目录与命名过滤、检索排序、恢复、路径与 ID、失效工作区 | 0487–0489、0548–0549 保留原生选择器、整树副本审批与命令。会话树、导出和专业操作按 UI-06 核查 |
| P07 · 29 | 0238–0252。离线草稿、已保存配置与连接状态、端点测试失败与重试、模型选择和范围 | 0253–0260、0493–0497、0551 的输入区模型操作、原生审批、命令及提供方深层设置按 UI-04/05/06/08 核查 |
| H01、H02、H08 | P-A01/04/05/09/10 交叉，P-A11 接收端复验新建、恢复和重载。设置、终端、资源与包、MCP、分享和高级运行保留可达 | CFG 和 BR 不提前销项。完整聊天、设置中心及其他专业界面分属后续工作项 |

基线局限涉及 P03 会话文件可恢复移除、丢失目录仅本次继续与分叉、P07 完整远程提供方管理。当前 DesktopAction 有最近工作区记录移除、模型移除、按路径恢复、导入副本等，未见会话文件移除通道。不得以移除工作区冒充会话删除，也不能绕过主进程租约修改 JSONL。按既有合约复核，缺口分别跟踪。快捷键以已保存的外观设置为准，默认 ⌘K 保留命令面板。

## 本机验收 · 2026-12-13

分支 `codex/m3-5-workbench`。从 `81de1be` 起，`6d83be2` 记录范围，`8102755` 接入正式组件和原生窗口，`475d619` 迁移原测试并增加工作台取证。修正附件时序的 **产品候选** 为 `c71392f2310578a0a77cf8311702da445d50201b1e03cb9560107c67a5a0acf6`。下文的 `R` 为 `test-results/m3-5/M3.5-3/c71392f2310578a0a77cf8311702da445d50201b1e03cb9560107c67a5a0acf6`，`S` 为 `R/source-01/source`，`I` 为 `R/dmg-01/installed/darwin-arm64`。原始日志、系统路径、实际请求、安装包和截图仅保存在本机。

### 实施与核验边界

- [原生窗口](../../../../apps/desktop/src/main/main.ts)在 macOS 隐藏标题栏，保留系统按钮。按 [A 1.0](../design/README.md) 接入[工作台](../../../../apps/desktop/src/renderer/workbench.tsx)和[局部布局](../../../../apps/desktop/src/renderer/workbench.css)。拖动区域排除可操作控件及打开的对话框。实测 BrowserWindow 最小化、恢复、最大化、还原、进入与退出全屏，草稿保持。测试通过系统窗口 API 触发，没有模拟窗口按钮。
- [工作区](../../../../apps/desktop/src/renderer/workspace-library.tsx) 实测首次打开、最近目录失效、重定位、只移出记录、目录与文件导入、勾选和取消。工作区权限显示当前读取、指令披露、写入逐次审批及发现的资源。切换、重定位后复核目录身份和授权。界面测试使用合成临时目录，选择器和批准／拒绝由 Electron 测试适配器应答，决策之后走真实产品链路。
- [会话库](../../../../apps/desktop/src/renderer/session-library.tsx) 实测普通、临时、受控编辑、命名、搜索、全目录与当前目录筛选、时间排序、路径及 ID、原目录丢失、独立导入副本、重启恢复。73 行历史用 End 滚动到底，验证底部位置不变。覆盖右键、Shift+F10、Esc、焦点归还和运行锁。普通会话以 JSONL v3 为准。草稿和附件按目录身份与会话隔离，退出临时会话后清除其草稿。兼容入口保留现有树、复制、租约、工具和权限路径。
- [连接](../../../../apps/desktop/src/renderer/model-settings.tsx) 实测拒绝时零请求、第一次测试失败、重试成功、配置选择、能力声明、范围与移除。两个探测请求均不包含草稿或附件。保存后区分上次验证与本会话实际模型，用户主动新建普通对话再发送，只有该消息携带选中的文件。未触及引擎、窄 IPC、凭据存储或持久化格式。
- [工作台场景](../../../../tests/e2e/m35-workbench.spec.ts) 在中英文分别核对 workspace、history、connection、frames、continuity，另有原生窗口场景。以真实动作及断言计入台账。完整聊天、设置、会话树与其他专业页面继续保留原界面，交叉回归只说明已有路径可使用。折叠状态仅在当前窗口内生效。未引入永久布局偏好、侧栏拖宽或新快捷键。

### 首次问题与处理

`test-results/m3-5/M3.5-3/work/` 保存开发期记录。类型检查 `type02.log`、`type04.log` 暴露测试辅助函数参数与窗口事件的类型问题，修正后复测。早期 `lint01.log`、`lint02.log`、`ds-lint.log` 的错误涉及交互语义等，以干净候选复查。

| 批次 | 实测与处理 |
|---|---|
| nav01 | 52 通过、10 失败。旧定位仍假设入口常驻，另有菜单重叠、字号作用域、异步切换与 CLI 运行环境问题。修复入口和等待条件，保留业务断言，使用项目 npm 命令复跑 |
| nav02、nav03、nav04 | 双语定向 8/8，修正窄屏英文与禁用态。混合回归 22/23，快捷键遇到会话建立中的焦点时序。调整恢复焦点后 11/11 |
| `475d619` | 源码 72/73，P02 在新对话切换期间选附件时未出现预览。原始记录在同级 `475d619…/source-01/source/e2e.log`。保留旧产物，未用它做安装验收 |
| nav05 | 区分工作区草稿与已建会话文件输入，读文件时锁定切换。P02 与双语连接场景各两次共 6/6，含探测不带附件、正式消息携带且发送后清空。用新提交全量重跑 |
| 本机专项 | 首次单独运行 RPC 生命周期脚本时本地监听被拒绝（EPERM）。允许本机回环后复跑，见 `S/hooks.log` 和 `S/hooks.json`，41 个事件齐全 |

### 同候选实测

本机 macOS 15.6（24G84）Apple Silicon，Node 24.23.0、npm 11.21.3、Electron 45.6.1、Pi 1.8.0。源码和独立本地克隆分别校验 Git 状态、跟踪文件清单和执行前后摘要。见 `S/environment.log`、`S/unchanged.log` 与 `R/dmg-01/` 下的对应文件。每次重跑保留旧目录，使用新的批次，勿覆盖包或基准图。

| 检查 | 命令与结果 | 本机证据 |
|---|---|---|
| 基础 | `npm run lint`、`npm run typecheck`、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability` 全部退出 0。五份 schema 和锁定版本一致。构建候选当时尚未登记产品通过 | `S/status.tsv` 和同目录各项日志 |
| 自动化 | `npm run test:unit` 45/45、`npm run test:contracts` 52/52、`npm run test:mcp-platform` 1/1 | `S/{unit,contracts,mcp-platform}.log` |
| 组件 | `npm run test:ui -- ui03-regression-01` 通过，57 张图含 2× 模拟 | `R/components.log`，同 SHA 在 `test-results/m3-5/M3.5-2B/` 下的 `ui03-regression-01/` |
| 源码桌面 | `npm run test:e2e -- --output "$S/electron"` 73/73，含原 62 和新增 11。无跳过、重试及不稳定通过 | `S/e2e.log`、`S/e2e-report.json`、`S/electron/`、`S/workbench.json` |
| 打包 | 按[独立目录和五组开关](../README.md#run)运行 `npm run package:mac`、`shasum -a 256 -c SHA256SUMS`。构建和冒烟均为 `HADIS_PACKAGE_STAGE=m2`，`HADIS_REQUIRE_P06`、`HADIS_REQUIRE_P09`、`HADIS_REQUIRE_P10`、`HADIS_REQUIRE_P13`、`HADIS_REQUIRE_P14` 均为 `true` | `R/dmg-01/{package.log,sha-verified.log,delivery.log,bundle-scan.log}`。构建输出在 `R/dmg-01/checkout/release/m2/darwin-arm64/`。全部 16 个渲染资源与源码构建逐文件相同，正式工作台标识存在，未发现预览、测试目录、原型脚本或夹具标记 |
| 独立 DMG | `npm run package:smoke` 1/1，桌面 57/57（46+11），无跳过、重试。只读挂载，ditto 复制到临时 Applications，卸载镜像后启动。全新 HOME，PATH 为 `/usr/bin:/bin:/usr/sbin:/sbin`，无全局 Node/npm。实测本机端点连接、对话、重启恢复、临时会话不入库不恢复，非模拟 Keychain 封存解封成功。内置运行时、arm64 原生 PTY、常规和全屏、退出清理通过。受控 Shell 未通过隔离自检时关闭 | `R/dmg-01/installed/run.log`、`I/installed-smoke.json`、`I/desktop/e2e-report.json`、`I/desktop/electron/`、`I/desktop/workbench.json` |
| M3 专项 | `node tests/support/m3-lifecycle.mjs "$S/rpc" "$S/hooks.json"` 合计 41 个事件。对 `S` 和 `I/desktop` 各用隔离目录执行 `node tests/support/m3-package-lifecycle.mjs "$layer/electron" "$layer/packages.json"`，包含拒绝后零请求、独立安装与更新 | `S/hooks.json`、`S/packages.json`、`I/desktop/packages.json` |
| H08／P-A11 | [实收复核](../../../../tests/ui/record-workbench.mjs) 16/16，合约 .1–.7、源码和安装 .1–.3，三层各加 .3 重载前对照。逐份核对初始与回传提示身份各一次，两个获准标记各一次，重载替换旧值，恢复带历史，.6 禁止披露时两标记均无。授权内置 read 真实读取测试文件且结果匹配唯一调用 ID，.7 越界只回拒绝。主题、语言和面板切换保持会话，没有重发请求或工具 | `S/pa11/{contracts,e2e}/darwin-arm64/`、`I/desktop/pa11/e2e/darwin-arm64/`、`R/receiver.log`，仓库只收录摘要 |
| 窗口补测 | 源码和交付 DMG 再次独立安装后分别运行 `node tests/ui/verify-workbench-window.mjs <产品候选完整 SHA>`，安装版指定 `HADIS_TEST_INSTALLED_APP`。核对额外的边界尺寸、跟随系统的媒体信号模拟、双语名称抽查、ID 和路径复制及拒绝后的手动复制提示。使用测试剪贴板适配器 | `R/native-01/{copy,source-01,installed-01}.log`、[脱敏窗口记录](window.json) |

### 本机交付与图像复核

两份内部测试包均在 `R/dmg-01/delivery/`。只在临时测试目录和本次证据目录安装，未覆盖系统 Applications 或既有用户配置。只对 DMG 做独立安装。ZIP 已核验摘要。正式签名、公证与更新归 M4。

| 文件 | SHA-256 |
|---|---|
| Hadis-0.0.0-macos-arm64.dmg | `485f82f861fc3848d2ca331ae17719ead98ebeba7824056fe8010db3cfe23a1e` |
| Hadis-0.0.0-macos-arm64.zip | `ace1f5522c6a28f922b6fc67422e5a2058562b57a3c02a97b73e0259e0b2f415` |

用本机浏览器打开 `R/visual-01/visual/index.html`，切换场景、语言、主题、窗口及实测层。直接打开 `installed/`、`source/`、`design/` 和 `diff/` 可看原图与并排图。按[清单](screens.sha256)核对 32 张原稿、两层各 36 张实测和 64 张对照，共 168/168。核对原始设计清单，不更新参照图。图像为内容区 CSS 像素，实测 DPR 1，应用字号默认 100%，另测 150%。使用相同合成流程，原稿中的示例、列表长度与实测数据有差异，不作逐像素相同结论。

- 首次启动保留 A 1.0 标志、欢迎语、主次按钮与最近目录。测试用临时工作区，提供定位及移除按钮，省去原型场景切换。网页截图不含系统窗口按钮。源码和安装版原生位置均为 (18,20)，外框与内容尺寸一致，依次核验 1040×760、900×640、851×600、850×600、680×560 及恢复到默认尺寸。
- 离线画面在 ≤850 像素收起侧栏，可开抽屉。桌面常用项固定，真实历史独立滚动。搜索未标注被命令面板占用的 ⌘K。离线时显示工作区的实际授权情况，受控编辑在「其他会话类型」。草稿留在当前工作区，保存连接不会自动发送。
- 聊天和设置只核对入口、布局共存和状态连续性。保留旧消息流、审批、设置和专业页面。新界面只在工作台范围内使用正式组件。分别保留 UI-04、UI-05、UI-06 退出条件。

### 追踪、剩余工作与复测

[迁移台账](../migration.tsv)本阶段新增与累计均为 **48/2710**，P01 12、P03 21、P07 15。其余 2662 为 769 个界面入口（含上表的 41 个交叉项）、1627 个配置记录、266 个品牌记录。冻结审计未改。每个已验收条目均可定位双语路径、实现、用例和两层原始证据摘要。仅能导航到的功能未计数。

在保留原始材料的当前工作树运行 `node tests/ui/record-workbench.mjs <产品候选完整 SHA>`，核对实际报告、附件、截图、安装产物、源码以及每轮接收记录，再比对或生成[脱敏汇总](acceptance.json)和 [48 份产品索引](../product/)。在只含仓库文件的副本中，`npm run check:traceability` 检查两个证据层、候选、关键文件摘要、逐语言观察、安装约束、接收端索引与视觉清单。它不能代替复跑或读取未随仓库分发的原始文件。新候选先保留本批历史，再使用独立批次并更新相应索引。

- 追踪提交 `d3748ec` 后复验 lint、类型、上游、配置、追踪与单元 58/58。lint 退出 0，含工作台 CSS 选择器顺序 8 条警告及全项目 164 条信息。见 `R/final-01/`。产品候选到该提交仅增补证据、追踪脚本和测试。未修改已打包产品。
- `node --test tests/ci/ui-trace.test.mjs` 在临时副本执行，完整与还原副本通过。原 9 项与新增 13 项共 22 个错误样本均被拒绝。覆盖截图清单缺失、外框与内容尺寸冲突、状态回退、错版、漏安装记录、两层摘要混用、跳过、伪装安装、英文动作缺失、原生窗口切换丢草稿、P14 开关缺失、重用重载记录和源码变化。见 `R/trace-01/{drills-02.log,collect-02.log,visual.log}`。
- 实体鼠标拖动、双击标题栏与原生按钮点击、实屏 Retina、实体中文输入法、VoiceOver、真实系统剪贴板互操作未验证。后续在实机切换系统主题与缩放，逐一用鼠标和键盘操作标题区，检查输入法选词回车、读屏名称与焦点归还，在另一应用粘贴合成 ID 和路径。系统弹窗人工操作另验。
- Intel macOS、Windows x64、DPAPI、远程 CI 均未验证。真实外部服务、受控 Shell 的实际隔离执行、外部并发替换风险维持原状态。既有 P03、P07 缺口见首表下方。停在本机安装复核，未经用户确认不启动下一项。

## 用户安装反馈与 UI-03 补修

2026-12-13，用户已安装 `c71392f` 的交付包，认可 A 1.0 方向并报告两个焦点问题。工作台分支本地和 origin 都从 `90ddcab` 继续。候选补丁 `Hadis-M3.5-3-focus.patch` 已阅读且 `git apply --check` 通过。以下为独立复现和改进实现。以复现截图为依据，保留前文所述的首批记录和原始安装包。

- UI-02 通用提示和 UI-03 交叉。原生 showModal 会主动聚焦关闭按钮，之前对所有焦点事件排队显示提示。基线实测鼠标未悬停，530 ms 后出现「关闭」。补修明确区分弹窗、抽屉及浮层主动移焦与用户键盘导航，避免只依赖 relatedTarget。保留安全初始焦点、Tab 环绕、悬停、延时、Esc 和焦点归还。卸载时清理待显示计时器。
- UI-03 离线输入框。修复前外框已有 1px 松绿描边，共用控件又在内层文本域生成 2px 方形轮廓。将聚焦提示限定在包含当前文本域的圆角容器上，工具栏焦点单独显示，保留其他控件的键盘轮廓。同步覆盖已连接的原编辑器。未借此改变后续聊天功能。
- `test-results/m3-5/M3.5-3/focus-work/` 下的 `before-01.log`、`before-01/` 是修复前实际源码结果。定向 `npm run test:e2e -- --output … -g 'UI-03 dialog hints'` 两语言 2/2，见 `cases01`。组件先跑 `npm run test:ui -- focus-before-commit-01`。定向与提交后完整回归分开保存。首次样式顺序检查见 `lint.log`，重排后见 `lint2.log`。


### 补修专用批次

代码候选 `8fcd31e3ab36777376eb22fcf5ca0383dac653ec08217337969500d5b9e0faed` 位于 `codex/m3-5-workbench`。本节用 `F` 表示 `test-results/m3-5/M3.5-3/8fcd31e3ab36777376eb22fcf5ca0383dac653ec08217337969500d5b9e0faed`。本次只修已交付入口，累计 48/2710，未新增迁移。早期工作台索引可用 `git show 90ddcab:docs/evidence/m3-5/workbench/acceptance.json` 定位。原安装批次及历史文件保留。

- 环境和五组回归开关同上。`F/source-01/source/` 中 lint 通过，旧 8 个 CSS 警告已清理，类型、上游与配置通过。合约 52/52，平台 1/1，桌面 75/75，含 2 个新的双语焦点用例。源码与安装版各运行 2 语言 × 3 主题设置 × 2 窗口 × 2 种连接状态 × 鼠标／键盘打开。每次还检查延迟后无提示、悬停和移出、Tab 与 Shift+Tab、Esc 和焦点归还，连同空输入、有内容、失焦及工具栏焦点。跟随系统通过媒体信号模拟。组件 `npm run test:ui -- verified-01` 57 张图和交互通过。
- 首次 `npm run check:traceability` 准确拒绝旧用例摘要，单元里的两个追踪检查随之失败。保留原始 `status.tsv`、`unit.log`、`traceability.log`。每次刷新必须实际运行追踪和全套单元测试，结果写入独立 `receipt-checks-*/`，不把旧失败改为成功。
- `F/dmg-01/installed/` 首次安装 58/59。F51/F56/F58 等待 cli-update 时页面意外关闭。未确定关闭原因。相同 DMG 的独立副本通过 `playwright test -g "F51 F56 F58 management CLI" --repeat-each 2` 连续安装、更新、强制重装 2/2，见 `F/cli-recheck-01/`。复测目录 `F/dmg-02/` 使用逐文件重验的相同提交和同一交付包，重新执行完整 `npm run package:smoke`，保留首次失败和新的完整报告。
- 复测 59/59 通过。两层 H08 实际接收端 16/16，窗口复核见 `F/native-01`。安装后与修复前的设置和输入框对照分别在 `F/focus-01/settings.png`、`F/focus-01/draft.png`，独立 A 1.0 对照在 `F/visual-01/visual/index.html`。刷新后 `F/final-01/receipt-01` 的 lint、类型、配置、上游、追踪、单元 61/61、反例 26/26、文档均通过。实体输入法、VoiceOver、Retina 实屏、Intel、Windows、DPAPI 和远程 CI 未验证。
- `F/dmg-01/delivery` 内 DMG SHA-256 为 `4a5408055508c94c7e75302d74275913b19614a35ce9a664016f47d15282d35b`，ZIP 为 `c6e96fccdf8e464165414c76a3822fbf372e253dfaa7867ba35ca8fcb2358273`。
