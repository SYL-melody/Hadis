# Hadis M3 扩展与全模式进度与验收

M3 从 `origin/main` 的 M2 合并提交 `f801ce884292fbd042fc638aa7d90ce5b56f5845b47fe9b2d2a63c075c16ead8` 开始。已核对 M2 候选 `50da90e` 和 12 个独立提交进入 `main`。新分支保留了本地 M2 合并及证据复核记录。[PR #5](https://github.com/SYL-melody/Hadis/pull/5) · [M2 双架构验收](M2_VALIDATION.md#m2-merged)

| 记录 | 当前值 |
|---|---|
| 里程碑状态 | P06 已先行合入。[PR #8](https://github.com/SYL-melody/Hadis/pull/8) 以合并提交 [`c88115c`](https://github.com/SYL-melody/Hadis/commit/c88115c6f83b258b5c6d6624d64ce3b39f7503b820d92de4277f3ef94a7cc6d0) 将 P09、P10、P13、P14 合入 `main`。macOS arm64 合并验收通过，跨平台验收待补测 |
| 合并验收 | [PR #8 首次运行](https://github.com/SYL-melody/Hadis/actions/runs/48979522607) 四项通过。源提交 `1367450`，测试合并 `d49d78e` 与最终合并文件树相同。源码 62/62、安装版 46/46，均含 M3 五组 30 项，H08 接收端 16 组通过。见[验收范围](#m3-integration)及[覆盖审计](M3_AUDIT.md) |
| 合并前本机候选 | `codex/m3-p14-automation`，源码及 DMG 候选 `87a17b5`，补测脚本截至 `88bbc72`，其后为本文及审计记录。分支从已核对的本地和远端 P13 验收提交 `a1adb20` 创建，包含 P09 `b59414e` 与 P10 `3f1a945`。开工时工作树干净 |
| 待补测 | Intel macOS 与 Windows x64 对 PR #8 均「未验证」。Windows 安装、桌面核心路径、P-A11 与 DPAPI，以及上阶段 P08 扩展网络和 P12 读屏补测继续保留 |
| 下一步 | M3.5 计划获准，独立分支停在 [2A 设计评审](M3_5_VALIDATION.md#current-work-item)，计划 PR 尚待处理。M3-5 仍为 P14。M4 另行启动 |

下表及各工作项按原候选、时间和实测平台保留。早期分支的「远程 CI 未验证」与后续 PR #8 的 arm64 结果分别记录。

| 工作项 | 主要验收 | 状态 |
|---|---|---|
| M3-1 P06 终端 | F01、F11、F12、F22、F23、F55、H02。P-A08、P-A09 的原生 TUI、终端、Shell 与权限路径 | [PR #7 的双架构 macOS 源码及安装态通过](https://github.com/SYL-melody/Hadis/actions/runs/48062343659#summary-147470658752)。Windows x64「未验证」 |
| M3-2 P09 资源与包 | F44–F46、F48–F50、F57、H02、H08。P-A06、P-A09，发现、信任、安装、激活、重载、GUI 弹窗与自绘 TUI | [macOS arm64 源码和安装态 P09 验收通过](#m3-p09)。Intel macOS 和 Windows x64「未验证」 |
| M3-3 P10 MCP | F19、F51–F53、H08。P-A06、P-A09 的 MCP 场景和 P-A11 | [macOS arm64 源码及安装态通过，P09 安装版 Keychain 补测通过](#m3-p10)。Intel macOS、Windows x64、远程 CI「未验证」 |
| M3-4 P13 分享 | F38–F40、H08。P-A09、P-A10 的分享及问题报告和 P-A11 | [macOS arm64 源码与安装态通过](#m3-p13)。Intel macOS、Windows x64、远程 CI「未验证」 |
| M3-5 P14 高级运行 | P-A08、P-A09，Print、JSON、RPC、原生调用与权限 | [macOS arm64 源码、DMG 和专项复验通过](#m3-p14)。Intel macOS、Windows x64、远程 CI「未验证」 |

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

### Apple Silicon 源码验收

在本机 macOS 15.6 (24G84) arm64 上，隔离检出 `094c19715dc0ba0919b2d83d6e249fb77bf141959ffea01635b462c8a6dbd7c9`，工作树干净。锁定工具链为 Node 24.23.0、npm 11.21.3、Electron 45.6.1、Pi 1.8.0。以下路径相对于仓库根目录，命令和退出码保存在 `test-results/m3/p09/arm64-094c197/` 的各项日志及 `status.tsv`。

| 命令 | 实测结果 | 证据 |
|---|---|---|
| `npm ci --offline --no-audit --no-fund`、`node node_modules/electron/install.js` | 通过。从本地缓存安装 423 个依赖包及锁定的 Electron 二进制 | `npm-ci.log`、`electron-install.log` |
| `npm run lint`、`npm run typecheck` | 通过 | `lint.log`、`typecheck.log` |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过。固定 Pi commit、五份 schema 和本轮用例追踪一致 | `upstream.log`、`config.log`、`traceability.log` |
| `npm run test:unit` | 21 项通过，零跳过 | `unit.log` |
| `npm run test:contracts` | 31 项通过，零跳过，含 P-A11.1 至 P-A11.7 | `contracts.log`、`pa11/contracts/darwin-arm64/` |
| `npm run test:e2e -- --output <证据目录>/electron` | 44 项通过，零跳过，含 4 项 P09、8 项 P06 和 3 项 P-A11 桌面核心场景 | `e2e-report.json`，SHA-256 `91620427a670c0d0d9d2a92d833dabde24ef6f8fdd3db14dbfb22400a38687a2` |

| P-A06／P-A09 场景 | 本机实测 |
|---|---|
| Skills、Prompt Templates、Themes | 拒绝后保持停用。覆盖约定目录、显式路径、配置排除、越界路径、同名胜出和被覆盖来源。实际模型收到 Pi 展开后的引号参数及位置参数，手动 Skill 的支持文件由真实 Pi `read` 读取，结果 ID 匹配。自定义主题成功应用 |
| 运行中延期重载 | 模型流保持打开时，批准项目模板后显示待重载。当前回合收敛后应用并切换胜出项。过期来源修订被拒。已批准快照发生变化时，重载报告失败，恢复快照后重载成功 |
| npm 包 | 拒绝来源访问时本地 registry 未收到请求，拒绝下载时未取归档。批准后按版本和 SHA-512 下载示例 npm 包及依赖，安装脚本的哨兵文件未产生。单独激活，真实模型分别收到 1.0.0 和 2.0.0 的模板。更新暂存期间 1.0.0 继续生效，空过滤、关闭自动加载、显式选择和移除通过 |
| Git 和本地包 | 用本机临时 Git 仓库验证真实提交固定、暂存和激活。修改本地包内容使旧批准失效，重复使用一次性下载批准被拒。项目包和用户包均可见，移除胜出包后，模型实际收到用户包模板 |
| Extensions | 发现、启用及拒绝启动时未运行示例代码。单独批准后实测原生 RPC 的确认、取消、选项、输入、编辑、标题、状态和文本控件。原生 Pi TUI 渲染自绘组件，接收 `q` 并完成退出，退出码 0 |

四项场景证据在 `test-results/m3/p09/arm64-094c197/electron/m3-resources-*/observations.json`。保留早期聚焦记录 `test-results/m3/p09/focused-1/` 至 `focused-3/`。早期发现工作台发送入口关闭了模板展开，以及测试在过滤操作收敛前读库存。修正后以干净候选的全量结果验收。

### macOS arm64 安装包

同一干净候选使用锁定的本地 Node 归档执行 `HADIS_PACKAGE_STAGE=m2 npm run package:mac`，构建通过。DMG 和 ZIP 保留在 `test-results/m3/p09/arm64-094c197/checkout/release/m2/darwin-arm64/`，构建日志为 `package-mac.log`。

| 构建产物 | SHA-256 |
|---|---|
| `Hadis-0.0.0-macos-arm64.dmg` | `38b4a6d08359027add3eeb334e977a8d029934b246d506baeea34c9faf156584` |
| `Hadis-0.0.0-macos-arm64.zip` | `bbb2c9c3a3fed73d61bcbb70969795d1d1c27f7d8c829486d5c25b5c107b1b3d` |

`HADIS_PACKAGE_STAGE=m2 HADIS_REQUIRE_P09=true npm run package:smoke` 挂载 DMG、复制并启动了测试包。安装后的模型对话和 PTY 已执行。后续原生钥匙串验证等待系统授权，达到 480 秒上限。完整安装冒烟退出码为 1，安装态 Keychain 结果「未验证」，日志保留为 `test-results/m3/p09/arm64-094c197/package-smoke.log`。该项可在允许本地测试应用的一次性系统授权后复跑。

首次独立安装回归验证了 P09 静态资源、npm、Git／本地包和 H08 三项。自绘用例逐字输入时受 Pi 的补全时序影响，原生终端最终收到 `/p0p09-dialog`，未执行预期命令。报告保留在 `test-results/m3/p09/arm64-094c197/installed-p09/`。测试提交 `44424cadebdee09557faeaad5d5d1d35d3deff04a647e1c66f78833c428ddd62` 改为一次粘贴，并先核对完整命令，再按 Enter。该提交只改测试，安装包内的应用仍为上表对应源码候选 `094c197`。

| 修正后命令 | 实测结果 | 证据 |
|---|---|---|
| `npm run lint`、`npm run typecheck` | 在 `44424ca` 干净检出中通过 | `recheck-44424ca/lint.log`、`recheck-44424ca/typecheck.log` |
| `npm run test:e2e` 聚焦 P09 和 P-A11.1 至 P-A11.3 | 7 项通过，零跳过。证据在 `recheck-44424ca/source/` | Playwright 报告 SHA-256 `b6a7fd1d78aa7b2bca26f1de0dcc439a0cb56c744ca1606b4fd14814f88466d8` |
| 从 DMG 独立安装后，用锁定 Node 执行 `node_modules/@playwright/test/cli.js test`，聚焦同样的 P09 和 P-A11 场景 | 7 项通过，零跳过。安装后的扩展 GUI、自绘 TUI 和退出通过。证据在 `recheck-44424ca/installed/` | Playwright 报告 SHA-256 `91972387ce51f2ea45464e5a557fe702d33cc5ba72e596ec6e107faf5ea5804b` |

独立安装先执行 `shasum -a 256 -c SHA256SUMS`，随后用 `hdiutil attach -readonly -nobrowse -mountpoint` 挂载、`ditto` 复制、`hdiutil detach` 卸载，在干净应用目录启动。应用的 PATH 为 `/usr/bin:/bin:/usr/sbin:/sbin`，实测无 Node 和 npm。`lipo -archs` 验证安装包内的 `pty.node` 为 `arm64`。两个 Playwright 命令都用 `--grep 'm3-resources\.spec\.js|P-A11\.[123] '`。安装态由 `HADIS_TEST_INSTALLED_APP` 指定安装后的可执行文件。`recheck-44424ca/installed/run.log` 保留安装命令结果及应用内嵌候选 SHA。

### H08／P-A11 模型接收端

从本机 HTTP 接收端证据逐项复核 20 份请求往返。首次源码 12 份，测试修正后源码 4 份，安装态 4 份，含各次重载前对照。每次初始及回传请求各有一份 Hadis 身份。获准的 `AGENTS.md` 与 `.pi/APPEND_SYSTEM.md` 分别出现在 `project_context` 和 `addendum`，Pi `read` 声明包含必填 `path`，获准文件的实际结果与模型发出的调用 ID 对应。审计文件 `test-results/m3/p09/arm64-094c197/receiver-audit.json` 的 SHA-256 为 `b417531e425aac24195809d69f6f768c1d51f915972f1d918b773b64928223f4`。

| 用例 | macOS arm64 实测 |
|---|---|
| P-A11.1 新建 | 合约、源码桌面、安装态通过。两次请求均含获准指令和 Hadis 身份，`read` 返回实际文件内容 |
| P-A11.2 恢复 | 合约、源码桌面、安装态通过。恢复 JSONL v3 后，模型收到已保存回合、当前获准指令和匹配的工具结果 |
| P-A11.3 重载 | 合约、源码桌面、安装态与重载前对照通过。新指令标记替换旧标记，身份和 `read` 结果继续匹配 |
| P-A11.4、P-A11.5 | 合约通过。历史副本补齐身份，自定义 `SYSTEM.md` 位于原生前言，实际读取成功 |
| P-A11.6、P-A11.7 | 合约通过。关闭披露时请求无两个项目标记，越界读取返回对应调用 ID 的拒绝结果 |

### 交接与待补测

P09 的本轮验收范围为本机 Apple Silicon。Intel macOS 和 Windows x64 的源码、安装和 P09／P-A11 继续「未验证」，在各自目标系统复跑上述命令。公网 npm registry 与外部 HTTPS Git 传输「未验证」，本轮分别使用回环 registry 和真实本地 Git 仓库。任意第三方扩展经单独批准后在 Pi 兼容进程内使用本机账户权限，Hadis 受控暂存保持包生命周期脚本关闭。Windows DPAPI、系统剪贴板互操作及真实 Shell 隔离执行器按既有记录补测。

交接分支 `codex/m3-p09-resources`。M3 保持进行中，下一项为 P10「MCP 服务器」。[GitHub 分支](https://github.com/SYL-melody/Hadis/tree/codex/m3-p09-resources)

<a id="m3-p10"></a>

## M3-3 P10 MCP 服务器

本轮范围见 [P10](PRD.md#p10-mcp-服务器)、[MCP 连接、认证与生命周期](ARCHITECTURE.md#mcp-连接认证与生命周期)、[F19、F51–F53](FEATURE_MATRIX.md) 和 [mcp.json 配置](CONFIG_MAPPING.md#3-mcpjson--p10)。接续 P09 的 `b59414e`，保留上次的候选、安装包和验收记录。证据根目录为本机 `test-results/m3/p10/`，使用临时工作区、回环 HTTP 服务及合成凭据。

| 追踪项 | 实现与验收 |
|---|---|
| F51、F52 配置与信任 | [参数合约](../packages/contracts/mcp-servers.ts)、[配置合并与版本核对](../packages/pi-adapter/mcp-config.ts)、[Main 事务](../apps/desktop/src/main/mcp-commands.ts)。[单元测试](../tests/unit/mcp-config.test.ts) 覆盖 project overrides、字段冲突、项目替换、路径、版本冲突及窄 IPC |
| F19、F51、F53 协议与工具 | [Pi 原生接线](../packages/pi-adapter/workspace-resources.ts)、[连接、审批和订阅](../packages/pi-adapter/managed-mcp.ts)。[合约测试](../tests/contracts/managed-mcp.test.ts) 覆盖 native stdio、deferred search、forced and fallback stateless、configured server wins、列表变化、模板与读取、拒绝后无请求。与 Pi 同名的项目注册不能覆盖已批准的条目 |
| F52 OAuth | [受控传输和 PKCE](../packages/pi-adapter/mcp-network.ts)、[M0-4 加密后端](../packages/pi-adapter/mcp-credential-store.ts)。合约覆盖 DCR and CIMD、刷新锁、回调状态、目的地及取消。复用原有 Pi 导出补丁 |
| P-A06、P-A09 | [管理面板](../apps/desktop/src/renderer/mcp-servers.tsx)、[桌面测试](../tests/e2e/m3-mcp.spec.ts) 覆盖 MCP GUI separates approval、MCP GUI imports HTTP、project MCP requires trust、provider and Authorization header、interrupted MCP tools。合约复验拒绝、变更和间接调用 |
| H08、P-A11 | [接收端断言](../tests/support/pa11.ts)、[桌面回归](../tests/e2e/pa11.spec.ts)，逐次核对初始与工具结果回传的系统提示、真实文件内容和调用 ID |

### 上轮安装版 Keychain 补测

对原 P09 应用 `094c197` 的 DMG 重新校验 SHA-256，值为 `38b4a6d08359027add3eeb334e977a8d029934b246d506baeea34c9faf156584`。在 `b59414e` 开工代码上执行 `HADIS_PACKAGE_STAGE=m2 HADIS_REQUIRE_P09=true HADIS_M05_DMG=<原 P09 DMG 绝对路径> HADIS_M05_EVIDENCE_DIR=<本轮证据根>/p09-keychain-1 npm run package:smoke`。只读挂载、复制、卸载后启动，系统 PATH 无 Node 和 npm。原生 Keychain 的 `mock=false`、`available=true`、`roundTrip=true`、`sealedBytes=51`，安装态 22 项通过。详见 `p09-keychain-1/candidate.log`、`package-smoke.log`、`darwin-arm64/installed-smoke.json` 和 `darwin-arm64/desktop/e2e-report.json`。本项解决 P09 安装态授权超时的补测，只证明该 DMG。

### P10 本机源码验收

2026-12-12，本机 macOS 15.6 (24G84) Apple Silicon，Node 24.23.0、npm 11.21.3、Electron 45.6.1、Pi 1.8.0。原 Node 目录的 npm 链接缺失，恢复锁定版到 `test-results/m3/p10/toolchain/` 后置于 PATH 首位，未修改依赖或锁文件。以下证据在 `arm64-1/`，`environment.log` 记的是开发基线，`sources.sha256` 和 `unchanged.log` 固定并复核实际测试文件。设置 `HADIS_EVIDENCE_DIR`、`HADIS_M03_EVIDENCE_DIR`、`HADIS_M04_EVIDENCE_DIR` 和 `PLAYWRIGHT_JSON_OUTPUT_FILE` 分别指向该目录下的 `pa11/`、`m0-3/`、`m0-4/` 和 `e2e-report.json`。

| 命令 | 结果 | 本机证据 |
|---|---|---|
| `npm run lint`、`npm run typecheck` | 通过。Biome 仅有信息级提示 | `lint.log`、`typecheck.log` |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过。Pi 版本、既有导出补丁、五份 schema 及 M3 场景追踪通过 | `upstream.log`、`config.log`、`traceability.log` |
| `npm run test:unit` | 26/26，含 P10 5 项 | `unit.log` |
| `npm run test:contracts` | 39/39，含 P10 8 项、P-A11.1 至 P-A11.7 | `contracts.log`、`pa11/contracts/darwin-arm64/` |
| `npm run test:mcp-platform` | 1/1，Electron 原生 Keychain 封存、重开、不可用关闭、跨进程刷新 | `mcp-platform.log`、`m0-4/platform/darwin-arm64/` |
| `npm run test:e2e -- --output "$out/electron"` | 49/49，无重试、失败或跳过，含 P10 5 项、P06、P09 和 P-A11.1 至 P-A11.3 | `e2e.log`、`e2e-report.json`、`electron/m3-mcp-*/observations.json` |
| `python3 test-results/m3/p10/audit-receivers.py "$out"` | 12 份模型接收端往返核对通过，含两次重载前对照 | `audit.log`、`receiver-audit.json`、`pa11/e2e/darwin-arm64/` |

- P-A06 的 stdio 服务收到独立 argv，父进程标记未继承。托管 MCP 由 Pi Client 保持一条连接，SDK 原生扩展在会话内复用。首轮声明含直接工具、Codemode、tool_search 和三个资源工具。递次搜索后 deferred 可达，hidden 既不能被搜索加载，也不能从脚本调用。协商、强制与回退到 2026-07-28、订阅更新、资源模板和实际读取通过。未载入 MCP Apps UI，sampling 和 elicitation 都返回 `-32601`。同名动态注册由配置优先，其他未经批准的注册没有连接。
- F52 使用本机合成 OAuth。PKCE、state、DCR、CIMD 和重启复用通过。两连接同时收到 401 后只刷新一次。GUI 在真实 Keychain 重开后检查 65 个受控文件与 7 个合成敏感标记，明文命中 0，未出现 `mcp-auth.json`。退出清除所选 OAuth 身份。受控配置中的密钥字段为密封引用，禁用、删除和编辑断开连接，保留加密凭据。提供方路径使用已注册的本地模型，发送给指定地址需要额外批准。
- P-A09 的导入与保存不启动服务。未授权项目、提供方目的地拒绝、OAuth 来源不匹配、回调 state 错误、取消、审批后改配置、越权传输、间接拒绝与超时均无对应未批准操作。直接与脚本工具在最终发送前逐次审核。强制退出时服务仅收到一次请求，重启显示 1 个结果未确认的操作，自动连接数为 0，未重放。受控 Shell 缺少隔离执行器，命令型凭据求值保持关闭。
- H08 的初始和回传请求中 Hadis 身份各出现一次。P-A11.1、.2 和两次重载前对照均为原始 AGENTS 与 APPEND 标记各一次，.3 只含两个新标记。核对 `project_context`、`addendum`、真实 Pi read 参数、调用 ID 与下一请求工具结果。普通路径返回 `HADIS_FIXTURE_READ_CONTENT`，.4、.5 保留身份，.6 无工作区标记，.7 在相同调用 ID 下返回越界拒绝。
- 首轮聚焦复验暴露了会话工具白名单遗漏、测试服务未处理 Streamable HTTP 可选 GET、取证少算 `m0-2` 数据层和取消时重复关闭未等待子进程退出。修复和复跑保留在 `focused-1/` 至 `focused-6/`、`ui-1/` 与 `ui-2/`。完整源码验收后仅为安装冒烟增加 `HADIS_REQUIRE_P10` 开关。已复跑 lint、类型及追踪检查，见 `precommit-*.log`。

### 提交候选与安装态复验

2026-12-12 在同一台 macOS 15.6 (24G84) arm64 上从干净的 `d287e7cf80d24691b851d08ee97236fb6093bb043704ee508c28f53e7b258f91` 复跑。下列路径均相对本机 `test-results/m3/p10/`，源码、安装态与 P09 补测各用独立目录。构建产物、临时工作区和原始模型请求只留本机。

- `arm64-d287e7c/` 按上表重跑全部 9 条 npm 检查，`status.tsv` 全为 0。单元 26/26、合约 39/39、系统存储 1/1、桌面 49/49 通过。`environment.log` 固定候选与环境，`shasum -a 256 -c sources.sha256` 校验 255 个文件均未改变，见 `unchanged.log`。`audit.log` 和 `receiver-audit.json` 记录源码接收端的 12 次核对。
- 在 `install-d287e7c/checkout/` 用该提交的干净副本与锁定依赖构建。`HADIS_NODE_ARCHIVE="$P10/runtime/node-v24.23.0-darwin-arm64.tar.gz" HADIS_PACKAGE_STAGE=m2 npm run package:mac` 和产物目录下的 `shasum -a 256 -c SHA256SUMS` 通过。`P10` 为证据根目录的绝对路径，`m2` 为现有打包脚本的阶段名，实际打包的是上述 P10 提交。详见 `install-d287e7c/` 下的 `environment.log`、`source-match.log`、`package.log` 和 `sha-verified.log`。仅测试签名，正式签名与公证按 M4 验收。

| 本地产物，位于 `install-d287e7c/checkout/release/m2/darwin-arm64/` | SHA-256 |
|---|---|
| `Hadis-0.0.0-macos-arm64.dmg` | `ce68bdccbd04865300597e92c14f1b4203c81de93efeca8c4783a160ad87505e` |
| `Hadis-0.0.0-macos-arm64.zip` | `ea9c69dd9c4542bf122469b14f728d0fbca52619966182fa7a715fe8295aa7b7` |

- 在上述副本执行 `HADIS_PACKAGE_STAGE=m2 HADIS_REQUIRE_P09=true HADIS_REQUIRE_P10=true HADIS_M05_EVIDENCE_DIR="$P10/install-d287e7c/smoke" npm run package:smoke`。实际只读挂载 DMG，复制应用并卸载镜像，使用不含全局 Node 和 npm 的 PATH 启动。外部 stdio 样例服务使用测试机上显式批准的绝对可执行路径。安装冒烟 1/1、安装态桌面 27/27 通过，无跳过、失败或重试。`install-d287e7c/smoke/run.log` 与 `install-d287e7c/smoke/darwin-arm64/installed-smoke.json` 记录 `dirty=false`、arm64、内置 Node、Pi CLI、PTY、对话、恢复和原生 Keychain，`mock=false`、`available=true`、`roundTrip=true`、`sealedBytes=51`。P09 原包与 P10 新包均未再出现授权超时。
- 安装态桌面报告在 `install-d287e7c/smoke/darwin-arm64/desktop/e2e-report.json`。与源码相同的 5 项 P10 场景全部通过，见同目录 `electron/m3-mcp-*/observations.json`。两轮各扫描 65 个文件、7 个合成凭据标记，明文命中均为 0。拒绝提供方目的地后未发请求，强制退出重启后均只发现 1 个未确认操作，未自动重连或重放。测试驱动代答应用内批准与拒绝，浏览器跳转交给本机回环服务完成 PKCE，系统 Keychain 使用登录账户真实后端。
- `python3 "$P10/audit-candidate.py"` 复核同一提交的合约、源码桌面与安装态桌面 8 + 4 + 4 份 H08 接收端记录，含三份重载前对照。新建、恢复、重载的两次请求各含一次 Hadis 身份、一次当前获准的 `AGENTS.md` 和 `.pi/APPEND_SYSTEM.md` 标记。重载后旧标记为 0。逐条核对真实 Pi `read` 路径、调用 ID、下一请求的工具返回内容和越界拒绝。原始记录在各自的 `pa11/{contracts,e2e}/darwin-arm64/`，汇总见 `install-d287e7c/audit.log` 和 `install-d287e7c/candidate-audit.json`（SHA-256 `33aceafa278adb22848c937c8ddd03935ac7bed649888bc3422ca1b34f84a567`）。在证据根目录执行 `shasum -a 256 -c install-d287e7c/evidence.sha256`，两份桌面报告、安装记录及汇总均匹配。更新验收记录后再次执行 `npm run check:traceability`，结果见 `install-d287e7c/handoff-traceability.log`。

### P10 交接与边界

- 本轮 P-A06、P-A09 的 P10 范围及 H08／P-A11 在本机 macOS arm64 通过。Intel macOS、Windows x64（含安装、桌面、P-A11、DPAPI）与远程 CI 均为「未验证」。补测时在对应目标机重跑源码、原生存储、平台安装及 P10 桌面场景，单独核对接收端和安装包候选。保留过往平台记录。
- 本轮验证使用本地 stdio、回环 Streamable HTTP、合成 OAuth 与已注册的本地模型提供方。公网 HTTPS 与第三方账号「未验证」。真实 Shell 隔离执行器仍待补测，命令型凭据求值关闭。原生 CLI `pi mcp`、`--no-mcp` 与兼容模式同名扩展替换随 P14 复验。
- [工作分支](https://github.com/SYL-melody/Hadis/tree/codex/m3-p10-mcp) 保留 P09 与 P10 提交。本次交接仅提交、推送并核对远端分支，PR 与合并另行安排。M3 进行中，下一项为 M3-4 P13「分享与问题报告」。

<a id="m3-p13"></a>

## M3-4 P13 分享与问题报告

开工基线 `3f1a945`。按 [PRD P13](PRD.md#p13-导出分享与问题报告)、[分享事务](ARCHITECTURE.md#导出和分享事务)、[F38–F40](FEATURE_MATRIX.md) 和 [sessionShareDestination](CONFIG_MAPPING.md#会话压缩网络--p08p13) 复用 M2 导出。本轮只用本机 macOS arm64、合成会话和回环分享接收端，独立证据根为 `test-results/m3/p13/`。P-A09、P-A10、H08／P-A11 与 DMG 的结果见下方。

| 追踪项 | 实现和实测入口 |
|---|---|
| F38、P-A10 | [M2 会话导出](../packages/pi-adapter/session-export.ts) 与 [exports the active branch](../tests/e2e/m2-session-export.spec.ts) 共用包含旁支、工具结果和敏感配置的夹具 |
| F39、P-A10 | [Pi 载荷](../packages/pi-adapter/share-payload.ts)、[Radius 和 GitHub CLI](../packages/runner/share-delivery.ts)、[本机接收端](../tests/support/share-receiver.ts)。[合约](../tests/contracts/sharing.test.ts) 核对 pi.share metadata、transport refuses revoked grants、locked Pi ZIP helper |
| F39、P-A09 | [IPC](../packages/contracts/sharing.ts)、[主进程审批和回执](../apps/desktop/src/main/sharing.ts)、[双语面板](../apps/desktop/src/renderer/sharing.tsx)。[单元测试](../tests/unit/sharing.test.ts) 含 sharing IPC rejects、diagnostics allowlist |
| F39、F40、P-A09、P-A10 | [桌面用例](../tests/e2e/m3-sharing.spec.ts) 覆盖 Radius and Gist match、stale content、auto resolves Gist、Hadis diagnostics、cancel and interrupted uploads、native /share、native /bug |
| H08、P-A11 | [模型接收端断言](../tests/support/pa11.ts)，[安装冒烟](../tests/package/macos-smoke.test.ts) 用 `HADIS_REQUIRE_P13` 加入同一组 P13 用例 |

### 复验前提

- 工作台「分享与报告」或输入 `/share`、`/bug` 打开 Hadis 面板。读取已获准的 Pi 设置层 `sessionShareDestination`，用户可为本次预览改选。Radius 使用启动环境中的 `RADIUS_API_KEY`，主进程只为该预览持有最长 5 分钟的授权，账户以凭据指纹区分。正式目标固定为 `https://radius.pi.dev/v1/artifacts`。Gist 使用已登录且有 gist 权限的 GitHub CLI，单独确认账户检查，通过标准输入发送预览文件。复核账户、配置修订、会话、文件长度和摘要，在实际发送前检查同一授权。拒绝、过期和已用预览都须重新预览。
- 对话默认只取活动分支。Gist 可另选全部已加载分支或脱敏轮次。预览解析实际 JSONL 和 HTML 中的会话数据，不执行 HTML。发现疑似凭据会遮蔽并阻止发送，自动扫描不能识别所有私密内容，仍需审阅附件和消息。Hadis 项目报告只在本地保存 ZIP，默认排除会话，按选择收录版本、诊断计数和脱敏后的对话文本。原生 Pi 私有报告独立发给 Pi 报告网关。
- Pi 兼容入口需要已保存会话。确认后在新终端打开活动分支副本，手动插入指令并回车，由上游流程处理。`PI_SHARE_VIEWER_URL` 影响 Gist 查看器，`PI_RADIUS_GATEWAY` 仅指定 Pi 报告网关。测试用临时 gh 替身、回环 HTTP、合成身份及会话，禁止向真实收件端发送测试内容。

### 聚焦检查

`core-1/tests.log` 记录 `node --test dist/tests/unit/sharing.test.js dist/tests/contracts/sharing.test.js` 6/6 通过。`npm run test:e2e -- m3-sharing --output "$out/electron"` 在 `focused-1/` 通过最初五个场景。`native-1/` 中原生分享收到 HTML，测试替身未处理退出时的独立关闭确认，导致超时。修正测试应答后 `focused-2/` 七项通过。补入过期授权、ZIP 同名文件、工作区恢复提醒和无会话诊断后，`focused-3/` 再次 7/7 通过。各目录保留 `e2e.log`、`e2e-report.json` 和 `electron/`。随后在同一提交上复跑全部检查和独立 DMG。

### P13 本机候选验收

2026-12-12，macOS 15.6 (24G84) Apple Silicon。干净源码候选 `1ef86dec63863bc12c3468cb1a759816239d64469c1f4ef18e1fe83d363626b3`，分支 `codex/m3-p13-sharing`。使用锁定的 Node 24.23.0、npm 11.21.3、Electron 45.6.1、Pi 1.8.0。沿用 P10 已校验的本机工具链和 Node 归档。证据与安装包存放在本机 `test-results/m3/p13/`（下文 `$P13`），本次未上传原始记录或安装包。

源码目录 `$out` 为 `$P13/arm64-1ef86de`。`HADIS_EVIDENCE_DIR`、`HADIS_M03_EVIDENCE_DIR`、`HADIS_M04_EVIDENCE_DIR` 和 `PLAYWRIGHT_JSON_OUTPUT_FILE` 分别指向 `$out` 下的 `pa11/`、`m0-3/`、`m0-4/` 和 `e2e-report.json`。`environment.log` 记录版本与 Git 状态，`status.tsv` 中 9 条命令退出码均为 0。

| 实际命令 | 结果 | 源码证据（相对 `$out`） |
|---|---|---|
| `npm run lint`、`npm run typecheck` | 通过，Biome 仅信息级提示 | `lint.log`、`typecheck.log` |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 固定版本、补丁、五份 schema 及 P13 追踪通过 | `upstream.log`、`config.log`、`traceability.log` |
| `npm run test:unit` | 29/29，含 P13 3 项 | `unit.log` |
| `npm run test:contracts` | 42/42，含 P13 3 项和 P-A11.1 至 P-A11.7 | `contracts.log`、`pa11/contracts/darwin-arm64/` |
| `npm run test:mcp-platform` | 1/1，原生安全存储通过 | `mcp-platform.log`、`m0-4/platform/darwin-arm64/` |
| `npm run test:e2e -- --output "$out/electron"` | 56/56，含 P13 7 项、M2 本地导出 3 项和 P-A11.1 至 P-A11.3。无失败、跳过或重试 | `e2e.log`、`e2e-report.json`、`electron/m3-sharing-*/observations.json` |
| `python3 "$P13/audit-receivers.py" "$out"` | 12 份合约和源码桌面接收记录一致 | `audit.log`、`receiver-audit.json` |

### P13 独立安装包

在 `$P13/install-1ef86de/checkout/` 由本机候选的独立 Git 副本及锁定依赖构建，`HADIS_PACKAGE_STAGE=m2` 沿用现有打包脚本的阶段名。执行 `HADIS_NODE_ARCHIVE="$P10/runtime/node-v24.23.0-darwin-arm64.tar.gz" HADIS_PACKAGE_STAGE=m2 npm run package:mac`，其中 `$P10` 为本机 `test-results/m3/p10/` 的绝对路径。源码与安装副本的 `sources.sha256` 完全一致，两份 `unchanged.log` 均核对 265 个文件未发生变化。产物目录执行 `shasum -a 256 -c SHA256SUMS` 通过，见 `install-1ef86de/{environment.log,package.log,sha-verified.log}`。

| 本机产物，位于 `$P13/install-1ef86de/checkout/release/m2/darwin-arm64/` | SHA-256 |
|---|---|
| `Hadis-0.0.0-macos-arm64.dmg` | `9b197f575dee91088fd6642345be9263757c91f1444f88e1da5228dd61b4d3c4` |
| `Hadis-0.0.0-macos-arm64.zip` | `4c6932db47a00a3f4c7ad990a817186233e65e2badd9664a27459b5e78df793c` |

在上述副本执行 `HADIS_PACKAGE_STAGE=m2 HADIS_REQUIRE_P09=true HADIS_REQUIRE_P10=true HADIS_REQUIRE_P13=true HADIS_M05_EVIDENCE_DIR="$P13/install-1ef86de/smoke" npm run package:smoke`。实际只读挂载 DMG，复制后卸载镜像，再以空白应用目录和仅含系统目录的 PATH 启动。安装冒烟 1/1 通过，含内置 Node 与 Pi、对话、重启恢复、PTY 和真实 Keychain 加解密。`install-1ef86de/smoke/run.log`、`install-1ef86de/smoke/darwin-arm64/installed-smoke.json` 记录 `dirty=false`、`nodeOrNpmOnPath=false`、`mock=false`、`roundTrip=true`。同目录 `desktop/e2e-report.json` 记录安装态桌面 34/34 通过，无失败、跳过或重试。外部 gh 由测试进程提供临时替身，使用测试机绝对路径启动。

### 本轮验收与交接

源码证据索引为 `arm64-1ef86de/`，安装态为 `install-1ef86de/smoke/darwin-arm64/desktop/`。两者分别保存 `electron/m3-sharing-*/observations.json` 七份。应用内批准和拒绝由测试驱动操作，系统钥匙串未使用替身。

| 场景 | macOS arm64 实测 |
|---|---|
| F38、P-A10 | M2 导出三项在源码和安装态均通过。活动 JSONL 可用同版 Pi 重开，整树保留私有旁支与工具结果，原生 HTML 与脱敏 HTML 分别按实际范围预览。取消、同名冲突及临时会话也已复跑 |
| F39、P-A10 | 每轮各 5 个获准文件。自动选择 Radius 时活动分支 JSONL 末项为 `pi.share`，含系统提示与 read schema。显式 Gist 分别验证活动分支、全部分支、脱敏 HTML，只有全量含旁支和私有工具结果。无 Radius 凭据时自动选择 Gist。逐个比对预览 SHA-256、接收字节 SHA-256 与解码数据，全部匹配。实际链接和查看器片段符合本地替身协议 |
| F39、P-A09 | 目的地、账户、拒绝、重用、批准后撤销、摘要不符、到期、配置修订和会话文件变化 9 类场景每轮上传 0 次。显式 Radius 缺凭据时未投给 Gist，403 拒绝与 307 重定向均不改投。发送后取消与进程强制中断留下 2 个未确认操作，重启提示并核对后清除，重发 0 次 |
| F40、P-A09 | 无会话也可生成本地诊断。合成凭据命中时分享关闭。报告可切换是否附带对话，导出 ZIP 摘要与预览一致，解压核对未含测试凭据、工作区路径或指令。已有文件未覆盖，选择新路径可保存，接收端请求为 0 |
| F39、F40 兼容终端 | 使用真实 Pi 1.8.0 TUI 和独立分支副本。拒绝进入后无上传，批准后手动提交 `/share`，本机替身收到原生 HTML。`/bug` 先取消，再向本机 `/v1/bug-reports` 私有报告协议提交不带对话的报告。再选附带对话，服务模拟失败后将含 `session.jsonl` 的 ZIP 保存到测试工作区并解压核对 |
| H08、P-A11 | 合约 7 例，源码、安装态各复跑新建、恢复、资源重载，加各层重载前对照，共 16 份接收端记录。两次请求中 Hadis 身份各 1 次，正常场景获准的 `AGENTS.md` 和 `.pi/APPEND_SYSTEM.md` 标记各 1 次，重载只见新标记。真实 Pi `read` 的参数、调用 ID 和下一请求回传匹配，.6 未附工作区标记，.7 返回同 ID 的越界拒绝 |

`python3 "$P13/audit-candidate.py"` 独立核对两份报告、14 份 P13 观察记录、16 份 H08 接收记录与安装包提交。详见 `install-1ef86de/audit.log` 和 `install-1ef86de/candidate-audit.json`（SHA-256 `9dcdc7ecdd3b450fc1da3470ab01def04760085891bf8981e5f6340b7f2b0fa7`）。在证据根目录执行 `shasum -a 256 -c install-1ef86de/evidence.sha256`，4 份文件全部匹配。验收记录更新后再跑 `npm run check:traceability` 和 `git diff --check`，见 `install-1ef86de/handoff.log`。

**待补测**　Intel macOS、Windows x64（含 DPAPI、桌面、安装及 P-A11）和远程 CI 本轮均为「未验证」。后续需在相应目标机适配并复跑本机回环替身、原生终端与安装态用例。真实 Radius 组织账号、公网 Gist 及 Pi 线上报告网关「未验证」，本轮只使用合成数据和本机接收端。正式签名和公证按 M4 验收。

**交接**　[工作分支 codex/m3-p13-sharing](https://github.com/SYL-melody/Hadis/tree/codex/m3-p13-sharing) 保留 P09、P10 与本轮 P13 历史。验收提交仅更新本文。PR 与 main 合并另行安排。M3 进行中，下一项为 M3-5 P14「高级运行与自动化」。

<a id="m3-p14"></a>

## M3-5 P14 高级运行与自动化

本轮仅在本机 macOS arm64 验收。原始证据使用独立目录 `test-results/m3/p14/`。

### P14 实现和用例索引

工作分支 [codex/m3-p14-automation](https://github.com/SYL-melody/Hadis/tree/codex/m3-p14-automation) 从 P13 验收点创建。原生运行实现 `edd5e7a`，第一批回归和进程修正 `245a685`，审计修正 `1ed0a52`，专项回归 `d56982b`。沿用 Pi 1.8.0、原生 CLI 和已锁定的 Node/npm。P14 关联 F02、F03、F04、F18、F20、F24、F26、F29、F30、F31、F34、F38、F42、F43、F48、F49、F50、F51、F52、F53、F56、F57、F58、F59，覆盖 P-A08、P-A09 和 H08／P-A11。[M3 审计](M3_AUDIT.md)

- [IPC 合约](../packages/contracts/automation.ts)和[参数解析](../packages/contracts/native-arguments.ts)对应[高级运行](../apps/desktop/src/renderer/automation.tsx)。[主进程](../apps/desktop/src/main/automation.ts)校验作用域、一次性批准和崩溃标记。[启动计划](../packages/pi-adapter/native-launch.ts)复核工作区、独立 profile 和所选资源。[私有凭据管道](../packages/runner/native-bootstrap.ts)传递一次性密钥。保存配置使用系统加密，机密输出经二次确认只进 PTY。
- [原生管道](../packages/runner/native-pipe.ts)分开处理 stdout 和 stderr。[RPC 协议](../packages/pi-adapter/rpc-protocol.ts)区分接受响应与回合结束。[用户 CLI](../packages/runner/user-cli.ts)只在选定目录下安装或切换独立入口，保留原运行时。内置 Pi 随 Hadis 更新。
- `npm run test:unit` 关联[参数、协议和审批](../tests/unit/automation.test.ts)的 `narrow RPC validation`、`strict UTF-8 framing`、`changed stdin`。
- `npm run test:contracts` 关联[原生合约](../tests/contracts/automation.test.ts)的 `all 33 native commands`、`Print and JSON`、`locked RpcClient`、`pi mcp, --no-mcp`、`real pipe backpressure`、`virtual state and lifecycle`、`both OpenRouter image protocols`、`auth status and expiry`、`native CLI package scope`，以及[间接审批](../tests/contracts/controlled-edit.test.ts)的 `Codemode only honors zero budget`。
- `npm run test:e2e` 和 `npm run package:smoke` 关联[桌面测试](../tests/e2e/m3-automation.spec.ts)的 `encrypted config and denial`、`live reconnect and persisted recovery`、`crash do not replay`、`separate user install`、`real local router menu`，[资源测试](../tests/e2e/m3-resources.spec.ts)的 `resource edits revoke activation` 和[安装态开关](../tests/package/macos-smoke.test.ts)的 `HADIS_REQUIRE_P14`。H08 复用[模型接收端断言](../tests/support/pa11.ts)和[桌面三场景](../tests/e2e/pa11.spec.ts)。
- `npm run check:traceability` 比较锁定 SDK 的 RpcCommand、矩阵和 DTO，每条命令在 `rpc/rpc.json` 中按调用 ID 记录。RPC-01 输入、排队、取消和新会话，RPC-02 消息与状态，RPC-03 模型，RPC-04 思考等级与队列，RPC-05 压缩与重试，RPC-06 Shell，RPC-07 分叉、复制和切换，RPC-08 统计、读取、命名和导出，RPC-09 命令与扩展交互。独立的 `extension_ui_request`／`extension_ui_response` 子协议包括 select、confirm、input、editor 及通知 notify、setStatus、setWidget、setTitle、set_editor_text。

### 2026-12-12 本机 arm64 复验

**环境和基线**　macOS 15.6（24G84），Darwin arm64，Node 24.23.0，npm 11.21.3，Electron 45.6.1，Pi 1.8.0。源码与独立 DMG 使用同一干净候选 `87a17b5ab2ae4afeed3319d234b839a9828c20c1f77cfe58775c5fdd38deab3a`。在本地克隆目录构建，保持工作树、原分支和历史证据独立。后续 `e0b398c`、`88bbc72` 只新增 SDK 生命周期和原生包复验脚本。最终验收提交只改文档。

**证据目录**　以下路径相对仓库内的 `test-results/m3/p14/`。源码为 `arm64-87a17b5/`，独立安装为 `install-87a17b5/`。两边的 `environment.log` 和 `sources.sha256` 记录候选与源文件。首轮 `install-245a685/` 保留 44 项安装态通过记录。开发时曾遇到压缩对话太短、跨模式继续时选到了刚取消的会话、未知提供方返回 not_ready、按项目移除本地包缺少本次信任等问题。根据实际 Pi 行为修正夹具及参数校验，早期失败日志原样保留在 `native-*`、`gui-*`、`audit-*` 和 `cli-files-1/`。

| 检查和命令 | 实际结果与证据 |
|---|---|
| `npm run lint`、`npm run typecheck` | 通过。lint 只有提示。源码目录的 `lint.log`、`typecheck.log`，所有命令退出状态在 `status.tsv` |
| `npm run check:upstream`、`npm run check:config`、`npm run check:traceability` | 通过。上游版本、五份 schema、功能与用例关联、33 条命令、9 种 UI 方法及 41 个扩展事件定义匹配。见 `upstream.log`、`config.log`、`traceability.log` |
| `npm run test:unit`、`npm run test:contracts` | 32/32 和 52/52 通过，无跳过。见 `unit.log`、`contracts.log`、`rpc/`、`m0-3/`、`m0-4/` 和 `pa11/contracts/darwin-arm64/` |
| `npm run test:mcp-platform` | 1/1 通过。真实 Electron Keychain 封存和跨进程解封、无安全存储时关闭、并发刷新互斥。见 `mcp-platform.log`、`m0-4/platform/darwin-arm64/` |
| `npm run test:e2e -- --output test-results/m3/p14/arm64-87a17b5/electron` | 62/62 通过，无跳过、重试或意外结果。见 `e2e.log`、`e2e-report.json`、`electron/*/observations.json`、`pa11/e2e/darwin-arm64/`、`source-wire-audit.json` |
| [补测脚本](../tests/support/m3-lifecycle.mjs) | 从仓库根目录运行 `node tests/support/m3-lifecycle.mjs test-results/m3/p14/arm64-87a17b5/rpc test-results/m3/p14/hooks-87a17b5/observed.json`。与原生 RPC 合并，实际触发 41/41 个事件，未见扩展错误。输出使用新文件，复跑请另选文件名 |

**原生协议与兼容边界**　`rpc/rpc.json` 有 49 次独立请求，33 种命令逐一收到 ID 匹配的响应。未知模型、不存在的增量起点、空会话压缩按预期失败，另有成功压缩和重试、取消与错误出口。Print 和 JSON 实测多消息、文件、stdin、退出、中断和继续，JSON 捕获工具及重试事件。RPC 在实例仍运行时重连，退出后从持久文件恢复。对话框完成及取消、通知、背压、损坏帧定位、异常退出和禁止重放均有证据。`rpc/print-json.json`、`rpc/auth.json`、`rpc/cli-files.json` 分别记录输出、认证状态与有效期、包和跨目录会话。未知提供方返回 1，无法解析的模型返回 2，有效合成凭据返回 0。临时密钥未进入预览和配置。

**P10 补测与扩展**　`rpc/native-mcp.json` 对照原生启用、关闭、替换、替换加关闭四组结果，实际运行 `pi mcp add`、`list`、`remove`。`--no-mcp` 关闭内置实现且不清除同名替代命令。虚拟模型选择与实际应答、工具回传、分支状态、注销及错误路由见 `rpc/virtual-provider.json`。本地 llama.cpp 路由、System One、OpenRouter 两种图像协议和用量见 `rpc/model-apis.json`。另在真实 TUI 验证 `/llama` 列出模型时没有提前加载。

### 安装、候选与复验方法

- 使用锁定工具链，在本地干净候选运行 `/bin/bash test-results/m3/p14/verify-m3.sh`。其中 `source.sh` 设置独立的 `HADIS_P14_EVIDENCE_DIR`、`HADIS_EVIDENCE_DIR`、`HADIS_M03_EVIDENCE_DIR`、`HADIS_M04_EVIDENCE_DIR` 和 `PLAYWRIGHT_JSON_OUTPUT_FILE`，执行上表命令。另在 `install-87a17b5/checkout` 独立检出相同源码并复制锁定依赖。用 `package-candidate.sh` 运行以下构建与冒烟命令。沿用 m2 安装阶段，显式要求五个 M3 工作项，复跑须为证据选择空目录。

```sh
export HADIS_PACKAGE_STAGE=m2 HADIS_REQUIRE_P06=true HADIS_REQUIRE_P09=true
export HADIS_REQUIRE_P10=true HADIS_REQUIRE_P13=true HADIS_REQUIRE_P14=true
mkdir -p test-results/m3/p14
export HADIS_M05_EVIDENCE_DIR="$(mktemp -d "$PWD/test-results/m3/p14/install-run.XXXXXX")"
npm run package:mac
(cd release/m2/darwin-arm64 && shasum -a 256 -c SHA256SUMS)
npm run package:smoke
```

- 构建与两件产物的 SHA-256 检查通过，见 `install-87a17b5/package.log` 和 `sha-verified.log`。目录 `install-87a17b5/checkout/release/m2/darwin-arm64/` 下的两件产物均仅保留在本机。DMG 交付副本用 `cmp` 和 `shasum -a 256 -c SHA256SUMS` 复核，正式签名和公证留到 M4。

| 文件 | SHA-256 |
|---|---|
| `Hadis-0.0.0-macos-arm64.dmg`，交付副本 `delivery-87a17b5/Hadis-0.0.0-macos-arm64.dmg` | `83c8b49643c01b22645f75948c10a4088f2ccf788547d4766ccc75ec1f83ba2f` |
| `Hadis-0.0.0-macos-arm64.zip` | `5271a4f935cfa0f59bc979621cb4844950690c34854dbf6a1900c0448953303e` |

**首次安装态回归**　候选 `87a17b5` 在 `install-87a17b5/smoke/` 的首次冒烟退出 1。桌面 45/46 通过，唯一失败为 P-A08 fullscreen 达到 60 秒上限。报告未指明超时的具体操作。保留 `run.log`、`darwin-arm64/desktop/e2e-report.json` 和 `darwin-arm64/desktop/electron/m3-terminal-P-A08-launches-658dd--layout-and-resizes-its-PTY/error-context.md`。没有调整超时、重试次数、断言或筛选条件。

**独立重装复验**　以 `/usr/bin/caffeinate -i /bin/bash test-results/m3/p14/reinstall-87a17b5.sh` 在新证据目录 `install-87a17b5/smoke-recheck/` 重新执行上述 `npm run package:smoke`。安装 1/1 通过，桌面 46/46 通过，没有跳过、重试或意外结果。只读挂载 DMG，以 ditto 复制，卸载镜像后在全新 HOME 启动，PATH 仅有系统目录，经检查找不到 Node.js 和 npm。安装版实测内置 Node、npm、Pi、PTY 原生 arm64 二进制、WASM、worker 和运行资源，验证对话、重启恢复、临时会话和 Print、JSON、RPC、TUI。系统 Keychain 真实封存 51 字节并成功解封。详见 `run.log`、`darwin-arm64/installed-smoke.json`、`darwin-arm64/desktop/e2e-report.json` 和各用例的 `observations.json`。

**全屏稳定性补测**　从 `install-87a17b5/checkout/` 运行 `/usr/bin/caffeinate -i node "$P/repeat-pty-87a17b5.mjs"`，其中 `P` 指本机 P14 证据根目录的绝对路径。直接用交付副本再次独立安装，核对源码 SHA 与安装包摘要。Playwright 选择 `--grep "P-A08 launches the approved native Pi " --repeat-each 3 --workers 1 --retries 0`。regular、fullscreen 各 3/3 通过。每次均验证了拒绝后不启动、原生布局、模型对话、缩放、退出码 0、PTY 与临时目录回收。见 `pty-repeat-87a17b5/{install.json,e2e-report.json,playwright.log,electron/}`。此前单次超时未复现，根因仍未定位。

### M3 总体验收核对

源码和重装后的整套回归均包含下列 30 个 M3 桌面场景。计数已包括在 62 和 46 中。逐项规格、配置与边界见 [M3 审计](M3_AUDIT.md)。

| 范围 | 源码 | 独立安装 | 实测内容与证据目录名 |
|---|---|---|---|
| P06 · P-A08、P-A09 | 8/8 | 8/8 | `m3-terminal-*`。常规与全屏、标签操作、快照副本、写租约、崩溃、Shell 目录与进程、`!` 与 `!!` 上下文。无合格隔离时受控 Shell 关闭 |
| P09 · P-A06、P-A09 | 5/5 | 5/5 | `m3-resources-*`。作用域与信任、冲突和延期重载、npm/Git/本地包、GUI 弹窗及原生 overlay、编辑器、页脚，受控编辑使旧批准失效 |
| P10 · P-A06、P-A09 | 5/5 | 5/5 | `m3-mcp-*`。stdio、HTTP、合成 OAuth、实际 Keychain、项目覆盖、端点及异常恢复。双方受控路径扫描的明文匹配数均为 0。四种工具曝光与间接审批另见合约 |
| P13 · P-A09、P-A10 | 7/7 | 7/7 | `m3-sharing-*` 和另计的 M2 导出。每层逐一比对 5 份已授权文件的预览与回环接收哈希，9 种失效情形没有上传。中断后无重放，报告脱敏、ZIP 回退、原生分享和问题报告通过 |
| P14 · P-A08、P-A09 | 5/5 | 5/5 | `m3-automation-*`。运行预览、复制、加密保存、拒绝、取消、异常、RPC 对话框与恢复、管理入口和真实 TUI 菜单。独立用户 CLI 在仅含系统命令的 PATH 下安装、更新及强制重装，三次均运行出版本 1.8.0。机密输出拒绝后不启动 |

- **F50 专项**　运行 `node tests/support/m3-package-lifecycle.mjs <桌面证据目录>/electron <新输出文件>`，分别以源码和重装后的受控包证据为输入。使用清空继承变量后仅指定工具链 PATH、临时 HOME、TMPDIR 和语言的环境。[脚本](../tests/support/m3-package-lifecycle.mjs) 用固定 Pi 的参数解析器、原生包管理器和本机回环 npm 复验。离线及拒绝阶段共 0 个请求。允许自动补装时原生安装脚本实际写入版本标记，临时 `-e` 包刷新到 2.0.0，用户副本仍为 1.0.0。对照 GUI 证据，拒绝访问元数据或下载时未发生对应请求，受控暂存没有执行脚本。见 `npm-87a17b5/{source,installed}.json`。
- **H08／P-A11**　合约 .1–.7、源码桌面 .1–.3、安装桌面 .1–.3 连同三份重载前记录，合计 16 组初始和工具回传请求。接收端实测生效系统提示中 Hadis 身份各一次，每个获准的 `AGENTS.md` 和 `.pi/APPEND_SYSTEM.md` 标记各一次，重载后旧标记归零。逐条核对真实 Pi `read` 路径、必需参数、调用 ID 和返回的 `HADIS_FIXTURE_READ_CONTENT`。未获准的上下文没有进入请求，越界场景按 ID 返回拒绝，无越界文件内容。
- **独立复核**　从仓库根目录运行 `python3 test-results/m3/p14/audit-candidate.py 87a17b5` 和 `python3 test-results/m3/p14/verify-delivery.py`。两份 278 文件清单一致，检查前后均未变化。见 `install-87a17b5/{audit.log,candidate-audit.json,unchanged.log}`。证据生成脚本和原始接收记录只保存在本机。进入 P14 证据根目录运行 `shasum -a 256 -c install-87a17b5/evidence.sha256`，398/398 通过。清单自身的 SHA-256 为 `c7991d8630914767857bec1e67586f4f3f104861116933c5d3b5313e24f77ab0`。复核日志在 `handoff-87a17b5/`。增加两份补测脚本和验收记录后复跑 `npm run lint`、`npm run typecheck` 和 `npm run check:traceability`，均退出 0，见 `handoff-87a17b5/final/status.tsv`。`git diff --check a1adb20` 通过。
- **待补测与交接**　Intel macOS、Windows x64（含桌面、安装、P-A11、DPAPI、PowerShell 和 Git Bash）、远程 CI 均「未验证」。真实 Shell 隔离执行器、文件替换的外部并发、跨应用剪贴板、实体输入法、系统读屏、外部编辑器、公网 npm latest 和真实第三方账户「未验证」。按[补测方式](M3_AUDIT.md#剩余取证边界)在对应环境复验。本轮使用合成数据及本地服务，离线更新路径已实测。保留 P09、P10、P13 完整历史，交接分支为 `codex/m3-p14-automation`。仅推送该分支，等待维护者决定 PR、合并与 M4。

<a id="m3-integration"></a>

## M3 统一合并验收

2026-12-12 从 `codex/m3-p14-automation` 的 `7412df6` 接续。开工时本地、远端分支一致且工作树干净。`git fetch origin` 后 `origin/main` 为 PR #7 的 `81e75d4`，已包含 P06。通过 `git merge-base --is-ancestor` 核对 P09 `b59414e`、P10 `3f1a945`、P13 `a1adb20` 与 P14 `7412df6`。新增 15 个独立提交，`git merge-tree --write-tree origin/main HEAD` 与原分支文件树一致，未发现冲突。合并前的本机证据在 `test-results/m3/integration/`。

- **范围**　仅同仓库 `codex/m3-p14-automation` 到 `main` 的合并请求在 `macos-15` 上选取原生 arm64。源码和 DMG 矩阵均由 [范围解析器](../scripts/m0-checks.mjs) 生成，[汇总检查](../scripts/check-ci.mjs) 从同一 PR 事件独立解析目标。其他分支、外部 PR 及手动工作流的范围保持原状。Intel macOS、Windows x64 本次均「未验证」，后续在对应平台按[补测清单](M3_AUDIT.md#剩余取证边界)复验。
- **验收条件**　沿用 `HADIS_PACKAGE_STAGE=m2`。要求 `HADIS_REQUIRE_P06`、`HADIS_REQUIRE_P09`、`HADIS_REQUIRE_P10`、`HADIS_REQUIRE_P13`、`HADIS_REQUIRE_P14` 全部开启。两层均验上表的 30 场景，并检查 P-A11 共 16 组实收请求。源码另验 33 个 RPC 命令、41 个扩展事件和原生包行为。[M3 证据检查](../scripts/m3-checks.mjs) 和 [CI 故障测试](../tests/ci/m0-ci.test.mjs) 与已有的原生架构、Keychain、候选 SHA、运行批次、文件摘要和安装包校验一起生效。
- **本地预检**　macOS arm64，Node 24.23.0 和 npm 11.21.3。首次追踪检查误选了 P14 超时配置行，改为匹配实际添加测试的代码行。复跑 `npm run lint`、`npm run typecheck`、`npm run test:unit`（35/35）、`npm run check:traceability`、`npm run check:config`、`npm run check:upstream` 通过。逐个移除五个开关均使追踪失败。模拟任务跳过、仅提交旧 P06 证据、明文残留或异常重放，汇总或场景校验均拒绝。证据位于 `test-results/m3/integration/local/`，含 `status.tsv`、`test:unit.log` 和 `missing-switches.json`。前述 P14 本机清单复核 398/398，历史记录不替代本次候选实测。
- **合并记录**　以[本分支到 main 的 PR](https://github.com/SYL-melody/Hadis/pulls?q=is%3Apr+base%3Amain+head%3Acodex%2Fm3-p14-automation) 和其中链接的最新 Actions 运行、`required-checks` 汇总、实际安装包为准。按[架构合并检查](ARCHITECTURE.md#merge-gates)在 PR 上记录源提交、测试合并提交、通过情况和摘要，避免记录结果本身改变候选。只允许在适用任务通过并保留原提交历史后合并。M4 尚未开始。
