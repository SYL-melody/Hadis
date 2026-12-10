# Hadis M3 扩展与全模式进度与验收

M3 从 `origin/main` 的 M2 合并提交 `f801ce884292fbd042fc638aa7d90ce5b56f5845b47fe9b2d2a63c075c16ead8` 开始。已核对 M2 候选 `50da90e` 和 12 个独立提交进入 `main`。新分支保留了本地 M2 合并及证据复核记录。[PR #5](https://github.com/SYL-melody/Hadis/pull/5) · [M2 双架构验收](M2_VALIDATION.md#m2-merged)

| 记录 | 当前值 |
|---|---|
| 里程碑状态 | 进行中。P06 已合入 `main`，P09 实施中 |
| 工作项 | M3-2 P09 资源与包。先实现资源发现和信任审批 |
| 分支与基线 | `codex/m3-p09-resources` 从已包含 [PR #7](https://github.com/SYL-melody/Hadis/pull/7) 的 `origin/main` 创建。开工工作树干净，`HEAD` 为 `81e75d4d92d5174ad28e99f8f40c35b2e45e207a8353abb7107f9219cd73f0a1` |
| 待补测 | Windows x64 安装、桌面核心路径、P-A11 和 DPAPI 继续「未验证」。本次工作树的原生 Intel x64 和安装态也待补测。P08 扩展网络和 P12 读屏补测沿用 M2 记录 |
| 下一步 | 完成本机 macOS arm64 的 P09、H08／P-A11 与安装态回归 |

| 工作项 | 主要验收 | 状态 |
|---|---|---|
| M3-1 P06 终端 | F01、F11、F12、F22、F23、F55、H02。P-A08、P-A09 的原生 TUI、终端、Shell 与权限路径 | [PR #7 的双架构 macOS 源码及安装态通过](https://github.com/SYL-melody/Hadis/actions/runs/48062343659#summary-147470658752)。Windows x64「未验证」 |
| M3-2 P09 资源与包 | F44–F46、F48–F50、F57、H02、H08。P-A06、P-A09，发现、信任、安装、激活、重载、GUI 弹窗与自绘 TUI | 进行中。本轮仅在本机 macOS arm64 验收 |
| M3-3 P10 MCP | P-A06、P-A09，stdio 与 HTTP、授权、凭据、工具暴露 | 待开始 |
| M3-4 P13 分享 | P-A09、P-A10，冻结的分享预览、目标及问题报告 | 待开始 |
| M3-5 P14 高级运行 | P-A08、P-A09，Print、JSON、RPC、原生调用与权限 | 待开始 |

<a id="m3-p06"></a>

## M3-1 P06 终端

首项验收 F01 和 P-A08／P-A09 的原生 TUI 部分。沿用工作区绑定、单独的本机权限提示和退出清理。以锁定 Pi `--tui-mode` 分别启动 regular 与 fullscreen，使用本地模型完成交互并验证输出、终端缩放和进程退出。[P06](PRD.md#p06-终端) · [F01](FEATURE_MATRIX.md) · [原生终端设置](CONFIG_MAPPING.md)

| 验收 | 实现与测试 | 命令 |
|---|---|---|
| F01、P-A08、P-A09 兼容入口 | [终端 IPC](../packages/contracts/terminal.ts) · [Pi 启动参数](../packages/pi-adapter/cli-runtime.ts) · [双布局桌面验收](../tests/e2e/m3-terminal.spec.ts) | `npm run test:e2e -- --grep 'P-A08 launches the approved native Pi'` |
| P06、P-A09 标签操作 | [主进程终端标签](../apps/desktop/src/main/terminal-tabs.ts) · [终端视图](../apps/desktop/src/renderer/compatibility-terminal.tsx) · [标签用例](../tests/e2e/m3-terminal.spec.ts) | `npm run test:e2e -- --grep 'P-A09 terminal tabs'` |
| P06、P-A08、P-A09 会话副本和租约 | [副本与写入租约](../packages/pi-adapter/terminal-session.ts) · [快照恢复与归还](../tests/e2e/m3-terminal.spec.ts) | `npm run test:e2e -- --grep 'native Pi recovers a snapshot'` |
| P-A09 会话租约崩溃恢复 | [崩溃后保留备份及租约](../tests/e2e/m3-terminal.spec.ts) | `npm run test:e2e -- --grep 'interrupted desktop'` |
| F11、F23、F55、H02、P-A08、P-A09 Shell | [受控隔离规则](../packages/runner/controlled-shell.ts) · [原生 PTY](../packages/runner/compatibility-pty.ts) · [目录、审批和模型接收端用例](../tests/e2e/m3-terminal.spec.ts) | `npm run test:e2e -- --grep 'native Shell checks\|reviewed ! and !!\|F23 native Pi TUI'` |

macOS 15.6 (24G84) arm64，Node 24.23.0、npm 11.21.3、Pi 1.8.0。初次聚焦观测与报告在 `test-results/m3/p06/first/`。在干净候选 `4b353d8` 上复跑并保留独立日志。

| 命令 | 实测结果 |
|---|---|
| `npm run lint`、`npm run typecheck` | 通过 |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过，核对固定 Pi、五份 schema 和 M3 工作顺序与用例连接 |
| `npm run test:unit` | 17 项通过，包含终端启动布局枚举和 IPC 数据限制 |
| `npm run test:contracts` | 31 项通过，含 P-A11.1 至 P-A11.7 |
| `npm run test:e2e -- --output test-results/m3/p06/4b353d8/electron` | 34 项通过，零跳过，含 F01 两种布局和 P-A11.1 至 P-A11.3 |

Pi 原生 `/settings` 分别显示实际 regular 与 fullscreen。两种布局均验证错误工作区及首次拒绝无 PTY，授权后只启动对应进程并完成一次模型交互。用 `stty` 核对 PTY 从 99×44 缩至 65×35。退出均为 0，核对原 PID 已结束且临时 Pi 配置已清理。工作台的受控 Shell 保持隔离自检规则，在本次环境显示关闭。

证据在 `test-results/m3/p06/4b353d8/`。Playwright 报告 `e2e-report.json` SHA-256 `5a5ace649c3618b47b1dbdf2cf5bff4592e4ff3c86d6a9e39f6ee7d29f595233`。独立复核 P-A11 七个合约、三个桌面场景及两份重载前对照的实际接收请求，核对身份与指令出现次数、重载替换及真实 `read` 匹配结果。`receiver-audit.json` SHA-256 `f729d91a58598eda893d754db4f77fb0f02df713afd19d59e38f34cee4c60f13`。

本轮终端标签验收在 `codex/m3-p06-terminal` 的基线 `5fba6d8` 与工作树上执行。使用真实 Pi PTY 和合成本地 HTTP 模型。Electron 剪贴板由夹具代理，以保留系统剪贴板原有内容。

| 命令 | 实测结果与证据 |
|---|---|
| `npm run test:e2e -- --grep 'P-A08 launches the approved native Pi\|P-A09 terminal tabs' --output test-results/m3/p06/tabs/native-interrupt/electron` | macOS arm64 3 项通过。两种布局各自复验缩放和退出清理。两个独立标签完成复制、单行粘贴、多行拒绝及批准、清屏和关闭拒绝及批准。用原生中断键取消模型流，迟到输出未显示。报告与观测在 `test-results/m3/p06/tabs/native-interrupt/` |
| 首轮同组命令 | 2 项通过，1 项失败。Ctrl+C 未能中断正在响应的 Pi。改用独立临时配置中的原生中断动作绑定后复跑通过。首轮报告在 `test-results/m3/p06/tabs/first/` |
| `npm run test:e2e -- --grep 'native Pi recovers a snapshot' --output test-results/m3/p06/snapshot/first/electron` | macOS arm64 1 项通过。模型收到快照副本的已保存上下文，续聊写入新 JSONL，原文件逐字节未变。拒绝副本或租约不启动进程，审批期间文件变更使批准失效。原文件移交时保存 0600 备份，工作台禁止并发恢复，Pi 退出后自动恢复到新落盘节点。运行中替换原件会停止 Pi，并保留备份和租约供核对。报告在 `test-results/m3/p06/snapshot/first/`，SHA-256 `8f0cac5d5dac0704a964fd2322c4b33fcc9774e4ff53559a34df179d91ec50a1` |
| `npm run test:e2e -- --grep 'native Shell checks'` | macOS arm64 通过。拒绝越界目录、用户拒绝与审批后目录变化均无 PTY。获准的 zsh 核对 cwd、颜色输出、子进程中断与关闭清理。bash 实际返回退出码 7。证据在 `test-results/m3/p06/shell/first/` |
| `npm run test:e2e -- --grep 'reviewed ! and !!'` | macOS arm64 通过。GUI 审核显示 Shell、cwd、拼接前缀与上下文选择。隔离执行器不可用时受控入口关闭，直接发送 `!`／`!!` 不会进入模型。已审核命令在原生 Pi 输入框确认后执行。合成本地模型仅收到 `!` 的输出，`!!` 的退出码 7 和结果保存在 JSONL。首条聊天前无会话文件，单独中断后副本保留取消记录。首轮用例过早读取会话代次，等待会话就绪后复跑通过。接收请求和实测结果在 `test-results/m3/p06/shell/wire/` |
| `npm run test:e2e -- --grep 'interrupted desktop\|F23 native Pi TUI'` | macOS arm64 2 项通过。测试用 Electron 进程被终止后，原生 Pi PTY 退出。重启后保留租约和私有备份，阻止自动写入原会话。锁定 Pi 的 `user_bash` 事件带正确的两种上下文标志。原生 `bash` 在带空格路径下超时后回传部分输出，并清理了子进程。证据在 `test-results/m3/p06/recovery-check-arm64/` |
| `node --input-type=module` 调用现有 `tests/package/pi-cli.ts` 的 CLI 验收助手 | 用锁定 Node 启动源码安装的 Pi 1.8.0。Print、JSON、RPC 各完成一次实际 HTTP 模型交互，输出符合预期且退出码均为 0。RPC 的应答与发送 ID 对应。证据为 `test-results/m3/p06/recovery-check-arm64/pi-cli-source.json`，SHA-256 `8e4f706df002b0862fd44e4edc050065d2ceae48e3e644acbe6e3153680387c3` |

租约按 Hadis 私有路径及文件身份协调工作台和原生 Pi。运行时校验同一文件及合法的追加历史，保留冲突时的备份。具有同一账户权限的外部程序若原地追加合法记录，其写入来源仍无法由文件观察器判定。应用崩溃后不自动接管留下的租约。

### 本轮最终 macOS arm64 验收

macOS 15.6 (24G84) arm64，锁定 Node 24.23.0、npm 11.21.3、Pi 1.8.0。被测候选为 `5fba6d8` 上的本地工作树。源码和测试文件清单 `test-results/m3/p06/final-arm64/source-manifest.json` 的 SHA-256 为 `bf26262b0692d41becbc3b8e572245b67c030015aac850a73947f7a86f7af403`。以下命令的日志均在该目录。

| 命令 | 实测结果 |
|---|---|
| `npm run lint`、`npm run typecheck` | 通过 |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过，核对固定工具链、五份 schema 和本轮 P06 实现与场景的追踪 |
| `npm run test:unit` | 19 项通过，零跳过。覆盖终端 IPC 参数、一次性插入动作和快照与 Shell 调用范围 |
| `npm run test:contracts` | 31 项通过，零跳过，包含 P-A11.1 至 P-A11.7。首次沙箱内运行的本地监听被拒，日志保留于 `acceptance-arm64/test-contracts-sandbox.log`。获准复跑后通过 |
| `npm run test:e2e -- --output test-results/m3/p06/final-arm64/electron` | 40 项通过，零跳过。包含 8 项 P06 和 3 项 H08 桌面核心场景，以及 M0-3、M0-4、M1、M2 回归。报告 `e2e-report.json` 的 SHA-256 为 `5ec7792616d3ee5dd70d7799dd2ba27a155e58ef015c4e811c6d5a9b514a0cfd` |

| P06 场景 | 最终工作树实测 |
|---|---|
| regular、fullscreen | 两种布局均从原生 Pi 设置读取。每种完成一次模型交互，PTY 都从 99×36 缩放到 65×28，退出码 0，子进程和临时 Pi 配置已清理 |
| 终端标签 | 独立标签实测复制、单行粘贴、多行粘贴拒绝与批准、清屏、流式中断、运行中关闭拒绝与批准。剪贴板用 Electron 夹具代理，系统剪贴板实物互操作「未验证」 |
| 快照与原文件 | 副本实际复原并续聊。原件移交后工作台拒绝并发打开，Pi 退出后按原路径恢复。相同会话 ID 的另一文件逐字节无变化。拒绝、过期批准、运行中替换、崩溃后备份和租约保留均通过 |
| Shell 与模型上下文 | zsh、bash 目录和授权边界、退出码、子进程清理通过。实际模型请求包含 `!` 的输出。`!!` 的输出与失败退出保存在原生 JSONL，下一请求未带该命令或其输出。前缀、首次落盘、取消、`user_bash` 事件和原生 `bash` 超时也通过。工作台因缺少经自检的执行器关停受控 Shell，真实隔离执行器「未验证」 |

在本地 HTTP 端点的初始和工具回传请求中逐一复核了 Hadis 身份、获准的指令标记、Pi `read` 工具声明和结果调用 ID。7 份合约、3 份桌面和 2 份重载前对照共 12 份证据。桌面和合约目录为 `final-arm64/pa11/`，独立复核文件 `final-arm64/receiver-audit.json` 的 SHA-256 为 `f743de92ff9bc83a87f696323c5cfd187ce287f6510412479516df90ee6db985`。

| H08／P-A11 场景 | 最终工作树实测 |
|---|---|
| P-A11.1 新建 | 合约、桌面通过。两次请求各有一份 Hadis 身份及两份当前指令的各自标记，真实文件读取结果与调用 ID 对应 |
| P-A11.2 恢复 | 合约、桌面通过。重启后恢复 JSONL v3，模型收到历史用户回合、当前指令和匹配的 `read` 结果 |
| P-A11.3 重载 | 合约、桌面及重载前对照通过。重载后新标记逐一替代旧标记，两次请求各有一份 Hadis 身份，`read` 回传与调用 ID 对应 |
| P-A11.4、P-A11.5 | 合约通过。历史副本恢复补齐当前身份，自定义 `SYSTEM.md` 预先内容保持对应位置，实际 `read` 回传通过 |
| P-A11.6、P-A11.7 | 合约通过。拒绝披露时两份工作区标记均未进入请求，越界真实文件读取被拒且回传仍匹配调用 ID |

原生 Intel x64 和 Windows x64 在各自目标环境复跑终端场景。Windows 继续补装包、Git Bash／PowerShell、核心路径、P-A11 与 DPAPI。P14 的 RPC 交互对话框与恢复验收沿用原计划。下一项为 P09「资源与包」。

### P06／F01 交接门禁

同仓库的 `codex/m3-p06-f01` 指向 `main` 的 PR 使用 `macos-15` arm64 与 `macos-15-intel` 原生 x64。两架构均执行源码桌面回归及 `HADIS_PACKAGE_STAGE=m2` 的构建、DMG 安装与冒烟。`required-checks` 核对两架构源码和安装态的 regular／fullscreen 原生布局、审批、真实模型交互、PTY 缩放和退出清理，也核对同候选的 H08／P-A11、Keychain 与 M2 核心回归。分支范围在开 PR 前配置，其他分支使用各自的验收矩阵。

本机用锁定工具链执行 `npm run lint`、`npm run typecheck`、`npm run check:traceability` 和 `node --test tests/ci/m0-ci.test.mjs`，全部通过。10 项 CI 测试覆盖同仓库分支限定、缺少安装态布局证据和源码布局不匹配。日志见 `test-results/m3/p06/handoff/prepush/`。

最终 CI 链接、实际检出的 SHA、两架构结果及合并 SHA 记录在 [交接 PR](https://github.com/SYL-melody/Hadis/pulls?q=is%3Apr+head%3Acodex%2Fm3-p06-f01)。证据由 CI 按运行、尝试和架构归档。Windows 项目保持「未验证」。

### P06 剩余工作交接门禁

本轮复用同仓库 PR 范围机制。只有 `SYL-melody/Hadis` 自身的 `codex/m3-p06-terminal-handoff` 指向 `main` 时，使用以下 macOS 双架构范围。现有 P-A11、P-A03 至 P-A05、P-A10 本地导出和原生 Keychain 回归仍适用。

| 目标环境 | 适用检查 | 开 PR 前状态 |
|---|---|---|
| `macos-15` arm64 | 全量源码回归，`HADIS_PACKAGE_STAGE=m2 npm run package:mac` 和 `npm run package:smoke` | 本地源码已测。候选的 CI 和 DMG 安装态「未验证」 |
| `macos-15-intel` 原生 x64 | 全量源码回归，同阶段 DMG 实际安装和启动 | 候选「未验证」 |
| Windows x64 | 延期补测安装、Git Bash／PowerShell、核心路径、P-A11 和 DPAPI | 本轮「未验证」 |

两个安装态任务在系统 PATH 无 Node/npm 的测试目录内启动装好的应用。两种架构的源码和安装态均跑 P06 的八项测试。Shell 超时用例在安装态使用随包的 Node 和 Pi CLI。门禁校验测试报告、终端操作、快照与租约、实际 Shell 模型请求、H08／P-A11 接收端证据、安装包摘要和同一运行尝试的候选 SHA。系统剪贴板互操作与真实 Shell 隔离执行器依实际结果记录，现有用例分别使用剪贴板夹具和验证无隔离时关闭。

本机通过 `node --test tests/ci/m0-ci.test.mjs` 的 12 项测试。故障演练覆盖缺少源码 P06 证据、缺少安装态回归，以及 `!!` 输出泄露到模型请求。

交接工作树在 macOS 15.6 (24G84) arm64 用锁定工具链复验。Lint、类型、上游、配置、追踪通过。单元 21 项、合约 31 项通过。`npm run test:e2e -- --grep 'm3-terminal\.spec\.js|P-A11\.[123] ' --output test-results/m3/p06/handoff/local/electron` 的 11 项通过，零跳过。证据在 `test-results/m3/p06/handoff/local/`，`e2e-report.json` SHA-256 为 `9c050cca7e5956fff2215b1e150a81c4eb009b91d6318427dc099b754568f97b`。

候选的检出 SHA、CI 与合并记录以 [P06 交接 PR](https://github.com/SYL-melody/Hadis/pulls?q=is%3Apr+head%3Acodex%2Fm3-p06-terminal-handoff) 为准。M3 保持进行中，下一项为 P09「资源与包」。

<a id="m3-p09"></a>

## M3-2 P09 资源与包

发现项目和 Hadis 用户配置的资源，预览内容并按修订批准。Pi 原生解析获准的 Skills、Prompt Templates 和包过滤。扩展由单独获准的 Pi 兼容进程加载，标准弹窗使用结构化 RPC，自绘组件走原生 TUI。包下载使用私有暂存区，npm 校验 SHA-512，Git 核对 commit，本地目录核对内容摘要。暂存和激活分别审批。[P09](PRD.md#p09-资源与包) · [功能矩阵](FEATURE_MATRIX.md) · [配置映射](CONFIG_MAPPING.md#资源安装元数据与兼容--p08p09p15) · [架构](ARCHITECTURE.md#assistant-identity)

| 验收 | 实现与测试 | 本机复验命令 |
|---|---|---|
| F44–F46、H02、P-A06／P-A09 静态资源 | [资源发现与优先级](../packages/pi-adapter/resource-catalog.ts) · [Pi 工作区资源](../packages/pi-adapter/workspace-resources.ts) · [桌面用例](../tests/e2e/m3-resources.spec.ts) | `npm run test:e2e -- --grep 'approves static Pi resources'` |
| F50、F57、P-A06／P-A09 npm 与作用域过滤 | [来源固定及暂存](../packages/runner/package-sources.ts) · [审批与激活](../apps/desktop/src/main/resource-commands.ts) · [桌面用例](../tests/e2e/m3-resources.spec.ts) | `npm run test:e2e -- --grep 'stages npm pins without scripts'` |
| F50、H02、P-A09 Git 与本地包 | [来源固定及暂存](../packages/runner/package-sources.ts) · [桌面用例](../tests/e2e/m3-resources.spec.ts) | `npm run test:e2e -- --grep 'pins Git and local packages'` |
| F48、F49、EXT-06、P-A06／P-A09 扩展 | [结构化 RPC](../packages/runner/extension-rpc.ts) · [兼容 PTY](../packages/runner/compatibility-pty.ts) · [桌面用例](../tests/e2e/m3-resources.spec.ts) | `npm run test:e2e -- --grep 'approved Pi extension serves structured GUI dialogs'` |
| H08／P-A11 新建、恢复、重载及合约边界 | [合约](../tests/contracts/pa11.test.ts) · [桌面用例](../tests/e2e/pa11.spec.ts) · [接收端约定](ARCHITECTURE.md#p-a11-cases) | `npm run test:contracts`、`npm run test:e2e` |
| macOS arm64 安装态 | [安装冒烟入口](../tests/package/macos-smoke.test.ts) | `HADIS_PACKAGE_STAGE=m2 npm run package:mac`、`HADIS_PACKAGE_STAGE=m2 HADIS_REQUIRE_P09=true npm run package:smoke` |
