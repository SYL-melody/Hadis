# Hadis M0 进度与验收

**当前里程碑状态**　进行中

**上游基线**　`@earendil-works/pi-coding-agent@1.8.0`，tag `v1.8.0`，commit `867444aa64f64a5dd69efe74a620530fa5fd37ea`。

在工作项开始、验收后、遇到阻塞或主动交接前更新本页。每次换会话、换环境或开始下一项，从「当前工作项」和它关联的规格开始。这里保存当前进度、接续信息和历史证据。最新候选的验收结果见 PR 与 CI。[M0 退出条件](PRD.md#m0-exit) · [接续流程](ARCHITECTURE.md#codex-resume) · [启动提示词](M0_CODEX_PROMPT.md)

首次开工在选定的 Hadis 仓库从 M0-1 开始，Issue／PR 可随后补录。仅解压时可以先做只读交接预检。已经初始化 Git、尚无提交时记「暂无 HEAD」。接手时确认记录的工作项与当前分支、`HEAD` 和差异是否相符，保留现有未提交改动。从核对后的下一步继续，补跑受影响且证据过期或缺失的用例。

## 当前工作项

| 记录 | 当前值 |
|---|---|
| 工作项与负责人 | M0-4，macOS arm64 本地验收通过，Codex 交接 |
| 关联 Issue／PR | Issue 待分配。以 `codex/m0-through-m0-4` 指向 `main` 的 PR 记录候选 SHA 和 GitHub 检查 |
| 本项范围和验收入口 | F51／F52／H06，关联 P10。覆盖 Pi 原生 MCP、连接与工具发现、取消、合成 OAuth、刷新互斥、凭据加密落盘及系统安全存储。[M0-4 退出条件](PRD.md#m0-exit) · [MCP 架构](ARCHITECTURE.md#mcp-连接认证与生命周期) |
| 分支、工作树或 Cloud 任务 | `codex/m0-through-m0-4`，从 `codex/m0-1-dependency-toolchain` 的 `5463/Hadis` 工作树创建 |
| `HEAD` 与工作树状态 | M0-4 独立提交直接接续 M0-3 的 `e3810a18f6867186cc0ecbcf362cb46e68db2ab3ba045609e9b633f4289d0fbc`，保留 M0-1 至 M0-3 的原提交。M0-4 实现、测试和证据随交接候选提交 |
| 已完成的工作与决定 | M0-3 macOS arm64 预检及证据随提交保留。M0-4 接入锁定的原生 MCP、合成 OAuth 及加密凭据后端，保留两处 SDK 入口的最小导出补丁 |
| 最近的检查与证据 | 交接前复核 29 份证据，复跑 lint、基线、7 项单元、21 项合约、6 项桌面端到端及 Keychain／跨进程刷新，均通过。各测试构建均通过 TypeScript 编译。[M0-4 实测](#m0-4-evidence) |
| 剩余事项和阻塞 | Windows x64 MCP／DPAPI、P-A11.1 至 P-A11.3 及 M0-3 实测未验证。真实 Shell 隔离执行器、文件替换的外部并发风险仍待验收。追踪检查入口待 M0-6 |
| 下一步 | 在 M0-4 PR 中核对当前候选的适用检查和合并状态。Windows x64 的 DPAPI、MCP 与平台回归继续补测。本次交接止于 M0-4 |
| 更新人及更新时间 | Codex，2026-12-07（Asia/Shanghai） |

## 六项退出条件进度

「实现进度」使用待办、进行中、阻塞或已实现。「验证结果」使用通过、失败或未验证。工作树有未提交改动时把结果标成预检，结项按最新候选版本的证据核对。[功能及原型覆盖](FEATURE_MATRIX.md#m0-验证与正式交付)

| 工作项 | 应记录的证据 | 实现进度 | 验证结果 |
|---|---|---|---|
| M0-1 上游与工具链 | 锁文件、五份 schema、`npm ci`、`check:upstream`、`check:config` 及目标运行时 | 已实现 | macOS arm64 本地预检通过，维护者已复核。其他环境见下表 |
| M0-2 桌面链路与 H08／P-A11 | 流式、取消收敛、JSONL 恢复。P-A11 的合约用例及桌面实测逐项留证。桌面报告覆盖 macOS 至少一种目标架构和 Windows x64 | 已实现 | macOS 本地预检通过，Windows x64 待补测 |
| M0-3 文件、Shell、Codemode | 文件写入及拒绝、失效审批、越界、间接调用。受控 Shell 自检或安全关闭和兼容入口 | 已实现 | macOS arm64 本地预检通过。Windows 实测、真实 Shell 隔离执行器、文件替换的外部并发风险待验收 |
| M0-4 原生 MCP 与凭据 | 本地服务和合成 OAuth、工具发现、取消、加密、刷新互斥和目标系统安全存储 | 已实现 | macOS arm64 本地预检通过，Windows x64／DPAPI 未验证 |
| M0-5 CLI/PTY 与独立安装 | `package:smoke` 在 macOS arm64、macOS x64、Windows x64 的实测、安装包 SHA-256 与内置运行时 | 待办 | 未验证 |
| M0-6 接续、追踪与 CI | 新会话接续演练。验证缺失追踪和跳过适用任务都会使检查失败。PR 的最新候选检查及证据链接 | 待办 | 未验证 |

## M0-1 工具链与配置基线

开发和独立 CLI 采用官方 Node.js 24.23.0 发行包，随附 npm 11.21.3。复验时先在 `PATH` 选择 [`.node-version`](../.node-version) 指定的 Node，核对 `node --version` 和 `npm --version`，然后运行三条 M0-1 命令。各目标 CLI 压缩包及 SHA-256 见 [工具链锁](../pi-upstream.lock.json)。[Node.js 24.23.0 发行文件及 SHA-256](https://nodejs.org/dist/v24.23.0/SHASUMS256.txt)

| 组件 | 固定版本或要求 | macOS arm64 实测 |
|---|---|---|
| Pi SDK | `1.8.0`，包声明 Node `>=22.19.0` | 独立 Node 和 Electron 内置 Node 均可导入 `createAgentSession` |
| 开发及独立 CLI | Node `24.23.0`，npm `11.21.3` | `NODE_MODULE_VERSION=137`，Node-API `10`。Pi CLI `--version` 输出 `1.8.0` |
| Electron | `45.6.1`，npm 包声明安装器使用 Node `>= 22.12.0` | 内置 Node `24.23.0`，`NODE_MODULE_VERSION=150`，Node-API `10` |

首次探测 Electron 二进制用 `node node_modules/electron/install.js` 下载并验证发布资产。原生模块按各自运行时及目标架构选用预编译件或重建。两种运行时采用相同的 Node 版本，`NODE_MODULE_VERSION` 分别为 `137` 和 `150`。安装后的 PTY 和其他原生模块加载由 M0-5 验收。[Electron v45.6.1](https://releases.electronjs.org/release/v45.6.1) · [Electron 原生模块](https://www.electronjs.org/docs/latest/tutorial/using-native-node-modules)

| 目标 | 最低 OS | 依据与实测 |
|---|---|---|
| macOS arm64 | macOS 13.5 | Electron `Info.plist` 最低为 13.0，Node 官方包的 Mach-O `minos` 为 13.5。macOS 15.6 arm64 本地预检通过。13.5 实机未验证，当前机器为 15.6 |
| macOS x64 | macOS 13.5 | Electron 官方支持 Ventura 及以上，Node 官方 x64 包要求 13.5。运行未验证，当前无 Intel macOS 环境 |
| Windows x64 | Windows 10 | Electron 和 Node 官方支持 Windows 10 x64。运行未验证，当前无 Windows 环境 |

[Electron v45.6.1 目标平台](https://github.com/electron/electron/blob/v45.6.1/README.md#platform-support) · [Node.js v24.23.0 目标平台](https://github.com/nodejs/node/blob/v24.23.0/BUILDING.md#platform-list)

`check:upstream` 对照项目清单、npm 锁和已安装包，并检查工具链版本。`check:config` 比对固定 commit 取得的五份本地快照、已安装 Pi 的 `schemas/` 和配置映射表的文件名、源路径及 SHA-256。`.gitattributes` 对快照禁用换行转换，保留原始字节。[上游与工具链锁](../pi-upstream.lock.json) · [检查脚本](../scripts/check-baseline.mjs) · [配置映射](CONFIG_MAPPING.md) · [随快照保留的 Pi MIT 许可](../packages/config/schemas/LICENSE)

固定源码中，项目 `defaultTools: []` 在用户层已有工具数组时追加零项，保留用户工具列表。这个配置差异与映射表一致，合并及生效行为的测试随配置交付验收。[`mergeDefaultTools` 固定源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-manager.ts#L120)

<a id="m0-required-checks"></a>

## M0 必跑检查

M0-1 在锁文件就绪后跑 `npm ci`，完成上游和配置基线检查。M0 结项以最新候选的以下九项检查和六项退出条件为准。交接包中的规格、记录和合成示例可用于只读预检。项目脚本依各工作项落地，再按表验收。[M0 退出条件](PRD.md#m0-exit) · [GitHub 合并检查](ARCHITECTURE.md#merge-gates)

| 必跑脚本 | 最低验收范围 |
|---|---|
| `lint`、`typecheck`、`test:unit` | 代码规范、类型及本阶段单元测试 |
| `check:upstream`、`check:config`、`check:traceability` | 固定版本、五份 schema、配置映射、工作项及用例证据追踪 |
| `test:contracts` | P-A11.1 至 P-A11.7，以及 M0 的受控文件、Shell、MCP 凭据及 CLI 协议检查 |
| `test:e2e` | 在 macOS 至少一种目标架构及 Windows x64，各从桌面入口跑 P-A11.1 至 P-A11.3 |
| `package:smoke` | 在 macOS arm64、macOS x64、Windows x64 各安装冒烟一次，使用无全局 Node.js 的环境 |

<a id="pa11-evidence"></a>

## H08／P-A11 证据

正向用例链接接收端的两份请求和权限结果。两份生效系统提示各含一次 Hadis 身份，均有获准的 `AGENTS.md` 和 `.pi/APPEND_SYSTEM.md` 标记。首份请求声明 Pi `read`，获准读取真实文件的结果随同一调用 ID 进入下一次请求。披露和读取的拒绝证据各记一行。逐个填写下表，必跑格有对应候选的实测证据才记「通过」。[接收端契约](ARCHITECTURE.md#assistant-identity) · [P-A11 必跑场景](ARCHITECTURE.md#p-a11-cases)

| 用例 ID | 场景 | 合约结果及证据（macOS 15.6 arm64） | macOS 15.6 arm64 桌面结果及证据 | Windows x64 桌面结果及证据 |
|---|---|---|---|---|
| P-A11.1 | 新建会话 | 通过。[两个请求、流式与落盘](evidence/m0-2/contracts/darwin-arm64/P-A11.1.json) | 通过。[两个请求、流式与落盘](evidence/m0-2/e2e/darwin-arm64/P-A11.1.json) | 未验证。[补测](#windows-x64-补测) |
| P-A11.2 | 从应用保存的 JSONL v3 恢复 | 通过。[持久会话与恢复请求](evidence/m0-2/contracts/darwin-arm64/P-A11.2.json) | 通过。[重启桌面后的恢复请求](evidence/m0-2/e2e/darwin-arm64/P-A11.2.json) | 未验证。[补测](#windows-x64-补测) |
| P-A11.3 | 修改两份指令文件并重载，新标记替换旧标记 | 通过。[重载前](evidence/m0-2/contracts/darwin-arm64/P-A11.3-before.json) · [重载后](evidence/m0-2/contracts/darwin-arm64/P-A11.3.json) | 通过。[重载前](evidence/m0-2/e2e/darwin-arm64/P-A11.3-before.json) · [重载后](evidence/m0-2/e2e/darwin-arm64/P-A11.3.json) | 未验证。[补测](#windows-x64-补测) |
| P-A11.4 | 恢复尚无 Hadis 身份的 v3 会话副本 | 通过。[旧会话信息与两个请求](evidence/m0-2/contracts/darwin-arm64/P-A11.4.json) | 仅合约 | 仅合约 |
| P-A11.5 | 启用自定义 `.pi/SYSTEM.md` | 通过。[两个请求中的自定义前言](evidence/m0-2/contracts/darwin-arm64/P-A11.5.json) | 仅合约 | 仅合约 |
| P-A11.6 | 拒绝发送未授权的项目指令 | 通过。[披露拒绝及两个生效 system 字段](evidence/m0-2/contracts/darwin-arm64/P-A11.6.json) | 仅合约 | 仅合约 |
| P-A11.7 | 拒绝 Pi `read` 的未授权文件读取 | 通过。[读取拒绝、调用 ID 与回传结果](evidence/m0-2/contracts/darwin-arm64/P-A11.7.json) | 仅合约 | 仅合约 |

本地证据来自 `2b8cade` 上的 M0-2 工作树，并随独立提交 `413228e094ed592f787d705654007e5cb3ca77f53eb7b7c1bfef1b24cff4ab8f` 保留。每份 JSON 保留接收端实际解析的两次 `system`、首次 `read` 工具声明、发出的调用 ID、回传内容和授权结果。证据中的路径已替换为占位符，标记及工具结果来自合成临时文件。桌面记录还核对了独立的 Electron Engine 进程。

### Windows x64 补测

当前工作树所在主机为 macOS 15.6 arm64。Windows 桌面结果需在 Windows x64 上对同一候选实测。使用锁定的 Node.js 24.23.0 和 npm 11.21.3，在 Windows x64 测试机按下列顺序运行。测试自动启动回环模型及独立临时工作区和应用数据目录，并从桌面依次覆盖新建、恢复和重载。

```text
node -p "process.platform + ' ' + process.arch"
npm ci
node node_modules/electron/install.js
npm run test:e2e
```

首条命令应输出 `win32 x64`。复核 `test-results/pa11/e2e/win32-x64/` 下的 `P-A11.1.json`、`P-A11.2.json`、`P-A11.3.json` 和重载前证据。也可在候选上运行 [P-A11 平台矩阵](../.github/workflows/pa11.yml) 的 `windows-2025` 作业并下载 `pa11-win32-x64-<被测 SHA>`。把实际 SHA、Windows 版本和证据逐格补入上表。

<a id="m0-3-evidence"></a>

## M0-3 受控文件与 Shell 证据

原型在用户选定的工作区开启独立的受控编辑会话，支持现有、可直接解析的 8 KiB 以内 UTF-8 文件。固定 Pi 的 `EditOperations` 先以真实文件生成前后内容，桌面主进程展示一次性确认。Engine 核对当前工作区、会话、代次、运行、效果摘要和挑战，消费批准后重新比对目录及文件标识、变更时间和 SHA-256，再在同目录暂存并原子替换。直接 `edit` 和 QuickJS Codemode 的 `tools.edit` 共享该入口。[编辑适配器](../packages/pi-adapter/controlled-edit.ts) · [审批校验](../packages/policy/edit-approvals.ts) · [文件执行端](../packages/policy/workspace-edit.ts)

| 用例 | 实测结果（macOS 15.6 arm64） | 证据 |
|---|---|---|
| M0-3.1 批准与重放 | 通过。展示审批时原文件完整，批准后写入预览字节。复用同一决定及篡改效果摘要均被拒绝 | [审批、哈希与工具回传](evidence/m0-3/contracts/darwin-arm64/M0-3.1-approve-and-replay.json) |
| M0-3.2 用户拒绝 | 通过。Pi 返回拒绝结果，原文件哈希保持一致 | [拒绝结果](evidence/m0-3/contracts/darwin-arm64/M0-3.2-denied.json) |
| M0-3.3 批准后目标改变 | 通过。在提交批准后、执行恢复前，由独立写入改变目标。提交拒绝旧版本并保留外部版本 | [版本冲突证据](evidence/m0-3/contracts/darwin-arm64/M0-3.3-stale.json) |
| M0-3.4 越界 | 通过。相对越界和经符号链接访问均在生成审批前拒绝，两个工作区外的合成文件保持原样 | [两种路径的拒绝](evidence/m0-3/contracts/darwin-arm64/M0-3.4-out-of-scope.json) |
| M0-3.5 Codemode | 通过。实际 Pi `codemode` 间接请求 `edit`。拒绝时保留原内容，另一次独立批准后只写入相应预览的内容 | [两次间接审批及模型回传](evidence/m0-3/contracts/darwin-arm64/M0-3.5-codemode.json) |
| M0-3.6 受控 Shell | 通过。隔离执行器不可用。直接 Shell 工具调用不可用，Codemode 的可调用列表也无 Shell，合成标记文件未创建 | [工具清单与关闭证据](evidence/m0-3/contracts/darwin-arm64/M0-3.6-shell-closed.json) |
| M0-3.7 兼容入口 | 通过。拒绝时不启动探测，确认后执行固定的 `Pi --version` 并返回 `compatibility`、`1.8.0` | [兼容探测结果](evidence/m0-3/contracts/darwin-arm64/M0-3.7-compatibility.json) |
| M0-3 桌面审批 | 通过。真实 Electron 窗口经 IPC 和独立 Engine 完成编辑，测试替身检查原生确认框中的前后文本并给出决定。另行确认后的版本探测标为兼容模式 | [桌面实测](evidence/m0-3/e2e/darwin-arm64/M0-3-desktop.json) |

当前构建无可接入验证的隔离执行器，隔离口径要求目录、环境、网络及进程树检查都通过。系统上的 `/usr/bin/sandbox-exec` 在本机手册中已标记为 deprecated。单元检查覆盖缺少执行器、隔离项失败和自检抛错。真实隔离后的 Shell 启用未验证，待接入平台执行器后在临时工作区补测。兼容版本探测使用单独临时 Pi 配置。[隔离门禁](../packages/runner/controlled-shell.ts) · [兼容探测](../packages/pi-adapter/compatibility-probe.ts)

本轮文件复验覆盖取得批准后、提交前已发生的文件变更。最后一次复验与系统 `rename` 之间的外部进程竞争待用平台条件替换能力复验。Windows x64 实机运行及完整兼容 Shell／PTY 留待对应平台和里程碑验证。

工具授权有变更，M0-3 按 H08 接收端契约重新验证了七项合约及 macOS 三项桌面场景。本轮证据与 M0-2 证据各自对应自己的候选。[P-A11 合约回归](evidence/m0-3/pa11-regression/contracts/darwin-arm64/) · [P-A11 桌面回归](evidence/m0-3/pa11-regression/e2e/darwin-arm64/)

<a id="m0-4-evidence"></a>

## M0-4 原生 MCP 与凭据证据

使用 Pi Coding Agent 和 `pi-mcp` 1.8.0。桌面启动时可通过 `HADIS_MCP_URL=http://127.0.0.1:<port>/mcp` 指定一个本地测试服务。用户在当前工作区打开会话前确认工作区、端点及 `echo`／`wait`。原生 MCP 扩展从批准的快照发现和注册工具，在创建传输和实际 RPC 发送时复验。项目配置和扩展动态注册都无法扩大此批准。合成 OAuth 使用同源元数据和 token 端点，校验回调地址、issuer、state 和 PKCE S256。完整的服务器管理、其他传输和暴露模式归 P10／M3。[桌面授权入口](../apps/desktop/src/main/main.ts) · [Pi 适配](../packages/pi-adapter/controlled-mcp.ts) · [OAuth 边界](../packages/pi-adapter/mcp-oauth.ts)

Main 通过 Electron 异步 `safeStorage` 封存工作区和端点对应的随机密钥，只将解封的密钥交给独立 Engine。Engine 在 Pi 的同步存储回调内使用 AES-256-GCM、随机 nonce、认证标签和同目录原子替换。Pi 的文件锁仅操作空的 `credential-lock.anchor`。刷新取得 Pi 原生的每服务互斥锁后重新读取凭据，再决定是否调用 token 端点。连接前的密钥封存或解封失败时，MCP 保持关闭。证据仅保留协议、状态、次数、合成回传和文件检查结果。[加密后端](../packages/pi-adapter/mcp-credential-store.ts) · [系统安全存储 API](https://github.com/electron/electron/blob/v45.6.1/docs/api/safe-storage.md)

| 用例 | macOS 15.6 arm64 本地预检 | 证据 |
|---|---|---|
| M0-4.1 原生连接及发现 | 通过。实际 Pi 原生扩展协商、发现并调用获准的 `echo`，接收端记录匹配的调用 ID。扩展注册入口、变更配置、其他工作区、越权工具／资源及额外参数均在发包前拒绝 | [服务及模型接收端](evidence/m0-4/contracts/darwin-arm64/M0-4.1-native-mcp.json) |
| M0-4.2 取消 | 通过。传统协议服务端收到匹配请求 ID 的取消通知。自动协商至 `2026-07-28` 后服务端看到请求流关闭。两种模式下停止后均无迟到工具结果回传给模型 | [两种协议的取消](evidence/m0-4/contracts/darwin-arm64/M0-4.2-cancellation.json) |
| M0-4.3 刷新互斥 | 通过。两个独立 Pi 会话同时遇到 401，服务端只收到一次刷新，两个调用均使用新一代令牌 | [合约刷新计数](evidence/m0-4/contracts/darwin-arm64/M0-4.3-refresh-lock.json) |
| M0-4.4 安全存储不可用 | 通过。不可用后端的合约和 Electron 冒烟均返回关闭状态，零 MCP 请求，未创建凭据目录。桌面实测确认拒绝后无连接，确认后模拟 Keychain 仍触发关闭 | [合约](evidence/m0-4/contracts/darwin-arm64/M0-4.4-secure-storage-unavailable.json) · [Electron 后端关闭](evidence/m0-4/platform/darwin-arm64/M0-4.6-storage-unavailable.json) · [桌面批准与关闭](evidence/m0-4/e2e/darwin-arm64/M0-4-desktop-approval.json) |
| M0-4.5 OAuth 目标与回调 | 通过。异源授权服务收到零请求，回调 state 不匹配时未交换授权码。正常登录由接收端核对 PKCE S256 | [拒绝证据](evidence/m0-4/contracts/darwin-arm64/M0-4.5-oauth-boundary.json) · [正常交换](evidence/m0-4/contracts/darwin-arm64/M0-4.1-native-mcp.json) |
| M0-4.6 系统 Keychain 封存及解封 | 通过。直接启动锁定的 Electron，使用实际系统 Keychain 及隔离测试 profile。两次启动共授权一次，重启后独立 Engine 解密凭据并完成真实 MCP 调用。受控路径无 `mcp-auth.json` 和明文合成凭据 | [两次启动、模型回传及文件检查](evidence/m0-4/platform/darwin-arm64/M0-4.6-system-storage.json) |
| M0-4.7 跨进程刷新 | 通过。两个 Electron 进程分别启动 Engine，使用同一封存 profile，同时收到的两次 401 触发一次刷新，两次 `echo` 都使用轮换后的令牌。检查 25 份受控文件，8 个合成凭据标记均未命中 | [进程、服务计数和落盘扫描](evidence/m0-4/platform/darwin-arm64/M0-4.7-cross-process-refresh.json) |
| Windows x64 原生 MCP、DPAPI 和回归 | 未验证。本轮无 Windows x64 环境 | 在同一候选及目标测试账户下使用锁定工具链，运行 `npm run test:mcp-platform`、`npm run test:contracts` 和 `npm run test:e2e`。核对原生 DPAPI 首次封存、重启解封、失败关闭、并发刷新和受控目录扫描，保留 `test-results/m0-4/platform/win32-x64/` 及测试报告 |

### 固定 SDK 导出补丁

Pi 1.8.0 的 `createMcpExtension` 接受带私有字段的 `McpOAuthCredentialStore`，根 SDK 缺少公开构造器。根入口的 `dist/index.js` 和 `dist/index.d.ts` 各追加两条导出，公开原有的 `McpOAuthCredentialStore` 和 `FileAuthStorageBackend`，声明入口另导出 `AuthStorageBackend` 类型。`FileAuthStorageBackend` 复用 Pi 的文件锁，MCP 凭据存取和传输行为由原生实现及 Hadis 适配器执行。补丁先核对 SDK 版本和未修改的两份入口 SHA-256，构建前幂等应用。补丁定义 SHA-256 为 `445823fc3388cadb72bae5cef938c8eddb8d5400a7eee5d193000020ae503106`。[补丁定义](../packages/pi-adapter/upstream/pi-1.8.0-mcp-exports.json) · [应用和检查脚本](../scripts/apply-pi-mcp-exports.mjs)

上游跟踪项为公开凭据构造器、后端接口与可复用的文件锁入口。待上游提供兼容公开 API，通过独立的 Pi 升级 PR 移除本地补丁和构建挂钩。重跑类型检查、干净安装、原生 MCP、目标系统封存／解封和跨 Engine 刷新回归后验收。上游 Issue 待分配。[固定 SDK 入口源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/index.ts)

<a id="m0-4-pa11-regression"></a>

### H08／P-A11 回归

使用 M0-4 本地工作树在模型接收端重新核对实际系统提示的 Hadis 身份、获准的工作区指令，以及同一调用 ID 的 Pi `read` 回传。重载用例保留变更前后证据，拒绝用例检查未授权提示或文件内容。[合约用例](../tests/contracts/pa11.test.ts) · [桌面用例](../tests/e2e/pa11.spec.ts)

| 用例 | macOS 15.6 arm64 合约 | macOS 15.6 arm64 桌面 | Windows x64 桌面 |
|---|---|---|---|
| P-A11.1 新建 | [通过](evidence/m0-4/pa11-regression/contracts/darwin-arm64/P-A11.1.json) | [通过](evidence/m0-4/pa11-regression/e2e/darwin-arm64/P-A11.1.json) | 未验证 |
| P-A11.2 恢复 | [通过](evidence/m0-4/pa11-regression/contracts/darwin-arm64/P-A11.2.json) | [通过](evidence/m0-4/pa11-regression/e2e/darwin-arm64/P-A11.2.json) | 未验证 |
| P-A11.3 重载 | [通过](evidence/m0-4/pa11-regression/contracts/darwin-arm64/P-A11.3.json) | [通过](evidence/m0-4/pa11-regression/e2e/darwin-arm64/P-A11.3.json) | 未验证 |
| P-A11.4 无身份会话副本 | [通过](evidence/m0-4/pa11-regression/contracts/darwin-arm64/P-A11.4.json) | 合约覆盖 | 合约覆盖 |
| P-A11.5 自定义前言 | [通过](evidence/m0-4/pa11-regression/contracts/darwin-arm64/P-A11.5.json) | 合约覆盖 | 合约覆盖 |
| P-A11.6 拒绝披露 | [通过](evidence/m0-4/pa11-regression/contracts/darwin-arm64/P-A11.6.json) | 合约覆盖 | 合约覆盖 |
| P-A11.7 拒绝读取越界文件 | [通过](evidence/m0-4/pa11-regression/contracts/darwin-arm64/P-A11.7.json) | 合约覆盖 | 合约覆盖 |

### M0-3 回归

批准和重放、拒绝、审批后目标变更、相对路径和符号链接越界、Codemode、受控 Shell 关闭、兼容探测七项合约通过。桌面编辑审批及独立兼容版本探测通过。Windows 实测、真实 Shell 隔离执行器与最后一次复验到原子替换之间的外部并发风险仍待验收。[合约重跑证据](evidence/m0-4/m0-3-regression/contracts/darwin-arm64/) · [桌面重跑证据](evidence/m0-4/m0-3-regression/e2e/darwin-arm64/M0-3-desktop.json)

## 检查证据与交接演练

为实际运行的检查追加结果。较长的日志用证据路径或 Actions 链接记录，保留合成数据和脱敏信息。若 Actions 检出的是合并候选，在证据中同时记 PR 源 `HEAD` 与实际被测 SHA。[合并检查规则](ARCHITECTURE.md#merge-gates)

本表的 `8b1030a + 本地改动` 指 `codex/m0-1-dependency-toolchain` 上的未提交工作树。预检使用 macOS 15.6 arm64，锁定版本 Node `24.23.0`、npm `11.21.3`。默认沙箱的 DNS 请求失败，官方资料及安装依赖通过获准的网络命令获取。

| 工作项／用例 ID | 命令或工作流 | 被测 SHA／工作树状态 | OS 与架构 | 结果或待补测原因 | 证据路径或链接 |
|---|---|---|---|---|---|
| M0-1 开工状态 | `git rev-parse --show-toplevel`、`git status --short --branch`、`git branch --show-current`、`git rev-parse --verify HEAD`、`git diff --stat HEAD`、`git switch -c codex/m0-1-dependency-toolchain` | `8b1030a` | macOS 15.6 arm64 | 通过。预期仓库根为 `/Users/sylmelody/.codex/worktrees/5463/Hadis`，从干净的分离 HEAD 创建分支 | 本页「当前工作项」 |
| M0-1 固定上游 | `curl --fail --location` 获取标签 ref、npm 发布元数据及固定 commit 的包清单和五份 schema，`shasum -a 256` 计算源码摘要 | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过。ref 直接指向 `867444aa64f64a5dd69efe74a620530fa5fd37ea`，发布元数据与源码的包名、版本和 Node 要求一致，五个摘要与规格相符 | [GitHub 标签 ref](https://api.github.com/repos/earendil-works/pi/git/ref/tags/v1.8.0) · [npm 版本元数据](https://registry.npmjs.org/@earendil-works%2fpi-coding-agent/1.8.0) · [上游锁](../pi-upstream.lock.json) |
| M0-1 生成 npm 锁 | `npm install --package-lock-only --ignore-scripts --no-audit --registry=https://registry.npmjs.org` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，退出码 `0`。生成 `lockfileVersion: 3` | [package-lock.json](../package-lock.json) |
| M0-1 可复现安装 | `npm ci`，前后各跑 `shasum -a 256 package-lock.json` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，退出码 `0`。安装 128 个包，锁文件前后摘要均为 `934b350ef89ab340237fee0a88fca5061fc85d010079d021b7e93472fb0d9e21` | [package-lock.json](../package-lock.json) |
| M0-1 上游检查 | `npm run check:upstream` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，退出码 `0`。核对 Pi `1.8.0`、Electron `45.6.1`、npm SRI、已安装包及开发工具链 | [上游与工具链锁](../pi-upstream.lock.json) · [检查脚本](../scripts/check-baseline.mjs) |
| M0-1 配置检查 | `npm run check:config`、`git check-attr text -- packages/config/schemas/*.schema.json` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，退出码 `0`。五组源码快照、包内 schema 和文档条目相符。各快照的 `text` 属性均为 `unset` | [五份快照](../packages/config/schemas/) · [配置映射](CONFIG_MAPPING.md) |
| M0-1 漂移检查 | 在临时副本中重跑 `npm run check:upstream`、`npm run check:config` | `8b1030a + 本地改动` 的隔离副本 | macOS 15.6 arm64 | 通过。将 Pi 改为范围版本、修改 npm SRI、改动快照和安装包内的 schema 字节、移除文档表中的 schema 行，均以 `1` 退出并定位错误。将文档和 `.node-version` 转为 CRLF 后，两项检查均以 `0` 退出 | [检查脚本](../scripts/check-baseline.mjs) |
| M0-1 独立 Node 与 CLI | `shasum -a 256 -c` 核对 Node 归档，`otool -l` 读取 Mach-O，`node -p` 查询 `process.versions`，`node node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js --version` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过。归档摘要匹配官方清单，`minos 13.5`，Node `24.23.0`、ABI `137`、Node-API `10`，CLI `1.8.0` | [Node 发布校验清单](https://nodejs.org/dist/v24.23.0/SHASUMS256.txt) · [工具链锁](../pi-upstream.lock.json) |
| M0-1 Electron 运行时 | `node node_modules/electron/install.js`，`ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron -p` 查询 `process.versions`，`PlistBuddy` 读取 `LSMinimumSystemVersion` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过。Electron `45.6.1`、Node `24.23.0`、ABI `150`、Node-API `10`、最低系统 `13.0`。zip SHA-256 `dc75a922132e76691ab5fbbbd35c57faf0f584752ceb047cdb1cd207b3711eec` 与 npm 包 `checksums.json` 相符 | [Electron v45.6.1 发行资产](https://github.com/electron/electron/releases/tag/v45.6.1) |
| M0-1 SDK 加载 | `node --input-type=module -e` 与 `ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron --input-type=module -e` 导入 `@earendil-works/pi-coding-agent` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，两者输出 `typeof createAgentSession === 'function'` 的结果。默认沙箱内 Electron 另输出 `task_name_for_pid: (os/kern) failure (5)`，退出码 `0` | [Pi SDK 入口](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/index.ts) |
| M0-1 交付核对 | `node --check scripts/check-baseline.mjs`、`git diff --check`、`git status --short --branch --untracked-files=all` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过。脚本语法和差异空白检查退出 `0`，Git 状态与当前工作项一致 | 本页「当前工作项」 |
| M0-1 额外运行环境 | 使用锁定版本复验安装及 ABI | `8b1030a + 本地改动` | macOS 13.5、macOS x64、Windows x64 | 未验证。当前仅有 macOS 15.6 arm64 环境 | 本页「M0-1 工具链与配置基线」 |
| M0-2 重装与构建 | `npm ci --offline --no-audit`、`node node_modules/electron/install.js`、`npm run build` | `2b8cade + M0-2 本地改动` | macOS 15.6 arm64 | 通过。使用 npm 和 Electron 本地缓存安装 157 个包，构建成功。安装显示 `node-domexception` 弃用，以及 `fsevents`、`protobufjs` 的 `allowScripts` 提示 | [npm 锁](../package-lock.json) 的 SHA-256 为 `50b45a70ca9d91bbed9d7a7ed9c28ff9d33459efc076091e5911ba46a7bc7f45` |
| M0-2 日常与基线检查 | `npm run lint`、`npm run typecheck`、`npm run test:unit`、`npm run check:upstream`、`npm run check:config`、`git diff --check` | `2b8cade + M0-2 本地改动` | macOS 15.6 arm64 | 通过。单元测试 3 项通过，含越界和符号链接读取、IPC 参数与本地模型端点检查。Pi 包及五份 schema 仍符合锁定基线 | [单元测试](../tests/unit/boundaries.test.ts) · [基线脚本](../scripts/check-baseline.mjs) |
| M0-2 合约测试 | `npm run test:contracts` | `2b8cade + M0-2 本地改动` | macOS 15.6 arm64，Node 24.23.0、npm 11.21.3 | 通过，9 项通过，0 失败。七个 P-A11 场景外，实测取消后收敛与拒收迟到输出，以及工作区、会话代次和请求 ID 校验 | [合约用例](../tests/contracts/pa11.test.ts) · [合约接收端证据](evidence/m0-2/contracts/darwin-arm64/) |
| M0-2 桌面端到端 | `npm run test:e2e` | `2b8cade + M0-2 本地改动` | macOS 15.6 arm64，Electron 45.6.1、内置 Node 24.23.0、Playwright 1.65.2 | 通过，4 项通过，0 失败。三项 P-A11 和桌面停止后重发均通过。恢复场景关闭后重启真实 Electron 应用 | [桌面用例](../tests/e2e/pa11.spec.ts) · [桌面接收端证据](evidence/m0-2/e2e/darwin-arm64/) |
| M0-2 Windows 桌面 | `npm run test:e2e` 或 P-A11 矩阵 `windows-2025` 作业 | 待测候选 | Windows x64 | 未验证。当前仅可在 macOS arm64 执行本地桌面测试 | [Windows x64 补测](#windows-x64-补测) |
| M0-3 日常检查 | `npm run lint`、`npm run typecheck`、`npm run test:unit` | `413228e + M0-3 本地改动` | macOS 15.6 arm64，Node 24.23.0、npm 11.21.3 | 通过。5 项单元通过，覆盖现有读取与 IPC 边界、新增审批取消和隔离失败关闭 | [审批与隔离单元测试](../tests/unit/controlled-approval.test.ts) |
| M0-3 合约 | `npm run test:contracts` | `413228e + M0-3 本地改动` | macOS 15.6 arm64，Node 24.23.0、npm 11.21.3 | 通过。16 项，0 失败。含 M0-3 的七项合约和 H08／P-A11 及既有的取消与会话边界 | [M0-3 合约](../tests/contracts/controlled-edit.test.ts) · [接收端与文件证据](evidence/m0-3/contracts/darwin-arm64/) |
| M0-3 桌面端到端 | `npm run test:e2e` | `413228e + M0-3 本地改动` | macOS 15.6 arm64，Electron 45.6.1、内置 Node 24.23.0 | 通过。5 项，0 失败。编译、Vite 构建、P-A11.1 至 P-A11.3、取消恢复及受控编辑／兼容探测均通过 | [桌面回归](evidence/m0-3/pa11-regression/e2e/darwin-arm64/) · [M0-3 原生对话框实测](evidence/m0-3/e2e/darwin-arm64/M0-3-desktop.json) |
| M0-3 基线与交付核对 | `npm run check:upstream`、`npm run check:config`、`git diff --check`、`git log -2` | `413228e + M0-3 本地改动` | macOS 15.6 arm64 | 通过。Pi 版本、五份 schema、锁文件和本地提交边界已复核 | [上游锁](../pi-upstream.lock.json) |
| M0-6 追踪检查 | `npm run check:traceability` | `2b8cade + M0-2 本地改动` | macOS 15.6 arm64 | 未验证。命令返回 `Missing script: "check:traceability"`，完整追踪入口归 M0-6 | [M0 必跑检查](#m0-required-checks) |
| M0-3 追踪复核 | `npm run check:traceability` | `413228e + M0-3 本地改动` | macOS 15.6 arm64 | 未验证，命令仍返回 `Missing script`。按 M0-6 补测 | [M0 必跑检查](#m0-required-checks) |
| M0-4 干净安装及固定基线 | `npm ci --offline --no-audit`、`node node_modules/electron/install.js`、`npm run check:upstream`、`npm run check:config` | `e3810a1 + M0-4 本地改动` | macOS 15.6 arm64，Node 24.23.0、npm 11.21.3 | 通过。使用已有的 npm 和 Electron 缓存安装 157 个包，核对 Pi Coding Agent、`pi-mcp`、Electron 和五份 schema。锁文件 SHA-256 为 `2eee30711cbe5a88a42baa4eea879726790a69116da7447621028870262cb74f` | [npm 锁](../package-lock.json) · [基线检查](../scripts/check-baseline.mjs) |
| M0-4 SDK 导出 | `npm run patch:pi-mcp -- --check`，`npm run typecheck`，`node --input-type=module -e` 导入三个运行时符号 | `e3810a1 + M0-4 本地改动` | macOS 15.6 arm64 | 通过。干净安装后 `--check` 先按预期拒绝未补丁的入口，类型检查应用补丁后退出 0，重跑 `--check` 和运行时导入均通过 | [导出补丁](#固定-sdk-导出补丁) |
| M0-4 lint 和单元 | `npm run lint`、`npm run test:unit` | `e3810a1 + M0-4 本地改动` | macOS 15.6 arm64 | 通过。44 个文件通过 lint，7 项单元通过，含新 nonce、错误密钥、篡改密文、关闭存储和密钥丢失的失败关闭检查 | [凭据单元测试](../tests/unit/mcp-credential.test.ts) |
| M0-4 合约 | `npm run test:contracts` | `e3810a1 + M0-4 本地改动` | macOS 15.6 arm64 | 通过。21 项，0 失败。MCP 5 项、P-A11 七项、M0-3 七项和既有会话边界两项 | [MCP 合约](evidence/m0-4/contracts/darwin-arm64/) · [P-A11 回归](#m0-4-pa11-regression) · [M0-3 回归](#m0-3-回归) |
| M0-4 桌面端到端 | `npm run test:e2e` | `e3810a1 + M0-4 本地改动` | macOS 15.6 arm64，Electron 45.6.1、内置 Node 24.23.0、Playwright 1.65.2 | 通过。6 项，0 失败。P-A11.1 至 P-A11.3、停止恢复、M0-3 编辑与兼容探测、MCP 批准与关闭 | [P-A11 桌面证据](evidence/m0-4/pa11-regression/e2e/darwin-arm64/) · [M0-4 桌面证据](evidence/m0-4/e2e/darwin-arm64/M0-4-desktop-approval.json) |
| M0-4 平台安全存储及刷新 | `npm run test:mcp-platform` | `e3810a1 + M0-4 本地改动` | macOS 15.6 arm64，原生 Electron 45.6.1 | 通过。平台套件 1 项，0 失败。覆盖失败关闭、真实 Keychain 封存／重启解封、受控路径明文检查和跨进程互斥 | [平台证据](evidence/m0-4/platform/darwin-arm64/) |
| M0-4 Windows x64 | `npm run test:mcp-platform`、`npm run test:contracts`、`npm run test:e2e` | 待测候选 | Windows x64 | 未验证。本轮无 Windows x64 环境 | [补测要求](#m0-4-evidence) |
| M0-4 追踪复核 | `npm run check:traceability` | `e3810a1 + M0-4 本地改动` | macOS 15.6 arm64 | 未验证。命令返回 `Missing script: "check:traceability"`，补测归 M0-6 | [M0 必跑检查](#m0-required-checks) |
| M0-5 安装态冒烟 | `npm run package:smoke` | 待测候选 | macOS arm64、macOS x64、Windows x64 | 未验证。测试安装包和三个目标环境随 M0-5 落地 | [M0 必跑检查](#m0-required-checks) |

`npm ci` 同时报告 2 项低严重度审计结果、`node-domexception@1.0.0` 弃用通知和 `protobufjs@7.6.6` 的 `allowScripts` 提示。

M0-2 初次合约运行在默认沙箱遇到 `listen EPERM`。获得本机回环监听授权后完成合约复测。首次桌面运行在 Chromium 调试握手前超时，将 ESM 入口的初始化调整为先完成模块求值，再等待 Electron `ready`，随后全套桌面用例通过。[桌面应用入口](../apps/desktop/src/main/main.ts)

M0-4 合约和桌面运行使用 `HADIS_EVIDENCE_DIR=test-results/m0-4/pa11-regression`、`HADIS_M03_EVIDENCE_DIR=test-results/m0-4/m0-3-regression`，新增验证使用 `HADIS_M04_EVIDENCE_DIR=test-results/m0-4`。本机回环和 GUI／系统存储命令获得本地运行许可。合成证据副本保存在本地工作树。[M0-4 证据目录](evidence/m0-4/)

**新会话接续演练**　未验证。记录新会话读到的工作项、Git 状态、已验证和未验证项、下一步，以及与记录核对的结果。

## 接续提示词

> 继续 Hadis 的 M0。先从当前仓库读取根目录 `AGENTS.md` 和 `docs/M0_VALIDATION.md` 的「当前工作项」，核对 Git 分支、`HEAD` 和已有改动。读取该工作项引用的规格，复核已验证、未验证、阻塞项和下一步，保留已有改动。从记录与实际状态一致的下一步继续。每个工作项结束或发生阻塞时更新记录与证据。
